//! Runs the rooms. Every room has its own thread with a 60 Hz loop; the hub
//! puts players into the fullest room with space, opens another room when all
//! are full, closes empty extras, and runs tournaments in private rooms.

use crate::bots::Crew;
use crate::consts::*;
use crate::maps::{Map, Store};
use crate::room::{Config, Extras, Mode, World};
use bytes::Bytes;
use serde::{Deserialize, Serialize};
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
    /// Admin: who is playing.
    Report { reply: oneshot::Sender<Vec<PlayerInfo>> },
    /// Admin: disconnect a player.
    Kick { id: i32 },
    /// Admin: show a line in everybody's chat.
    Announce { text: String },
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
    /// False once the room takes no new players.
    open: AtomicBool,
}

pub struct Room {
    pub id: u32,
    mode: Mode,
    capacity: usize,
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
    #[serde(default = "two")]
    pub teams: usize,
    /// Unix time in seconds.
    pub starts_at: i64,
    #[serde(default = "sixty")]
    pub minutes: i32,
    #[serde(default)]
    pub start_level: u8,
    /// Rank by time holding the centre instead of kills minus deaths.
    #[serde(default)]
    pub koth: bool,
    #[serde(default)]
    pub team_names: Vec<String>,
    /// Numbers in the client's color list: 1 blue, 2 red, 3 dark green, 4 orange,
    /// 5 purple, 6 sky blue, 7 green, 8 pink, 9 yellow, 10 rose, 11 lime, 12 turquoise.
    #[serde(default)]
    pub team_colors: Vec<u8>,
    /// Everybody flies one of these skins (client skin numbers).
    #[serde(default)]
    pub skins: Vec<u8>,
    /// Hides other players on the minimap.
    #[serde(default)]
    pub hide_positions: bool,
    /// Hides the names of players who stand still.
    #[serde(default)]
    pub hide_names: bool,
    #[serde(default)]
    pub organizer_code: String,
    #[serde(default)]
    pub status: Status,
    #[serde(default)]
    pub results: Vec<Standing>,
}
fn two() -> usize {
    2
}
fn sixty() -> i32 {
    60
}

impl Tournament {
    /// Fills in the codes and rejects settings that cannot work.
    pub fn check(mut self) -> Result<Self, String> {
        self.name = crate::proto::clean(&self.name, 60);
        if self.name.is_empty() {
            return Err("a name is required".into());
        }
        if !(0..=1).contains(&self.mode) {
            return Err("mode must be 0 (free-for-all) or 1 (teams)".into());
        }
        if self.mode == 1 && !(2..=8).contains(&self.teams) {
            return Err("teams must be between 2 and 8".into());
        }
        if !(1..=360).contains(&self.minutes) || self.start_level > MAX_LEVEL {
            return Err("minutes must be 1-360 and start_level 0-32".into());
        }
        // The client puts team names into its page as they are and splits at `;`.
        for n in &mut self.team_names {
            *n = crate::proto::clean(&n.replace(['<', '>', '&', '"', ';'], ""), 20);
        }
        if !self.team_names.is_empty() && (self.team_names.len() != self.teams || self.team_names.iter().any(|n| n.is_empty())) {
            return Err("give every team a name, or none".into());
        }
        if !self.team_colors.is_empty() && self.team_colors.len() != self.teams || self.team_colors.iter().any(|c| !(1..=12).contains(c)) {
            return Err("give every team a color from 1 to 12, or none".into());
        }
        if self.skins.len() > 40 || self.skins.iter().any(|s| !(1..=25).contains(s)) {
            return Err("skins must be numbers from 1 to 25".into());
        }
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
    pub store: Mutex<Store>,
    pub tournaments: Mutex<Vec<Tournament>>,
}

const ARENA: &str = include_str!("../maps/arena.txt");
const DEFUSE: &str = include_str!("../maps/defuse.txt");
/// Extra rooms close after being empty this long.
const EMPTY_SECONDS: u64 = 60;
pub const MAX_BOTS: usize = 30;

impl Hub {
    pub fn new(store: Store) -> Arc<Self> {
        let mut tournaments = store.tournaments();
        // Rooms do not survive a restart, so a running tournament starts over.
        for t in tournaments.iter_mut().filter(|t| t.status == Status::Running) {
            t.status = Status::Scheduled;
        }
        Arc::new(Hub {
            rooms: Mutex::default(),
            next: AtomicU32::new(1),
            bots: AtomicUsize::new(env_number("BOTS").unwrap_or(8).min(MAX_BOTS)),
            store: Mutex::new(store),
            tournaments: Mutex::new(tournaments),
        })
    }

    /// Stored maps whose name starts with `[ffa]`, `[team]`, `[defuse]` or
    /// `[1v1]` replace the built-in map of that mode.
    fn maps(&self, mode: Mode) -> Vec<Map> {
        let tag = match mode {
            Mode::Ffa => "[ffa]",
            Mode::Team => "[team]",
            Mode::Defuse => "[defuse]",
            Mode::Duel => "[1v1]",
        };
        let rows = lock(&self.store).all().unwrap_or_default();
        let mut rows: Vec<_> = if let (Mode::Ffa, Some(i)) = (mode, env_number("MAP_INDEX")) {
            rows.into_iter().skip(i).take(1).collect()
        } else {
            rows.into_iter().filter(|r| r.name.to_lowercase().starts_with(tag)).collect()
        };
        let maps: Vec<Map> = rows.drain(..).filter_map(|r| {
            Map::parse(&r.name, &r.data).map_err(|e| eprintln!("map {} ignored: {e}", r.id)).ok()
        }).filter(|m| {
            let playable = mode != Mode::Defuse || !m.bombs.is_empty();
            if !playable {
                eprintln!("map {} ignored: it has no bomb spot", m.name);
            }
            playable
        }).collect();
        if !maps.is_empty() {
            return maps;
        }
        match mode {
            Mode::Defuse => vec![Map::parse("Crossing", DEFUSE).expect("built-in map")],
            Mode::Duel => vec![Map::parse("Arena", ARENA).expect("built-in map")],
            _ => vec![Map::empty("Open field", 800.0, 800.0)],
        }
    }

    fn open(self: &Arc<Self>, rooms: &mut Vec<Arc<Room>>, cfg: Config, tournament: Option<String>) -> Arc<Room> {
        let (tx, rx) = channel();
        let room = Arc::new(Room {
            id: self.next.fetch_add(1, Relaxed),
            mode: cfg.mode,
            capacity: cfg.capacity,
            tournament,
            tx,
            stats: Stats { open: AtomicBool::new(true), ..Default::default() },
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
            if room.stats.players.load(Relaxed) >= room.capacity {
                return Err("this tournament is full".into());
            }
            return Ok(room.clone());
        }
        let best = rooms.iter()
            .filter(|r| r.mode == mode && r.tournament.is_none() && r.stats.open.load(Relaxed))
            .filter(|r| r.stats.players.load(Relaxed) < r.capacity)
            .max_by_key(|r| r.stats.players.load(Relaxed))
            .cloned();
        Ok(best.unwrap_or_else(|| self.open(&mut rooms, Config::new(mode, self.maps(mode)), None)))
    }

    pub fn info(&self) -> Vec<RoomInfo> {
        lock(&self.rooms).iter().map(|r| RoomInfo {
            id: r.id,
            mode: r.mode.id(),
            players: r.stats.players.load(Relaxed),
            bots: r.stats.bots.load(Relaxed),
            capacity: r.capacity,
            tournament: r.tournament.clone(),
            mean_tick_us: r.stats.mean_us.load(Relaxed),
            peak_tick_us: r.stats.peak_us.load(Relaxed),
        }).collect()
    }

    pub fn room(&self, id: u32) -> Option<Arc<Room>> {
        lock(&self.rooms).iter().find(|r| r.id == id).cloned()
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
            let mode = if t.mode == 1 { Mode::Team } else { Mode::Ffa };
            let mut maps = self.maps(mode);
            if t.koth && maps[0].koth.is_none() {
                let c = maps[0].bounds.center();
                maps[0].koth = Some(crate::geom::Rect::around(c, 2.0, 2.0));
            }
            let mut cfg = Config::new(mode, maps);
            cfg.capacity = 100;
            cfg.teams = if mode == Mode::Team { t.teams } else { 0 };
            cfg.team_size = 100 / t.teams.max(1);
            cfg.start_level = t.start_level;
            cfg.duration = Some(t.minutes * 60 * TICK_RATE);
            cfg.koth = t.koth;
            cfg.extras = Extras {
                hide_positions: t.hide_positions,
                hide_names: t.hide_names,
                skins: t.skins.clone(),
                team_names: t.team_names.clone(),
                team_colors: t.team_colors.clone(),
            };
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
        Some(serde_json::json!({
            "title": t.name,
            "ts": t.starts_at * 1000,
            "date": "",
            "duration": t.minutes as f64 / 60.0,
            "mode": t.mode,
            "code": t.code,
            "details": format!("{} minutes, {}, starting at level {}. {}", t.minutes,
                if t.mode == 1 { format!("{} teams", t.teams) } else { "free-for-all".into() }, t.start_level,
                if t.koth { "Hold the centre the longest to win." } else { "Most kills minus deaths wins." }),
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
            let named = w.cfg.extras.team_names.get((key - 2).max(0) as usize);
            let name = if !w.cfg.mode.teams() { p.name.clone() } else { named.cloned().unwrap_or(format!("Team {}", key - 1)) };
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
        let main = if w.cfg.koth { s.held } else { s.kills - s.deaths };
        std::cmp::Reverse((main, s.kills, s.score))
    });
    out
}

fn run(hub: Arc<Hub>, room: Arc<Room>, cfg: Config, rx: Receiver<Cmd>) {
    println!("room {} open: {:?}{}", room.id, cfg.mode, if room.tournament.is_some() { " (tournament)" } else { "" });
    let mut world = World::new(cfg.clone());
    let mut crew = Crew::default();
    let step = Duration::from_nanos(1_000_000_000 / TICK_RATE as u64);
    let mut next = Instant::now();
    let mut idle_since = Instant::now();
    let (mut sum, mut peak, mut n) = (0u64, 0u64, 0u64);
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
                if !apply(&mut world, &crew, c) {
                    return false;
                }
            }
            if world.cfg.mode == Mode::Ffa && room.tournament.is_none() {
                // Bots make room for people.
                let wanted = hub.bots.load(Relaxed).saturating_sub(people(&world));
                crew.tick(&mut world, wanted);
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
        room.stats.open.store(world.dominant == 0 && world.finished.is_none(), Relaxed);
        if people > 0 {
            idle_since = Instant::now();
        }
        if world.closed {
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
        Cmd::Announce { text } => w.broadcast(World::chat_line(-2, &text)),
        Cmd::Stop => return false,
    }
    true
}
