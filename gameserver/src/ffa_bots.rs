//! FFA computer players. A small neural network looks at what a person would see on
//! the screen and minimap and answers with the same packets a client sends, so bots follow
//! exactly the rules that people do. `examples/train.rs` trains the network.

use crate::consts::*;
use crate::geom::*;
pub use crate::proto::hello;
use crate::room::{Player, World, BOT_VIEW};
use rustc_hash::FxHashMap;

/// Speeds reach the network divided by this, as in training.
const SPEED_SCALE: f64 = 7.0;

pub const INPUTS: usize = 47;
const HIDDEN: usize = 24;
pub const OUTPUTS: usize = 9;
const LAYER1: usize = (INPUTS + 1) * HIDDEN;
const LAYER2: usize = (HIDDEN + 1) * OUTPUTS;
/// Network weights, then how much each of the 7 upgrades is liked.
pub const PARAMS: usize = LAYER1 + LAYER2 + 7;

/// Ticks between two decisions (10 per second, about human).
const THINK: i32 = 6;
/// A person who has not seen a bot for this long gets one sent.
const LONELY_TICKS: i32 = 3 * TICK_RATE;
/// How long a bot keeps looking for that person.
const VISIT_TICKS: i32 = 6 * TICK_RATE;
/// The most bots a room gets, however large the map is.
pub const MAX_BOTS: usize = 300;
const RESPAWN_TICKS: i32 = 120;
const AVOID_TICKS: i32 = TICK_RATE / 2;
const TELEPORT_ESCAPE_TICKS: i32 = TICK_RATE;
const TELEPORT_AVOID_DISTANCE: f64 = 14.0;

pub type Obs = [f32; INPUTS];
pub type Act = [f32; OUTPUTS];

#[derive(Clone)]
pub struct Policy(pub Vec<f32>);

impl Policy {
    /// The network that ships with the server.
    pub fn trained() -> Self {
        let raw = include_bytes!("../bots/policy.bin");
        let p: Vec<f32> = raw.as_chunks::<4>().0.iter().map(|b| f32::from_le_bytes(*b)).collect();
        assert_eq!(p.len(), PARAMS, "bots/policy.bin does not fit this network: run the training again");
        Policy(p)
    }

    pub fn run(&self, x: &Obs) -> Act {
        let mut h = [0f32; HIDDEN];
        for (h, w) in h.iter_mut().zip(self.0.chunks_exact(INPUTS + 1)) {
            *h = (w[..INPUTS].iter().zip(x).map(|(w, x)| w * x).sum::<f32>() + w[INPUTS]).tanh();
        }
        let mut out = [0f32; OUTPUTS];
        for (o, w) in out.iter_mut().zip(self.0[LAYER1..].chunks_exact(HIDDEN + 1)) {
            *o = w[..HIDDEN].iter().zip(&h).map(|(w, h)| w * h).sum::<f32>() + w[HIDDEN];
        }
        out
    }

    pub fn likes(&self) -> &[f32] {
        &self.0[LAYER1 + LAYER2..]
    }
}

/// What one bot remembers between decisions.
pub struct Brain {
    pub id: i32,
    /// First tower of the wall being built, to know where the loop closes.
    start: i32,
    anchor: i32,
    chain: i32,
    died: Option<i32>,
    enemy: Option<(P, P)>,
    teleport_threat: Option<(P, i32)>,
    tower: Option<P>,
    /// The way to a person it should show up at.
    visit: Option<P>,
    /// An enemy wall is so close that only the network may steer.
    danger: bool,
}

fn sub(a: P, b: P) -> P {
    (a.0 - b.0, a.1 - b.1)
}

#[derive(Clone, Copy)]
struct RouteRisk {
    hostile_wall: f64,
    map_wall: f64,
    map_edge: f64,
    teleport: f64,
}

fn route_risk(w: &World, p: &Player, direction: Option<f64>, factor: f64, walls: &[(i32, P, P)], teleport: Option<P>) -> RouteRisk {
    let rules = &w.cfg.rules;
    let max_speed = rules.player_speed * factor;
    let (mut at, mut v) = (p.p, p.v);
    let mut risk = RouteRisk { hostile_wall: f64::MAX, map_wall: f64::MAX, map_edge: f64::MAX, teleport: f64::MAX };
    for _ in 0..AVOID_TICKS {
        if let Some(dir) = direction {
            v.0 += dir.cos() * rules.player_acceleration * factor * DT;
            v.1 += dir.sin() * rules.player_acceleration * factor * DT;
        } else {
            let speed = v.0.hypot(v.1);
            let k = if speed > 1e-9 { (speed - rules.player_friction * factor * DT).max(0.0) / speed } else { 0.0 };
            v = (v.0 * k, v.1 * k);
        }
        let speed = v.0.hypot(v.1);
        if speed > max_speed {
            v = (v.0 / speed * max_speed, v.1 / speed * max_speed);
        }
        at = w.t.bounds.clamp((at.0 + v.0 * DT, at.1 + v.1 * DT));
        for &(owner, a, b) in walls {
            let distance = dist_to_segment(at, a, b);
            if owner == MAP_OWNER { risk.map_wall = risk.map_wall.min(distance); }
            else { risk.hostile_wall = risk.hostile_wall.min(distance); }
        }
        risk.map_edge = risk.map_edge.min(w.t.bounds.margin(at));
        if let Some(to) = teleport { risk.teleport = risk.teleport.min(dist(at, to)); }
    }
    risk
}

fn course_score(go: bool, direction: f64, risk: RouteRisk, desired: Option<P>, away_from_teleport: Option<P>) -> f64 {
    let course = (direction.cos(), direction.sin());
    let alignment = desired.map_or(0.0, |d| course.0 * d.0 + course.1 * d.1);
    let escape = if go { away_from_teleport.map_or(0.0, |away| (course.0 * away.0 + course.1 * away.1) * 0.6) } else { 0.0 };
    let hostile = (PLAYER_RADIUS + 0.5 - risk.hostile_wall).max(0.0) * 4.0;
    let map_wall = (PLAYER_WALL_RADIUS + 0.5 - risk.map_wall).max(0.0) * 2.0;
    let edge = (1.5 - risk.map_edge).max(0.0) * 2.0;
    let teleport = (TELEPORT_AVOID_DISTANCE - risk.teleport).max(0.0) * 0.12;
    alignment + escape - hostile - map_wall - edge - teleport
}

fn choose_course(courses: Vec<((bool, f64), bool, f64)>, fallback: (bool, f64)) -> (bool, f64) {
    let has_safe = courses.iter().any(|(_, safe, _)| *safe);
    courses.into_iter().filter(|(_, safe, _)| !has_safe || *safe)
        .max_by(|a, b| a.2.total_cmp(&b.2))
        .map_or(fallback, |((moving, heading), _, _)| (moving, heading))
}

impl Brain {
    pub fn new(id: i32) -> Self {
        Brain { id, start: 0, anchor: 0, chain: 0, died: None, enemy: None, teleport_threat: None, tower: None, visit: None, danger: false }
    }

    /// Everything the network knows, relative to the bot and scaled to about -1..1.
    pub fn observe(&mut self, w: &World) -> Obs {
        let p = &w.players[&self.id];
        let owner = w.owner_of(p);
        let screen = Rect::around(p.p, VIEW_WIDTH / 2.0, VIEW_HEIGHT / 2.0);
        let mut o = [0f64; INPUTS];
        (o[0], o[1]) = (p.v.0 / SPEED_SCALE, p.v.1 / SPEED_SCALE);

        // The two closest enemy helicopters.
        let mut near: [Option<(f64, P, P, Option<(P, i32)>)>; 2] = [None; 2];
        for e in w.players.values().filter(|e| e.alive && w.owner_of(e) != owner && dist(e.p, p.p) < BOT_VIEW) {
            let d = dist(e.p, p.p);
            if near[0].is_none_or(|n| d < n.0) {
                near = [Some((d, e.p, e.v, e.teleport)), near[0]];
            } else if near[1].is_none_or(|n| d < n.0) {
                near[1] = Some((d, e.p, e.v, e.teleport));
            }
        }
        self.enemy = near[0].map(|n| (sub(n.1, p.p), n.2));
        self.teleport_threat = self.teleport_threat.filter(|(_, until)| w.tick < *until);
        if let Some((_, _, _, Some((to, at)))) = near[0] {
            self.teleport_threat = Some((to, at + TELEPORT_ESCAPE_TICKS));
        }
        if let Some((d, at, v, _)) = near[0] {
            let r = sub(at, p.p);
            (o[2], o[3], o[4]) = (r.0 / 20.0, r.1 / 20.0, (-d / 10.0).exp());
            (o[5], o[6]) = (v.0 / SPEED_SCALE, v.1 / SPEED_SCALE);
            (o[7], o[8]) = (r.0 / d.max(0.1), r.1 / d.max(0.1));
        }
        if let Some((_, at, _, _)) = near[1] {
            let r = sub(at, p.p);
            (o[9], o[10]) = (r.0 / 20.0, r.1 / 20.0);
        }

        // The enemy bullet that will pass closest.
        let mut worst = f64::MAX;
        for b in w.bullets.iter().filter(|b| b.owner != owner && screen.has(b.p)) {
            let r = sub(b.p, p.p);
            let speed = b.v.0.hypot(b.v.1).max(0.1);
            let t = (-(r.0 * b.v.0 + r.1 * b.v.1) / (speed * speed)).clamp(0.0, 1.5);
            let miss = (r.0 + b.v.0 * t).hypot(r.1 + b.v.1 * t) + t;
            if miss < worst {
                worst = miss;
                (o[11], o[12]) = (r.0 / 10.0, r.1 / 10.0);
                (o[13], o[14]) = (b.v.0 / 15.0, b.v.1 / 15.0);
                o[15] = (-miss / 2.0).exp();
            }
        }

        // The closest enemy wall: touching it is deadly.
        let mut ids = Vec::new();
        w.t.lines_in(&Rect::around(p.p, 12.0, 12.0), &mut ids);
        let wall = ids.iter().map(|l| &w.t.lines[l])
            .filter(|l| l.owner != owner)
            .map(|l| sub(closest_on_segment(p.p, l.pa, l.pb), p.p))
            .min_by(|a, b| a.0.hypot(a.1).total_cmp(&b.0.hypot(b.1)));
        self.danger = wall.is_some_and(|r| r.0.hypot(r.1) < 5.0);
        if let Some(r) = wall {
            (o[16], o[17], o[18]) = (r.0 / 10.0, r.1 / 10.0, (-r.0.hypot(r.1) / 3.0).exp());
        }
        let b = w.t.bounds;
        o[19] = (-p.p.0 / 5.0).exp() - (-(b.w - p.p.0) / 5.0).exp();
        o[20] = (-p.p.1 / 5.0).exp() - (-(b.h - p.p.1) / 5.0).exp();

        // The wall being built.
        if p.anchor != self.anchor {
            self.chain = if self.anchor == 0 || p.anchor == 0 { 0 } else { self.chain + 1 };
            if self.chain == 0 || p.anchor == self.start {
                (self.start, self.chain) = (p.anchor, 0);
            }
            self.anchor = p.anchor;
        }
        if let Some(d) = w.t.dots.get(&p.anchor) {
            let r = sub(d.p, p.p);
            (o[21], o[22], o[23]) = (r.0 / 20.0, r.1 / 20.0, 1.0);
        }
        match w.t.dots.get(&self.start) {
            Some(d) => {
                let r = sub(d.p, p.p);
                (o[24], o[25], o[26]) = (r.0 / 20.0, r.1 / 20.0, self.chain as f64 / 8.0);
            }
            None => (self.start, self.chain) = (p.anchor, 0),
        }

        w.t.dots_in(&Rect::around(p.p, 15.0, 15.0), &mut ids);
        self.tower = ids.iter().map(|d| &w.t.dots[d])
            .filter(|d| d.owner != owner && d.owner != MAP_OWNER)
            .map(|d| sub(d.p, p.p))
            .min_by(|a, b| a.0.hypot(a.1).total_cmp(&b.0.hypot(b.1)));
        if let Some(r) = self.tower {
            (o[27], o[28], o[29]) = (r.0 / 20.0, r.1 / 20.0, (-r.0.hypot(r.1) / 10.0).exp());
        }
        if let Some(z) = w.t.zone_at(p.p, |_| true) {
            o[if z.owner == owner { 30 } else { 31 }] = 1.0;
        }
        o[32] = (p.sp >= 0 && p.sp_charge >= 100.0) as i32 as f64;
        o[33] = p.level as f64 / MAX_LEVEL as f64;
        let clock = (w.tick + self.id * 97) as f64 / (8.0 * TICK_RATE as f64) * std::f64::consts::TAU;
        (o[34], o[35]) = clock.sin_cos();

        // Where its own land ends: around it, and the closest ground to take.
        let free = |dir: usize, of: usize, d: f64| {
            let (s, c) = (dir as f64 / of as f64 * std::f64::consts::TAU).sin_cos();
            let q = (p.p.0 + c * d, p.p.1 + s * d);
            let open = w.t.bounds.margin(q) > 1.0 && w.t.zone_at(q, |z| z.owner == owner).is_none() && !w.t.walled_in(q);
            open.then_some((c, s))
        };
        for i in 0..8 {
            o[36 + i] = if free(i, 8, 8.0).is_some() { 0.0 } else { 1.0 };
        }
        let edge = [6.0, 12.0, 20.0, 35.0, 60.0].into_iter()
            .find_map(|d| (0..16).filter_map(|i| free(i, 16, d)).map(|u| (d, u))
                // Keep going the same way when there is a choice.
                .max_by(|a, b| (a.1.0 * p.v.0 + a.1.1 * p.v.1).total_cmp(&(b.1.0 * p.v.0 + b.1.1 * p.v.1))));
        if let Some((d, u)) = edge {
            (o[44], o[45], o[46]) = (u.0, u.1, d / 60.0);
        }
        o.map(|v| v.clamp(-3.0, 3.0) as f32)
    }

    /// Turns the network's answer into client packets.
    fn act(&mut self, w: &mut World, a: &Act) {
        let id = self.id;
        let p = &w.players[&id];
        let speed = bullet_speed(w.cfg.rules.bullet_speed, p.skills[BULLET_SPD] as i32);
        let visit = self.visit.filter(|_| !self.danger);
        let (go, dir) = match visit {
            Some(v) => (true, v.1.atan2(v.0)),
            None => ((a[0] as f64).hypot(a[1] as f64) > 0.15, (a[1] as f64).atan2(a[0] as f64)),
        };
        let (go, dir) = self.safer_course(w, p, go, dir);
        // It shoots at a helicopter or a tower and learns how far to lead.
        let target = match (self.enemy, self.tower) {
            (Some((r, v)), t) if a[7] > 0.0 || t.is_none() => {
                let lead = r.0.hypot(r.1) / speed * (1.0 / (1.0 + (-a[4] as f64).exp()));
                Some((r.0 + v.0 * lead, r.1 + v.1 * lead))
            }
            (_, t) => t,
        };
        let aim = target.map_or(dir, |t| {
            (t.1 + a[3].clamp(-1.0, 1.0) as f64 * 2.0).atan2(t.0 + a[2].clamp(-1.0, 1.0) as f64 * 2.0)
        });
        let mut m = vec![2u8, (target.is_some() && a[5] > 0.0) as u8 | (go as u8) << 1];
        m.extend((dir as f32).to_be_bytes());
        m.extend((aim as f32).to_be_bytes());
        m.extend(0i16.to_be_bytes());
        // Builds right below itself.
        m.extend(0.01f32.to_be_bytes());
        w.message(id, &m);
        if a[6] > 0.0 && visit.is_none() {
            w.message(id, &[16]);
        }
        let p = &w.players[&id];
        // Dual fire, speed, clone and shield work without aiming.
        let easy: Vec<u8> = w.cfg.s.superpower_list.iter().copied().filter(|s| *s < 4).collect();
        if p.level >= w.cfg.s.superpower_level && p.sp < 0 && !easy.is_empty() {
            w.message(id, &[6, easy[id as usize % easy.len()]]);
        } else if a[8] > 0.0 && p.sp >= 0 && p.sp_charge >= 100.0 && self.enemy.is_some() {
            let mut m = vec![7u8];
            m.extend((aim as f32).to_be_bytes());
            m.extend(10f32.to_be_bytes());
            w.message(id, &m);
        }
    }

    fn safer_course(&self, w: &World, p: &Player, go: bool, dir: f64) -> (bool, f64) {
        let owner = w.owner_of(p);
        let boost = if p.sp_active && p.sp == SP_SPEED { 1.5 } else { 1.0 };
        let factor = speed_factor(p.skills[SPEED] as i32).max(0.1) * boost;
        let reach = w.cfg.rules.player_speed * factor * AVOID_TICKS as f64 * DT + 2.0;
        let mut ids = Vec::new();
        w.t.lines_in(&Rect::around(p.p, reach, reach), &mut ids);
        let walls: Vec<_> = ids.iter().map(|id| &w.t.lines[id])
            .filter(|line| line.owner != owner || line.owner == MAP_OWNER)
            .map(|line| (line.owner, line.pa, line.pb))
            .collect();
        let teleport = self.teleport_threat
            .filter(|(_, until)| w.tick < *until)
            .map(|(to, _)| to)
            .filter(|to| dist(*to, p.p) < TELEPORT_AVOID_DISTANCE + reach);
        let intended = route_risk(w, p, go.then_some(dir), factor, &walls, teleport);
        let should_evade = intended.hostile_wall < PLAYER_RADIUS + 1.5
            || intended.map_wall < PLAYER_WALL_RADIUS + 1.0
            || intended.map_edge < 1.5
            || teleport.is_some_and(|_| intended.teleport < TELEPORT_AVOID_DISTANCE);
        if !should_evade { return (go, dir); }

        let desired = go.then_some((dir.cos(), dir.sin()));
        let away = teleport.map(|to| {
            let r = sub(p.p, to);
            let d = r.0.hypot(r.1).max(1e-9);
            (r.0 / d, r.1 / d)
        });
        let mut courses = vec![(go, dir)];
        courses.extend((0..16).map(|i| (true, i as f64 / 16.0 * std::f64::consts::TAU)));
        courses.push((false, dir));
        let scored: Vec<_> = courses.into_iter().map(|(moving, heading)| {
            let risk = route_risk(w, p, moving.then_some(heading), factor, &walls, teleport);
            let safe = risk.hostile_wall > PLAYER_RADIUS + 0.15
                && risk.map_wall > PLAYER_WALL_RADIUS + 0.15
                && risk.map_edge > 0.5
                && teleport.is_none_or(|_| risk.teleport > 4.0);
            ((moving, heading), safe, course_score(moving, heading, risk, desired, away))
        }).collect();
        choose_course(scored, (go, dir))
    }

    fn upgrade(&self, w: &mut World, likes: &[f32]) {
        let p = &w.players[&self.id];
        if p.points == 0 {
            return;
        }
        let caps = w.cfg.s.max_skill_upgrade;
        let want = |i: usize| likes[i] - p.skills[i] as f32 * 0.25;
        let best = (0..7).filter(|&i| p.skills[i] < caps[i] as i8).max_by(|&a, &b| want(a).total_cmp(&want(b)));
        if let Some(i) = best {
            w.message(self.id, &[5, i as u8]);
        }
    }

    /// Plays one tick. `think` maps an observation to an action.
    pub fn play(&mut self, w: &mut World, likes: &[f32], think: impl Fn(&Obs) -> Act) {
        let Some(p) = w.players.get(&self.id) else { return };
        if !p.alive {
            let died = *self.died.get_or_insert(w.tick);
            if (w.tick - died) % RESPAWN_TICKS == RESPAWN_TICKS - 1 {
                w.message(self.id, &[4, 0, 0, 0, 0]);
            }
            return;
        }
        if self.died.take().is_some() {
            (self.start, self.anchor, self.chain) = (0, 0, 0);
        }
        if (w.tick + self.id) % THINK != 0 {
            return;
        }
        let o = self.observe(w);
        let a = think(&o);
        self.act(w, &a);
        self.upgrade(w, likes);
    }
}

const NAMES: [&str; 16] = [
    "Rotor", "Mosquito", "Blade", "Hover", "Turbo", "Falcon", "Drone", "Pixel",
    "Comet", "Wasp", "Zephyr", "Bolt", "Kestrel", "Orbit", "Nimbus", "Echo",
];

/// The bots of one room.
pub struct Crew {
    policy: Policy,
    brains: Vec<Brain>,
    joined: usize,
    /// When each person last had a bot on the screen.
    seen: FxHashMap<i32, i32>,
    /// Person, bot on its way to them, and when it gives up.
    visits: Vec<(i32, i32, i32)>,
}

impl Default for Crew {
    fn default() -> Self {
        Crew { policy: Policy::trained(), brains: Vec::new(), joined: 0, seen: FxHashMap::default(), visits: Vec::new() }
    }
}

impl Crew {
    pub fn len(&self) -> usize {
        self.brains.len()
    }
    pub fn is_empty(&self) -> bool {
        self.len() == 0
    }
    pub fn has(&self, id: i32) -> bool {
        self.brains.iter().any(|b| b.id == id)
    }

    /// How many players a map should have when `players` fit an open field of 800x800.
    pub fn scaled(players: usize, w: &World) -> usize {
        let open = (w.t.bounds.area() - w.t.grey_areas().map(|z| z.area).sum::<f64>()).max(0.0);
        match players {
            0 => 0,
            n => {
                // At least a few, unless they would leave no room for people to appear.
                let least = ((open / 900.0) as usize).min(4).min(n);
                ((n as f64 * open / (800.0 * 800.0)).round() as usize).clamp(least, MAX_BOTS)
            }
        }
    }

    /// Looks for the person who has waited longest for a bot and sends them the
    /// closest one. Without any around, returns the person and a place just
    /// outside of their screen for a new one, ahead of them if they are flying.
    fn lonely(&mut self, w: &mut World) -> Option<(i32, P)> {
        let people: Vec<(i32, P, P)> = w.players.values().filter(|p| p.alive && !self.has(p.id)).map(|p| (p.id, p.p, p.v)).collect();
        self.seen.retain(|id, _| people.iter().any(|p| p.0 == *id));
        // Whoever has waited longest comes first.
        let mut longest: Option<(i32, i32, P, P)> = None;
        for (id, at, v) in people {
            let screen = Rect::around(at, VIEW_WIDTH / 2.0, VIEW_HEIGHT / 2.0);
            let on_screen = self.brains.iter().any(|b| w.players.get(&b.id).is_some_and(|b| b.alive && screen.has(b.p)));
            let last = self.seen.entry(id).or_insert(w.tick - LONELY_TICKS);
            if on_screen {
                *last = w.tick;
            } else if w.tick - *last >= LONELY_TICKS && !self.visits.iter().any(|v| v.0 == id) && longest.is_none_or(|l| *last < l.0) {
                longest = Some((*last, id, at, v));
            }
        }
        let (_, id, at, v) = longest?;
        let close = self.brains.iter().filter_map(|b| w.players.get(&b.id))
            .filter(|b| b.alive && !self.visits.iter().any(|v| v.1 == b.id))
            .map(|b| (dist(b.p, at), b.id)).min_by(|a, b| a.0.total_cmp(&b.0));
        if let Some((_, bot)) = close.filter(|c| c.0 < 60.0) {
            self.visits.push((id, bot, w.tick + VISIT_TICKS));
            return None;
        }
        (0..10).find_map(|i| {
            let ahead = if i < 5 && v.0.hypot(v.1) > 1.0 { v.1.atan2(v.0) + (w.rand() - 0.5) * 0.8 } else { w.rand() * std::f64::consts::TAU };
            let (s, c) = ahead.sin_cos();
            let edge = (VIEW_WIDTH / 2.0 / c.abs().max(1e-6)).min(VIEW_HEIGHT / 2.0 / s.abs().max(1e-6)) + 6.0;
            let p = (at.0 + c * edge, at.1 + s * edge);
            (w.t.bounds.margin(p) > 10.0 && w.t.zone_at(p, |_| true).is_none()).then_some((id, p))
        })
    }

    /// Takes the least successful bot that nobody has near them.
    fn unseen(&self, w: &World) -> Option<usize> {
        let far = |at: P| w.players.values().all(|p| !p.alive || self.has(p.id) || dist(p.p, at) > 2.0 * VIEW_WIDTH);
        (0..self.brains.len()).filter_map(|i| Some((i, w.players.get(&self.brains[i].id)?)))
            .filter(|(_, p)| !p.alive || far(p.p)).min_by_key(|(_, p)| p.score).map(|(i, _)| i)
    }

    /// Keeps `wanted` bots in the room and brings some to people who see none.
    pub fn tick(&mut self, w: &mut World, wanted: usize) {
        self.brains.retain(|b| w.players.contains_key(&b.id));
        // A new room fills up quickly; leaving takes longer, as land disappears with a bot.
        let lonely = if w.tick % 30 == 0 { self.lonely(w) } else { None };
        if lonely.is_some() && self.brains.len() >= wanted {
            if let Some(i) = self.unseen(w) {
                let b = self.brains.remove(i);
                w.leave(b.id);
            }
        }
        if w.tick % 6 == 0 && self.brains.len() < wanted || w.tick % TICK_RATE == 0 {
            if self.brains.len() < wanted {
                w.wish = lonely.map(|l| l.1);
                let id = w.connect(None);
                // The prefix keeps it honest: everybody sees who is a bot.
                let name = format!("Bot {}", NAMES[self.joined % NAMES.len()]);
                w.message(id, &hello(&name, 1));
                self.joined += 1;
                self.brains.push(Brain::new(id));
                if let Some((person, _)) = lonely {
                    self.visits.push((person, id, w.tick + VISIT_TICKS));
                }
            } else if self.brains.len() > wanted {
                // Its land goes with it, so better one that nobody is looking at.
                let b = self.brains.remove(self.unseen(w).unwrap_or(0));
                w.leave(b.id);
            }
        }
        self.visits.retain(|v| w.tick < v.2);
        for b in &mut self.brains {
            let at = |id: i32| w.players.get(&id).filter(|p| p.alive).map(|p| p.p);
            b.visit = self.visits.iter().find(|v| v.1 == b.id).and_then(|v| Some(sub(at(v.0)?, at(b.id)?)))
                // Close enough to be seen well.
                .filter(|d| d.0.abs() > VIEW_WIDTH / 4.0 || d.1.abs() > VIEW_HEIGHT / 4.0);
            b.play(w, self.policy.likes(), |o| self.policy.run(o));
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn safer_course_rejects_the_policy_direction_when_it_hits_a_wall() {
        let courses = vec![
            ((true, 0.0), false, 1.0),
            ((true, std::f64::consts::PI / 2.0), true, 0.2),
        ];
        assert_eq!(choose_course(courses, (true, 0.0)), (true, std::f64::consts::PI / 2.0));
    }

    #[test]
    fn teleport_escape_score_prefers_moving_away_from_the_landing() {
        let clear = RouteRisk { hostile_wall: f64::MAX, map_wall: f64::MAX, map_edge: f64::MAX, teleport: f64::MAX };
        let away = course_score(true, 0.0, clear, None, Some((1.0, 0.0)));
        let toward = course_score(true, std::f64::consts::PI, clear, None, Some((1.0, 0.0)));
        assert!(away > toward);
    }
}
