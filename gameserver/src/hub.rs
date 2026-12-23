//! Runs the rooms. Every room has its own thread with a 60 Hz loop; the hub
//! puts players into the fullest room with space, opens another room when all
//! are full, closes empty extras, and runs tournaments in private rooms.

use crate::bots::{Crew, MAX_BOTS};
use crate::consts::*;
use crate::library::Info;
use crate::maps::{Map, Store};
use crate::room::{Config, Mode, World};
use crate::settings::{Settings, Values};
use bytes::Bytes;
use serde::{Deserialize, Serialize};
use serde_json::json;
use std::collections::HashMap;
use std::net::IpAddr;
use std::panic::{catch_unwind, AssertUnwindSafe};
use std::sync::atomic::{AtomicBool, AtomicU32, AtomicUsize, Ordering::Relaxed};
use std::sync::mpsc::{channel, Receiver, RecvTimeoutError, Sender};
use std::sync::{Arc, Mutex, MutexGuard};
use std::time::{Duration, Instant, SystemTime, UNIX_EPOCH};
use tokio::sync::{mpsc, oneshot};

pub enum Cmd {
    Join { tx: mpsc::Sender<Bytes>, reply: oneshot::Sender<i32> },
    Message { id: i32, data: Bytes },
    Leave { id: i32 },
    /// Admin: a picture of everything that is going on.
    Picture { reply: oneshot::Sender<String> },
    /// Admin: who is playing.
    Report { reply: oneshot::Sender<Vec<PlayerInfo>> },
    /// Admin: disconnect a player.
    Kick { id: i32 },
    /// Admin: show a line in everybody's chat.
    Announce { text: String },
    /// New settings or maps for the next game.
    Configure(Box<Config>),
    /// Closes the room after a warning; newcomers go to another one.
    Retire,
    Stop,
}

#[derive(Serialize)]
pub struct PlayerInfo {
    id: i32,
    name: String,
    team: i32,
    level: u8,
    score: i32,
    kills: i32,
    deaths: i32,
    alive: bool,
    bot: bool,
}

#[derive(Default)]
struct Stats {
    /// People, not counting bots.
    players: AtomicUsize,
    bots: AtomicUsize,
    /// Mean and worst tick of the last second, in microseconds.
    mean_us: AtomicU32,
    peak_us: AtomicU32,
    capacity: AtomicUsize,
    /// False once the room takes no new players.
    open: AtomicBool,
}

pub struct Room {
    pub id: u32,
    mode: Mode,
    tournament: Option<String>,
    pub tx: Sender<Cmd>,
    stats: Stats,
}

#[derive(Serialize)]
pub struct RoomInfo {
    pub id: u32,
    mode: i32,
    players: usize,
    bots: usize,
    capacity: usize,
    tournament: Option<String>,
    mean_tick_us: u32,
    peak_tick_us: u32,
}

#[derive(Clone, Copy, PartialEq, Eq, Debug, Serialize, Deserialize, Default)]
#[serde(rename_all = "lowercase")]
pub enum Status {
    #[default]
    Scheduled,
    Running,
    Finished,
}

#[derive(Clone, Debug, Serialize, Deserialize)]
pub struct Standing {
    pub name: String,
    pub players: Vec<String>,
    pub kills: i32,
    pub deaths: i32,
    pub score: i32,
    /// Seconds the centre was held (king of the hill).
    pub held: i32,
}

#[derive(Clone, Debug, Serialize, Deserialize)]
pub struct Tournament {
    /// Players join with this code.
    #[serde(default)]
    pub code: String,
    pub name: String,
    /// 0 free-for-all, 1 teams.
    #[serde(default)]
    pub mode: i32,
    /// Unix time in seconds.
    pub starts_at: i64,
    #[serde(default = "sixty")]
    pub minutes: i32,
    /// What differs from the defaults of the mode. With `KOTH_MODE` the ranking
    /// is the time holding the centre instead of kills minus deaths.
    #[serde(default)]
    pub settings: Values,
    #[serde(default)]
    pub organizer_code: String,
    #[serde(default)]
    pub status: Status,
    #[serde(default)]
    pub results: Vec<Standing>,
}
fn sixty() -> i32 {
    60
}

/// A saved way to run a tournament.
#[derive(Clone, Debug, Serialize, Deserialize)]
pub struct Preset {
    pub name: String,
    pub mode: i32,
    pub minutes: i32,
    #[serde(default)]
    pub settings: Values,
}

impl Tournament {
    fn mode(&self) -> Mode {
        if self.mode == 1 { Mode::Team } else { Mode::Ffa }
    }
    /// The settings were checked when the tournament was created.
    fn rules(&self) -> Settings {
        Settings::with(self.mode(), &self.settings).unwrap_or_else(|e| {
            eprintln!("tournament {}: {e}; using the defaults", self.name);
            Settings::defaults(self.mode())
        })
    }

    /// Fills in the codes and rejects settings that cannot work.
    pub fn check(mut self) -> Result<Self, String> {
        self.name = crate::proto::clean(&self.name, 60);
        if self.name.is_empty() {
            return Err("a name is required".into());
        }
        if !(0..=1).contains(&self.mode) {
            return Err("mode must be 0 (free-for-all) or 1 (teams)".into());
        }
        if !(1..=360).contains(&self.minutes) {
            return Err("minutes must be between 1 and 360".into());
        }
        if self.mode == 1 {
            // Usually two large teams that anybody can join at any time.
            for (k, v) in [("TEAM_COUNT", json!(2)), ("PLAYERS_PER_TEAM", json!(50)), ("TOURNAMENT_MODE", json!(true))] {
                self.settings.entry(k).or_insert(v);
            }
        }
        if self.settings.contains_key("BOTS") {
            return Err("tournaments have no bots".into());
        }
        self.settings = Settings::changes(self.mode(), &self.settings)?;
        self.code = random_code();
        self.organizer_code = random_code() + &random_code();
        self.status = Status::Scheduled;
        self.results.clear();
        Ok(self)
    }
}

fn random_code() -> String {
    use std::hash::{BuildHasher, Hasher};
    // RandomState is seeded by the operating system for every process and call.
    let mut n = std::collections::hash_map::RandomState::new().build_hasher().finish();
    const A: &[u8] = b"ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    (0..8).map(|_| {
        let c = A[(n % 32) as usize] as char;
        n /= 32;
        c
    }).collect()
}

pub fn now() -> i64 {
    SystemTime::now().duration_since(UNIX_EPOCH).map_or(0, |d| d.as_secs() as i64)
}

fn lock<T>(m: &Mutex<T>) -> MutexGuard<'_, T> {
    m.lock().unwrap_or_else(|e| e.into_inner())
}

pub struct Hub {
    rooms: Mutex<Vec<Arc<Room>>>,
    next: AtomicU32,
    /// FFA rooms are filled with bots up to this many players.
    pub bots: AtomicUsize,
    /// Changed settings by mode number.
    settings: Mutex<HashMap<i32, Values>>,
    pub store: Mutex<Store>,
    pub tournaments: Mutex<Vec<Tournament>>,
    /// Where the players of each room connect from, by (room, player).
    addresses: Mutex<HashMap<(u32, i32), IpAddr>>,
    /// Kept in memory only, so a restart forgets them.
    bans: Mutex<Vec<Ban>>,
}

/// Somebody who may not play for a while.
#[derive(Clone, Serialize)]
pub struct Ban {
    pub id: u32,
    pub name: String,
    pub until: i64,
    #[serde(skip)]
    address: IpAddr,
}
pub const BAN_SECONDS: i64 = 24 * 3600;

/// Extra rooms close after being empty this long.
const EMPTY_SECONDS: u64 = 60;
/// Time between the warning and the end of a room.
const RETIRE_SECONDS: u64 = 10;

impl Hub {
    pub fn new(store: Store) -> Arc<Self> {
        let mut tournaments = store.tournaments();
        // Rooms do not survive a restart, so a running tournament starts over.
        for t in tournaments.iter_mut().filter(|t| t.status == Status::Running) {
            t.status = Status::Scheduled;
        }
        let mut settings = HashMap::new();
        for (mode, v) in store.settings() {
            match Mode::from_id(mode).ok_or("no such mode".into()).and_then(|m| Settings::changes(m, &v)) {
                Ok(_) => { settings.insert(mode, v); }
                Err(e) => eprintln!("stored settings of mode {mode} ignored: {e}"),
            }
        }
        let hub = Hub {
            rooms: Mutex::default(),
            next: AtomicU32::new(1),
            bots: AtomicUsize::new(0),
            settings: Mutex::new(settings),
            store: Mutex::new(store),
            tournaments: Mutex::new(tournaments),
            addresses: Mutex::default(),
            bans: Mutex::default(),
        };
        hub.bots.store(hub.settings(Mode::Ffa).bots, Relaxed);
        for r in lock(&hub.store).all().unwrap_or_default().iter().filter(|r| r.name.trim_start().starts_with('[')).map(|r| r.id).collect::<Vec<_>>() {
            if let Err(e) = hub.apply_tag(r) {
                eprintln!("map {r}: {e}");
            }
        }
        Arc::new(hub)
    }

    /// What a mode uses without any changes. `BOTS` in the environment counts.
    pub fn defaults(&self, mode: Mode) -> Settings {
        let mut s = Settings::defaults(mode);
        if mode == Mode::Ffa {
            s.bots = env_number("BOTS").unwrap_or(30).min(MAX_BOTS);
        }
        s
    }
    pub fn changes(&self, mode: Mode) -> Values {
        lock(&self.settings).get(&mode.id()).cloned().unwrap_or_default()
    }
    fn settings(&self, mode: Mode) -> Settings {
        let v = self.changes(mode);
        let mut s = Settings::with(mode, &v).unwrap_or_else(|_| Settings::defaults(mode));
        if !v.contains_key("BOTS") {
            s.bots = self.defaults(mode).bots;
        }
        s
    }
    fn config(&self, mode: Mode) -> Config {
        let s = self.settings(mode);
        let mut cfg = Config::new(mode, self.maps(mode, &s));
        cfg.s = s;
        cfg
    }

    /// Replaces the changed settings of a mode. Running games keep the old ones
    /// until they end; `restart` ends them after a short warning.
    pub fn configure(&self, mode: Mode, v: &Values, restart: bool) -> Result<(), String> {
        self.check_maps(mode, v)?;
        let mut kept = Settings::changes(mode, v)?;
        if let Some(b) = v.get("BOTS") {
            // Compared with the environment's default instead of the built-in one.
            if *b == json!(self.defaults(mode).bots) { kept.remove("BOTS"); } else { kept.insert("BOTS".into(), b.clone()); }
        }
        lock(&self.store).save_settings(mode.id(), &kept).map_err(|e| e.to_string())?;
        lock(&self.settings).insert(mode.id(), kept);
        self.refresh(mode);
        if restart {
            for r in self.regular(mode) {
                let _ = r.tx.send(Cmd::Retire);
            }
        }
        Ok(())
    }

    fn regular(&self, mode: Mode) -> Vec<Arc<Room>> {
        lock(&self.rooms).iter().filter(|r| r.mode == mode && r.tournament.is_none()).cloned().collect()
    }

    /// Tells the rooms of a mode about new settings or maps.
    pub fn refresh(&self, mode: Mode) {
        let cfg = self.config(mode);
        if mode == Mode::Ffa {
            self.bots.store(cfg.s.bots, Relaxed);
        }
        for r in self.regular(mode) {
            let _ = r.tx.send(Cmd::Configure(Box::new(cfg.clone())));
        }
    }

    /// A map of the library or a stored one.
    pub fn map(&self, id: &str) -> Option<Map> {
        crate::library::get(id).or_else(|| {
            let r = lock(&self.store).get(id.parse().ok()?).ok()??;
            Map::parse(&r.name, &r.data).map_err(|e| eprintln!("map {id} ignored: {e}")).ok()
        })
    }
    /// All maps, stored ones first.
    pub fn map_infos(&self) -> Vec<Info> {
        let rows = lock(&self.store).all().unwrap_or_default();
        let own = rows.iter().rev().filter_map(|r| Some(Info::new(&r.id.to_string(), false, &Map::parse(&r.name, &r.data).ok()?)));
        own.chain(crate::library::infos().iter().cloned()).collect()
    }

    /// The maps a mode plays with these settings.
    fn maps(&self, mode: Mode, s: &Settings) -> Vec<Map> {
        let mut ids = s.map_file.clone();
        if let (Mode::Ffa, true, Some(i)) = (mode, ids.is_empty(), env_number("MAP_INDEX")) {
            ids.extend(lock(&self.store).all().unwrap_or_default().get(i).map(|r| r.id.to_string()));
        }
        let maps: Vec<Map> = ids.iter().filter_map(|id| self.map(id)).filter(|m| m.suits(mode)).collect();
        if !maps.is_empty() {
            return maps;
        }
        let spare = |id| vec![crate::library::get(id).expect("in the library")];
        match mode {
            Mode::Defuse => spare("crossing"),
            Mode::Duel => spare("arena"),
            _ => vec![Map::open_field(s.map_size, s.map_shape)],
        }
    }

    /// Says which of the chosen maps cannot be played in a mode.
    fn check_maps(&self, mode: Mode, v: &Values) -> Result<(), String> {
        for id in v.get("MAP_FILE").and_then(|m| m.as_array()).into_iter().flatten().filter_map(|x| x.as_str()) {
            let m = self.map(id).ok_or_else(|| format!("Maps: there is no map {id}"))?;
            if !m.suits(mode) {
                return Err(format!("Maps: {} cannot be played in this mode", m.name));
            }
        }
        Ok(())
    }

    /// The map editor names a mode with a tag like `[ffa]`: takes the tag off and
    /// adds the map to that mode. Maps saved by older versions still have tags.
    pub fn apply_tag(&self, id: i64) -> Result<(), String> {
        let Some(r) = lock(&self.store).get(id).map_err(|e| e.to_string())? else { return Ok(()) };
        let lower = r.name.trim_start().to_lowercase();
        let Some((mode, tag)) = [(Mode::Ffa, "[ffa]"), (Mode::Team, "[team]"), (Mode::Defuse, "[defuse]"), (Mode::Duel, "[1v1]")]
            .into_iter().find(|t| lower.starts_with(t.1)) else { return Ok(()) };
        let name = r.name.trim_start()[tag.len()..].trim();
        let name = if name.is_empty() { "Untitled" } else { name };
        lock(&self.store).update(id, name, &r.data).map_err(|e| e.to_string())?;
        let mut v = self.changes(mode);
        let list = v.entry("MAP_FILE").or_insert_with(|| json!([]));
        if let Some(l) = list.as_array_mut().filter(|l| !l.contains(&json!(id.to_string()))) {
            l.push(json!(id.to_string()));
        }
        self.configure(mode, &v, false)
    }

    /// Stores a preset; one with the same name is replaced.
    pub fn save_preset(&self, mut p: Preset) -> Result<(), String> {
        p.name = crate::proto::clean(&p.name, 60);
        if p.name.is_empty() {
            return Err("a name is required".into());
        }
        if !(0..=1).contains(&p.mode) || !(1..=360).contains(&p.minutes) {
            return Err("the mode or the length is not possible".into());
        }
        let mode = if p.mode == 1 { Mode::Team } else { Mode::Ffa };
        p.settings = Settings::changes(mode, &p.settings)?;
        self.check_maps(mode, &p.settings)?;
        lock(&self.store).save_preset(&p).map_err(|e| e.to_string())
    }

    /// Takes a deleted map out of the modes that used it.
    pub fn forget_map(&self, id: i64) {
        for mode in [Mode::Ffa, Mode::Team, Mode::Defuse, Mode::Duel] {
            let mut v = self.changes(mode);
            let Some(l) = v.get_mut("MAP_FILE").and_then(|l| l.as_array_mut()) else { continue };
            let n = l.len();
            l.retain(|x| *x != json!(id.to_string()));
            if l.len() == n {
                continue;
            }
            if l.is_empty() {
                v.remove("MAP_FILE");
            }
            if let Err(e) = self.configure(mode, &v, false) {
                eprintln!("cannot take map {id} out of a mode: {e}");
            }
        }
    }

    fn open(self: &Arc<Self>, rooms: &mut Vec<Arc<Room>>, cfg: Config, tournament: Option<String>) -> Arc<Room> {
        let (tx, rx) = channel();
        let room = Arc::new(Room {
            id: self.next.fetch_add(1, Relaxed),
            mode: cfg.mode,
            tournament,
            tx,
            stats: Stats { open: AtomicBool::new(true), capacity: AtomicUsize::new(cfg.capacity()), ..Default::default() },
        });
        rooms.push(room.clone());
        let (hub, r) = (self.clone(), room.clone());
        std::thread::Builder::new()
            .name(format!("room-{}", room.id))
            .spawn(move || run(hub, r, cfg, rx))
            .expect("cannot start a room thread");
        room
    }

    /// Finds a place for a new connection.
    pub fn place(self: &Arc<Self>, mode: Mode, code: Option<&str>) -> Result<Arc<Room>, String> {
        let mut rooms = lock(&self.rooms);
        if let Some(code) = code {
            let room = rooms.iter().find(|r| r.tournament.as_deref() == Some(code)).ok_or("this tournament is not running")?;
            if room.stats.players.load(Relaxed) >= room.stats.capacity.load(Relaxed) {
                return Err("this tournament is full".into());
            }
            return Ok(room.clone());
        }
        let best = rooms.iter()
            .filter(|r| r.mode == mode && r.tournament.is_none() && r.stats.open.load(Relaxed))
            .filter(|r| r.stats.players.load(Relaxed) < r.stats.capacity.load(Relaxed))
            .max_by_key(|r| r.stats.players.load(Relaxed))
            .cloned();
        Ok(best.unwrap_or_else(|| self.open(&mut rooms, self.config(mode), None)))
    }

    pub fn info(&self) -> Vec<RoomInfo> {
        lock(&self.rooms).iter().map(|r| RoomInfo {
            id: r.id,
            mode: r.mode.id(),
            players: r.stats.players.load(Relaxed),
            bots: r.stats.bots.load(Relaxed),
            capacity: r.stats.capacity.load(Relaxed),
            tournament: r.tournament.clone(),
            mean_tick_us: r.stats.mean_us.load(Relaxed),
            peak_tick_us: r.stats.peak_us.load(Relaxed),
        }).collect()
    }

    pub fn room(&self, id: u32) -> Option<Arc<Room>> {
        lock(&self.rooms).iter().find(|r| r.id == id).cloned()
    }

    pub fn arrived(&self, room: u32, player: i32, from: Option<IpAddr>) {
        if let Some(a) = from {
            lock(&self.addresses).insert((room, player), a);
        }
    }
    pub fn left(&self, room: u32, player: i32) {
        lock(&self.addresses).remove(&(room, player));
    }

    /// Keeps the address of a player out for a day.
    pub fn ban(&self, room: u32, player: i32, name: &str) -> Result<(), String> {
        let address = lock(&self.addresses).get(&(room, player)).copied()
            .ok_or("The address of this player is unknown, so they can only be kicked")?;
        let id = self.next.fetch_add(1, Relaxed);
        let mut bans = lock(&self.bans);
        bans.retain(|b| b.address != address);
        bans.push(Ban { id, name: crate::proto::clean(name, 60), until: now() + BAN_SECONDS, address });
        Ok(())
    }
    pub fn banned(&self, from: Option<IpAddr>) -> bool {
        from.is_some_and(|a| self.bans().iter().any(|b| b.address == a))
    }
    pub fn bans(&self) -> Vec<Ban> {
        let mut bans = lock(&self.bans);
        bans.retain(|b| b.until > now());
        bans.clone()
    }
    pub fn unban(&self, id: u32) -> bool {
        let mut bans = lock(&self.bans);
        let before = bans.len();
        bans.retain(|b| b.id != id);
        bans.len() < before
    }

    pub fn announce(&self, text: &str) {
        for r in lock(&self.rooms).iter() {
            let _ = r.tx.send(Cmd::Announce { text: text.into() });
        }
    }

    pub fn stop_all(&self) {
        for r in lock(&self.rooms).iter() {
            let _ = r.tx.send(Cmd::Stop);
        }
    }

    fn save(&self) {
        let all = lock(&self.tournaments).clone();
        if let Err(e) = lock(&self.store).save_tournaments(&all) {
            eprintln!("cannot save tournaments: {e}");
        }
    }

    pub fn add_tournament(&self, t: Tournament) -> Result<Tournament, String> {
        let t = t.check()?;
        self.check_maps(t.mode(), &t.settings)?;
        lock(&self.tournaments).push(t.clone());
        self.save();
        Ok(t)
    }

    /// Cancels a tournament and closes its room.
    pub fn remove_tournament(&self, code: &str) -> bool {
        let before = {
            let mut all = lock(&self.tournaments);
            let n = all.len();
            all.retain(|t| t.code != code);
            n != all.len()
        };
        for r in lock(&self.rooms).iter().filter(|r| r.tournament.as_deref() == Some(code)) {
            let _ = r.tx.send(Cmd::Stop);
        }
        self.save();
        before
    }

    /// Called every second: opens the rooms of tournaments that are due.
    pub fn start_due(self: &Arc<Self>) {
        let due: Vec<Tournament> = {
            let mut all = lock(&self.tournaments);
            all.iter_mut().filter(|t| t.status == Status::Scheduled && t.starts_at <= now()).map(|t| {
                t.status = Status::Running;
                t.clone()
            }).collect()
        };
        if due.is_empty() {
            return;
        }
        for t in due {
            let s = t.rules();
            let mut cfg = Config::new(t.mode(), self.maps(t.mode(), &s));
            cfg.s = s;
            cfg.duration = Some(t.minutes * 60 * TICK_RATE);
            cfg.organizer_code = Some(t.organizer_code.clone());
            self.open(&mut lock(&self.rooms), cfg, Some(t.code));
        }
        self.save();
    }

    fn finish(&self, code: &str, results: Vec<Standing>) {
        if let Some(t) = lock(&self.tournaments).iter_mut().find(|t| t.code == code) {
            t.status = Status::Finished;
            t.results = results;
        }
        self.save();
    }

    /// The line the client reads after the server list to announce an event.
    pub fn event(&self) -> Option<serde_json::Value> {
        let all = lock(&self.tournaments);
        let t = all.iter().filter(|t| t.status != Status::Finished).min_by_key(|t| t.starts_at)?;
        let s = t.rules();
        Some(json!({
            "title": t.name,
            "ts": t.starts_at * 1000,
            "date": "",
            "duration": t.minutes as f64 / 60.0,
            "mode": t.mode,
            "code": t.code,
            "details": format!("{} minutes, {}, starting at level {}. {}", t.minutes,
                if t.mode == 1 { format!("{} teams", s.team_count) } else { "free-for-all".into() }, s.start_level(),
                if s.koth_mode { "Hold the centre the longest to win." } else { "Most kills minus deaths wins." }),
        }))
    }
}

pub fn env_number(key: &str) -> Option<usize> {
    std::env::var(key).ok()?.trim().parse().ok()
}

fn ranking(w: &World) -> Vec<Standing> {
    let mut out: Vec<Standing> = Vec::new();
    let mut keys: Vec<i32> = Vec::new();
    let mut players: Vec<_> = w.players.values().filter(|p| p.joined && !p.ghost).collect();
    players.sort_by_key(|p| p.id);
    for p in players {
        let key = w.owner_of(p);
        let i = keys.iter().position(|k| *k == key).unwrap_or_else(|| {
            keys.push(key);
            let name = if !w.cfg.mode.teams() { p.name.clone() } else {
                w.cfg.s.names().get((key - 2).max(0) as usize).cloned().unwrap_or(format!("Team {}", key - 1))
            };
            out.push(Standing { name, players: vec![], kills: 0, deaths: 0, score: 0, held: w.hold.get(&key).copied().unwrap_or(0) });
            out.len() - 1
        });
        let s = &mut out[i];
        s.players.push(p.name.clone());
        s.kills += p.kills;
        s.deaths += p.deaths;
        s.score += p.score;
    }
    out.sort_by_key(|s| {
        let main = if w.cfg.s.koth_mode { s.held } else { s.kills - s.deaths };
        std::cmp::Reverse((main, s.kills, s.score))
    });
    out
}

fn run(hub: Arc<Hub>, room: Arc<Room>, mut cfg: Config, rx: Receiver<Cmd>) {
    println!("room {} open: {:?}{}", room.id, cfg.mode, if room.tournament.is_some() { " (tournament)" } else { "" });
    let mut world = World::new(cfg.clone());
    let mut crew = Crew::default();
    let step = Duration::from_nanos(1_000_000_000 / TICK_RATE as u64);
    let mut next = Instant::now();
    let mut idle_since = Instant::now();
    let (mut sum, mut peak, mut n) = (0u64, 0u64, 0u64);
    let mut end: Option<Instant> = None;
    'room: loop {
        // An empty room sleeps until somebody arrives; tournaments keep running.
        if people(&world) == 0 && room.tournament.is_none() {
            if !world.players.is_empty() {
                (world, crew) = (World::new(cfg.clone()), Crew::default());
                room.stats.players.store(0, Relaxed);
                room.stats.bots.store(0, Relaxed);
            }
            room.stats.mean_us.store(0, Relaxed);
            room.stats.peak_us.store(0, Relaxed);
            match rx.recv_timeout(Duration::from_secs(5)) {
                Ok(Cmd::Configure(c)) => {
                    cfg = *c;
                    world = World::new(cfg.clone());
                    room.stats.capacity.store(cfg.capacity(), Relaxed);
                    continue;
                }
                Ok(Cmd::Retire) => break,
                Ok(c) => {
                    // Admin requests must not keep an empty room open.
                    let joins = matches!(c, Cmd::Join { .. });
                    if joins {
                        (world, crew) = (World::new(cfg.clone()), Crew::default());
                    }
                    if !apply(&mut world, &crew, c) {
                        break;
                    }
                    if !joins {
                        continue;
                    }
                    next = Instant::now();
                }
                Err(RecvTimeoutError::Timeout) => {
                    if idle_since.elapsed() < Duration::from_secs(EMPTY_SECONDS) {
                        continue;
                    }
                    // Holding the lock while closing means no connection is
                    // being placed into this room right now.
                    let mut rooms = lock(&hub.rooms);
                    if let Ok(c) = rx.try_recv() {
                        drop(rooms);
                        if !apply(&mut world, &crew, c) {
                            break;
                        }
                    } else {
                        room.stats.open.store(false, Relaxed);
                        rooms.retain(|r| r.id != room.id);
                        println!("room {} closed: empty", room.id);
                        return;
                    }
                }
                Err(RecvTimeoutError::Disconnected) => break,
            }
        }
        let start = Instant::now();
        let ok = catch_unwind(AssertUnwindSafe(|| {
            while let Ok(c) = rx.try_recv() {
                match c {
                    Cmd::Configure(c) => {
                        cfg = *c;
                        world.next = Some(cfg.clone());
                    }
                    Cmd::Retire => {
                        end = Some(Instant::now() + Duration::from_secs(RETIRE_SECONDS));
                        let text = format!("This room closes in {RETIRE_SECONDS} seconds for new settings. Join again to play on.");
                        world.broadcast(World::chat_line(0, &text));
                    }
                    c => if !apply(&mut world, &crew, c) {
                        return false;
                    },
                }
            }
            if world.cfg.mode == Mode::Ffa && room.tournament.is_none() {
                // Bots make room for people.
                let wanted = Crew::scaled(hub.bots.load(Relaxed), &world).saturating_sub(people(&world));
                crew.tick(&mut world, wanted);
            } else if world.cfg.mode == Mode::Duel {
                crew.host.tick(&mut world, cfg.s.duel_bot);
            }
            world.step();
            true
        }));
        match ok {
            Ok(true) => {}
            Ok(false) => break 'room,
            Err(_) => {
                // A bug in one room must not take the others down: its players
                // are disconnected and it starts over with a clean world.
                eprintln!("room {}: tick {} panicked, restarting the room", room.id, world.tick);
                (world, crew) = (World::new(cfg.clone()), Crew::default());
            }
        }
        let us = start.elapsed().as_micros() as u64;
        (sum, peak, n) = (sum + us, peak.max(us), n + 1);
        if n == TICK_RATE as u64 {
            room.stats.mean_us.store((sum / n) as u32, Relaxed);
            room.stats.peak_us.store(peak as u32, Relaxed);
            (sum, peak, n) = (0, 0, 0);
        }
        let people = people(&world);
        room.stats.players.store(people, Relaxed);
        room.stats.bots.store(crew.len(), Relaxed);
        room.stats.open.store(world.dominant == 0 && world.finished.is_none() && end.is_none(), Relaxed);
        room.stats.capacity.store(world.cfg.capacity(), Relaxed);
        if people > 0 {
            idle_since = Instant::now();
        }
        if world.closed || end.is_some_and(|t| Instant::now() >= t) {
            break;
        }
        next += step;
        let t = Instant::now();
        if next > t {
            std::thread::sleep(next - t);
        } else if t - next > step * 15 {
            next = t; // Too far behind (machine was asleep): do not race to catch up.
        }
    }
    if let Some(code) = &room.tournament {
        hub.finish(code, ranking(&world));
    }
    lock(&hub.rooms).retain(|r| r.id != room.id);
    println!("room {} closed", room.id);
}

fn people(w: &World) -> usize {
    w.players.values().filter(|p| p.net.is_some()).count()
}

/// Returns false when the room has to stop.
fn apply(w: &mut World, crew: &Crew, c: Cmd) -> bool {
    match c {
        Cmd::Join { tx, reply } => {
            let id = w.connect(Some(tx));
            if reply.send(id).is_err() {
                w.leave(id);
            }
        }
        Cmd::Message { id, data } => w.message(id, &data),
        Cmd::Leave { id } => w.leave(id),
        Cmd::Picture { reply } => {
            let _ = reply.send(crate::library::live(w));
        }
        Cmd::Report { reply } => {
            let mut all: Vec<PlayerInfo> = w.players.values().filter(|p| !p.name.is_empty()).map(|p| PlayerInfo {
                id: p.id,
                name: p.name.clone(),
                team: p.team,
                level: p.level,
                score: p.score,
                kills: p.kills,
                deaths: p.deaths,
                alive: p.alive,
                bot: crew.has(p.id),
            }).collect();
            all.sort_by_key(|p| (p.bot, -p.score, p.id));
            let _ = reply.send(all);
        }
        Cmd::Kick { id } => {
            w.send(id, World::chat_line(-2, "An admin removed you from this game."));
            w.leave(id);
        }
        Cmd::Announce { text } => w.broadcast(World::admin_line(&text)),
        Cmd::Configure(c) => w.next = Some(*c),
        Cmd::Retire | Cmd::Stop => return false,
    }
    true
}
