//! HTTP and WebSocket front end.

use axum::body::Body;
use axum::extract::ws::{Message, WebSocket, WebSocketUpgrade};
use axum::extract::{FromRequestParts, Path, Query, Request, State};
use axum::http::{header, HeaderMap, StatusCode};
use axum::middleware::{self, Next};
use axum::response::{IntoResponse, Response};
use axum::routing::{delete, get, patch, post};
use axum::{Json, Router};
use base64::Engine;
use bytes::Bytes;
use defly::hub::{Cmd, Hub, Room, Tournament};
use defly::maps::{Map, Store};
use defly::room::Mode;
use futures_util::{SinkExt, StreamExt};
use serde::Deserialize;
use serde_json::{json, Value};
use std::collections::HashMap;
use std::sync::Arc;
use std::time::{Duration, Instant};
use tokio::sync::{mpsc, oneshot};

/// Packets waiting for one client before it counts as too slow (a few seconds).
const QUEUE: usize = 1024;
const MAX_MESSAGE: usize = 2048;
const MAX_MESSAGES_PER_SECOND: u32 = 240;

type Shared = Arc<Hub>;

fn env(key: &str) -> Option<String> {
    std::env::var(key).ok().filter(|v| !v.is_empty())
}

/// Reads `.env` without overriding variables that are already set.
fn load_env() {
    for line in std::fs::read_to_string(".env").unwrap_or_default().lines() {
        if let Some((k, v)) = line.split_once('=') {
            let (k, v) = (k.trim(), v.trim().trim_matches(|c| c == '"' || c == '\''));
            if !k.is_empty() && !k.starts_with('#') && std::env::var_os(k).is_none() {
                std::env::set_var(k, v);
            }
        }
    }
}

#[tokio::main]
async fn main() {
    load_env();
    let port: u16 = env("PORT").and_then(|p| p.parse().ok()).unwrap_or(8000);
    let db = env("DATABASE").unwrap_or_else(|| "server/api/database/main.db".into());
    let store = Store::open(&db).unwrap_or_else(|e| {
        eprintln!("cannot open the map database {db}: {e}");
        std::process::exit(1);
    });
    if env("ADMIN_PASS").is_none() {
        println!("ADMIN_PASS is not set: map uploads and tournament management are disabled");
    }
    let hub = Hub::new(store);

    let timer = hub.clone();
    tokio::spawn(async move {
        let mut every = tokio::time::interval(Duration::from_secs(1));
        loop {
            every.tick().await;
            timer.start_due();
        }
    });

    let admin = Router::new()
        .route("/api/getMaps", get(get_maps))
        .route("/api/createMap", post(create_map))
        .route("/api/updateMap", patch(update_map))
        .route("/api/getMap/{id}", get(get_map))
        .route("/api/deleteMap/{id}", delete(delete_map))
        .route("/api/tournaments", get(list_tournaments).post(create_tournament))
        .route("/api/tournaments/{code}", delete(delete_tournament))
        .route("/login", post(|| async { Json(json!({"success": true, "message": "Login successful"})) }))
        .route_layer(middleware::from_fn(admin_only));
    let dist = env("DIST").unwrap_or_else(|| "dist".into());
    let app = Router::new()
        .merge(admin)
        .route("/health", get(health))
        .route("/api/rooms", get(|State(h): State<Shared>| async move { Json(h.info()) }))
        .route("/servers/{file}", get(server_list))
        .route("/", get(root))
        .route("/{mode}", get(play))
        .fallback_service(tower_http::services::ServeDir::new(&dist))
        .layer(
            tower_http::cors::CorsLayer::new()
                .allow_origin(tower_http::cors::Any)
                .allow_methods(tower_http::cors::Any)
                .allow_headers([header::AUTHORIZATION, header::CONTENT_TYPE, header::ACCEPT]),
        )
        .with_state(hub.clone());

    let listener = tokio::net::TcpListener::bind(("0.0.0.0", port)).await.unwrap_or_else(|e| {
        eprintln!("cannot listen on port {port}: {e}");
        std::process::exit(1);
    });
    // Small packets must go out at once instead of waiting to be merged.
    let listener = axum::serve::ListenerExt::tap_io(listener, |s| {
        let _ = s.set_nodelay(true);
    });
    println!("defly server listening on http://localhost:{port}");
    tokio::select! {
        r = async { axum::serve(listener, app).await } => {
            if let Err(e) = r { eprintln!("server error: {e}"); }
        }
        _ = shutdown() => {
            println!("shutting down");
            hub.stop_all();
            tokio::time::sleep(Duration::from_millis(200)).await;
        }
    }
}

async fn shutdown() {
    let ctrl_c = tokio::signal::ctrl_c();
    #[cfg(unix)]
    {
        let mut term = tokio::signal::unix::signal(tokio::signal::unix::SignalKind::terminate()).expect("signal handler");
        tokio::select! { _ = ctrl_c => {}, _ = term.recv() => {} }
    }
    #[cfg(not(unix))]
    let _ = ctrl_c.await;
}

// ---- admin ----

fn same(a: &str, b: &str) -> bool {
    // Compares every byte so that the time taken says nothing about the password.
    a.len() == b.len() && a.bytes().zip(b.bytes()).fold(0, |x, (a, b)| x | (a ^ b)) == 0
}

fn authorized(h: &HeaderMap) -> bool {
    let Some(pass) = env("ADMIN_PASS") else { return false };
    let user = env("ADMIN_USER").unwrap_or_else(|| "admin".into());
    let given = h.get(header::AUTHORIZATION)
        .and_then(|v| v.to_str().ok()?.strip_prefix("Basic ").map(str::to_owned))
        .and_then(|v| base64::engine::general_purpose::STANDARD.decode(v.trim()).ok())
        .and_then(|v| String::from_utf8(v).ok());
    given.is_some_and(|g| same(&g, &format!("{user}:{pass}")))
}

async fn admin_only(req: Request, next: Next) -> Response {
    if authorized(req.headers()) {
        return next.run(req).await;
    }
    let body = Json(json!({"success": false, "message": "Authentication required"}));
    (StatusCode::UNAUTHORIZED, [(header::WWW_AUTHENTICATE, "Basic realm=\"admin\"")], body).into_response()
}

fn message(code: StatusCode, text: impl Into<String>) -> Response {
    (code, Json(json!({"message": text.into()}))).into_response()
}
fn failed(e: impl std::fmt::Display) -> Response {
    message(StatusCode::BAD_REQUEST, e.to_string())
}

#[derive(Deserialize)]
struct MapBody {
    name: String,
    data: String,
    #[serde(default)]
    id: Value,
}

fn store(h: &Hub) -> std::sync::MutexGuard<'_, Store> {
    h.store.lock().unwrap_or_else(|e| e.into_inner())
}

async fn get_maps(State(h): State<Shared>) -> Response {
    match store(&h).all() {
        Ok(m) => Json(json!({"maps": m})).into_response(),
        Err(e) => failed(e),
    }
}
async fn get_map(State(h): State<Shared>, Path(id): Path<i64>) -> Response {
    match store(&h).get(id) {
        Ok(Some(m)) => Json(m).into_response(),
        Ok(None) => message(StatusCode::NOT_FOUND, "No such map"),
        Err(e) => failed(e),
    }
}
async fn create_map(State(h): State<Shared>, Json(b): Json<MapBody>) -> Response {
    if let Err(e) = Map::parse(&b.name, &b.data) {
        return failed(e);
    }
    match store(&h).add(&b.name, &b.data) {
        Ok(id) => Json(json!({"message": "Map created successfully", "id": id})).into_response(),
        Err(e) => failed(e),
    }
}
async fn update_map(State(h): State<Shared>, Json(b): Json<MapBody>) -> Response {
    let id = b.id.as_i64().or_else(|| b.id.as_str()?.parse().ok());
    let Some(id) = id else { return failed("No id provided") };
    if let Err(e) = Map::parse(&b.name, &b.data) {
        return failed(e);
    }
    match store(&h).update(id, &b.name, &b.data) {
        Ok(true) => Json(json!({"message": "Map updated successfully", "id": id})).into_response(),
        Ok(false) => message(StatusCode::NOT_FOUND, "No such map"),
        Err(e) => failed(e),
    }
}
async fn delete_map(State(h): State<Shared>, Path(id): Path<i64>) -> Response {
    match store(&h).delete(id) {
        Ok(true) => Json(json!({"message": "Map deleted successfully", "id": id})).into_response(),
        Ok(false) => message(StatusCode::NOT_FOUND, "No such map"),
        Err(e) => failed(e),
    }
}

async fn list_tournaments(State(h): State<Shared>) -> Response {
    let all = h.tournaments.lock().unwrap_or_else(|e| e.into_inner()).clone();
    Json(json!({"tournaments": all})).into_response()
}
async fn create_tournament(State(h): State<Shared>, Json(t): Json<Tournament>) -> Response {
    match h.add_tournament(t) {
        Ok(t) => (StatusCode::CREATED, Json(t)).into_response(),
        Err(e) => failed(e),
    }
}
async fn delete_tournament(State(h): State<Shared>, Path(code): Path<String>) -> Response {
    if h.remove_tournament(&code) {
        message(StatusCode::OK, "Tournament removed")
    } else {
        message(StatusCode::NOT_FOUND, "No such tournament")
    }
}

// ---- public pages ----

async fn health() -> Json<Value> {
    Json(json!({"status": "ok", "message": "Defly server running"}))
}

/// `/servers/<mode>.json`: this server, plus the next tournament for the client.
async fn server_list(State(h): State<Shared>, Path(file): Path<String>, headers: HeaderMap) -> Response {
    let mode = file.strip_suffix(".json").and_then(|m| m.parse().ok());
    if mode.and_then(Mode::from_id).is_none() {
        return StatusCode::NOT_FOUND.into_response();
    }
    let host = env("PUBLIC_SERVER_URL")
        .or_else(|| env("RAILWAY_PUBLIC_DOMAIN"))
        .or_else(|| headers.get(header::HOST)?.to_str().ok().map(str::to_owned))
        .unwrap_or_else(|| "localhost:8000".into());
    let mut body = json!({"LOCAL": {"uri": host}}).to_string();
    if let Some(e) = h.event() {
        // The client splits this file at '=' signs.
        body += &format!("=event={}", e.to_string().replace('=', "\\u003d"));
    }
    ([(header::CONTENT_TYPE, "application/json"), (header::CACHE_CONTROL, "no-store")], body).into_response()
}

async fn root(state: State<Shared>, req: Request<Body>) -> Response {
    entry(state, Some(Mode::Ffa), req).await
}
async fn play(state: State<Shared>, Path(mode): Path<String>, req: Request<Body>) -> Response {
    let mode = mode.parse().ok().and_then(Mode::from_id);
    entry(state, mode, req).await
}

/// `/` and `/<mode>` are sockets for the game and files for everybody else.
async fn entry(State(hub): State<Shared>, mode: Option<Mode>, req: Request<Body>) -> Response {
    let upgrade = req.headers().get(header::UPGRADE).is_some_and(|v| v.as_bytes().eq_ignore_ascii_case(b"websocket"));
    if !upgrade {
        let dist = env("DIST").unwrap_or_else(|| "dist".into());
        return match tower_http::services::ServeDir::new(dist).try_call(req).await {
            Ok(r) => r.map(Body::new),
            Err(_) => StatusCode::INTERNAL_SERVER_ERROR.into_response(),
        };
    }
    let Some(mode) = mode else { return StatusCode::NOT_FOUND.into_response() };
    let (mut parts, _) = req.into_parts();
    let query = Query::<HashMap<String, String>>::try_from_uri(&parts.uri).map(|q| q.0).unwrap_or_default();
    match WebSocketUpgrade::from_request_parts(&mut parts, &()).await {
        Ok(ws) => ws
            .max_message_size(MAX_MESSAGE)
            .on_upgrade(move |s| session(hub, mode, query.get("t").cloned(), s)),
        Err(e) => e.into_response(),
    }
}

/// One client connection. Pings are answered here; the first other packet makes
/// the player join a room.
async fn session(hub: Shared, mode: Mode, code: Option<String>, ws: WebSocket) {
    let (mut sink, mut stream) = ws.split();
    let (tx, mut rx) = mpsc::channel::<Bytes>(QUEUE);
    let writer = tokio::spawn(async move {
        let mut batch = Vec::with_capacity(64);
        while rx.recv_many(&mut batch, 64).await > 0 {
            for b in batch.drain(..) {
                if sink.feed(Message::Binary(b)).await.is_err() {
                    return;
                }
            }
            if sink.flush().await.is_err() {
                return;
            }
        }
        let _ = sink.close().await;
    });

    let mut out = Some(tx);
    let mut place: Option<(Arc<Room>, i32)> = None;
    let (mut window, mut count) = (Instant::now(), 0u32);
    loop {
        // Before joining nothing else notices a dead connection.
        let wait = if place.is_some() { 300 } else { 60 };
        let Ok(Some(Ok(m))) = tokio::time::timeout(Duration::from_secs(wait), stream.next()).await else { break };
        let data = match m {
            Message::Binary(d) => d,
            Message::Close(_) => break,
            _ => continue,
        };
        if window.elapsed() >= Duration::from_secs(1) {
            (window, count) = (Instant::now(), 0);
        }
        count += 1;
        if count > MAX_MESSAGES_PER_SECOND {
            break;
        }
        if let Some((room, id)) = &place {
            if room.tx.send(Cmd::Message { id: *id, data }).is_err() {
                break;
            }
            continue;
        }
        match data.first() {
            Some(99) => {
                if let Some(tx) = &out {
                    let _ = tx.try_send(Bytes::from_static(&[99]));
                }
            }
            Some(1) => {
                let room = match hub.place(mode, code.as_deref()) {
                    Ok(r) => r,
                    Err(why) => {
                        if let Some(tx) = &out {
                            let _ = tx.try_send(defly::room::World::chat_line(-2, &why));
                        }
                        break;
                    }
                };
                let (reply, id) = oneshot::channel();
                // The room owns the only sender, so dropping the player closes the socket.
                let Some(tx) = out.take() else { break };
                if room.tx.send(Cmd::Join { tx, reply }).is_err() {
                    break;
                }
                let Ok(id) = id.await else { break };
                let _ = room.tx.send(Cmd::Message { id, data });
                place = Some((room, id));
            }
            _ => break,
        }
        if writer.is_finished() {
            break;
        }
    }
    if let Some((room, id)) = place {
        let _ = room.tx.send(Cmd::Leave { id });
    }
    drop(out);
    // Let a goodbye message out, but never wait for a dead peer.
    let mut writer = writer;
    if tokio::time::timeout(Duration::from_secs(5), &mut writer).await.is_err() {
        writer.abort();
    }
}
