//! HTTP and WebSocket front end.

use axum::body::Body;
use axum::extract::ws::{Message, WebSocket, WebSocketUpgrade};
use axum::extract::{FromRequestParts, Path, Query, Request, State};
use axum::http::{header, HeaderMap, StatusCode};
use axum::middleware::{self, Next};
use axum::response::{IntoResponse, Response};
use axum::routing::{delete, get, patch, post, put};
use axum::{Json, Router};
use base64::Engine;
use bytes::Bytes;
use defly::hub::{Cmd, Hub, Preset, Room, Status, Tournament};
use defly::maps::{Map, Store};
use defly::room::Mode;
use defly::settings::{Common, Field, Settings, Values, COMMON, EVERYWHERE, FIELDS};
use futures_util::{SinkExt, StreamExt};
use serde::Deserialize;
use serde_json::{json, Value};
use std::collections::HashMap;
use std::net::IpAddr;
use std::sync::{Arc, Mutex};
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
    let db = env("DATABASE").unwrap_or_else(|| {
        // Older versions kept it in the second place.
        let places = ["data/main.db", "server/api/database/main.db"];
        places.into_iter().find(|p| std::path::Path::new(p).exists()).unwrap_or(places[0]).into()
    });
    if let Some(folder) = std::path::Path::new(&db).parent() {
        let _ = std::fs::create_dir_all(folder); // Opening the database reports what is wrong.
    }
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
        .route("/api/admin/maps", get(map_infos))
        .route("/api/admin/maps/{id}/{what}", get(map_part))
        .route("/api/tournaments", get(list_tournaments).post(create_tournament))
        .route("/api/admin/bans", get(get_bans))
        .route("/api/admin/bans/{id}", delete(unban))
        .route("/api/admin/rooms/{room}/players/{id}/ban", post(ban))
        .route("/api/admin/presets", get(get_presets).post(save_preset))
        .route("/api/admin/presets/{name}", delete(delete_preset))
        .route("/api/tournaments/{code}", delete(delete_tournament))
        .route("/api/tournaments/{code}/{what}", post(run_tournament))
        .route("/login", post(login))
        .route("/api/session", get(|| async { Json(json!({"success": true})) }))
        .route("/api/admin/rooms", get(admin_rooms))
        .route("/api/admin/rooms/{room}", delete(close_room))
        .route("/api/admin/rooms/{room}/map", get(room_map))
        .route("/api/admin/rooms/{room}/players/{player}", delete(kick))
        .route("/api/admin/announce", post(announce))
        .route("/api/admin/rooms/{room}/announce", post(announce_room))
        .route("/api/admin/settings", get(get_settings))
        .route("/api/admin/settings/{mode}", put(set_settings))
        .route_layer(middleware::from_fn(admin_only));
    let dist = env("DIST").unwrap_or_else(|| "dist".into());
    let app = Router::new()
        .merge(admin)
        .route("/health", get(health))
        .route("/logout", post(logout))
        .route("/admin", get(|| admin_file(Path("index.html".into()))))
        .route("/admin/{file}", get(admin_file))
        .route("/api/rooms", get(|State(h): State<Shared>| async move { Json(h.info()) }))
        .route("/servers/{file}", get(server_list))
        .route("/results/{file}", get(results))
        .route("/", get(root))
        .route("/{mode}", get(play))
        .route("/{mode}/{again}", get(play_cached))
        .fallback_service(tower_http::services::ServeDir::new(&dist))
        .layer(middleware::from_fn(cache_rules))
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
    let port = listener.local_addr().expect("bound server address").port();
    // Small packets must go out at once instead of waiting to be merged.
    let listener = axum::serve::ListenerExt::tap_io(listener, |s| {
        let _ = s.set_nodelay(true);
    });
    println!("Defly server listening");
    println!("  Local:   http://localhost:{port}");
    for interface in if_addrs::get_if_addrs().unwrap_or_default() {
        let IpAddr::V4(ip) = interface.ip() else { continue };
        if interface.is_oper_up() && ip.is_private() {
            println!("  Network: http://{ip}:{port} ({})", interface.name);
        }
    }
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

const SESSION_HOURS: u64 = 12;
/// Tokens of logged-in admins; a restart logs everybody out.
static SESSIONS: Mutex<Vec<(String, Instant)>> = Mutex::new(Vec::new());
/// Recent wrong passwords, to slow down guessing.
static FAILURES: Mutex<Vec<Instant>> = Mutex::new(Vec::new());
const MAX_FAILURES: usize = 10;

fn session_token(h: &HeaderMap) -> Option<&str> {
    h.get(header::COOKIE)?.to_str().ok()?.split(';').find_map(|c| c.trim().strip_prefix("admin="))
}

fn has_session(h: &HeaderMap) -> bool {
    let mut all = SESSIONS.lock().unwrap_or_else(|e| e.into_inner());
    all.retain(|s| s.1.elapsed() < Duration::from_secs(SESSION_HOURS * 3600));
    session_token(h).is_some_and(|t| all.iter().any(|s| same(&s.0, t)))
}

fn password_ok(h: &HeaderMap) -> bool {
    let Some(pass) = env("ADMIN_PASS") else { return false };
    let user = env("ADMIN_USER").unwrap_or_else(|| "admin".into());
    let given = h.get(header::AUTHORIZATION)
        .and_then(|v| v.to_str().ok()?.strip_prefix("Basic ").map(str::to_owned))
        .and_then(|v| base64::engine::general_purpose::STANDARD.decode(v.trim()).ok())
        .and_then(|v| String::from_utf8(v).ok());
    given.is_some_and(|g| same(&g, &format!("{user}:{pass}")))
}

/// Accepts a session cookie or a password (`Authorization: Basic`).
fn check_admin(h: &HeaderMap) -> Result<(), (StatusCode, &'static str)> {
    let refused = (StatusCode::UNAUTHORIZED, "Authentication required");
    if env("ADMIN_PASS").is_none() {
        return Err(refused);
    }
    if has_session(h) {
        return Ok(());
    }
    if !h.contains_key(header::AUTHORIZATION) {
        return Err(refused);
    }
    let mut wrong = FAILURES.lock().unwrap_or_else(|e| e.into_inner());
    wrong.retain(|t| t.elapsed() < Duration::from_secs(60));
    if wrong.len() >= MAX_FAILURES {
        return Err((StatusCode::TOO_MANY_REQUESTS, "Too many wrong passwords. Wait a minute."));
    }
    if password_ok(h) {
        return Ok(());
    }
    wrong.push(Instant::now());
    Err(refused)
}

async fn admin_only(req: Request, next: Next) -> Response {
    match check_admin(req.headers()) {
        Ok(()) => next.run(req).await,
        Err((code, why)) => (code, Json(json!({"success": false, "message": why}))).into_response(),
    }
}

/// The password was already checked by `admin_only`.
async fn login(headers: HeaderMap) -> Response {
    let mut raw = [0u8; 32];
    if getrandom::fill(&mut raw).is_err() {
        return StatusCode::INTERNAL_SERVER_ERROR.into_response();
    }
    let token = base64::engine::general_purpose::URL_SAFE_NO_PAD.encode(raw);
    // Behind a proxy with HTTPS the cookie must never travel unencrypted.
    let https = headers.get("x-forwarded-proto").is_some_and(|v| v.as_bytes().starts_with(b"https"));
    let cookie = format!("admin={token}; Path=/; HttpOnly; SameSite=Strict; Max-Age={}{}",
        SESSION_HOURS * 3600, if https { "; Secure" } else { "" });
    SESSIONS.lock().unwrap_or_else(|e| e.into_inner()).push((token, Instant::now()));
    ([(header::SET_COOKIE, cookie)], Json(json!({"success": true, "message": "Login successful"}))).into_response()
}

async fn logout(headers: HeaderMap) -> Response {
    if let Some(t) = session_token(&headers) {
        SESSIONS.lock().unwrap_or_else(|e| e.into_inner()).retain(|s| s.0 != t);
    }
    ([(header::SET_COOKIE, "admin=; Path=/; Max-Age=0")], Json(json!({"success": true}))).into_response()
}

/// The dashboard: plain files in `admin/`, built into the program.
async fn admin_file(Path(file): Path<String>) -> Response {
    let (kind, body) = match file.as_str() {
        "index.html" => ("text/html", include_str!("../admin/index.html")),
        "style.css" => ("text/css", include_str!("../admin/style.css")),
        "results.html" => ("text/html", include_str!("../admin/results.html")),
        "results.js" => ("text/javascript", include_str!("../admin/results.js")),
        "lib.js" => ("text/javascript", include_str!("../admin/lib.js")),
        "arrow.svg" => ("image/svg+xml", include_str!("../admin/arrow.svg")),
        "app.js" => ("text/javascript", include_str!("../admin/app.js")),
        _ => return StatusCode::NOT_FOUND.into_response(),
    };
    let headers = [
        (header::CONTENT_TYPE, format!("{kind}; charset=utf-8")),
        (header::CACHE_CONTROL, "no-cache".into()),
        (header::X_FRAME_OPTIONS, "DENY".into()),
        (header::CONTENT_SECURITY_POLICY, "default-src 'self'; frame-ancestors 'none'".into()),
    ];
    (headers, body).into_response()
}

async fn admin_rooms(State(h): State<Shared>) -> Json<Value> {
    let mut rooms = Vec::new();
    for info in h.info() {
        let mut players = Vec::new();
        if let Some(room) = h.room(info.id) {
            let (reply, rx) = oneshot::channel();
            if room.tx.send(Cmd::Report { reply }).is_ok() {
                players = tokio::time::timeout(Duration::from_secs(1), rx).await.ok().and_then(|r| r.ok()).unwrap_or_default();
            }
        }
        rooms.push(json!({"info": info, "players": players}));
    }
    Json(json!({"rooms": rooms}))
}

/// The room as a picture, as it is right now.
async fn room_map(State(h): State<Shared>, Path(room): Path<u32>) -> Response {
    let (reply, rx) = oneshot::channel();
    let sent = h.room(room).is_some_and(|r| r.tx.send(Cmd::Picture { reply }).is_ok());
    match tokio::time::timeout(Duration::from_secs(1), rx).await {
        Ok(Ok(svg)) if sent => ([(header::CONTENT_TYPE, "image/svg+xml"), (header::CACHE_CONTROL, "no-store")], svg).into_response(),
        _ => message(StatusCode::NOT_FOUND, "This room is closed"),
    }
}

fn order(h: &Hub, room: u32, c: Cmd, done: &str) -> Response {
    match h.room(room) {
        Some(r) if r.tx.send(c).is_ok() => message(StatusCode::OK, done),
        _ => message(StatusCode::NOT_FOUND, "No such room"),
    }
}
async fn close_room(State(h): State<Shared>, Path(room): Path<u32>) -> Response {
    order(&h, room, Cmd::Stop, "Room closed")
}
async fn kick(State(h): State<Shared>, Path((room, id)): Path<(u32, i32)>) -> Response {
    order(&h, room, Cmd::Kick { id }, "Player removed")
}

#[derive(Deserialize)]
struct Who {
    name: String,
}
async fn ban(State(h): State<Shared>, Path((room, id)): Path<(u32, i32)>, Json(w): Json<Who>) -> Response {
    match h.ban(room, id, &w.name) {
        Ok(()) => order(&h, room, Cmd::Kick { id }, "Player banned for 24 hours"),
        Err(e) => failed(e),
    }
}
async fn get_bans(State(h): State<Shared>) -> Json<Value> {
    Json(json!({"bans": h.bans()}))
}
async fn unban(State(h): State<Shared>, Path(id): Path<u32>) -> Response {
    if h.unban(id) { message(StatusCode::OK, "Ban lifted") } else { message(StatusCode::NOT_FOUND, "No such ban") }
}

#[derive(Deserialize)]
struct Announcement {
    text: String,
    #[serde(default)]
    banner: bool,
}
async fn announce(State(h): State<Shared>, Json(a): Json<Announcement>) -> Response {
    send_announcement(&h, None, &a)
}
async fn announce_room(State(h): State<Shared>, Path(room): Path<u32>, Json(a): Json<Announcement>) -> Response {
    if h.room(room).is_none() {
        return message(StatusCode::NOT_FOUND, "No such room");
    }
    send_announcement(&h, Some(room), &a)
}
fn send_announcement(h: &Hub, room: Option<u32>, a: &Announcement) -> Response {
    let text = defly::proto::clean(&a.text, 120);
    if text.is_empty() {
        return failed("The message is empty");
    }
    h.announce(room, &text, a.banner);
    message(StatusCode::OK, "Message sent")
}

/// Every setting with its description, and what each mode uses.
async fn get_settings(State(h): State<Shared>) -> Json<Value> {
    let mut modes: Vec<Value> = Mode::ALL.iter()
        .map(|m| json!({"id": m.id(), "defaults": Settings::defaults(*m).values(), "changes": h.changes(*m)})).collect();
    modes.push(json!({"id": EVERYWHERE, "defaults": Common::default().values(), "changes": h.common().changes()}));
    let fields: Vec<&Field> = COMMON.iter().chain(FIELDS).collect();
    Json(json!({"fields": fields, "modes": modes, "xp": defly::consts::XP_THRESHOLDS.to_vec()}))
}

#[derive(Deserialize)]
struct NewSettings {
    /// Replaces all earlier changes; what is left out goes back to its default.
    changes: Values,
    /// Close the running rooms so that everybody gets the new settings now.
    #[serde(default)]
    restart: bool,
}
async fn set_settings(State(h): State<Shared>, Path(mode): Path<i32>, Json(n): Json<NewSettings>) -> Response {
    if mode == EVERYWHERE {
        return match h.configure_all(&n.changes, n.restart) {
            Ok(()) if n.restart => message(StatusCode::OK, "Saved. Running rooms close in 10 seconds."),
            Ok(()) => message(StatusCode::OK, "Saved. Smoothing and chat change now, the rest with the next game."),
            Err(e) => failed(e),
        };
    }
    let Some(mode) = Mode::from_id(mode) else { return message(StatusCode::NOT_FOUND, "No such mode") };
    match h.configure(mode, &n.changes, n.restart) {
        Ok(()) if n.restart => message(StatusCode::OK, "Saved. Running rooms close in 10 seconds."),
        Ok(()) => message(StatusCode::OK, "Saved. Used from the next game on."),
        Err(e) => failed(e),
    }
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

/// What the map picker shows.
async fn map_infos(State(h): State<Shared>) -> Response {
    match tokio::task::spawn_blocking(move || h.map_infos()).await {
        Ok(m) => Json(json!({"maps": m})).into_response(),
        Err(e) => failed(e),
    }
}
/// The picture of a map (`preview`) or its text (`file`).
async fn map_part(State(h): State<Shared>, Path((id, what)): Path<(String, String)>) -> Response {
    // Generated maps change while somebody works on them.
    let fixed = defly::library::infos().iter().any(|i| i.id == id && !i.generated);
    if what == "file" {
        let own = || store(&h).get(id.parse().ok()?).ok()?.map(|m| m.data);
        let text = defly::library::text(&id).map(String::from).or_else(own);
        return text.map_or_else(|| message(StatusCode::NOT_FOUND, "No such map"), |t| t.into_response());
    }
    let svg = tokio::task::spawn_blocking(move || h.map(&id).map(|m| m.svg())).await.ok().flatten();
    let Some(svg) = svg.filter(|_| what == "preview") else { return message(StatusCode::NOT_FOUND, "No such map") };
    let keep = if fixed { "private, max-age=86400" } else { "no-cache" };
    ([(header::CONTENT_TYPE, "image/svg+xml"), (header::CACHE_CONTROL, keep)], svg).into_response()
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
    let done = store(&h).add(&b.name, &b.data);
    match done {
        Ok(id) => {
            if let Err(e) = h.apply_tag(id) {
                return failed(format!("The map is stored, but not in use. {e}"));
            }
            Json(json!({"message": "Map created successfully", "id": id})).into_response()
        }
        Err(e) => failed(e),
    }
}
async fn update_map(State(h): State<Shared>, Json(b): Json<MapBody>) -> Response {
    let id = b.id.as_i64().or_else(|| b.id.as_str()?.parse().ok());
    let Some(id) = id else { return failed("No id provided") };
    if let Err(e) = Map::parse(&b.name, &b.data) {
        return failed(e);
    }
    let done = store(&h).update(id, &b.name, &b.data);
    match done {
        Ok(true) => {
            if let Err(e) = h.apply_tag(id) {
                return failed(e);
            }
            Mode::ALL.iter().for_each(|m| h.refresh(*m));
            Json(json!({"message": "Map updated successfully", "id": id})).into_response()
        }
        Ok(false) => message(StatusCode::NOT_FOUND, "No such map"),
        Err(e) => failed(e),
    }
}
async fn delete_map(State(h): State<Shared>, Path(id): Path<i64>) -> Response {
    let done = store(&h).delete(id);
    match done {
        Ok(true) => {
            h.forget_map(id);
            Json(json!({"message": "Map deleted successfully", "id": id})).into_response()
        }
        Ok(false) => message(StatusCode::NOT_FOUND, "No such map"),
        Err(e) => failed(e),
    }
}

async fn get_presets(State(h): State<Shared>) -> Response {
    match store(&h).presets() {
        Ok(p) => Json(json!({"presets": p})).into_response(),
        Err(e) => failed(e),
    }
}
async fn save_preset(State(h): State<Shared>, Json(p): Json<Preset>) -> Response {
    match h.save_preset(p) {
        Ok(()) => message(StatusCode::OK, "Config saved"),
        Err(e) => failed(e),
    }
}
async fn delete_preset(State(h): State<Shared>, Path(name): Path<String>) -> Response {
    match store(&h).delete_preset(&name) {
        Ok(true) => message(StatusCode::OK, "Config deleted"),
        Ok(false) => message(StatusCode::NOT_FOUND, "No such config"),
        Err(e) => failed(e),
    }
}

async fn list_tournaments(State(h): State<Shared>) -> Response {
    let mut all = h.tournaments.lock().unwrap_or_else(|e| e.into_inner()).clone();
    all.iter_mut().for_each(|t| t.players.clear()); // These have their own page.
    let all: Vec<Value> = all.iter().map(|t| {
        let mut v = json!(t);
        v["room"] = json!(h.tournament_room(&t.code).map(|r| r.id));
        v
    }).collect();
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

async fn run_tournament(State(h): State<Shared>, Path((code, what)): Path<(String, String)>) -> Response {
    let (done, text) = match what.as_str() {
        "start" => (h.start_now(&code), "The tournament has started"),
        "end" => (h.end_now(&code), "The tournament is over. The room stays open for you to look around"),
        "close" => (h.close_room(&code), "Room closed"),
        _ => return message(StatusCode::NOT_FOUND, "No such action"),
    };
    match done {
        Ok(()) => message(StatusCode::OK, text),
        Err(e) => failed(e),
    }
}

// ---- public pages ----

/// `/results/<code>` shows a tournament, with `.json` and `.csv` for its data.
/// Before it is over, only admins get the data.
async fn results(State(h): State<Shared>, Path(file): Path<String>, headers: HeaderMap) -> Response {
    let Some((code, kind)) = file.split_once('.') else {
        return admin_file(Path("results.html".into())).await;
    };
    let t = h.results(code).await.filter(|t| t.status == Status::Finished || check_admin(&headers).is_ok());
    let Some(mut t) = t else { return message(StatusCode::NOT_FOUND, "There are no results yet") };
    match kind {
        "csv" => ([(header::CONTENT_TYPE, "text/csv; charset=utf-8"), (header::CACHE_CONTROL, "no-store")], defly::stats::csv(&t.players)).into_response(),
        "json" => {
            t.organizer_code.clear();
            t.players.clear();
            ([(header::CACHE_CONTROL, "no-store")], Json(t)).into_response()
        }
        _ => StatusCode::NOT_FOUND.into_response(),
    }
}

async fn health() -> Json<Value> {
    Json(json!({"status": "ok", "message": "Defly server running"}))
}

/// `/servers/<mode>.json`: the address of this mode, and of the next tournament (`TR`).
/// `?t=<code>` asks for a certain tournament instead.
async fn server_list(State(h): State<Shared>, Path(file): Path<String>, Query(q): Query<HashMap<String, String>>, headers: HeaderMap) -> Response {
    let Some(mode) = file.strip_suffix(".json").and_then(|m| m.parse().ok()).filter(|m| Mode::from_id(*m).is_some()) else {
        return StatusCode::NOT_FOUND.into_response();
    };
    let host = env("PUBLIC_SERVER_URL")
        .or_else(|| env("RAILWAY_PUBLIC_DOMAIN"))
        .or_else(|| headers.get(header::HOST)?.to_str().ok().map(str::to_owned))
        .unwrap_or_else(|| "localhost:8000".into());
    let host = host.trim_end_matches('/');
    let mut list = json!({"LOCAL": {"uri": format!("{host}/{mode}")}});
    // The client splits this file at '=' signs.
    let escape = |v: &serde_json::Value| v.to_string().replace('=', "\\u003d");
    let body = match h.event(q.get("t").map(String::as_str)) {
        Some(e) => {
            if let Some(code) = e["code"].as_str() {
                list["TR"] = json!({"uri": format!("{host}/{}?t={code}", e["mode"])});
            }
            format!("{}=event={}", escape(&list), escape(&e))
        }
        None => escape(&list),
    };
    ([(header::CONTENT_TYPE, "application/json"), (header::CACHE_CONTROL, "no-store")], body).into_response()
}

async fn root(state: State<Shared>, req: Request<Body>) -> Response {
    entry(state, Some(Mode::Ffa), req).await
}
async fn play(state: State<Shared>, Path(mode): Path<String>, req: Request<Body>) -> Response {
    let mode = mode.parse().ok().and_then(Mode::from_id);
    entry(state, mode, req).await
}

/// Built files, skins and images have a hash in their address and never change. Pages and lists must
/// be checked every time: an old page asks for scripts that a deploy removed.
async fn cache_rules(req: Request<Body>, next: middleware::Next) -> Response {
    let path = req.uri().path();
    let rule = if path.starts_with("/assets/") {
        "public, max-age=31536000, immutable"
    } else {
        "no-cache"
    };
    let mut res = next.run(req).await;
    if res.status().is_success() || res.status() == StatusCode::NOT_MODIFIED {
        res.headers_mut().entry(header::CACHE_CONTROL).or_insert(header::HeaderValue::from_static(rule));
    }
    res
}

/// Browsers may still run a cached client that adds the mode to the address itself.
async fn play_cached(state: State<Shared>, Path((_, mode)): Path<(String, String)>, req: Request<Body>) -> Response {
    play(state, Path(mode), req).await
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
    // Set by Railway's proxy. Without it everybody would seem to share one address.
    let from: Option<IpAddr> = parts.headers.get("x-real-ip").and_then(|v| v.to_str().ok()).and_then(|v| v.trim().parse().ok());
    let query = Query::<HashMap<String, String>>::try_from_uri(&parts.uri).map(|q| q.0).unwrap_or_default();
    match WebSocketUpgrade::from_request_parts(&mut parts, &()).await {
        Ok(ws) => ws
            .max_message_size(MAX_MESSAGE)
            .on_upgrade(move |s| session(hub, mode, query.get("t").cloned(), from, s)),
        Err(e) => e.into_response(),
    }
}

/// One client connection. Pings are answered here; the first other packet makes
/// the player join a room.
async fn session(hub: Shared, mode: Mode, code: Option<String>, from: Option<IpAddr>, ws: WebSocket) {
    let (mut sink, mut stream) = ws.split();
    let (tx, mut rx) = mpsc::channel::<Bytes>(QUEUE);
    let writer = tokio::spawn(async move {
        let mut batch = Vec::with_capacity(64);
        let mut goodbye = false;
        while rx.recv_many(&mut batch, 64).await > 0 {
            for b in batch.drain(..) {
                goodbye = b.starts_with(&[41, 0xff, 0xff, 0xff, 0xfe]);
                if sink.feed(Message::Binary(b)).await.is_err() {
                    return;
                }
            }
            if sink.flush().await.is_err() {
                return;
            }
        }
        // The client covers its alerts with "connection lost" on closing, so a
        // last alert (packet 41 from -2) gets time to be read.
        if goodbye {
            tokio::time::sleep(Duration::from_secs(3)).await;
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
                if hub.banned(from) {
                    if let Some(tx) = &out {
                        let _ = tx.try_send(defly::room::World::banner("You are banned from this server for now."));
                    }
                    break;
                }
                let room = match hub.place(mode, code.as_deref()) {
                    Ok(r) => r,
                    Err(why) => {
                        if let Some(tx) = &out {
                            let _ = tx.try_send(defly::room::World::banner(&why));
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
                hub.arrived(room.id, id, from);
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
        hub.left(room.id, id);
        let _ = room.tx.send(Cmd::Leave { id });
    }
    drop(out);
    // Let a goodbye message out, but never wait for a dead peer.
    let mut writer = writer;
    if tokio::time::timeout(Duration::from_secs(5), &mut writer).await.is_err() {
        writer.abort();
    }
}
