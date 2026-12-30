//! One game world: players, combat, scoring and what each client gets to see.
//! Mode-specific rules (teams, defuse, duels) live in `modes`.

use crate::consts::*;
use crate::geom::*;
use crate::maps::Map;
use crate::spawn::Reach;
use crate::modes::{Duel, Round};
use crate::proto::*;
use crate::settings::{Common, Rules, Settings};
use crate::stats::Standing;
use crate::territory::*;
use bytes::Bytes;
use rustc_hash::{FxHashMap, FxHashSet};
use std::collections::VecDeque;
use std::sync::Arc;
use tokio::sync::mpsc::Sender;

#[derive(Clone, Copy, PartialEq, Eq, Debug)]
pub enum Mode {
    Ffa,
    Team,
    Defuse,
    Duel,
}

impl Mode {
    pub const ALL: [Mode; 4] = [Mode::Ffa, Mode::Team, Mode::Defuse, Mode::Duel];
    /// Mode numbers used by the client; 3 (experimental FFA) is not supported.
    pub fn from_id(id: i32) -> Option<Mode> {
        match id {
            0 => Some(Mode::Ffa),
            1 => Some(Mode::Team),
            2 => Some(Mode::Defuse),
            4 => Some(Mode::Duel),
            _ => None,
        }
    }
    pub fn id(self) -> i32 {
        match self {
            Mode::Ffa => 0,
            Mode::Team => 1,
            Mode::Defuse => 2,
            Mode::Duel => 4,
        }
    }
    pub fn teams(self) -> bool {
        matches!(self, Mode::Team | Mode::Defuse)
    }
}

#[derive(Clone, Debug)]
pub struct Config {
    pub mode: Mode,
    pub maps: Vec<Map>,
    pub s: Settings,
    /// The part of the settings that is the same in all games.
    pub rules: Rules,
    /// Counts what everybody does.
    pub tournament: bool,
    /// Ends the tournament after this many ticks, or never.
    pub duration: Option<i32>,
    /// Whether a win (80% of the map and nobody else alive) starts a tournament
    /// on a fresh map. Otherwise large areas have no effect.
    pub reset_on_win: bool,
    pub organizer_code: Option<String>,
}

impl Config {
    pub fn new(mode: Mode, maps: Vec<Map>) -> Self {
        Config { mode, maps, s: Settings::defaults(mode), rules: Rules::default(), tournament: false, duration: None, reset_on_win: true, organizer_code: None }
    }
    pub fn capacity(&self) -> usize {
        if self.mode.teams() { self.s.team_count * self.s.players_per_team } else { self.s.player_count }
    }
}

/// Connection state: what this client already knows about the world.
pub struct Net {
    pub tx: Sender<Bytes>,
    /// As measured by the client, in ms.
    pub ping: i32,
    little_lag: bool,
    /// World tick that the client calls 0.
    pub base: i32,
    pub dots: FxHashSet<i32>,
    lines: FxHashSet<i32>,
    zones: FxHashSet<i32>,
    bullets: FxHashSet<i32>,
    /// The last tower of the player, as far as the client was told.
    anchor: i32,
    center: P,
    streamed: Option<P>,
    /// Things out of view were kept for a camera that has not moved on yet.
    stale: bool,
    dirty: bool,
    /// Has received the init packet at least once.
    in_world: bool,
    /// The minimap as this client shows it: an owner per cell.
    minimap: Vec<i32>,
    pub closed: bool,
}

impl Net {
    pub fn new(tx: Sender<Bytes>) -> Self {
        Net {
            tx,
            ping: 0,
            little_lag: false,
            base: 0,
            dots: FxHashSet::default(),
            lines: FxHashSet::default(),
            zones: FxHashSet::default(),
            bullets: FxHashSet::default(),
            anchor: 0,
            center: (0.0, 0.0),
            streamed: None,
            stale: false,
            dirty: true,
            in_world: false,
            minimap: Vec::new(),
            closed: false,
        }
    }
    /// A client that cannot keep up is dropped rather than buffered forever.
    pub fn send(&mut self, b: Bytes) {
        if !self.closed && self.tx.try_send(b).is_err() {
            self.closed = true;
        }
    }
    fn forget(&mut self) {
        self.dots.clear();
        self.lines.clear();
        self.zones.clear();
        self.bullets.clear();
        self.anchor = 0;
        self.streamed = None;
        self.stale = false;
        self.dirty = true;
    }
}

#[derive(Clone, Copy, Default, PartialEq)]
pub struct Input {
    pub shoot: bool,
    pub moving: bool,
    pub move_dir: f64,
    pub aim: f64,
    pub dist: f64,
}

pub struct CloneBot {
    pub id: i32,
    pub p: P,
    pub v: P,
}

pub struct Player {
    pub id: i32,
    pub name: String,
    pub skin: i32,
    pub badge: u8,
    pub team: i32,
    pub net: Option<Net>,
    /// Has passed the handshake (and team choice, where there is one).
    pub joined: bool,
    pub alive: bool,
    /// Tick of the last death.
    pub died: Option<i32>,
    /// Tournament organizer: invisible, flies freely, sees everything.
    pub ghost: bool,
    pub p: P,
    pub v: P,
    pub input: Input,
    pub skills: [i8; 7],
    pub points: u8,
    pub level: u8,
    pub xp: f64,
    pub score: i32,
    pub max_score: i32,
    pub max_area: f64,
    pub kills: i32,
    pub deaths: i32,
    pub sp: i8,
    pub sp_active: bool,
    pub sp_charge: f64,
    pub sp_left: i32,
    pub teleport: Option<(P, i32)>,
    pub clone: Option<CloneBot>,
    pub anchor: i32,
    pub last_shot: i32,
    last_build: i32,
    /// Tick of the last packet. The client repeats its input every 0.5 s.
    pub last_input: i32,
    /// Tick of the last thing the player really did.
    pub last_active: i32,
    entered: i32,
    last_chat: i32,
    pub spectate: i32,
    pub gear: crate::modes::Gear,
    pub challengers: Vec<i32>,
    /// Arena number while in a duel.
    pub arena: Option<usize>,
    /// Index of the map this player wants next.
    vote: Option<usize>,
}

impl Player {
    /// A clone aims at the cursor of its owner (live).
    pub fn clone_aim(&self, c: &CloneBot) -> f64 {
        let (aim, d) = (self.input.aim, self.input.dist);
        let to = (self.p.0 + aim.cos() * d - c.p.0, self.p.1 + aim.sin() * d - c.p.1);
        if to.0.hypot(to.1) < 1e-6 { aim } else { to.1.atan2(to.0) }
    }
}

pub struct Bullet {
    pub id: i32,
    pub owner: i32,
    /// Player responsible for damage, scoring and bullet cleanup.
    creator: i32,
    /// Helicopter shown firing in packet 13, even if its clone has since expired.
    shooter: i32,
    pub p: P,
    last: P,
    pub v: P,
    pub life: i32,
    since: i32,
    /// Shot during the countdown of a Defuse round.
    pub harmless: bool,
}

impl Bullet {
    /// One that only exists to find out where it would fly.
    pub(crate) fn trial(p: P, v: P) -> Bullet {
        Bullet { id: 0, owner: 0, creator: 0, shooter: 0, p, last: p, v, life: 0, since: 0, harmless: false }
    }

    /// Flies for one tick between these walls; true if it bounces.
    pub(crate) fn fly(&mut self, walls: &[(P, P)]) -> bool {
        self.last = self.p;
        self.p = (self.p.0 + self.v.0 * DT, self.p.1 + self.v.1 * DT);
        walls.iter().any(|w| bounce_wall(self, w.0, w.1))
    }
}

pub struct Throw {
    pub emp: bool,
    pub owner: i32,
    creator: i32,
    pub p: P,
    /// When it explodes.
    pub at: i32,
}

pub const CAUSE_LEFT: u8 = 0;
pub const CAUSE_BULLET: u8 = 1;
pub const CAUSE_WALL: u8 = 2;
pub const CAUSE_COLLISION: u8 = 3;
pub const CAUSE_REMOVED: u8 = 4;
/// The opponent left the duel.
pub const CAUSE_CANCELLED: u8 = 6;
pub const CAUSE_EXPLOSION: u8 = 5;

// Streaming distances around the view centre. Everything within LOAD is sent,
// the server assumes that nothing outside KEEP is known, and the client is told
// to drop what is outside CULL. The gaps absorb movement between updates.
const LOAD: (f64, f64) = (VIEW_WIDTH / 2.0 + 15.0, VIEW_HEIGHT / 2.0 + 15.0);
const KEEP: (f64, f64) = (LOAD.0 + 10.0, LOAD.1 + 10.0);
const CULL: (f64, f64) = (KEEP.0 + 15.0, KEEP.1 + 15.0);
const STREAM_STEP: f64 = 5.0;
/// Organizers fly this many times as fast as a player without upgrades. Our choice:
/// the speed on defly.io is not known.
const ORGANIZER_SPEED: f64 = 3.0;
/// How far bots look around.
pub const BOT_VIEW: f64 = 68.0;

/// Other players are sent when they are in a cell of 4 units at most 10 cells to the
/// side and 6 cells up or down (measured in the live game on 2026-12-23).
fn in_view(center: P, p: P) -> bool {
    let apart = |a: f64, b: f64| ((a / 4.0).floor() - (b / 4.0).floor()).abs();
    apart(center.0, p.0) <= 10.0 && apart(center.1, p.1) <= 6.0
}

pub struct World {
    pub cfg: Config,
    /// Changed settings, used from the next game on.
    pub next: Option<Config>,
    /// Where the next player should start, if there is room.
    pub wish: Option<P>,
    /// Where the walls of the map leave room to fly.
    pub reach: Reach,
    pub map: Map,
    pub map_index: usize,
    pub t: Territory,
    pub players: FxHashMap<i32, Player>,
    /// Tournament FFA joins awaiting the optional organizer command (tick, id).
    pending_ffa: VecDeque<(i32, i32)>,
    pub bullets: Vec<Bullet>,
    pub throws: Vec<Throw>,
    /// Flashbangs of the last seconds: owner, where they were thrown from, tick.
    pub flashes: Vec<(i32, P, i32)>,
    pub tick: i32,
    next_id: i32,
    next_bullet: i32,
    /// Freshly captured areas, sent with the opening animation.
    fresh: FxHashSet<i32>,
    /// The settings for all games; the hub replaces them when they change.
    pub common: Arc<Common>,
    /// Owner of at least 80% of the map.
    pub dominant: i32,
    pub finished: Option<i32>,
    /// The final ranking of a tournament that is over.
    pub settled: Option<Vec<Standing>>,
    /// After a tournament, the players are gone and everything stays where it was,
    /// for organizers to look at.
    pub parked: bool,
    /// Everybody who played in this tournament.
    pub log: Vec<crate::stats::Record>,
    /// Spawning in the land of enemies is fine right now.
    pub invade: bool,
    /// The tournament has ended, and nothing counts anymore.
    pub over: bool,
    minimap_dirty: FxHashSet<i32>,
    /// Tick at which a newcomer last found no place to spawn.
    turned_away: Option<i32>,
    /// Maps (by index) that can be voted for right now.
    pub ballot: Vec<usize>,
    /// Tick at which the tournament began.
    pub started: i32,
    pub round: Round,
    pub duel: Duel,
    seed: u64,
}

fn escape(text: &str) -> String {
    text.replace('&', "&amp;").replace('<', "&lt;").replace('>', "&gt;")
}

impl World {
    pub fn new(cfg: Config) -> Self {
        let seed = std::time::SystemTime::now()
            .duration_since(std::time::UNIX_EPOCH)
            .map_or(1, |d| d.as_nanos() as u64) | 1;
        let map = cfg.maps.first().cloned().unwrap_or_else(|| Map::empty("empty", 800.0, 800.0));
        let mut w = World {
            t: Territory::new(map.bounds),
            map,
            cfg,
            next: None,
            wish: None,
            reach: Reach::default(),
            map_index: 0,
            players: FxHashMap::default(),
            pending_ffa: VecDeque::new(),
            bullets: Vec::new(),
            throws: Vec::new(),
            flashes: Vec::new(),
            tick: 0,
            next_id: 10,
            next_bullet: 1000,
            fresh: FxHashSet::default(),
            common: Arc::default(),
            dominant: 0,
            finished: None,
            settled: None,
            parked: false,
            log: Vec::new(),
            invade: false,
            over: false,
            minimap_dirty: FxHashSet::default(),
            turned_away: None,
            ballot: Vec::new(),
            started: 0,
            round: Round::default(),
            duel: Duel::default(),
            seed,
        };
        w.load_map();
        w
    }

    /// Makes every random choice repeatable (training and tests).
    pub fn set_seed(&mut self, seed: u64) {
        self.seed = seed.wrapping_mul(0x9E37_79B9_7F4A_7C15) | 1;
    }

    /// (Re)builds the terrain from the current map.
    pub fn load_map(&mut self) {
        if self.cfg.mode == Mode::Duel {
            self.load_arenas();
        } else {
            let used = self.t.last_id();
            self.t = Territory::new(self.map.bounds);
            self.t.skip_ids(used);
            let teams = if self.cfg.mode.teams() { self.cfg.s.team_count } else { 0 };
            self.t.load(&self.map.for_teams(teams), (0.0, 0.0));
        }
        self.reach = if matches!(self.cfg.mode, Mode::Ffa | Mode::Team) { Reach::of(&self.t) } else { Reach::default() };
        (self.t.max_line, self.t.min_gap) = (self.cfg.rules.max_wall_length, self.cfg.rules.min_tower_distance);
        self.bullets.clear();
        self.throws.clear();
        self.flashes.clear();
        self.fresh.clear();
        self.turned_away = None;
    }

    /// Newcomers should try another room, because this one has no place for them. An
    /// otherwise empty room does not count: a new one would be just the same.
    pub fn crowded(&self) -> bool {
        self.turned_away.is_some_and(|t| self.tick - t < TURNED_AWAY)
            && self.players.values().any(|p| p.joined && p.net.is_some())
    }

    pub fn rand(&mut self) -> f64 {
        self.seed ^= self.seed << 13;
        self.seed ^= self.seed >> 7;
        self.seed ^= self.seed << 17;
        (self.seed >> 11) as f64 / (1u64 << 53) as f64
    }

    pub fn has_walls(&self) -> bool {
        self.map.dots.iter().any(|d| d.owner == MAP_OWNER)
    }

    /// Who owns what this player builds: the player, or their team.
    pub fn owner_of(&self, p: &Player) -> i32 {
        if self.cfg.mode.teams() { p.team } else { p.id }
    }
    pub fn owner_id(&self, id: i32) -> i32 {
        self.players.get(&id).map_or(0, |p| self.owner_of(p))
    }

    // ---- sending ----

    pub fn send(&mut self, id: i32, b: Bytes) {
        if let Some(n) = self.players.get_mut(&id).and_then(|p| p.net.as_mut()) {
            n.send(b);
        }
    }
    pub fn broadcast(&mut self, b: Bytes) {
        for p in self.players.values_mut() {
            if p.joined || p.ghost {
                if let Some(n) = p.net.as_mut() {
                    n.send(b.clone());
                }
            }
        }
    }
    pub fn send_team(&mut self, team: i32, b: Bytes) {
        for p in self.players.values_mut().filter(|p| p.team == team) {
            if let Some(n) = p.net.as_mut() {
                n.send(b.clone());
            }
        }
    }
    pub fn send_ghosts(&mut self, b: Bytes) {
        for p in self.players.values_mut().filter(|p| p.ghost) {
            if let Some(n) = p.net.as_mut() {
                n.send(b.clone());
            }
        }
    }
    fn near(&mut self, at: P, b: Bytes) {
        for p in self.players.values_mut() {
            if let Some(n) = p.net.as_mut() {
                if in_view(n.center, at) {
                    n.send(b.clone());
                }
            }
        }
    }
    /// Sender 0 is the game itself, which stays in the chat. Lines from -2 are
    /// alerts: a bar at the top for 5 seconds.
    pub fn chat_line(sender: i32, text: &str) -> Bytes {
        W::op(41).i32(sender).str(text).done()
    }

    // The client knows three kinds of messages that are not from a player:
    //
    // - a grey line: what the game itself has to say. It stays in the chat, and
    //   players can turn these lines off.
    // - a red line: written by an admin. It stays in the chat and is always shown.
    // - a banner across the screen for five seconds: what must be noticed right now.
    //   It leaves no trace, so a line usually goes with it.
    //
    // It puts all of them into the page as HTML.

    pub fn info(text: &str) -> Bytes {
        Self::chat_line(0, &escape(text))
    }
    pub fn admin_line(text: &str) -> Bytes {
        Self::chat_line(-1, &format!("Admin: {}", escape(text)))
    }
    pub fn banner(text: &str) -> Bytes {
        Self::chat_line(-2, &escape(text))
    }
    /// Something that changes the game for everybody.
    pub fn alert(&mut self, text: &str) {
        self.broadcast(Self::banner(text));
        self.broadcast(Self::info(text));
    }

    // ---- joining and leaving ----

    pub fn connect(&mut self, tx: Option<Sender<Bytes>>) -> i32 {
        self.next_id += 1;
        let id = self.next_id;
        self.players.insert(id, Player {
            id, name: String::new(), skin: 1, badge: 0, team: 0, net: tx.map(Net::new),
            joined: false, alive: false, ghost: false, p: (0.0, 0.0), v: (0.0, 0.0),
            input: Input::default(), skills: [0; 7], points: 0, level: 0, xp: 0.0, score: 0,
            max_score: 0, max_area: 0.0, kills: 0, deaths: 0, died: None, sp: -1, sp_active: false,
            sp_charge: 0.0, sp_left: 0, teleport: None, clone: None, anchor: 0,
            last_shot: -1000, last_build: -1000, last_input: self.tick, last_active: self.tick, entered: -1000, last_chat: -1000,
            spectate: 0, gear: Default::default(), challengers: Vec::new(), arena: None, vote: None,
        });
        id
    }

    fn handshake(&mut self, id: i32, r: &mut R) -> Option<()> {
        let (name, _session, skin) = (r.str()?, r.str()?, r.i32()?);
        let _games_played = r.i32()?;
        let badge = r.u8().unwrap_or(0);
        let p = self.players.get_mut(&id)?;
        if p.joined || !p.name.is_empty() {
            return None;
        }
        let name = clean(&name, 12);
        p.name = if name.is_empty() { "Player".into() } else { name };
        p.skin = skin.max(1);
        p.badge = badge;
        if self.over {
            return Some(()); // Only organizers still get in.
        }
        self.send_extras(id);
        match self.cfg.mode {
            // The browser sends the organizer code immediately after the normal hello.
            // Give it one full tick to arrive before spawning and recording a player.
            Mode::Ffa if self.cfg.organizer_code.is_some() => self.pending_ffa.push_back((self.tick + 2, id)),
            Mode::Ffa => self.join_ffa(id),
            Mode::Team | Mode::Defuse => self.send_teams(id),
            Mode::Duel => self.enter_lobby(id),
        }
        Some(())
    }

    fn join_ffa(&mut self, id: i32) {
        let Some(p) = self.players.get_mut(&id) else { return };
        if p.joined {
            return; // Already joined as an organizer.
        }
        p.joined = true;
        self.reset_progress(id, 0.0);
        self.announce(id);
        self.enter(id);
    }

    /// Event skins and team looks. The client only takes team names and colors
    /// before it has seen the first team list.
    fn send_extras(&mut self, id: i32) {
        let join = |v: &[u8], by: &str| v.iter().map(u8::to_string).collect::<Vec<_>>().join(by);
        let x = self.cfg.s.clone();
        if !x.random_skins.is_empty() {
            let ids: Vec<String> = x.random_skins.iter().map(i32::to_string).collect();
            self.send(id, W::op(64).str(&ids.join(" ")).done());
        }
        if self.cfg.mode == Mode::Team && !x.team_colors.is_empty() {
            self.send(id, W::op(57).str(&join(&x.team_colors, "-")).done());
        }
        if self.cfg.mode == Mode::Team && !x.team_names.is_empty() {
            self.send(id, W::op(59).str(&x.names().join(";")).done());
        }
    }

    /// Names, skins and teams of everybody in the game.
    pub fn send_metas(&mut self, id: i32) {
        let mut metas: Vec<Bytes> = self.players.values().filter(|p| p.joined).map(|p| self.meta(p)).collect();
        metas.extend(self.players.values().filter_map(|p| self.clone_metas(p)).flatten());
        for m in metas {
            self.send(id, m);
        }
    }

    /// Gives a player the level that `xp` buys, with every point unspent.
    pub fn reset_progress(&mut self, id: i32, xp: f64) {
        let start = self.cfg.s.respawn_xp as f64;
        let Some(p) = self.players.get_mut(&id) else { return };
        p.xp = xp.max(start);
        p.level = level_for_xp(p.xp).0;
        p.points = p.level;
        p.skills = [0; 7];
        p.score = 0;
        p.max_score = 0;
        p.max_area = 0.0;
        p.sp = -1;
    }

    /// What a player looks like. In Defuse that is the vehicle, never a skin.
    pub fn skin(&self, p: &Player) -> i32 {
        if self.cfg.mode == Mode::Defuse { crate::modes::VEHICLE_SKIN[p.gear.vehicle as usize] } else { p.skin }
    }

    pub fn meta(&self, p: &Player) -> Bytes {
        // The camera's helicopter is invisible, but its name is drawn separately.
        let name = if p.ghost { "" } else { &p.name };
        W::op(29).i32(p.id).str(name).i32(self.skin(p)).i32(self.owner_team(p)).u8(p.badge).done()
    }
    /// Tells whose clone it is, and that it looks like its owner.
    fn clone_metas(&self, p: &Player) -> Option<[Bytes; 2]> {
        let id = p.clone.as_ref()?.id;
        Some([
            W::op(25).i32(id).i32(p.id).done(),
            W::op(29).i32(id).str(&p.name).i32(self.skin(p)).i32(self.owner_team(p)).u8(p.badge).done(),
        ])
    }
    fn owner_team(&self, p: &Player) -> i32 {
        if p.ghost || self.cfg.mode.teams() { p.team } else { -1 }
    }
    /// Tells everybody else who this is; the player learns it after the init packet.
    pub fn announce(&mut self, id: i32) {
        let b = self.meta(&self.players[&id]);
        for p in self.players.values_mut().filter(|p| p.id != id && (p.joined || p.ghost)) {
            if let Some(n) = p.net.as_mut() {
                n.send(b.clone());
            }
        }
    }

    /// Puts a joined player into the world and sends the full opening sequence.
    pub fn enter(&mut self, id: i32) {
        let blocked = self.dominant != 0 && self.owner_id(id) != self.dominant;
        let at = self.spawn_point(id).filter(|_| !blocked);
        let tick = self.tick;
        let Some(p) = self.players.get_mut(&id) else { return };
        let Some(at) = at else {
            // Packet 1 makes the client try again: a newcomer reconnects or picks
            // the team again, a dead player asks to respawn.
            p.alive = false;
            if p.net.as_ref().is_some_and(|n| !n.in_world) {
                p.joined = false;
                self.turned_away = Some(tick);
            }
            return self.send(id, Bytes::from_static(&[1]));
        };
        p.alive = true;
        p.p = at;
        p.v = (0.0, 0.0);
        p.input = Input::default();
        p.sp_active = false;
        p.sp_charge = 0.0;
        p.teleport = None;
        p.clone = None;
        p.anchor = 0;
        p.spectate = 0;
        p.last_input = tick;
        p.entered = tick;
        p.last_shot = tick - 1000;
        if let Some(n) = p.net.as_mut() {
            n.base = tick;
            n.forget();
            n.center = at;
        }
        self.record_life(id);
        let first = self.players[&id].net.as_ref().is_some_and(|n| !n.in_world);
        self.send_init(id);
        self.send_minimap(id, true);
        self.sync_level(id, false);
        if self.superpower_ready(self.players[&id].level) {
            self.send(id, Bytes::from_static(&[23]));
        }
        self.send_metas(id);
        self.stream(id);
        self.send(id, W::op(12).i32(0).done());
        self.send_leaderboard(Some(id));
        self.send_respawn_level(id);
        if first {
            self.welcome(id);
        }
    }

    pub fn welcome(&mut self, id: i32) {
        if !self.common.welcome_message.is_empty() {
            let b = Self::info(&self.common.welcome_message);
            self.send(id, b);
        }
    }

    pub fn send_init(&mut self, id: i32) {
        if let Some(k) = self.map.koth {
            self.send(id, W::op(56).f32(k.x0).f32(k.y0).f32(k.x1).f32(k.y1).done());
        }
        let (s, r) = (self.cfg.s.clone(), self.cfg.rules.clone());
        // Bit 1 keeps minimap updates off the walls.
        let walls = self.has_walls() && s.send_walls_minimap;
        let flags = s.disable_teammates_positions as u8 | (walls as u8) << 1;
        let p = self.players.get_mut(&id).unwrap();
        if let Some(n) = p.net.as_mut() {
            n.in_world = true;
        }
        let p = &self.players[&id];
        let b = self.map.bounds;
        let (bw, bh) = if self.cfg.mode == Mode::Duel { (self.t.bounds.w, self.t.bounds.h) } else { (b.w, b.h) };
        let base = p.net.as_ref().map_or(0, |n| n.base);
        // The client uses these three only for its own flight.
        let f = if p.ghost { ORGANIZER_SPEED } else { 1.0 };
        let mut w = W::op(2)
            .i32(id).i32(self.tick - base).f32(bw).f32(bh)
            .f32(PLAYER_SIZE).f32(DOT_RADIUS).f32(BULLET_RADIUS).f32(PLAYER_RADIUS).f32(WALL_WIDTH)
            .f32(r.player_speed * f).f32(r.player_acceleration * f).f32(r.player_friction * f).f32(r.min_tower_distance).f32(r.max_wall_length)
            .f32(VIEW_WIDTH).f32(VIEW_HEIGHT).f32(p.p.0).f32(p.p.1)
            .i32(if p.ghost || self.cfg.mode.teams() { p.team } else { 0 })
            .i32(b.shape as i32)
            .u8(1).u8(flags)
            .raw(&s.max_skill_upgrade)
            .u8(s.superpower_list.len() as u8).raw(&s.superpower_list)
            .u8(r.superpower_duration.len() as u8);
        for (d, c) in r.superpower_duration.iter().zip(r.superpower_cooldown) {
            w = w.f32(*d).f32(c);
        }
        self.send(id, w.done());
    }

    /// A player of this level may pick a superpower.
    fn superpower_ready(&self, level: u8) -> bool {
        let s = &self.cfg.s;
        self.cfg.mode != Mode::Defuse && level >= s.superpower_level && !s.superpower_list.is_empty()
    }

    pub fn leave(&mut self, id: i32) {
        if self.cfg.mode == Mode::Duel {
            self.leave_duel(id);
        }
        self.record_leaving(id);
        if self.over && self.players.get(&id).is_some_and(|p| p.joined && !p.ghost) {
            return self.stand_still(id);
        }
        let Some(p) = self.players.remove(&id) else { return };
        let ffa = self.cfg.mode == Mode::Ffa && p.joined && !p.ghost;
        if ffa || self.cfg.mode.teams() && p.alive {
            self.broadcast(W::op(10).i32(id).u8(CAUSE_LEFT).i32(0).f32(0.0).done());
        }
        if self.cfg.mode.teams() && p.joined && !p.ghost && !self.cfg.s.disable_join_log {
            self.send_team(p.team, W::op(39).str(&format!("{} left your team", p.name)).done());
        }
        self.unfollow(id); // After packet 10, which leaves the camera where they were.
        if ffa {
            self.wipe(id);
        }
    }

    /// The player is gone, but stays visible with everything they built.
    fn stand_still(&mut self, id: i32) {
        let Some(p) = self.players.get_mut(&id) else { return };
        p.net = None;
        p.v = (0.0, 0.0);
        p.input = Input::default();
        p.teleport = None;
    }

    /// Clears everything an owner built. The clients were already told by a
    /// death or wipe packet, so their own copies are gone.
    pub fn wipe(&mut self, owner: i32) {
        self.flush_events(0);
        self.t.wipe(owner);
        self.flush_events(owner);
    }

    // ---- messages from clients ----

    pub fn message(&mut self, id: i32, data: &[u8]) {
        let _ = self.handle(id, data);
    }

    fn handle(&mut self, id: i32, data: &[u8]) -> Option<()> {
        let mut r = R(data);
        let op = r.u8()?;
        if op == 1 {
            return self.handshake(id, &mut r);
        }
        if op == 99 {
            if self.over && self.players.get(&id).is_some_and(|p| !p.ghost) {
                self.send(id, Self::banner("This tournament is over. Only its organizer can inspect the final map."));
                self.leave(id);
                return Some(());
            }
            self.send(id, Bytes::from_static(&[99]));
            return Some(());
        }
        let tick = self.tick;
        let p = self.players.get_mut(&id)?;
        if p.name.is_empty() || (self.over && !p.joined && op != 128) {
            if self.over && !p.joined {
                self.send(id, Self::banner("This tournament is over. Only its organizer can inspect the final map."));
                self.leave(id);
            }
            return None;
        }
        p.last_input = tick;
        // The client repeats its input, and looks for somebody else to watch, by itself.
        if !matches!(op, 2 | 12) {
            p.last_active = tick;
        }
        match op {
            2 => {
                let flags = r.u8()?;
                let (move_dir, aim) = (r.f32()?, r.f32()?);
                let ping = r.i16()? as i32;
                let d = r.distance()?.clamp(0.0, 200.0);
                let shoot = flags & 1 != 0;
                if let Some(n) = &mut p.net {
                    // 0 means that the client has not measured it yet.
                    (n.ping, n.little_lag) = (ping, self.common.little_lag(ping, n.little_lag));
                }
                let input = Input { shoot, moving: flags & 2 != 0, move_dir, aim, dist: d };
                // Entering the game resets the input of the client, which is no activity.
                if input != p.input && tick - p.entered > TICK_RATE {
                    p.last_active = tick;
                }
                p.input = input;
                if p.ghost && p.input.moving {
                    p.spectate = 0; // The client lets go of the camera by itself.
                }
                self.send(id, Bytes::from_static(&[3]));
                if self.can_act(id) {
                    self.link_under_cursor(id);
                }
            }
            4 => {
                let skin = r.i32().unwrap_or(0);
                let over = self.dominant != 0 && self.dominant != self.owner_id(id);
                let p = self.players.get_mut(&id)?;
                if p.joined && !p.alive && !p.ghost && over {
                    self.send(id, Bytes::from_static(&[55]));
                    return None;
                }
                if p.joined && !p.alive && !p.ghost && matches!(self.cfg.mode, Mode::Ffa | Mode::Team) {
                    if skin > 0 {
                        p.skin = skin;
                    }
                    let xp = p.xp;
                    self.reset_progress(id, xp);
                    self.announce(id);
                    self.enter(id);
                }
            }
            5 => {
                let i = r.u8()? as usize;
                let caps = self.cfg.s.max_skill_upgrade;
                let p = self.players.get_mut(&id)?;
                if self.cfg.mode != Mode::Defuse && i < 7 && p.alive && p.points > 0 && (p.skills[i] as u8) < caps[i] {
                    p.skills[i] += 1;
                    p.points -= 1;
                    self.sync_level(id, true);
                }
            }
            6 => {
                let s = r.u8()?;
                let level = p.level;
                let allowed = self.superpower_ready(level) && self.cfg.s.superpower_list.contains(&s);
                let p = self.players.get_mut(&id)?;
                if allowed && p.alive && p.sp < 0 {
                    p.sp = s as i8;
                    p.sp_charge = 100.0;
                    self.send_charge(id);
                }
            }
            7 => {
                let (dir, d) = (r.f32()?, r.distance()?);
                // An EMP flies even during the countdown (live).
                if self.can_act(id) || self.cfg.mode == Mode::Defuse && self.players[&id].alive {
                    self.use_superpower(id, dir, d);
                }
            }
            8 if self.cfg.mode.teams() => {
                let t = r.i32()?;
                self.choose_team(id, t);
            }
            9 if self.cfg.mode.teams() && !p.joined => {
                self.send_teams(id);
            }
            10 => {
                let text = clean(&r.str()?, 100);
                let muted = self.common.disable_chat && !p.ghost;
                if !muted && !text.is_empty() && tick - p.last_chat >= TICK_RATE && (p.joined || p.ghost) {
                    p.last_chat = tick;
                    let (team, ghost) = (p.team, p.ghost);
                    let b = if ghost { Self::admin_line(&text) } else { Self::chat_line(id, &text) };
                    if self.cfg.mode.teams() && !ghost {
                        self.send_team(team, b.clone());
                        self.send_ghosts(b);
                    } else {
                        self.broadcast(b);
                    }
                }
            }
            11 if self.cfg.mode == Mode::Defuse => {
                let (item, sell) = (r.u8()?, r.u8().unwrap_or(0) == 1);
                self.trade(id, item, sell);
            }
            12 => {
                let (dir, target) = (r.u8()?, r.i32());
                if !p.alive {
                    self.spectate(id, dir, target);
                }
            }
            13 => {
                let map = r.u8()? as usize;
                if p.joined && self.ballot.contains(&map) {
                    p.vote = Some(map);
                }
            }
            14 if self.cfg.mode == Mode::Duel => {
                let t = r.i32()?;
                self.challenge(id, t);
            }
            15 if self.cfg.mode == Mode::Duel => {
                let (from, yes) = (r.i32()?, r.u8()? == 1);
                self.answer(id, from, yes);
            }
            16 if self.can_act(id) => self.build(id),
            128 => {
                let (cmd, code) = (r.u8()?, r.str().unwrap_or_default());
                self.organize(id, cmd, &code);
            }
            _ => {}
        }
        Some(())
    }

    /// Organizer tools used by the client's tournament mode.
    fn organize(&mut self, id: i32, cmd: u8, code: &str) {
        let valid = self.cfg.organizer_code.as_deref().is_some_and(|c| !c.is_empty() && c == code);
        if cmd == 1 && !valid && !self.players[&id].ghost {
            // The client now believes that it is an organizer, so it cannot play here.
            self.send(id, Self::banner("This organizer code does not belong to this game."));
            return self.leave(id);
        }
        if cmd == 1 {
            self.send_extras(id);
            if self.players[&id].joined && !self.cfg.mode.teams() {
                let owner = self.owner_id(id);
                self.broadcast(W::op(52).i32(owner).done());
                self.wipe(owner);
            }
            self.log.retain(|r| r.id != id);
            let p = self.players.get_mut(&id).unwrap();
            (p.ghost, p.alive, p.joined) = (true, false, true);
            p.badge = 0;
            p.team = MAP_OWNER; // The client lets this team fly through walls.
            p.p = self.map.bounds.center();
            self.announce(id);
            self.show_world(id);
            let state = if self.over { "The tournament is over. Everything stays as it was." } else { "You are an invisible organizer." };
            self.send(id, Self::info(state));
            // The chat shows 10 lines at most, so related keys share one.
            let teams = self.cfg.mode.teams();
            let mut keys = vec!["O: next player, move to let go. R: best player", "R also happens every minute. T: stop that"];
            if teams {
                keys.push("H: list the teams, also every minute. Y: stop that");
            }
            keys.push(if teams { "M or F: larger minimap. J: territory of the teams. I: FPS" } else { "M or F: larger minimap. I: FPS" });
            if !self.over {
                keys.push("N: RESTART the game for everybody");
            }
            for k in keys {
                self.send(id, Self::info(k));
            }
        }
        if self.players.get(&id).is_none_or(|p| !p.ghost) {
            return;
        }
        match cmd {
            // Sent by a key, and 3 s after the followed player is gone.
            2 => self.spectate(id, 0, None),
            // Sent every minute, to move the camera on to the action.
            5 => {
                let now = self.players[&id].spectate;
                let best = self.players.values().filter(|p| p.alive && p.id != now)
                    .max_by_key(|p| (p.score, -p.id)).map(|p| p.id);
                if best.is_some() {
                    self.spectate(id, 0, best);
                }
            }
            6 if self.cfg.mode == Mode::Defuse => self.start_round(),
            6 if self.over => {}
            6 => {
                // Everything starts over, after a warm-up for example.
                self.started = self.tick;
                self.log.clear();
                self.new_game();
            }
            8 if self.cfg.mode.teams() => self.send_teams(id),
            _ => {}
        }
    }

    /// (Re)sends everything to an organizer.
    pub fn show_world(&mut self, id: i32) {
        let tick = self.tick;
        let p = self.players.get_mut(&id).unwrap();
        p.spectate = 0;
        if let Some(n) = p.net.as_mut() {
            n.base = tick;
            n.forget();
        }
        self.send_init(id);
        self.send_minimap(id, true);
        self.send_metas(id);
        self.stream(id);
        self.send_leaderboard(Some(id));
    }

    /// Alive and not held in place by a countdown.
    pub fn can_act(&self, id: i32) -> bool {
        self.players.get(&id).is_some_and(|p| p.alive && !self.frozen(p))
    }

    // ---- building ----

    fn cursor(&self, p: &Player) -> P {
        let reach = build_range(p.skills[BUILD] as i32);
        let d = if p.input.dist > 0.0 { p.input.dist.min(reach) } else { reach }.max(0.0);
        self.t.bounds.clamp((p.p.0 + p.input.aim.cos() * d, p.p.1 + p.input.aim.sin() * d))
    }

    fn own_dot_near(&self, owner: i32, at: P, radius: f64) -> Option<i32> {
        let mut ids = Vec::new();
        self.t.dots_in(&Rect::around(at, radius, radius), &mut ids);
        ids.into_iter()
            .map(|i| (dist(self.t.dots[&i].p, at), i))
            .filter(|&(d, i)| d <= radius && self.t.dots[&i].owner == owner)
            .min_by(|a, b| a.0.total_cmp(&b.0))
            .map(|x| x.1)
    }

    pub fn set_anchor(&mut self, id: i32, dot: i32) {
        if let Some(p) = self.players.get_mut(&id) {
            p.anchor = dot; // stream() tells the client.
        }
    }

    fn lay(&mut self, owner: i32, id: i32, from: i32, steps: Vec<Option<i32>>, end: i32) {
        let mut at = from;
        for s in steps {
            let next = s.unwrap_or(end);
            self.t.add_line(owner, id, at, next);
            at = next;
        }
    }

    pub fn build(&mut self, id: i32) {
        let tick = self.tick;
        let p = self.players.get_mut(&id).unwrap();
        if tick - p.last_build < BUILD_COOLDOWN {
            return;
        }
        p.last_build = tick;
        let p = &self.players[&id];
        let at = self.cursor(p);
        let owner = self.owner_of(p);
        let (hp, shield) = (dot_health(p.skills[HEALTH] as i32), self.cfg.s.shield(p.skills[SHIELD] as i32));
        let anchor = if self.t.dots.contains_key(&p.anchor) { p.anchor } else { 0 };

        if let Some(dot) = self.own_dot_near(owner, at, DOT_SELECT_RADIUS) {
            let rested = self.t.dots[&dot].repaired.is_none_or(|t| tick - t >= self.cfg.rules.repair_cooldown);
            if rested && self.cfg.rules.upgrade_on_repair {
                self.t.upgrade(dot, hp, shield, tick);
            } else if rested {
                self.t.repair(dot, tick);
            }
            if anchor == 0 || anchor == dot || self.t.linked(anchor, dot) {
                return self.set_anchor(id, dot);
            }
            match self.t.route(anchor, Some(dot), self.t.dots[&dot].p, owner) {
                Ok(steps) => {
                    self.lay(owner, id, anchor, steps, dot);
                    self.set_anchor(id, dot);
                }
                Err(e) => {
                    self.send(id, W::op(5).u8(e.code()).done());
                    if e == BuildError::TooLong {
                        self.set_anchor(id, dot);
                    }
                }
            }
            return;
        }
        if let Err(e) = self.t.can_place(at) {
            return self.send(id, W::op(5).u8(e.code()).done());
        }
        let plan = (anchor != 0).then(|| self.t.route(anchor, None, at, owner));
        let dot = self.t.add_dot(owner, id, at, hp, shield, tick);
        match plan {
            Some(Ok(steps)) => self.lay(owner, id, anchor, steps, dot),
            Some(Err(e)) => self.send(id, W::op(5).u8(e.code()).done()),
            None => {}
        }
        self.set_anchor(id, dot);
    }

    /// Own towers are connected without a click when the point where the build range
    /// ends (or the cursor, if it is closer) passes over them. The touched tower is
    /// the start of the next wall, even if this wall is not possible.
    fn link_under_cursor(&mut self, id: i32) {
        let p = &self.players[&id];
        let (anchor, owner) = (p.anchor, self.owner_of(p));
        let Some(dot) = self.own_dot_near(owner, self.cursor(p), 1.5) else { return };
        if dot == anchor {
            return;
        }
        if self.t.dots.contains_key(&anchor) && !self.t.linked(anchor, dot) {
            if let Ok(steps) = self.t.route(anchor, Some(dot), self.t.dots[&dot].p, owner) {
                self.lay(owner, id, anchor, steps, dot);
            }
        }
        self.set_anchor(id, dot);
    }

    // ---- superpowers ----

    pub fn send_charge(&mut self, id: i32) {
        let p = &self.players[&id];
        self.send(id, W::op(24).f32(p.sp_charge).u8(p.sp_active as u8).done());
    }

    fn landing(&self, from: P, dir: f64, d: f64, max: f64) -> P {
        let d = d.clamp(0.0, max); // no shortest distance (live)
        self.t.bounds.clamp((from.0 + dir.cos() * d, from.1 + dir.sin() * d))
    }

    pub fn throw(&mut self, id: i32, emp: bool, dir: f64, d: f64) {
        let p = &self.players[&id];
        let (from, owner) = (p.p, self.owner_of(p));
        let to = self.landing(from, dir, d, THROW_RANGE);
        let (op, fuse) = if emp { (43, EMP_FUSE) } else { (53, GRENADE_FUSE) };
        self.throws.push(Throw { emp, owner, creator: id, p: to, at: self.tick + fuse });
        self.near(from, W::op(op).i32(id).f32(from.0).f32(from.1).f32(to.0).f32(to.1).done());
    }

    fn use_superpower(&mut self, id: i32, dir: f64, d: f64) {
        if self.cfg.mode == Mode::Defuse {
            return self.use_emp(id, dir, d);
        }
        let tick = self.tick;
        let p = &self.players[&id];
        if p.sp < 0 || p.sp_active || p.sp_charge < 100.0 {
            return;
        }
        let from = p.p;
        match p.sp {
            SP_TELEPORT => {
                let to = self.landing(from, dir, d, TELEPORT_RANGE);
                if self.off_limits(to) {
                    return self.send_charge(id);
                }
                // The client's animation jumps after half the duration.
                let delay = (self.cfg.rules.superpower_duration[SP_TELEPORT as usize] * 30.0) as i32;
                self.players.get_mut(&id).unwrap().teleport = Some((to, tick + delay));
                self.broadcast(W::op(27).i32(id).f32(to.0).f32(to.1).done());
            }
            SP_FLASH => {
                let to = self.landing(from, dir, d, THROW_RANGE);
                let owner = self.owner_id(id);
                self.flashes.retain(|f| tick - f.2 < 10 * TICK_RATE);
                self.flashes.push((owner, from, tick));
                self.near(from, W::op(26).i32(id).f32(from.0).f32(from.1).f32(to.0).f32(to.1).done());
            }
            SP_GRENADE => self.throw(id, false, dir, d),
            SP_CLONE => {
                let cid = 100_000 + id;
                let p = self.players.get_mut(&id).unwrap();
                p.clone = Some(CloneBot { id: cid, p: from, v: p.v });
                for b in self.clone_metas(&self.players[&id]).into_iter().flatten() {
                    self.broadcast(b);
                }
            }
            _ => {}
        }
        let p = self.players.get_mut(&id).unwrap();
        p.sp_active = true;
        // The next charge starts at once, as in the client and the live game.
        p.sp_charge = 0.0;
        p.sp_left = match p.sp {
            SP_FLASH | SP_GRENADE => 0, // Thrown, and that is it.
            sp => (self.cfg.rules.superpower_duration[sp as usize] * 60.0) as i32,
        };
        self.send_charge(id);
    }

    fn tick_superpower(&mut self, id: i32) {
        let tick = self.tick;
        let p = self.players.get_mut(&id).unwrap();
        if let Some((to, at)) = p.teleport {
            p.v = (0.0, 0.0);
            if tick >= at {
                p.p = to;
                p.teleport = None;
            }
        }
        if p.sp < 0 {
            return;
        }
        let full = p.sp_charge >= 100.0;
        if !full {
            let step = 100.0 / (self.cfg.rules.superpower_cooldown[p.sp as usize] * 60.0);
            p.sp_charge = (p.sp_charge + step).min(100.0);
        }
        let mut changed = !full && p.sp_charge >= 100.0;
        if p.sp_active {
            p.sp_left -= 1;
            if p.sp_left <= 0 {
                p.sp_active = false;
                changed = true;
            }
        }
        // The client counts on its own in between.
        if changed {
            if !self.players[&id].sp_active {
                self.kill_clone(id, 0, 0);
            }
            self.send_charge(id);
        }
    }

    // ---- movement ----

    #[allow(clippy::too_many_arguments)]
    fn drive(s: &Rules, p: &mut P, v: &mut P, moving: bool, dir: f64, f: f64, dt: f64, solid: bool, t: &Territory, near: &mut Vec<i32>) {
        let (top, acceleration, friction) = (s.player_speed, s.player_acceleration, s.player_friction);
        let last = *p;
        if moving {
            v.0 += dir.cos() * acceleration * f * dt;
            v.1 += dir.sin() * acceleration * f * dt;
        } else {
            let s = v.0.hypot(v.1);
            let k = if s > 1e-9 { (s - friction * f * dt).max(0.0) / s } else { 0.0 };
            *v = (v.0 * k, v.1 * k);
        }
        let s = v.0.hypot(v.1);
        let max = top * f;
        if s > max {
            *v = (v.0 / s * max, v.1 / s * max);
        }
        *p = t.bounds.clamp((p.0 + v.0 * dt, p.1 + v.1 * dt));
        if solid && (v.0 != 0.0 || v.1 != 0.0) {
            Self::slide(p, last, t, near);
        }
    }

    /// Helicopters slide along map walls, pushed back exactly as the client predicts.
    fn slide(p: &mut P, last: P, t: &Territory, near: &mut Vec<i32>) {
        t.lines_in(&Rect::around(*p, 1.0, 1.0), near);
        for l in near.iter() {
            let l = &t.lines[l];
            if l.owner != MAP_OWNER {
                continue;
            }
            let c = closest_on_segment(*p, l.pa, l.pb);
            let d = dist(c, *p);
            if d < PLAYER_WALL_RADIUS && d > 1e-9 {
                let n = ((c.0 - p.0) / d, (c.1 - p.1) / d);
                *p = t.bounds.clamp((last.0 - n.0 * WALL_WIDTH * 0.25, last.1 - n.1 * WALL_WIDTH * 0.25));
                break;
            }
        }
    }

    pub(crate) fn move_players(&mut self) {
        let hz = self.common.movement_hz;
        if hz < TICK_RATE && self.tick % (TICK_RATE / hz) != 0 {
            return;
        }
        let dt = 1.0 / hz as f64;
        let mut near = Vec::new();
        let frozen: FxHashSet<i32> = self.players.values().filter(|p| self.frozen(p)).map(|p| p.id).collect();
        let at: FxHashMap<i32, P> = if self.players.values().any(|p| p.ghost) {
            self.players.values().filter(|p| p.alive).map(|p| (p.id, p.p)).collect()
        } else {
            FxHashMap::default()
        };
        for p in self.players.values_mut() {
            if p.ghost {
                let i = p.input;
                match at.get(&p.spectate) {
                    // Stays with the followed player, to take over from there.
                    Some(at) => (p.p, p.v) = (*at, (0.0, 0.0)),
                    None => Self::drive(&self.cfg.rules, &mut p.p, &mut p.v, i.moving, i.move_dir, ORGANIZER_SPEED, dt, false, &self.t, &mut near),
                }
                continue;
            }
            if !p.alive || frozen.contains(&p.id) || p.teleport.is_some() {
                continue;
            }
            let boost = if p.sp_active && p.sp == SP_SPEED { 1.5 } else { 1.0 };
            let f = speed_factor(p.skills[SPEED] as i32).max(0.1) * boost;
            let i = p.input;
            // Whoever loses the connection stops instead of crashing into a wall
            // (changelog of 2019-01-31). The client repeats its input every 0.5 s.
            let lost = p.net.is_some() && self.tick - p.last_input > CONNECTION_LOST;
            Self::drive(&self.cfg.rules, &mut p.p, &mut p.v, i.moving && !lost, i.move_dir, f, dt, true, &self.t, &mut near);
            if let Some(c) = p.clone.as_mut() {
                // The clone has the speed of its owner, mirrored unless the owner shoots (live).
                let turn = if i.shoot { 1.0 } else { -1.0 };
                let last = c.p;
                c.v = (p.v.0 * turn, p.v.1 * turn);
                c.p = self.t.bounds.clamp((c.p.0 + c.v.0 * dt, c.p.1 + c.v.1 * dt));
                Self::slide(&mut c.p, last, &self.t, &mut near);
            }
        }
    }

    // ---- shooting ----

    fn shoot(&mut self, id: i32) {
        let tick = self.tick;
        let p = &self.players[&id];
        if !p.input.shoot {
            return;
        }
        if tick - p.last_shot < self.reload_of(p) {
            return;
        }
        let harmless = self.warming_up();
        let owner = self.owner_of(p);
        let speed = bullet_speed(self.cfg.rules.bullet_speed, p.skills[BULLET_SPD] as i32);
        let life = bullet_lifetime(self.cfg.rules.bullet_lifetime, p.skills[RANGE] as i32);
        let from = std::iter::once((id, p.p, p.input.aim))
            .chain(p.clone.as_ref().map(|c| (c.id, c.p, p.clone_aim(c))));
        let (far, wide) = DUAL_OFFSET;
        let starts: &[(f64, f64)] =
            if p.sp_active && p.sp == SP_DUAL { &[(far, -wide), (far, wide)] } else { &[(BULLET_SPAWN_OFFSET, 0.0)] };
        let turns = self.spread(id);
        for (shooter, at, aim) in from {
            for turn in &turns {
                let (s, c) = (aim + turn).sin_cos();
                for &(d, a) in starts {
                    self.next_bullet += 1;
                    let q = (at.0 + (aim + turn + a).cos() * d, at.1 + (aim + turn + a).sin() * d);
                    self.bullets.push(Bullet {
                        id: self.next_bullet, owner, creator: id, shooter, p: q, last: q,
                        v: (c * speed, s * speed), life, since: tick, harmless,
                    });
                    let i = self.bullets.len() - 1;
                    self.show_bullet(i, true);
                }
            }
        }
        self.players.get_mut(&id).unwrap().last_shot = tick;
    }

    /// Sends a bullet to every client near it; `force` repeats it after a bounce.
    fn show_bullet(&mut self, i: usize, force: bool) {
        let b = &self.bullets[i];
        for p in self.players.values_mut() {
            let Some(n) = p.net.as_mut() else { continue };
            let known = n.bullets.contains(&b.id);
            let seen = Rect::around(n.center, LOAD.0, LOAD.1).has(b.p);
            if seen && (!known || force) || known && force {
                n.bullets.insert(b.id);
                let w = W::op(13)
                    .i32(self.tick - n.base).i32(b.id).i32(b.owner).i32(b.shooter)
                    .f32(b.p.0).f32(b.p.1).f32(b.v.0).f32(b.v.1).i32(b.life);
                n.send(w.done());
            }
        }
    }

    pub(crate) fn hide_bullet(&mut self, id: i32, tell: bool) { // pub(crate) for the pirates
        let b = W::op(14).i32(id).done();
        for p in self.players.values_mut() {
            if let Some(n) = p.net.as_mut() {
                if n.bullets.remove(&id) && tell {
                    n.send(b.clone());
                }
            }
        }
    }

    /// Removes everything these players have shot or thrown.
    pub fn clear_shots(&mut self, by: [i32; 2]) {
        let (gone, stay): (Vec<Bullet>, Vec<Bullet>) = std::mem::take(&mut self.bullets).into_iter().partition(|b| by.contains(&b.creator));
        self.bullets = stay;
        self.throws.retain(|t| !by.contains(&t.creator));
        for b in gone {
            self.hide_bullet(b.id, true);
        }
    }

    fn move_bullets(&mut self) {
        let mut all = std::mem::take(&mut self.bullets);
        let mut near = Vec::new();
        let mut bounced = Vec::new();
        let tick = self.tick;
        // (owner, player, position, is clone)
        let targets: Vec<(i32, i32, P, bool)> = self.players.values().filter(|p| p.alive).flat_map(|p| {
            let o = self.owner_of(p);
            std::iter::once((o, p.id, p.p, false)).chain(p.clone.as_ref().map(|c| (o, p.id, c.p, true)))
        }).collect();
        all.retain_mut(|b| {
            b.life -= 1;
            if b.life <= 0 {
                self.hide_bullet(b.id, false); // The client expires it by itself.
                return false;
            }
            b.last = b.p;
            b.p = (b.p.0 + b.v.0 * DT, b.p.1 + b.v.1 * DT);

            for &(owner, id, at, clone) in &targets {
                if owner != b.owner && !b.harmless && dist_to_segment(at, b.last, b.p) <= PLAYER_RADIUS + BULLET_RADIUS {
                    if !self.players.get(&id).is_some_and(|p| p.alive && (!clone || p.clone.is_some())) {
                        continue;
                    }
                    self.hide_bullet(b.id, true);
                    if clone {
                        self.kill_clone(id, CAUSE_BULLET, b.creator);
                    } else {
                        self.hit_player(id, CAUSE_BULLET, b.creator);
                    }
                    return false;
                }
            }

            let r = DOT_RADIUS + BULLET_RADIUS;
            self.t.dots_in(&Rect::of(&[b.last, b.p]).grow(r), &mut near);
            for &i in &near {
                let d = &self.t.dots[&i];
                if d.owner == b.owner || dist_to_segment(d.p, b.last, b.p) >= r {
                    continue;
                }
                if self.t.shield_active(d, tick) {
                    if bounce_circle(b, d.p, r) {
                        bounced.push(b.id);
                    }
                    break;
                }
                if d.owner == MAP_OWNER || b.harmless {
                    self.hide_bullet(b.id, true);
                } else {
                    self.hit_dot(i, b.id, b.creator, 1);
                }
                return false;
            }
            self.t.lines_in(&Rect::of(&[b.last, b.p]).grow(0.5), &mut near);
            for i in &near {
                let l = &self.t.lines[i];
                if l.owner != b.owner && bounce_wall(b, l.pa, l.pb) {
                    bounced.push(b.id);
                    break;
                }
            }
            true
        });
        all.append(&mut self.bullets);
        self.bullets = all;
        let late = tick % 4 == 0;
        for i in 0..self.bullets.len() {
            if bounced.contains(&self.bullets[i].id) {
                self.bullets[i].since = tick;
                self.show_bullet(i, true);
            } else if late {
                self.show_bullet(i, false);
            }
        }
    }

    /// Damages a tower; the one who breaks it gets the reward.
    fn hit_dot(&mut self, dot: i32, bullet: i32, by: i32, damage: u8) {
        self.hide_bullet(bullet, false); // Packets 9 and 22 remove the bullet.
        self.reward_damage(by, damage);
        // Every hit counts, also on towers that stand it (measured in the live game).
        self.add_xp(by, DOT_XP * damage as f64);
        let d = self.t.dots.get_mut(&dot).unwrap();
        d.hp = d.hp.saturating_sub(damage);
        if d.hp > 0 {
            return self.broadcast(W::op(22).i32(dot).i32(bullet).done());
        }
        self.t.destroy_dot(dot, bullet);
        if let Some(r) = self.record(by) {
            r.dots += 1;
        }
        self.award(by, DOT_SCORE, 0.0);
    }

    /// A bullet or explosion hits a helicopter; a shield absorbs it once.
    pub fn hit_player(&mut self, id: i32, cause: u8, by: i32) {
        let p = self.players.get_mut(&id).unwrap();
        if p.sp_active && p.sp == SP_SHIELD {
            p.sp_active = false; // The recharge goes on (live).
            return self.send_charge(id);
        }
        if self.cfg.mode == Mode::Defuse && self.break_gear_shield(id) {
            return;
        }
        self.kill(id, cause, by, by);
    }

    /// Destroying a clone gives neither points nor XP (live).
    fn kill_clone(&mut self, id: i32, cause: u8, by: i32) {
        let Some(c) = self.players.get_mut(&id).and_then(|p| p.clone.take()) else { return };
        self.broadcast(W::op(10).i32(c.id).u8(cause).i32(by).f32(0.0).done());
    }

    /// The rules of the game list XP for kills only for Team.
    fn kill_xp(&self, victim: u8) -> f64 {
        if self.cfg.mode == Mode::Team { KILL_XP * victim as f64 } else { 0.0 }
    }

    fn kill_score(&self) -> i32 {
        if self.cfg.mode == Mode::Defuse { DEFUSE_KILL_SCORE } else { KILL_SCORE }
    }

    pub fn award(&mut self, id: i32, points: i32, xp: f64) {
        if let Some(p) = self.players.get_mut(&id) {
            p.score += points;
            p.max_score = p.max_score.max(p.score);
            self.add_xp(id, xp);
        }
    }

    pub fn add_xp(&mut self, id: i32, xp: f64) {
        if self.cfg.mode == Mode::Defuse {
            return;
        }
        let xp = xp * self.cfg.s.xp_multiplier;
        let Some(p) = self.players.get_mut(&id) else { return }; // The shooter may have left.
        if !p.alive || xp <= 0.0 {
            return;
        }
        p.xp += xp;
        let old = p.level;
        p.level = level_for_xp(p.xp).0.max(old);
        p.points += p.level - old;
        let level = p.level;
        let unlocked = old < self.cfg.s.superpower_level && self.superpower_ready(level);
        self.sync_level(id, true);
        if unlocked {
            self.send(id, Bytes::from_static(&[23]));
        }
    }

    pub fn sync_level(&mut self, id: i32, always: bool) {
        let p = &self.players[&id];
        if p.level == 0 && !always {
            return;
        }
        let s = p.skills.map(|v| v as u8);
        let b = W::op(21).u8(p.level).f32(level_for_xp(p.xp).1 as f64).u8(p.points).raw(&s).done();
        self.send(id, b);
    }

    fn send_respawn_level(&mut self, id: i32) {
        let level = level_for_xp(self.cfg.s.kept(self.players[&id].xp)).0.max(self.cfg.s.start_level());
        self.send(id, W::op(47).i32(level as i32).done());
    }

    // ---- dying ----

    /// `killer` is shown to the victim, `credit` gets the kill. They differ only
    /// for team walls, where the killer is a team id.
    pub fn kill(&mut self, id: i32, cause: u8, killer: i32, credit: i32) {
        let Some(p) = self.players.get_mut(&id).filter(|p| p.alive) else { return };
        p.alive = false;
        p.died = Some(self.tick);
        p.deaths += 1;
        p.v = (0.0, 0.0);
        p.input = Input::default();
        p.sp_active = false;
        p.teleport = None;
        p.anchor = 0;
        let (at, team, level) = (p.p, p.team, p.level);
        // It grows from nothing at the starting level to its full size at level 32.
        let start = self.cfg.s.start_level() as f64;
        let grown = if start < MAX_LEVEL as f64 { ((p.level as f64 - start) / (MAX_LEVEL as f64 - start)).max(0.0) } else { 1.0 };
        let blast = grown * DEATH_BLAST_RADIUS * self.cfg.rules.death_blast / 100.0;
        if p.clone.is_some() {
            self.kill_clone(id, cause, 0);
        }
        let mut w = W::op(10).i32(id).u8(cause).i32(killer).f32(blast);
        if cause == CAUSE_WALL && credit != 0 {
            w = w.i32(credit);
        }
        self.broadcast(w.done());
        self.unfollow(id);
        if credit != id && cause != CAUSE_COLLISION {
            if let Some(k) = self.players.get_mut(&credit) {
                k.kills += 1;
                if let Some(r) = self.record(credit) {
                    r.kills += 1;
                }
                self.award(credit, self.kill_score(), self.kill_xp(level));
                self.reward_kill(credit);
            }
        }
        match self.cfg.mode {
            Mode::Ffa => {
                self.track_area(id);
                self.wipe(id);
            }
            Mode::Team | Mode::Defuse => {
                self.track_area(id);
                self.blast_towers(at, blast, |o| o == team, 0);
            }
            Mode::Duel => return self.wipe(id), // `tick_duels` settles the match.
        }
        self.record_progress(id);
        if let Some(r) = self.record(id) {
            r.deaths += 1;
        }
        if self.cfg.mode == Mode::Defuse {
            self.check_wiped(team);
        }
        if self.cfg.mode == Mode::Defuse {
            self.lose_gear(id);
        }
        let p = self.players.get_mut(&id).unwrap();
        // In Defuse that is 5 coins for a kill and 1 for 20 towers.
        let coins = p.max_score / if self.cfg.mode.teams() { 200 } else { 100 };
        p.xp = self.cfg.s.kept(p.xp);
        let stats = W::op(34).u8(0).f32(p.max_area).f32(p.max_score as f64).f32(coins as f64).f32(0.0).done();
        self.send(id, stats);
        let level = level_for_xp(self.players[&id].xp).0.max(self.cfg.s.start_level());
        self.send(id, W::op(47).i32(level as i32).done());
        if self.dominant != 0 && self.dominant != self.owner_id(id) {
            self.send(id, Bytes::from_static(&[55]));
        }
        let watch = self.players.get(&credit).filter(|k| k.alive && !self.cfg.mode.teams()).map(|k| k.id);
        self.spectate(id, 0, watch);
    }

    /// Destroys every tower within `radius` whose owner matches.
    fn blast_towers(&mut self, at: P, radius: f64, hit: impl Fn(i32) -> bool, by: i32) {
        let mut ids = Vec::new();
        self.t.dots_in(&Rect::around(at, radius, radius), &mut ids);
        for i in ids {
            let d = &self.t.dots[&i];
            let shielded = by != 0 && self.t.shield_active(d, self.tick);
            if d.owner != MAP_OWNER && hit(d.owner) && !shielded && dist(d.p, at) <= radius {
                // Towers destroyed by a grenade give no points (players' wiki).
                self.t.destroy_dot(i, 0);
                if let Some(r) = self.record(by) {
                    r.dots += 1;
                }
            }
        }
    }

    fn collisions(&mut self) {
        let mut near = Vec::new();
        // (player, owner, position, radius, is clone)
        let all: Vec<(i32, i32, P, f64, bool)> = self.players.values().filter(|p| p.alive).flat_map(|p| {
            let (o, r) = (self.owner_of(p), PLAYER_RADIUS);
            std::iter::once((p.id, o, p.p, r, false)).chain(p.clone.as_ref().map(|c| (p.id, o, c.p, r, true)))
        }).collect();
        for &(id, owner, at, r, clone) in &all {
            let reach = r; // To the middle of the wall (measured in the live game).
            self.t.lines_in(&Rect::around(at, reach, reach), &mut near);
            let wall = near.iter().map(|l| &self.t.lines[l]).find(|l| {
                l.owner != owner && l.owner != MAP_OWNER && dist_to_segment(at, l.pa, l.pb) <= reach
            });
            let Some(wall) = wall.map(|l| l.owner) else { continue };
            // The nearest enemy gets the kill, if there is one within the length of a
            // wall (changelog of 2019-01-31).
            let credit = self.players.values()
                .filter(|p| p.alive && self.owner_of(p) != owner && dist(p.p, at) <= self.cfg.rules.max_wall_length)
                .min_by(|a, b| dist(a.p, at).total_cmp(&dist(b.p, at)).then(a.id.cmp(&b.id)))
                .map_or(0, |p| p.id);
            if clone {
                self.kill_clone(id, CAUSE_WALL, credit);
            } else {
                self.kill(id, CAUSE_WALL, wall, credit);
            }
        }
        for (i, a) in all.iter().enumerate() {
            for b in &all[i + 1..] {
                if a.1 == b.1 || dist(a.2, b.2) > a.3 + b.3 {
                    continue;
                }
                let there = |w: &Self, x: &(i32, i32, P, f64, bool)| {
                    w.players.get(&x.0).is_some_and(|p| p.alive && (!x.4 || p.clone.is_some()))
                };
                if !there(self, a) || !there(self, b) {
                    continue;
                }
                // The first team goes first: when the last two crash in Defuse, Red wins (live).
                let (a, b) = if b.1 < a.1 { (b, a) } else { (a, b) };
                for (x, other) in [(a, b.0), (b, a.0)] {
                    if x.4 {
                        self.kill_clone(x.0, CAUSE_COLLISION, 0);
                    } else {
                        self.kill(x.0, CAUSE_COLLISION, other, other);
                    }
                }
            }
        }
    }

    fn explosions(&mut self) {
        let tick = self.tick;
        let (due, wait): (Vec<Throw>, Vec<Throw>) = std::mem::take(&mut self.throws).into_iter().partition(|t| t.at <= tick);
        self.throws = wait;
        for t in due {
            if t.emp {
                self.emp(&t);
                continue;
            }
            self.blast_towers(t.p, BLAST_RADIUS, |o| o != t.owner, t.creator);
            if !self.cfg.rules.deadly_grenades {
                continue;
            }
            let hit: Vec<(i32, bool)> = self.players.values()
                .filter(|p| p.alive && self.owner_of(p) != t.owner)
                .flat_map(|p| {
                    let r = BLAST_RADIUS + PLAYER_RADIUS;
                    let main = (dist(p.p, t.p) <= r).then_some((p.id, false));
                    let clone = p.clone.as_ref().filter(|c| dist(c.p, t.p) <= r).map(|_| (p.id, true));
                    main.into_iter().chain(clone)
                }).collect();
            for (id, clone) in hit {
                if clone {
                    self.kill_clone(id, CAUSE_EXPLOSION, t.creator);
                } else {
                    self.hit_player(id, CAUSE_EXPLOSION, t.creator);
                }
            }
        }
    }

    /// Destroys the towers of the others, however strong or shielded. It does nothing to
    /// helicopters (live), and their shields stay on.
    fn emp(&mut self, t: &Throw) {
        let mut ids = Vec::new();
        self.t.dots_in(&Rect::around(t.p, EMP_RADIUS, EMP_RADIUS), &mut ids);
        for i in ids {
            let d = &self.t.dots[&i];
            if d.owner != MAP_OWNER && d.owner != t.owner && dist(d.p, t.p) <= EMP_RADIUS {
                self.t.destroy_dot(i, 0);
                if let Some(r) = self.record(t.creator) {
                    r.dots += 1;
                }
            }
        }
    }

    // ---- spectating ----

    pub fn spectate(&mut self, id: i32, dir: u8, target: Option<i32>) {
        let me = &self.players[&id];
        let next = match target {
            Some(-1) => 0,
            Some(t) if t > 0 && self.players.get(&t).is_some_and(|p| p.alive) => t,
            _ => {
                let mut ids: Vec<i32> = self.players.values()
                    .filter(|p| p.alive && (!self.cfg.mode.teams() || me.ghost || me.team == p.team))
                    .map(|p| p.id).collect();
                ids.sort_unstable();
                if ids.is_empty() {
                    0
                } else if dir == 1 {
                    ids.iter().rev().find(|&&i| i < me.spectate).or(ids.last()).copied().unwrap_or(0)
                } else {
                    ids.iter().find(|&&i| i > me.spectate).or(ids.first()).copied().unwrap_or(0)
                }
            }
        };
        self.players.get_mut(&id).unwrap().spectate = next;
        self.send(id, W::op(28).i32(next).done());
    }

    /// Tells everybody who follows `target` that there is nothing left to follow.
    fn unfollow(&mut self, target: i32) {
        for p in self.players.values_mut().filter(|p| p.spectate == target) {
            p.spectate = 0;
            if let Some(n) = p.net.as_mut() {
                n.send(W::op(28).i32(0).done());
            }
        }
    }

    // ---- the tick ----

    /// Advance a full protocol tick without a clock (tests and offline games).
    pub fn step(&mut self) {
        for _ in 1..self.common.movement_steps() {
            self.move_players();
        }
        self.finish_tick();
    }

    /// The room thread spaces the extra movement steps out between protocol ticks.
    pub(crate) fn finish_tick(&mut self) {
        self.tick += 1;
        if self.parked {
            return self.step_parked();
        }
        while let Some(&(at, id)) = self.pending_ffa.front() {
            if self.tick < at {
                break;
            }
            self.pending_ffa.pop_front();
            self.join_ffa(id);
        }
        self.tick_mode();
        self.move_players();
        let mut ids: Vec<i32> = self.players.keys().copied().collect();
        ids.sort_unstable();
        for &id in &ids {
            if self.can_act(id) {
                // The client sends a resting mouse only twice a second, but the
                // helicopter carries it on in between.
                self.link_under_cursor(id);
                self.tick_superpower(id);
            }
        }
        self.move_bullets();
        for &id in &ids {
            if self.can_act(id) || self.may_warm_up() && self.players[&id].alive {
                self.shoot(id);
            }
        }
        self.collisions();
        self.explosions();
        self.flush_events(0);
        if self.tick % (10 * TICK_RATE) == 0 && self.cfg.s.tournament_mode && self.cfg.mode == Mode::Team {
            self.log_teams();
        }
        if self.tick % LEADERBOARD_INTERVAL == 0 {
            // The victory screen reads the score and area from the last leaderboard.
            self.send_leaderboard(None);
            self.check_victory();
            ids.retain(|id| self.players.contains_key(id)); // A new game sends people off.
        }
        if self.tick % 30 == 0 {
            let owners = std::mem::take(&mut self.minimap_dirty);
            for &id in &ids {
                let hit = |p: &Player| p.ghost && !owners.is_empty() || owners.contains(&self.owner_of(p));
                if self.players.get(&id).is_some_and(|p| (p.joined || p.ghost) && hit(p)) {
                    self.send_minimap(id, false);
                }
            }
        }
        for &id in &ids {
            self.stream(id);
        }
        if self.tick % POSITION_INTERVAL == 0 {
            self.fresh.clear();
        }
        self.send_positions();
        self.drop_idle(&ids);
    }

    /// Nothing happens any more, except that organizers look around.
    fn step_parked(&mut self) {
        self.move_players();
        let ids: Vec<i32> = self.players.values().filter(|p| p.net.is_some()).map(|p| p.id).collect();
        if self.tick % LEADERBOARD_INTERVAL == 0 {
            self.send_leaderboard(None);
        }
        for &id in &ids {
            self.stream(id);
        }
        self.send_positions();
        self.drop_idle(&ids);
    }

    fn log_teams(&self) {
        let (areas, total) = (self.areas(), self.map.bounds.area());
        let shares: Vec<String> = self.cfg.s.names().iter().enumerate().map(|(t, name)| {
            format!("{name} {:.1}%", areas.get(&(t as i32 + 2)).copied().unwrap_or(0.0) / total * 100.0)
        }).collect();
        println!("tournament at {} s: {}", (self.tick - self.started) / TICK_RATE, shares.join(", "));
    }

    /// Minutes without input until this player is removed.
    fn patience(&self, p: &Player) -> Option<f64> {
        let s = &self.cfg.s;
        let waiting = matches!(self.cfg.mode, Mode::Defuse | Mode::Duel); // For a round, or in the lobby.
        if p.ghost || !p.joined || !p.alive && waiting {
            return None;
        }
        Some(match self.cfg.mode {
            Mode::Team if self.dominant != 0 => s.afk_timeout_team_winning.min(s.afk_timeout),
            Mode::Team if !p.alive && self.members(p.team).len() >= s.players_per_team => {
                s.afk_timeout_team_full.min(s.afk_timeout)
            }
            _ => s.afk_timeout,
        })
    }

    fn drop_idle(&mut self, ids: &[i32]) {
        let mut idle = Vec::new();
        if self.tick % TICK_RATE == 0 {
            let people: Vec<(i32, Option<f64>)> =
                self.players.values().filter(|p| p.net.is_some()).map(|p| (p.id, self.patience(p))).collect();
            for (id, minutes) in people {
                let p = self.players.get_mut(&id).unwrap();
                match minutes {
                    Some(m) if (self.tick - p.last_active) as f64 > m * 60.0 * TICK_RATE as f64 => idle.push(id),
                    Some(_) => {}
                    None => p.last_active += TICK_RATE, // Time spent waiting does not count.
                }
            }
        }
        for &id in ids {
            let over = self.over;
            let Some(p) = self.players.get_mut(&id) else { continue };
            let late = over && !p.joined && !p.ghost && self.tick - p.last_input > 2 * TICK_RATE;
            let Some(n) = p.net.as_mut() else { continue };
            if late {
                n.send(Self::banner("This tournament is over."));
                n.closed = true;
            }
            if idle.contains(&id) {
                n.send(Bytes::from_static(&[98]));
                n.closed = true;
            }
            if n.closed {
                self.leave(id);
            }
        }
    }

    /// Turns territory events into packets and score. `gone` is an owner whose
    /// buildings the clients already removed.
    pub fn flush_events(&mut self, gone: i32) {
        let events = std::mem::take(&mut self.t.events);
        for e in events {
            match e {
                Event::DotAdded(i) => {
                    if let Some(d) = self.t.dots.get(&i) {
                        self.touch(Rect::around(d.p, 0.0, 0.0));
                    }
                }
                Event::LineAdded(i) => {
                    if let Some(l) = self.t.lines.get(&i) {
                        self.touch(Rect::of(&[l.pa, l.pb]));
                    }
                }
                Event::DotChanged(i) => {
                    if let Some(d) = self.t.dots.get(&i) {
                        let b = W::op(30).i32(i).u8(d.max_hp).f32(d.shield).done();
                        self.broadcast(b);
                    }
                }
                Event::DotRepaired(i) => self.broadcast(W::op(30).i32(i).done()),
                Event::ZoneAdded { id, animated } => {
                    if let Some(z) = self.t.zones.get(&id) {
                        if animated {
                            self.fresh.insert(id);
                        }
                        self.minimap_dirty.insert(z.owner);
                        self.touch(z.rect);
                    }
                }
                Event::ZoneRemoved { zone, silent } => {
                    self.minimap_dirty.insert(zone.owner);
                    if zone.owner != gone {
                        self.broadcast(W::op(if silent { 32 } else { 15 }).i32(zone.id).done());
                    }
                    self.unload(&zone);
                }
                Event::DotRemoved { dot, bullet, linked } => {
                    // The last part is for clients that do not know the tower.
                    let w = W::op(9).i32(dot.id).i32(bullet).i32(dot.owner).f32(dot.p.0).f32(dot.p.1);
                    self.broadcast(w.done());
                    self.touch(Rect::around(dot.p, 0.0, 0.0));
                    // The client drops these if they have no walls left and are off screen.
                    for n in self.players.values_mut().filter_map(|p| p.net.as_mut()) {
                        for d in &linked {
                            n.dirty |= n.dots.remove(d);
                        }
                    }
                    for id in self.players.values().filter(|p| p.anchor == dot.id).map(|p| p.id).collect::<Vec<_>>() {
                        self.set_anchor(id, 0);
                    }
                }
                Event::Points { creator, points, area } => {
                    if let Some(p) = self.players.get_mut(&creator).filter(|p| p.alive) {
                        p.score = (p.score + points).max(0);
                        p.max_score = p.max_score.max(p.score);
                        if points > 0 {
                            self.add_xp(creator, area / 4.0); // As many as points, with the fraction.
                        }
                    }
                }
            }
        }
    }

    fn touch(&mut self, r: Rect) {
        for p in self.players.values_mut() {
            if let Some(n) = p.net.as_mut() {
                n.dirty |= Rect::around(n.center, LOAD.0, LOAD.1).hits(&r);
            }
        }
    }

    /// When an area goes away the client also drops its walls and towers that are
    /// off screen, so they must count as unknown again. All of them, because its
    /// camera can be elsewhere, as after a teleport. It ignores what it still has.
    fn unload(&mut self, z: &Zone) {
        for p in self.players.values_mut() {
            let Some(n) = p.net.as_mut() else { continue };
            if !n.zones.remove(&z.id) {
                continue;
            }
            n.dirty = true;
            for (l, _) in &z.lines {
                n.lines.remove(l);
            }
            for d in &z.dots {
                n.dots.remove(d);
            }
        }
    }

    // ---- area of interest ----

    fn stream(&mut self, id: i32) {
        let Some(p) = self.players.get(&id) else { return };
        if !(p.joined || p.ghost) {
            return;
        }
        // The client's camera stays where somebody died before it glides to the next player.
        let dead_for = p.died.filter(|_| !p.alive && !p.ghost).map_or(i32::MAX, |d| self.tick - d);
        let watched = if dead_for < CAMERA_STAYS { Some(p.p) } else { self.players.get(&p.spectate).filter(|_| !p.alive).map(|t| t.p) };
        let own = p.alive || p.ghost || p.net.as_ref().is_some_and(|n| n.streamed.is_none());
        let (at, anchor) = (watched.or(own.then_some(p.p)), p.anchor);
        let Some(mut n) = self.players.get_mut(&id).and_then(|p| p.net.take()) else { return };
        n.center = at.unwrap_or(n.center);
        let c = n.center;
        let moved = n.streamed.is_none_or(|s| (s.0 - c.0).abs() > STREAM_STEP || (s.1 - c.1).abs() > STREAM_STEP);
        let gliding = dead_for < CAMERA_ARRIVES;
        n.stale |= moved && n.streamed.is_some();
        if n.stale && !gliding {
            n.stale = false;
            self.cull(&mut n);
        }
        if moved || n.dirty {
            if moved {
                n.streamed = Some(c);
            }
            n.dirty = false;
            self.send_nearby(&mut n);
        }
        // The client looks the tower up at once and shows no preview of the next
        // wall if it does not know it yet, so the tower has to arrive first.
        if anchor != n.anchor && (anchor == 0 || n.dots.contains(&anchor)) {
            n.anchor = anchor;
            n.send(W::op(12).i32(anchor).done());
        }
        if let Some(p) = self.players.get_mut(&id) {
            p.net = Some(n);
        }
    }

    fn cull(&self, n: &mut Net) {
        let c = n.center;
        n.send(W::op(16).f32(c.0 - CULL.0).done());
        n.send(W::op(17).f32(c.0 + CULL.0).done());
        n.send(W::op(18).f32(c.1 - CULL.1).done());
        n.send(W::op(19).f32(c.1 + CULL.1).done());
        let keep = Rect::around(c, KEEP.0, KEEP.1);
        let t = &self.t;
        n.zones.retain(|z| t.zones.get(z).is_some_and(|z| z.rect.hits(&keep)));
        let zones = &n.zones;
        n.lines.retain(|l| {
            t.lines.get(l).is_some_and(|l| {
                Rect::of(&[l.pa, l.pb]).hits(&keep) || zones.contains(&l.left) || zones.contains(&l.right)
            })
        });
        let lines = &n.lines;
        n.dots.retain(|d| {
            t.dots.get(d).is_some_and(|d| keep.has(d.p) || d.lines.iter().any(|l| lines.contains(l)))
        });
        n.bullets.retain(|b| self.bullets.iter().any(|x| x.id == *b));
    }

    /// Sends every tower, wall and area in range that the client does not know.
    /// Order matters: areas refer to walls, walls refer to towers.
    fn send_nearby(&self, n: &mut Net) {
        let t = &self.t;
        let load = Rect::around(n.center, LOAD.0, LOAD.1);
        let (mut dots, mut lines, mut zones) = (Vec::new(), Vec::new(), Vec::new());
        t.zones_in(&load, &mut zones);
        t.lines_in(&load, &mut lines);
        t.dots_in(&load, &mut dots);
        zones.retain(|z| n.zones.insert(*z));
        lines.extend(zones.iter().flat_map(|z| t.zones[z].lines.iter().map(|l| l.0)));
        lines.retain(|l| n.lines.insert(*l));
        dots.extend(lines.iter().flat_map(|l| [t.lines[l].a, t.lines[l].b]));
        dots.retain(|d| n.dots.insert(*d));

        for part in dots.chunks(2000) {
            let mut w = W::op(49).i16(part.len() as i16);
            for d in part {
                let d = &t.dots[d];
                w = w.i32(d.id).i32(d.owner).f32(d.p.0).f32(d.p.1).u8(d.hp).u8(d.max_hp).f32(d.shield).i32(d.created - n.base);
            }
            n.send(w.done());
        }
        for part in lines.chunks(2000) {
            let mut w = W::op(50).i16(part.len() as i16);
            for l in part {
                let l = &t.lines[l];
                w = w.i32(l.id).i32(l.owner).i32(l.a).i32(l.b).i32(l.left).i32(l.right);
            }
            n.send(w.done());
        }
        if !zones.is_empty() {
            let (new, old): (Vec<i32>, Vec<i32>) = zones.into_iter().partition(|z| self.fresh.contains(z));
            let mut w = W::op(51);
            for list in [old, new] {
                w = w.i16(list.len() as i16);
                for z in list {
                    let z = &t.zones[&z];
                    w = w.i32(z.id).i32(z.owner).f32(z.area).i16(z.lines.len() as i16);
                    for (l, s) in &z.lines {
                        w = w.i32(*l).u8(*s);
                    }
                }
            }
            n.send(w.i16(0).done());
        }
    }

    fn send_positions(&mut self) {
        let (tick, common) = (self.tick, self.common.clone());
        let due = |n: &Net| tick % common.interval(n.little_lag) == 0;
        if !self.players.values().any(|p| p.net.as_ref().is_some_and(due)) {
            return;
        }
        struct Seen {
            id: i32,
            owner: i32,
            team: i32,
            p: P,
            rec: [u8; 25],
        }
        let mut all: Vec<Seen> = Vec::with_capacity(self.players.len());
        for p in self.players.values().filter(|p| p.alive) {
            let sp = if p.sp_active && p.sp == SP_SHIELD || p.gear.shield > 0 { 3 }
                else if p.sp_active { p.sp as u8 } else { 255 };
            let clone = p.clone.as_ref().map(|c| (c.id, c.p, c.v, p.clone_aim(c)));
            for (id, at, v, aim) in std::iter::once((p.id, p.p, p.v, p.input.aim)).chain(clone) {
                let mut rec = [0u8; 25];
                rec[..4].copy_from_slice(&id.to_be_bytes());
                for (i, f) in [at.0, at.1, v.0, v.1, aim].into_iter().enumerate() {
                    rec[4 + i * 4..8 + i * 4].copy_from_slice(&(f as f32).to_be_bytes());
                }
                rec[24] = if id == p.id { sp } else { 255 }; // Only the original has the code (live).
                all.push(Seen { id, owner: p.id, team: p.team, p: at, rec });
            }
        }
        let (teams, dominant) = (self.cfg.mode.teams(), self.dominant);
        let mates = teams && !self.cfg.s.disable_teammates_positions;
        for p in self.players.values_mut() {
            if !(p.joined || p.ghost) {
                continue;
            }
            let Some(n) = p.net.as_mut().filter(|n| due(n)) else { continue };
            let see_all = p.ghost || (dominant == p.id && !teams);
            let seen = all.iter().filter(|s| {
                see_all || s.owner == p.id || s.id == p.spectate || mates && s.team == p.team || in_view(n.center, s.p)
            });
            let mut w = W::op(4).i32(tick - n.base).i16(0);
            let mut count = 0i16;
            if p.ghost {
                // The camera of an organizer hangs on their own invisible helicopter.
                w = w.i32(p.id).f32(p.p.0).f32(p.p.1).f32(p.v.0).f32(p.v.1).f32(p.input.aim).u8(255);
                count += 1;
            }
            for s in seen {
                w = w.raw(&s.rec);
                count += 1;
            }
            let mut v = w.into_vec();
            v[5..7].copy_from_slice(&count.to_be_bytes());
            n.send(Bytes::from(v));
        }
    }

    // ---- scores ----

    pub fn areas(&self) -> FxHashMap<i32, f64> {
        let mut m = FxHashMap::default();
        for z in self.t.zones.values() {
            *m.entry(z.owner).or_insert(0.0) += z.area;
        }
        m
    }

    fn track_area(&mut self, id: i32) {
        let teams = self.cfg.mode.teams();
        let a: f64 = self.t.zones.values().filter(|z| if teams { z.creator == id } else { z.owner == id }).map(|z| z.area).sum();
        if let Some(p) = self.players.get_mut(&id) {
            p.max_area = p.max_area.max(a);
        }
    }

    pub fn send_leaderboard(&mut self, only: Option<i32>) {
        if crate::pirates::plays(&self.cfg) {
            return; // It would cover the show.
        }
        let areas = self.areas();
        let teams = self.cfg.mode.teams();
        let mut rank: Vec<(i32, i32)> =
            self.players.values().filter(|p| p.alive || teams && p.joined && !p.ghost).map(|p| (p.score, p.id)).collect();
        rank.sort_unstable_by(|a, b| b.0.cmp(&a.0).then(a.1.cmp(&b.1)));
        let mut top = W::op(0);
        for (s, id) in rank.iter().take(10) {
            top = top.i32(*id).i32(*s);
        }
        let top = top.into_vec();
        let total = self.map.bounds.area();
        let percents = (self.cfg.mode == Mode::Team).then(|| {
            let mut w = W::op(38);
            for t in 0..self.cfg.s.team_count {
                w = w.f32(areas.get(&(t as i32 + 2)).copied().unwrap_or(0.0) / total * 100.0);
            }
            w.done()
        });
        let ids: Vec<i32> = only.map_or_else(|| self.players.keys().copied().collect(), |i| vec![i]);
        for id in ids {
            self.track_area(id);
            let p = &self.players[&id];
            if !(p.joined || p.ghost) || self.cfg.mode == Mode::Duel {
                continue;
            }
            let place = rank.iter().position(|r| r.1 == id).map_or(-1, |i| i as i16);
            let area = areas.get(&self.owner_of(p)).copied().unwrap_or(0.0);
            let b = W::op(11).i16(rank.len() as i16).i16(place).i32(p.score).f32(area).raw(&[0; 8])
                .u8(rank.len().min(10) as u8).raw(&top[1..]).done();
            self.send(id, b);
            if let Some(b) = &percents {
                self.send(id, b.clone());
            }
        }
    }

    /// 80% of the map makes an owner dominant; they win once nobody else is alive.
    fn check_victory(&mut self) {
        if !matches!(self.cfg.mode, Mode::Ffa | Mode::Team) {
            return;
        }
        if self.over {
            if self.finished.is_some_and(|at| self.tick >= at) {
                self.park();
            }
            return;
        }
        let limit = self.map.bounds.area() * WIN_PERCENT / 100.0;
        let areas = self.areas();
        self.record_all();
        if let Some(left) = self.cfg.duration.map(|d| self.started + d - self.tick) {
            if left <= 0 {
                return self.end_tournament();
            }
            for minutes in [5, 1] {
                let ticks = minutes * 60 * TICK_RATE;
                if (ticks - LEADERBOARD_INTERVAL + 1..=ticks).contains(&left) {
                    self.alert(if minutes == 1 { "One minute left" } else { "Five minutes left" });
                }
            }
        }
        if let Some(at) = self.finished {
            if self.tick >= at {
                self.restart();
            }
            return;
        }
        let counts = !self.cfg.tournament || self.cfg.reset_on_win;
        let top = areas.iter().filter(|_| counts).find(|(o, a)| **o != MAP_OWNER && **a >= limit).map_or(0, |x| *x.0);
        let won = top != 0 && !self.players.values().any(|p| p.alive && self.owner_of(p) != top);
        if top != self.dominant && !won {
            if self.cfg.mode == Mode::Ffa {
                self.broadcast(W::op(54).i32(top).done());
            } else if top != 0 {
                self.alert("A team reached 80%! Its enemies can no longer respawn.");
            }
        }
        self.dominant = top;
        if won {
            let wait = self.cfg.s.restart_delay * TICK_RATE;
            self.finished = Some(self.tick + wait);
            self.broadcast(W::op(40).i32(wait).done());
            if self.cfg.tournament {
                self.broadcast(Self::info("The map is conquered and starts over. The tournament goes on: join again."));
            }
        }
    }

    /// Closes the books, sends the players home and stops the world, so
    /// that organizers can look at it exactly as it was.
    pub fn end_tournament(&mut self) {
        if self.over || !self.cfg.tournament {
            return;
        }
        self.record_all();
        self.settled = Some(self.ranking());
        self.over = true;
        // Not packet 40: it congratulates everybody who is alive.
        self.alert("The tournament is over");
        self.broadcast(Self::info("The stats of all players are on the homepage."));
        self.park();
    }

    /// Sends the players home after a tournament and stops the world.
    fn park(&mut self) {
        self.finished = None;
        self.parked = true;
        self.bullets.clear();
        self.throws.clear();
        let people: Vec<i32> = self.players.values().filter(|p| p.net.is_some() && !p.ghost).map(|p| p.id).collect();
        for id in people {
            // Without a death, the client would say that they were kicked for being inactive.
            self.send(id, W::op(10).i32(id).u8(0).i32(0).done());
            self.send(id, Bytes::from_static(&[98]));
            self.leave(id);
        }
        for p in self.players.values_mut().filter(|p| !p.ghost) {
            p.sp_active = false;
        }
    }

    /// Starts the next game. People are sent off with packet 98: after a win it makes
    /// the client reload, as on the real servers.
    fn restart(&mut self) {
        let people: Vec<i32> = self.players.values().filter(|p| p.net.is_some() && (p.joined || p.ghost)).map(|p| p.id).collect();
        for id in people {
            self.send(id, Bytes::from_static(&[98]));
            self.leave(id);
        }
        self.next_map(); // Only Defuse has votes.
        self.adopt();
        self.new_game();
    }

    /// Takes over settings and maps that were changed during the game.
    pub fn adopt(&mut self) {
        let Some(cfg) = self.next.take() else { return };
        self.cfg = cfg;
        let name = self.map.name.clone();
        self.map_index = self.cfg.maps.iter().position(|m| m.name == name).unwrap_or(0);
        if let Some(m) = self.cfg.maps.get(self.map_index) {
            self.map = m.clone();
        }
    }

    /// Lets everybody vote for the next map, when there is a choice.
    pub fn open_vote(&mut self) -> bool {
        let n = self.cfg.maps.len();
        if n < 2 {
            return false;
        }
        // Remove random alternatives, keeping the rest in rotation order for ties.
        let limit = self.cfg.s.defuse_map_vote_choices;
        let mut choices: Vec<_> = (1..n).map(|i| (self.map_index + i) % n).filter(|i| *i < 256).collect();
        while limit > 0 && choices.len() > limit {
            let i = (self.rand() * choices.len() as f64) as usize;
            choices.remove(i);
        }
        self.ballot = choices;
        for p in self.players.values_mut() {
            p.vote = None;
        }
        let mut w = W::op(48).u8(self.ballot.len() as u8);
        for i in &self.ballot {
            w = w.u8(*i as u8).str(&self.cfg.maps[*i].name);
        }
        self.broadcast(w.done());
        true
    }

    /// Switches to the map with the most votes; a tie or no vote at all follows
    /// the rotation.
    pub fn next_map(&mut self) {
        let mut next = (self.map_index + 1) % self.cfg.maps.len().max(1);
        let mut most = 0;
        for &i in &self.ballot {
            let votes = self.players.values().filter(|p| p.vote == Some(i)).count();
            if votes > most {
                (next, most) = (i, votes);
            }
        }
        self.map_index = next;
        self.ballot.clear();
        if let Some(m) = self.cfg.maps.get(self.map_index) {
            self.map = m.clone();
        }
    }

    /// Clears the map and lets everybody start over.
    fn new_game(&mut self) {
        if !self.ballot.is_empty() {
            self.next_map();
        }
        self.finished = None;
        self.dominant = 0;
        self.record_all();
        self.load_map();
        let ghosts: Vec<i32> = self.players.values().filter(|p| p.ghost).map(|p| p.id).collect();
        for id in ghosts {
            self.show_world(id);
        }
        let ids: Vec<i32> = self.players.values().filter(|p| p.joined && !p.ghost).map(|p| p.id).collect();
        for &id in &ids {
            let p = self.players.get_mut(&id).unwrap();
            (p.alive, p.xp, p.kills, p.deaths) = (false, 0.0, 0, 0);
            self.reset_progress(id, 0.0);
        }
        for id in ids {
            self.enter(id);
        }
    }

    // ---- minimap ----

    /// Cells of the minimap, sized like the client sizes its canvas.
    fn minimap_size(&self, everyone: bool) -> (usize, usize) {
        let (n, b) = (if everyone { MINIMAP_ORGANIZER } else { MINIMAP }, self.t.bounds);
        let short = |a: f64, b: f64| (n / b * a).ceil() as usize;
        if b.w > b.h {
            (n as usize, short(b.h, b.w))
        } else if b.h > b.w {
            (short(b.w, b.h), n as usize)
        } else {
            (n as usize, n as usize)
        }
    }

    /// Shows a player their own territory and the map's walls, and an organizer
    /// everything. After the first time only the changes are sent, and lost
    /// ground flashes on the client.
    pub fn send_minimap(&mut self, id: i32, full: bool) {
        let p = &self.players[&id];
        if p.net.is_none() {
            return;
        }
        let (owner, everyone) = (self.owner_of(p), p.ghost);
        let (gw, gh) = self.minimap_size(everyone);
        let mut zones: Vec<&Zone> = self.t.zones.values().filter(|z| z.owner != MAP_OWNER && (everyone || z.owner == owner)).collect();
        zones.extend(self.t.grey_areas().filter(|_| self.cfg.s.send_walls_minimap));
        // Walls on top, except for surrounded ones: only those who see the area around
        // them see that they are. Then smaller areas over larger ones.
        let layer = |z: &Zone| if z.owner != MAP_OWNER { 1 } else if self.t.zones.contains_key(&z.id) { 2 } else { 0 };
        zones.sort_unstable_by(|a, b| layer(a).cmp(&layer(b)).then(b.area.total_cmp(&a.area)).then(a.id.cmp(&b.id)));
        let walls = zones.iter().any(|z| z.owner == MAP_OWNER);
        let mut now = vec![0i32; gw * gh];
        for z in zones {
            paint(&mut now, gw, gh, self.t.bounds, z.owner, &z.poly);
        }
        let old = self.players.get_mut(&id).and_then(|p| p.net.as_mut()).map(|n| std::mem::take(&mut n.minimap)).unwrap_or_default();
        if full || old.len() != now.len() {
            let named = walls || everyone;
            let mut w = W::op(if named { 37 } else { 36 });
            for (o, y, a, b) in runs(&now, gw) {
                if named {
                    w = w.i32(o);
                }
                w = w.u8(y).u8(a).u8(b);
            }
            self.send(id, w.done());
        } else {
            let diff = |keep: &dyn Fn(i32, i32) -> i32| -> Vec<i32> {
                old.iter().zip(&now).map(|(a, b)| if a == b { 0 } else { keep(*a, *b) }).collect()
            };
            let mut won = runs(&diff(&|_, b| b), gw);
            won.sort_unstable();
            for part in won.chunk_by(|a, b| a.0 == b.0) {
                let mut w = W::op(31).i32(part[0].0);
                for (_, y, a, b) in part {
                    w = w.u8(*y).u8(*a).u8(*b);
                }
                self.send(id, w.done());
            }
            let lost = runs(&diff(&|_, b| (b == 0) as i32), gw);
            if !lost.is_empty() {
                // A negative player id clears the cells and flashes for that player.
                let mut w = W::op(31).i32(if everyone { 0 } else { -id });
                for (_, y, a, b) in lost {
                    w = w.u8(y).u8(a).u8(b);
                }
                self.send(id, w.done());
            }
        }
        if let Some(n) = self.players.get_mut(&id).and_then(|p| p.net.as_mut()) {
            n.minimap = now;
        }
    }
}

/// Fills the cells of a polygon.
fn paint(cells: &mut [i32], gw: usize, gh: usize, b: Bounds, owner: i32, poly: &[P]) {
    let (w, h) = (gw as f64, gh as f64);
    let pts: Vec<P> = poly.iter().map(|p| (p.0 / b.w * w, p.1 / b.h * h)).collect();
    let r = Rect::of(&pts);
    let mut xs: Vec<f64> = Vec::new();
    for y in (r.y0.floor().max(0.0) as usize)..=(r.y1.ceil().min(h - 1.0) as usize) {
        let mid = y as f64 + 0.5;
        xs.clear();
        for i in 0..pts.len() {
            let (p, q) = (pts[i], pts[(i + 1) % pts.len()]);
            if (p.1 <= mid) != (q.1 <= mid) {
                xs.push(p.0 + (mid - p.1) / (q.1 - p.1) * (q.0 - p.0));
            }
        }
        xs.sort_by(f64::total_cmp);
        for s in xs.as_chunks::<2>().0 {
            let c = |v: f64| v.clamp(0.0, w - 1.0) as usize;
            cells[y * gw + c(s[0].floor())..=y * gw + c(s[1].ceil())].fill(owner);
        }
    }
}

/// Cells as scanlines: value, row, first and last column.
fn runs(cells: &[i32], gw: usize) -> Vec<(i32, u8, u8, u8)> {
    let mut out = Vec::new();
    for (y, row) in cells.chunks(gw).enumerate() {
        let mut x = 0;
        for part in row.chunk_by(|a, b| a == b) {
            if part[0] != 0 {
                out.push((part[0], y as u8, x as u8, (x + part.len() - 1) as u8));
            }
            x += part.len();
        }
    }
    out
}

/// Reflects a bullet off a wall like the live game: the client's formula, but with the
/// bullet's radius where the client has the tower's. Packet 13 then corrects the client.
fn bounce_wall(b: &mut Bullet, a: P, c: P) -> bool {
    let len2 = (c.0 - a.0).powi(2) + (c.1 - a.1).powi(2);
    let t = ((b.p.0 - a.0) * (c.0 - a.0) + (b.p.1 - a.1) * (c.1 - a.1)) / len2;
    if !(0.0..=1.0).contains(&t) {
        return false;
    }
    let q = (a.0 + (c.0 - a.0) * t, a.1 + (c.1 - a.1) * t);
    let d = dist(q, b.p);
    if d >= BULLET_RADIUS || d < 1e-12 {
        return false;
    }
    let mut n = ((b.p.0 - q.0) / d, (b.p.1 - q.1) / d);
    let crossed = (cross(a, c, b.p) > 0.0) != (cross(a, c, b.last) > 0.0);
    if crossed {
        n = (-n.0, -n.1);
    }
    let step = (b.p.0 - b.last.0, b.p.1 - b.last.1);
    if step.0 * n.0 + step.1 * n.1 >= 0.0 {
        return false;
    }
    let l = len2.sqrt();
    let u = (-(c.1 - a.1) / l, (c.0 - a.0) / l);
    let k = 2.0 * (step.0 * u.0 + step.1 * u.1);
    let r = (step.0 - u.0 * k, step.1 - u.1 * k);
    let (back, on) = (d / BULLET_RADIUS, BULLET_RADIUS - d / BULLET_RADIUS);
    b.p = if crossed {
        // Shot right next to the wall: mirrored, or it could get stuck inside.
        (q.0 + n.0 * d, q.1 + n.1 * d)
    } else {
        (b.p.0 - step.0 * back + r.0 * on, b.p.1 - step.1 * back + r.1 * on)
    };
    aim_along(b, r);
    true
}

/// Reflects a bullet off an active tower shield.
fn bounce_circle(b: &mut Bullet, c: P, radius: f64) -> bool {
    let d = (b.p.0 - b.last.0, b.p.1 - b.last.1);
    let f = (b.last.0 - c.0, b.last.1 - c.1);
    let (qa, qb, qc) = (d.0 * d.0 + d.1 * d.1, 2.0 * (f.0 * d.0 + f.1 * d.1), f.0 * f.0 + f.1 * f.1 - radius * radius);
    let disc = qb * qb - 4.0 * qa * qc;
    if qa < 1e-12 || disc < 0.0 || qb >= 0.0 {
        return false; // Leaving the shield already.
    }
    let t = (-qb - disc.sqrt()) / (2.0 * qa);
    let hit = (b.last.0 + d.0 * t, b.last.1 + d.1 * t);
    let n = ((hit.0 - c.0) / radius, (hit.1 - c.1) / radius);
    let k = 2.0 * (d.0 * n.0 + d.1 * n.1);
    let r = (d.0 - n.0 * k, d.1 - n.1 * k);
    let (len, rest) = (r.0.hypot(r.1), dist(hit, b.p));
    b.p = (hit.0 + r.0 / len * rest, hit.1 + r.1 / len * rest);
    aim_along(b, r);
    true
}

fn aim_along(b: &mut Bullet, r: P) {
    let (s, l) = (b.v.0.hypot(b.v.1), r.0.hypot(r.1).max(1e-12));
    b.v = (r.0 / l * s, r.1 / l * s);
}

#[cfg(test)]
mod bounces {
    use super::*;

    /// Shots at a wall at x = 0 in the live game: start, direction, ticks, and where they were then.
    #[test]
    fn as_in_the_live_game() {
        for (x, y, dir, ticks, bx, by) in [
            (3.5581, 692.821, std::f64::consts::PI, 20, 0.2750, 692.821),
            (3.6120, 693.015, 2.6, 24, 0.2271, 694.998),
            (3.7130, 693.126, 2.2, 35, 0.3095, 697.631),
            (3.5586, 692.840, std::f64::consts::PI - 0.05, 20, 0.2791, 692.996),
        ] {
            let mut b = Bullet::trial((x, y), (10.0 * f64::cos(dir), 10.0 * f64::sin(dir)));
            let hit = (1..=ticks).find(|_| b.fly(&[((0.0, 711.0), (0.0, 684.0))]));
            assert_eq!(hit, Some(ticks));
            assert!(dist(b.p, (bx, by)) < 0.002, "{:?} instead of {bx} {by}", b.p);
        }
    }

    #[test]
    fn never_stuck_in_a_wall() {
        for speed in [10.0, 15.0, 20.0, 40.0] {
            for i in 0..200 {
                let mut b = Bullet::trial((-0.7 * i as f64 / 200.0 - 0.001, 0.0), (speed * 0.8, speed * 0.6));
                let n = (0..60).filter(|_| b.fly(&[((0.0, -50.0), (0.0, 50.0))])).count();
                assert!(n <= 1, "{n} bounces at speed {speed}");
            }
        }
    }
}
