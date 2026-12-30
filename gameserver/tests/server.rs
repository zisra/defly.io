//! End-to-end checks over real WebSockets, reading packets the way the client does.
use futures_util::{SinkExt, StreamExt};
use std::process::{Child, Command, Stdio};
use std::time::{Duration, Instant};
use tokio_tungstenite::{connect_async, tungstenite::Message, MaybeTlsStream, WebSocketStream};

struct Server(Child, u16);
impl Drop for Server {
    fn drop(&mut self) {
        let _ = self.0.kill();
        let _ = self.0.wait();
    }
}

async fn start(port: u16) -> Server {
    start_with(port, serde_json::json!({"BOTS": 0})).await
}
/// Starts a server with these settings for FFA.
async fn start_with(port: u16, ffa: serde_json::Value) -> Server {
    let dir = std::env::temp_dir().join(format!("defly-test-{port}"));
    let _ = std::fs::remove_dir_all(&dir);
    std::fs::create_dir_all(&dir).unwrap();
    // No bots, unless a test wants them.
    let store = defly::maps::Store::open(dir.join("test.db").to_str().unwrap()).unwrap();
    store.save_settings(0, ffa.as_object().unwrap()).unwrap();
    drop(store);
    let c = Command::new(env!("CARGO_BIN_EXE_defly-server"))
        .current_dir(&dir)
        .env("PORT", port.to_string())
        .env("DATABASE", dir.join("test.db"))
        .env("ADMIN_PASS", "test-only")
        .stdout(Stdio::null())
        .spawn()
        .unwrap();
    let s = Server(c, port);
    for _ in 0..100 {
        if tokio::net::TcpStream::connect(("127.0.0.1", port)).await.is_ok() {
            return s;
        }
        tokio::time::sleep(Duration::from_millis(50)).await;
    }
    panic!("server did not start");
}

struct Bot {
    ws: WebSocketStream<MaybeTlsStream<tokio::net::TcpStream>>,
    seen: Vec<Vec<u8>>,
    /// The last input and when it was sent. Like the client, `wait` and `rest` repeat it
    /// every 0.5 s, because the server stops players it no longer hears from.
    held: Option<(Vec<u8>, Instant)>,
}
fn i32_at(b: &[u8], i: usize) -> i32 {
    i32::from_be_bytes(b[i..i + 4].try_into().unwrap())
}
fn f32_at(b: &[u8], i: usize) -> f32 {
    f32::from_be_bytes(b[i..i + 4].try_into().unwrap())
}
fn text(s: &str) -> Vec<u8> {
    let u: Vec<u16> = s.encode_utf16().collect();
    let mut v = vec![u.len() as u8];
    u.iter().for_each(|c| v.extend(c.to_be_bytes()));
    v
}

impl Bot {
    async fn join(port: u16, path: &str, name: &str) -> Bot {
        let (ws, _) = connect_async(format!("ws://127.0.0.1:{port}/{path}")).await.unwrap();
        let mut b = Bot { ws, seen: vec![], held: None };
        let mut m = vec![1u8];
        m.extend(text(name));
        m.extend(text("local-session"));
        m.extend(1i32.to_be_bytes());
        m.extend(0i32.to_be_bytes());
        m.push(5);
        b.send(m).await;
        b
    }
    async fn send(&mut self, m: Vec<u8>) {
        self.ws.send(Message::Binary(m.into())).await.unwrap();
    }
    async fn input(&mut self, flags: u8, mv: f32, aim: f32, dist: f32) {
        let mut m = vec![2, flags];
        m.extend(mv.to_be_bytes());
        m.extend(aim.to_be_bytes());
        m.extend(0i16.to_be_bytes());
        m.extend(dist.to_be_bytes());
        self.held = Some((m.clone(), Instant::now()));
        self.send(m).await;
    }
    async fn repeat(&mut self) {
        if let Some((m, at)) = self.held.clone().filter(|h| h.1.elapsed() >= Duration::from_millis(500)) {
            self.held = Some((m.clone(), at + Duration::from_millis(500)));
            self.send(m).await;
        }
    }
    async fn rest(&mut self, ms: u64) {
        let end = Instant::now() + Duration::from_millis(ms);
        while Instant::now() < end {
            self.repeat().await;
            tokio::time::sleep((end - Instant::now()).min(Duration::from_millis(50))).await;
        }
    }
    /// Waits for a packet with this opcode that satisfies `f`.
    async fn wait(&mut self, op: u8, f: impl Fn(&[u8]) -> bool) -> Vec<u8> {
        let end = Instant::now() + Duration::from_secs(20);
        loop {
            self.repeat().await;
            let left = end.saturating_duration_since(Instant::now());
            let m = tokio::time::timeout(left, self.ws.next()).await
                .unwrap_or_else(|_| panic!("no packet {op}; saw {:?}", self.ops())).unwrap().unwrap();
            if let Message::Binary(b) = m {
                self.seen.push(b.to_vec());
                if b[0] == op && f(&b) {
                    return b.to_vec();
                }
            }
        }
    }
    async fn get(&mut self, op: u8) -> Vec<u8> {
        self.wait(op, |_| true).await
    }
    fn ops(&self) -> Vec<u8> {
        self.seen.iter().map(|b| b[0]).filter(|o| *o != 4).collect()
    }
}

#[tokio::test]
async fn ffa_join_build_and_capture() {
    let s = start(18101).await;
    let mut a = Bot::join(s.1, "0", "anna").await;
    let init = a.get(2).await;
    // The live server's values for the same fields.
    let live = [1.0, 0.6, 0.3, f32::from_bits(0x3f2d_226f), 0.6, 7.0, 96.0, 48.0, 2.0, 30.0, 70.0, 40.0];
    for (i, v) in live.iter().enumerate() {
        assert_eq!(f32_at(&init, 17 + i * 4), *v, "init field {i}");
    }
    assert_eq!((f32_at(&init, 9), f32_at(&init, 13), i32_at(&init, 5)), (800.0, 800.0, 0));
    assert_eq!(&init[83..97], &[8, 8, 8, 8, 8, 6, 8, 6, 0, 1, 2, 3, 4, 5]);
    // Fly a triangle and drop a tower at every corner, then close it.
    for dir in [0.0f32, 2.094, 4.189] {
        a.send(vec![16]).await;
        a.wait(12, |b| i32_at(b, 1) != 0).await;
        a.input(2, dir, dir, 0.0).await;
        a.rest(1300).await;
        a.input(0, dir, dir, 0.0).await;
        tokio::time::sleep(Duration::from_millis(300)).await;
    }
    let z = a.wait(51, |_| true).await;
    // No old areas, one new one with three walls and roughly 9.4² · √3/4.
    assert_eq!(z[1..5], [0, 0, 0, 1]);
    let area = f32_at(&z, 13);
    assert!((25.0..60.0).contains(&area), "area {area}");
    assert_eq!(i16::from_be_bytes([z[17], z[18]]), 3);
    let lb = a.wait(11, |b| i32_at(b, 5) > 0).await;
    assert_eq!(i32_at(&lb, 5), (area / 4.0) as i32);
    let level = a.seen.iter().rfind(|b| b[0] == 21).unwrap();
    assert_eq!(level[1], 0);
    assert!((f32_at(level, 2) - area / 4.0 / 22.0).abs() < 1e-3, "one XP for four square units");
}

/// Changelog of 2019-09-06. The client connects again when it gets packet 1.
#[tokio::test]
async fn a_new_map_opens_when_there_is_no_room_to_spawn() {
    let s = start_with(18131, serde_json::json!({"BOTS": 0, "MAP_SIZE": 30, "MIN_SPAWN_DISTANCE_TO_PLAYER": 200})).await;
    let mut a = Bot::join(s.1, "0", "anna").await;
    a.get(2).await;
    let mut b = Bot::join(s.1, "0", "ben").await;
    b.get(1).await;
    drop(b);
    tokio::time::sleep(Duration::from_millis(250)).await;
    let mut b = Bot::join(s.1, "0", "ben").await;
    b.get(2).await;
    a.input(0, 0.0, 0.0, 0.0).await;
    a.get(3).await; // The first room goes on.
}

/// Phones have no cursor, so the client sends NaN as its distance.
#[tokio::test]
async fn phone_without_cursor_can_play() {
    let s = start(18107).await;
    let mut a = Bot::join(s.1, "0", "phone").await;
    a.get(2).await;
    for dir in [0.0f32, 2.094, 4.189] {
        a.send(vec![16]).await;
        a.wait(12, |b| i32_at(b, 1) != 0).await;
        a.input(2, dir, dir, f32::NAN).await;
        a.get(3).await; // Every input is answered; the client measures its ping with it.
        a.rest(1300).await;
        a.input(0, dir, dir, f32::NAN).await;
        a.get(3).await;
        tokio::time::sleep(Duration::from_millis(300)).await;
    }
    // Flying back over the first tower closed the area, without a click.
    let z = match a.seen.iter().find(|b| b[0] == 51) {
        Some(z) => z.clone(),
        None => a.get(51).await,
    };
    assert_eq!(z[1..5], [0, 0, 0, 1]);
}

#[tokio::test]
async fn team_choice_and_order() {
    let s = start(18102).await;
    let mut a = Bot::join(s.1, "1", "anna").await;
    let teams = a.get(35).await;
    assert_eq!((teams[1], teams[2], i32_at(&teams, 3)), (6, 8, 2));
    a.send([vec![8], 3i32.to_be_bytes().to_vec()].concat()).await;
    a.get(38).await;
    assert_eq!(i32_at(a.seen.iter().find(|b| b[0] == 2).unwrap(), 73), 3);
    let level = a.seen.iter().find(|b| b[0] == 21).unwrap();
    assert_eq!((level[1], level[6]), (16, 16));
    // Same order as the live server.
    let want = [2u8, 36, 21, 29, 12, 11, 38];
    let ops = a.ops();
    let at: Vec<usize> = want.iter().map(|o| ops.iter().position(|x| x == o).unwrap_or_else(|| panic!("no {o} in {ops:?}"))).collect();
    assert!(at.windows(2).all(|w| w[0] < w[1]), "order {ops:?}");
}

#[tokio::test]
async fn duel_from_challenge_to_result() {
    let s = start(18103).await;
    let mut a = Bot::join(s.1, "4", "anna").await;
    let ia = i32_at(&a.get(2).await, 1);
    a.get(60).await;
    let mut b = Bot::join(s.1, "4", "ben").await;
    let ib = i32_at(&b.get(2).await, 1);
    b.get(60).await;
    b.send([vec![14], ia.to_be_bytes().to_vec()].concat()).await;
    let c = a.wait(62, |_| true).await;
    assert_eq!((i32_at(&c, 1), i32_at(&c, 9)), (ib, ib));
    a.send([vec![15], ib.to_be_bytes().to_vec(), vec![1]].concat()).await;
    assert_eq!(b.get(63).await[5], 1);
    let init = b.get(2).await;
    assert_eq!((i32_at(&init, 5), f32_at(&init, 9), f32_at(&init, 13)), (0, 1640.0, 820.0));
    assert_eq!(init[83..90], [8, 8, 8, 8, 8, 0, 0]);
    // 5 s countdown; then b, on the left, flies right while a shoots left at b.
    tokio::time::sleep(Duration::from_millis(5200)).await;
    a.input(1, 0.0, std::f32::consts::PI, 5.0).await;
    let end = Instant::now() + Duration::from_secs(12);
    b.input(2, 0.0, 0.0, 5.0).await;
    let d = b.wait(10, |d| i32_at(d, 1) == ib).await;
    assert!(Instant::now() < end);
    assert_eq!((d[5], i32_at(&d, 6)), (1, ia), "killed by anna's bullet");
    // The winner is taken out with the special cause 4, before the result.
    assert_eq!(a.wait(10, |d| i32_at(d, 1) == ia).await[5], 4);
    let r = b.get(40).await;
    assert_eq!((i32_at(&r, 1), i32_at(&r, 5), r[9]), (ia, ib, 0));
    let r = a.get(40).await;
    assert_eq!(i32_at(&r, 1), ia);
}

#[tokio::test]
async fn defuse_buy_and_eliminate() {
    let s = start(18104).await;
    let mut a = Bot::join(s.1, "2", "blue").await;
    a.get(35).await;
    a.send([vec![8], 2i32.to_be_bytes().to_vec()].concat()).await;
    a.get(46).await;
    let mut b = Bot::join(s.1, "2", "red").await;
    b.get(35).await;
    b.send([vec![8], 3i32.to_be_bytes().to_vec()].concat()).await;
    let r = a.wait(44, |r| r[1] == 1).await;
    assert!((9.0..=10.0).contains(&f32_at(&r, 2)));
    a.send(vec![11, 2, 0]).await;
    let m = a.wait(46, |m| m[13] == 2).await;
    assert_eq!((f32_at(&m, 1), f32_at(&m, 5)), (0.0, 1000.0));
    let l = a.seen.iter().rfind(|b| b[0] == 21).unwrap();
    assert_eq!(l[7..14], [8, 2, 0, 244, 0, 0, 0]);
    let r = a.wait(44, |r| r[1] == 2).await;
    assert_eq!(f32_at(&r, 2), 180.0);
    drop(b);
    let r = a.wait(44, |r| r[1] == 3).await;
    assert_eq!((r[6], r[7]), (2, 1), "blue wins because red is gone");
}

async fn http(port: u16, req: &str) -> String {
    use tokio::io::{AsyncReadExt, AsyncWriteExt};
    let mut s = tokio::net::TcpStream::connect(("127.0.0.1", port)).await.unwrap();
    s.write_all(req.as_bytes()).await.unwrap();
    let mut out = String::new();
    s.read_to_string(&mut out).await.unwrap();
    out
}

#[tokio::test]
async fn admin_needs_the_password_and_tournaments_run() {
    let s = start(18105).await;
    let p = s.1;
    for r in ["GET /api/getMaps", "POST /api/createMap", "DELETE /api/deleteMap/1", "GET /api/tournaments", "POST /login"] {
        let out = http(p, &format!("{r} HTTP/1.1\r\nHost: x\r\nConnection: close\r\n\r\n")).await;
        assert!(out.starts_with("HTTP/1.1 401"), "{r}: {out}");
    }
    let auth = "Authorization: Basic YWRtaW46dGVzdC1vbmx5";
    let body = r#"{"name":"Cup a=b","starts_at":0,"minutes":1,"settings":{"RESPAWN_XP":2806}}"#;
    let out = http(p, &format!("POST /api/tournaments HTTP/1.1\r\nHost: x\r\n{auth}\r\nContent-Type: application/json\r\nContent-Length: {}\r\nConnection: close\r\n\r\n{body}", body.len())).await;
    assert!(out.starts_with("HTTP/1.1 201"), "{out}");
    let code = out.split("\"code\":\"").nth(1).unwrap()[..8].to_string();
    let list = http(p, "GET /servers/0.json HTTP/1.1\r\nHost: x\r\nConnection: close\r\n\r\n").await;
    let body = list.split("\r\n\r\n").nth(1).unwrap();
    assert_eq!(body.matches('=').count(), 2, "the client splits at '=': {body}");
    let servers = format!(r#"{{"LOCAL":{{"uri":"x/0"}},"TR":{{"uri":"x/0?t\u003d{code}"}}}}"#);
    assert_eq!(body.split('=').next().unwrap(), servers);
    tokio::time::sleep(Duration::from_millis(1500)).await;
    let mut a = Bot::join(p, &format!("0?t={code}"), "anna").await;
    a.get(2).await;
    let l = a.get(21).await;
    assert_eq!(l[1], 16);
    // An older client from the browser's cache repeats the mode.
    Bot::join(p, "0/0", "cached").await.get(2).await;
    // Experimental FFA does not exist here.
    assert!(connect_async(format!("ws://127.0.0.1:{p}/3")).await.is_err());
}

async fn call(port: u16, method: &str, path: &str, extra: &str, body: &str) -> String {
    let len = body.len();
    http(port, &format!("{method} {path} HTTP/1.1\r\nHost: x\r\n{extra}\r\nContent-Type: application/json\r\nContent-Length: {len}\r\nConnection: close\r\n\r\n{body}")).await
}

#[tokio::test]
async fn admin_session_moderation_and_bots() {
    let s = start(18106).await;
    let p = s.1;
    let basic = "Authorization: Basic YWRtaW46dGVzdC1vbmx5";
    let out = call(p, "POST", "/login", basic, "").await;
    let set = out.lines().find(|l| l.to_lowercase().starts_with("set-cookie:")).expect("a cookie").to_string();
    assert!(set.contains("HttpOnly") && set.contains("SameSite=Strict"), "{set}");
    let cookie = format!("Cookie: {}", set.split(": ").nth(1).unwrap().split(';').next().unwrap());
    assert!(call(p, "GET", "/api/session", &cookie, "").await.starts_with("HTTP/1.1 200"));
    assert!(call(p, "GET", "/api/session", "Cookie: admin=wrong", "").await.starts_with("HTTP/1.1 401"));

    let mut a = Bot::join(p, "0", "anna").await;
    let id = i32_at(&a.get(2).await, 1);
    assert!(call(p, "POST", "/api/admin/announce", &cookie, r#"{"text":"hello all"}"#).await.starts_with("HTTP/1.1 200"));
    let line = a.wait(41, |l| i32_at(l, 1) == -1).await;
    assert_eq!(line[5], 16, "Admin: hello all");

    // Bots fill the room, and people can tell who is one.
    // Settings for all games reach running ones.
    let set = call(p, "PUT", "/api/admin/settings/-1", &cookie, r#"{"changes":{"POSITION_INTERVAL":1}}"#).await;
    assert!(set.starts_with("HTTP/1.1 200"), "{set}");
    let first = i32_at(&a.wait(4, |_| true).await, 1);
    a.wait(4, |m| i32_at(m, 1) > first).await;
    let turn = i32_at(&a.wait(4, |_| true).await, 1);
    assert_eq!(i32_at(&a.wait(4, |_| true).await, 1), turn + 1);
    // Rules reach every mode.
    let set = call(p, "PUT", "/api/admin/settings/-1", &cookie, r#"{"changes":{"POSITION_INTERVAL":1,"PLAYER_SPEED":9}}"#).await;
    assert!(set.starts_with("HTTP/1.1 200"), "{set}");
    let init = Bot::join(p, "4", "carl").await.get(2).await;
    assert_eq!(f32::from_be_bytes(init[37..41].try_into().unwrap()), 9.0);
    let bad = call(p, "PUT", "/api/admin/settings/-1", &cookie, r#"{"changes":{"BOTS":9}}"#).await;
    assert!(bad.starts_with("HTTP/1.1 400"), "{bad}");
    let bad = call(p, "PUT", "/api/admin/settings/0", &cookie, r#"{"changes":{"POSITION_INTERVAL":1}}"#).await;
    assert!(bad.starts_with("HTTP/1.1 400") && bad.contains("same in all games"), "{bad}");

    let set = call(p, "PUT", "/api/admin/settings/0", &cookie, r#"{"changes":{"BOTS":3,"PLAYER_COUNT":7}}"#).await;
    assert!(set.starts_with("HTTP/1.1 200"), "{set}");
    let bad = call(p, "PUT", "/api/admin/settings/0", &cookie, r#"{"changes":{"BOTS":300}}"#).await;
    assert!(bad.starts_with("HTTP/1.1 400") && bad.contains("from 0 to 100"), "{bad}");
    a.wait(29, |m| i32_at(m, 1) != id).await;
    a.wait(29, |m| i32_at(m, 1) != id).await;
    let rooms = call(p, "GET", "/api/admin/rooms", &cookie, "").await;
    assert_eq!(rooms.matches("\"bot\":true").count(), 2, "{rooms}");
    assert!(rooms.contains("\"name\":\"Bot Rotor\"") && rooms.contains("\"players\":1,"), "{rooms}");

    assert!(call(p, "DELETE", &format!("/api/admin/rooms/1/players/{id}"), &cookie, "").await.starts_with("HTTP/1.1 200"));
    let end = tokio::time::timeout(Duration::from_secs(5), async { while let Some(Ok(m)) = a.ws.next().await { if m.is_close() { break; } } }).await;
    assert!(end.is_ok(), "a kicked player is disconnected");

    call(p, "POST", "/logout", &cookie, "").await;
    assert!(call(p, "GET", "/api/session", &cookie, "").await.starts_with("HTTP/1.1 401"));
    // Guessing passwords gets blocked.
    for _ in 0..10 {
        call(p, "POST", "/login", "Authorization: Basic YTpi", "").await;
    }
    assert!(call(p, "POST", "/login", basic, "").await.starts_with("HTTP/1.1 429"));
}

/// Sends JSON with the test login and returns the whole answer.
async fn ask(port: u16, line: &str, body: &str) -> String {
    http(port, &format!("{line} HTTP/1.1\r\nHost: x\r\nAuthorization: Basic YWRtaW46dGVzdC1vbmx5\r\nContent-Type: application/json\r\nContent-Length: {}\r\nConnection: close\r\n\r\n{body}", body.len())).await
}

#[tokio::test]
async fn movement_and_position_rates_change_in_a_running_room() {
    let s = start(18116).await;
    let mut a = Bot::join(s.1, "0", "anna").await;
    let init = a.get(2).await;
    let dir = if f32_at(&init, 65) < 400.0 { 0.0 } else { std::f32::consts::PI };
    let set = ask(s.1, "PUT /api/admin/settings/-1",
        r#"{"changes":{"MOVEMENT_HZ":240,"POSITION_INTERVAL":1}}"#).await;
    assert!(set.starts_with("HTTP/1.1 200"), "{set}");
    a.input(2, dir, dir, 0.0).await;
    let first = a.wait(4, |b| f32_at(b, 19) != 0.0).await;
    let next = a.get(4).await;
    assert_eq!(i32_at(&next, 1), i32_at(&first, 1) + 1);
    // Four increments of 96/240 units/s between successive 60 Hz packets.
    let v = f32_at(&first, 19).abs();
    let dx = (f32_at(&next, 11) - f32_at(&first, 11)).abs();
    let expected: f32 = (1..=4).map(|i| (v + i as f32 * 0.4) / 240.0).sum();
    assert!((dx - expected).abs() < 0.0001, "{dx} vs {expected}");
}

#[tokio::test]
async fn maps_are_listed_chosen_and_forgotten() {
    let s = start(18111).await;
    let p = s.1;
    for r in ["/api/admin/maps", "/api/admin/maps/arena/preview", "/api/admin/maps/arena/file"] {
        let out = http(p, &format!("GET {r} HTTP/1.1\r\nHost: x\r\nConnection: close\r\n\r\n")).await;
        assert!(out.starts_with("HTTP/1.1 401"), "{r}: {out}");
    }
    let list = ask(p, "GET /api/admin/maps", "").await;
    assert_eq!(list.matches("\"library\":true").count(), defly::library::infos().len());
    let svg = ask(p, "GET /api/admin/maps/defuse-camerons%20map/preview", "").await;
    assert!(!svg.starts_with("HTTP/1.1 500"), "{svg}");
    let svg = ask(p, "GET /api/admin/maps/map-defuse-castle/preview", "").await;
    assert!(svg.contains("image/svg+xml") && svg.contains("<svg"), "{}", &svg[..300]);
    assert!(ask(p, "GET /api/admin/maps/nothing/preview", "").await.starts_with("HTTP/1.1 404"));
    assert!(ask(p, "GET /api/admin/maps/..%2F..%2FCargo.toml/file", "").await.starts_with("HTTP/1.1 404"));

    // Maps must exist and have what the mode needs.
    for (mode, id) in [(0, "nothing"), (0, "map-defuse-castle"), (2, "dragon"), (4, "dragon")] {
        let out = ask(p, &format!("PUT /api/admin/settings/{mode}"), &format!(r#"{{"changes":{{"MAP_FILE":["{id}"]}}}}"#)).await;
        assert!(out.starts_with("HTTP/1.1 400"), "{mode} {id}: {out}");
    }
    let out = ask(p, "PUT /api/admin/settings/0", r#"{"changes":{"MAP_FILE":["dragon","arena"],"BOTS":0}}"#).await;
    assert!(out.starts_with("HTTP/1.1 200"), "{out}");

    // The map editor names the mode in front of the name.
    let out = ask(p, "POST /api/createMap", r#"{"name":"[ffa] Mine","data":"MAP_WIDTH 90\nMAP_HEIGHT 70\nd 1 10 10"}"#).await;
    assert!(out.starts_with("HTTP/1.1 20"), "{out}");
    let list = ask(p, "GET /api/admin/maps", "").await;
    assert!(list.contains("\"title\":\"Mine\""), "the tag is gone");
    let id = list.split("\"library\":false").next().unwrap().rsplit("\"id\":\"").next().unwrap().split('"').next().unwrap().to_string();
    let ffa = |all: &str| all.contains(&format!(r#""MAP_FILE":["dragon","arena","{id}"]"#));
    assert!(ffa(&ask(p, "GET /api/admin/settings", "").await), "added to the maps of FFA");
    assert!(ask(p, &format!("DELETE /api/deleteMap/{id}"), "").await.starts_with("HTTP/1.1 200"));
    let all = ask(p, "GET /api/admin/settings", "").await;
    assert!(!ffa(&all) && all.contains(r#""MAP_FILE":["dragon","arena"]"#));

    let mut a = Bot::join(p, "0", "anna").await;
    a.get(2).await;
}

#[tokio::test]
async fn admin_can_watch_a_room() {
    let s = start(18112).await;
    let p = s.1;
    let mut a = Bot::join(p, "0", "<anna>").await;
    a.get(2).await;
    let rooms = ask(p, "GET /api/admin/rooms", "").await;
    let id = rooms.split("\"id\":").find_map(|x| x.split([',', '}']).next().filter(|n| ask_room(&rooms, n))).expect("a room").to_string();
    let out = http(p, &format!("GET /api/admin/rooms/{id}/map HTTP/1.1\r\nHost: x\r\nConnection: close\r\n\r\n")).await;
    assert!(out.starts_with("HTTP/1.1 401"), "{out}");
    let out = ask(p, &format!("GET /api/admin/rooms/{id}/map"), "").await;
    assert!(out.starts_with("HTTP/1.1 200") && out.contains("&lt;anna") && !out.contains("<anna") && out.contains("</svg>"), "{out}");
    assert!(ask(p, "GET /api/admin/rooms/9999/map", "").await.starts_with("HTTP/1.1 404"));
}
fn ask_room(rooms: &str, id: &str) -> bool {
    id.parse::<u32>().is_ok() && rooms.contains(&format!("\"info\":{{\"bots\":")) && rooms.contains(&format!("\"id\":{id},\"mean_tick_us\""))
}

#[tokio::test]
async fn tournament_configs_are_kept() {
    let s = start(18113).await;
    let p = s.1;
    let body = r#"{"name":"Friday cup","mode":1,"minutes":45,"settings":{"TEAM_COUNT":3,"PLAYERS_PER_TEAM":6}}"#;
    assert!(ask(p, "POST /api/admin/presets", body).await.starts_with("HTTP/1.1 200"));
    assert!(ask(p, "POST /api/admin/presets", &body.replace("45", "50")).await.starts_with("HTTP/1.1 200"), "replaces it");
    let all = ask(p, "GET /api/admin/presets", "").await;
    assert_eq!(all.matches("Friday cup").count(), 1);
    assert!(all.contains("\"minutes\":50") && all.contains("\"TEAM_COUNT\":3"), "{all}");
    for bad in [body.replace("Friday cup", ""), body.replace("\"mode\":1", "\"mode\":2"), body.replace(":3", ":99")] {
        assert!(ask(p, "POST /api/admin/presets", &bad).await.starts_with("HTTP/1.1 400"), "{bad}");
    }
    assert!(ask(p, "DELETE /api/admin/presets/Friday%20cup", "").await.starts_with("HTTP/1.1 200"));
    assert!(ask(p, "DELETE /api/admin/presets/Friday%20cup", "").await.starts_with("HTTP/1.1 404"));
}

#[tokio::test]
async fn banned_players_stay_out() {
    use tokio_tungstenite::tungstenite::client::IntoClientRequest;
    let s = start(18114).await;
    let p = s.1;
    let join = |ip: &'static str| async move {
        let mut r = format!("ws://127.0.0.1:{p}/0").into_client_request().unwrap();
        if !ip.is_empty() {
            r.headers_mut().insert("x-real-ip", ip.parse().unwrap());
        }
        let mut ws = connect_async(r).await.unwrap().0;
        ws.send(Message::Binary(defly::proto::hello("p", 1).into())).await.unwrap();
        loop {
            match tokio::time::timeout(Duration::from_secs(5), ws.next()).await {
                Ok(Some(Ok(Message::Binary(b)))) if b[0] == 2 => {
                    return Ok((i32::from_be_bytes([b[1], b[2], b[3], b[4]]), ws));
                }
                Ok(Some(Ok(Message::Binary(b)))) if b[0] == 41 => return Err(b.len()),
                Ok(Some(Ok(_))) => {}
                other => panic!("{other:?}"),
            }
        }
    };
    let (bad, _a) = join("203.0.113.7").await.unwrap();
    let (unknown, _b) = join("").await.unwrap();
    let rooms = ask(p, "GET /api/admin/rooms", "").await;
    let room = rooms.split("\"id\":").nth(1).unwrap().split(',').next().unwrap().to_string();
    let ban = |id: i32| ask(p, Box::leak(format!("POST /api/admin/rooms/{room}/players/{id}/ban").into_boxed_str()), r#"{"name":"p"}"#);
    assert!(ban(unknown).await.starts_with("HTTP/1.1 400"));
    assert!(ban(bad).await.starts_with("HTTP/1.1 200"));
    assert!(join("203.0.113.7").await.is_err(), "banned");
    assert!(join("203.0.113.8").await.is_ok(), "others may play");
    let list = ask(p, "GET /api/admin/bans", "").await;
    assert!(!list.contains("203.0.113"), "addresses stay on the server");
    let id = list.split("\"id\":").nth(1).unwrap().split(',').next().unwrap();
    assert!(ask(p, &format!("DELETE /api/admin/bans/{id}"), "").await.starts_with("HTTP/1.1 200"));
    assert!(join("203.0.113.7").await.is_ok(), "forgiven");
}

#[tokio::test]
async fn tournaments_start_and_end_by_hand_and_publish_results() {
    let s = start(18115).await;
    let p = s.1;
    let body = r#"{"name":"Cup","description":"Prizes = fun\nBring friends","starts_at":4000000000,"minutes":0,"reset_on_win":false}"#;
    let made = ask(p, "POST /api/tournaments", body).await;
    assert!(made.starts_with("HTTP/1.1 201"), "{made}");
    let code = made.split("\"code\":\"").nth(1).unwrap()[..8].to_string();
    let to = |line: String| -> &'static str { Box::leak(line.into_boxed_str()) };
    let public = |path: String| async move { http(p, &format!("GET {path} HTTP/1.1\r\nHost: x\r\nConnection: close\r\n\r\n")).await };
    assert!(ask(p, to(format!("POST /api/tournaments/{code}/end")), "").await.starts_with("HTTP/1.1 400"), "not running");
    assert!(connect_async(format!("ws://127.0.0.1:{p}/0?t={code}")).await.is_err() || public(format!("/results/{code}.csv")).await.contains("404"));
    assert!(ask(p, to(format!("POST /api/tournaments/{code}/start")), "").await.starts_with("HTTP/1.1 200"));
    assert!(ask(p, to(format!("POST /api/tournaments/{code}/start")), "").await.starts_with("HTTP/1.1 400"), "only once");
    let list = public("/servers/0.json".into()).await;
    assert!(list.contains(r#""details":"Prizes \u003d fun\nBring friends""#), "{list}");

    let mut a = Bot::join(p, &format!("0?t={code}"), "anna").await;
    a.get(2).await;
    assert!(public(format!("/results/{code}.csv")).await.starts_with("HTTP/1.1 404"), "not before the end");
    assert!(ask(p, to(format!("GET /results/{code}.csv")), "").await.contains("anna,0,0,"), "admins see it live");
    assert!(ask(p, to(format!("POST /api/tournaments/{code}/end")), "").await.starts_with("HTTP/1.1 200"));
    a.wait(41, |m| i32_at(m, 1) == -2).await;
    tokio::time::sleep(Duration::from_millis(200)).await;
    let table = public(format!("/results/{code}.csv")).await;
    assert!(table.starts_with("HTTP/1.1 200") && table.contains("text/csv") && table.contains("\nanna,0,0,"), "{table}");
    let info = public(format!("/results/{code}.json")).await;
    assert!(!info.contains("winner") && info.contains("\"organizer_code\":\"\"") && info.contains("\"status\":\"finished\""), "{info}");
    assert!(public(format!("/results/{code}")).await.contains("/admin/results.js"));
    let list = public("/servers/0.json".into()).await;
    assert!(list.contains(&format!("\"results\":\"/results/{code}\"")) && list.contains("\"TR\""), "{list}");
    // The players are sent home, and an organizer can still get in and look around.
    a.get(98).await;
    let organizer = made.split("\"organizer_code\":\"").nth(1).unwrap()[..16].to_string();
    let mut o = Bot::join(p, &format!("0?t={code}"), "admin").await;
    let mut m = vec![128, 1];
    m.extend(text(&organizer));
    o.send(m).await;
    o.get(2).await;
    o.wait(29, |m| m.windows(8).any(|w| w == [0, b'a', 0, b'n', 0, b'n', 0, b'a'])).await;
    let mut late = Bot::join(p, &format!("0?t={code}"), "late").await;
    late.wait(41, |m| i32_at(m, 1) == -2).await;
    assert!(ask(p, to(format!("POST /api/tournaments/{code}/close")), "").await.starts_with("HTTP/1.1 200"));
    tokio::time::sleep(Duration::from_millis(300)).await;
    assert!(ask(p, to(format!("POST /api/tournaments/{code}/close")), "").await.starts_with("HTTP/1.1 400"));
    let list = public("/servers/0.json".into()).await;
    assert!(list.contains("\"results\"") && !list.contains("\"TR\""), "{list}");
    for bad in [r#"{"name":"x","minutes":-1}"#, r#"{"name":"x","minutes":361}"#] {
        assert!(ask(p, "POST /api/tournaments", bad).await.starts_with("HTTP/1.1 400"));
    }
}
