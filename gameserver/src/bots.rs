//! Computer players. A small neural network looks at what a person would see on
//! the screen and minimap and answers with the same packets a client sends, so bots follow
//! exactly the rules that people do. `examples/train.rs` trains the network.

use crate::consts::*;
use crate::geom::*;
use crate::room::{World, PLAYER_VIEW};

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
const RESPAWN_TICKS: i32 = 120;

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
    tower: Option<P>,
}

fn sub(a: P, b: P) -> P {
    (a.0 - b.0, a.1 - b.1)
}

impl Brain {
    pub fn new(id: i32) -> Self {
        Brain { id, start: 0, anchor: 0, chain: 0, died: None, enemy: None, tower: None }
    }

    /// Everything the network knows, relative to the bot and scaled to about -1..1.
    pub fn observe(&mut self, w: &World) -> Obs {
        let p = &w.players[&self.id];
        let owner = w.owner_of(p);
        let screen = Rect::around(p.p, VIEW_WIDTH / 2.0, VIEW_HEIGHT / 2.0);
        let mut o = [0f64; INPUTS];
        (o[0], o[1]) = (p.v.0 / SPEED_SCALE, p.v.1 / SPEED_SCALE);

        // The two closest enemy helicopters.
        let mut near: [Option<(f64, P, P)>; 2] = [None; 2];
        for e in w.players.values().filter(|e| e.alive && w.owner_of(e) != owner && dist(e.p, p.p) < PLAYER_VIEW) {
            let d = dist(e.p, p.p);
            if near[0].is_none_or(|n| d < n.0) {
                near = [Some((d, e.p, e.v)), near[0]];
            } else if near[1].is_none_or(|n| d < n.0) {
                near[1] = Some((d, e.p, e.v));
            }
        }
        self.enemy = near[0].map(|n| (sub(n.1, p.p), n.2));
        if let Some((d, at, v)) = near[0] {
            let r = sub(at, p.p);
            (o[2], o[3], o[4]) = (r.0 / 20.0, r.1 / 20.0, (-d / 10.0).exp());
            (o[5], o[6]) = (v.0 / SPEED_SCALE, v.1 / SPEED_SCALE);
            (o[7], o[8]) = (r.0 / d.max(0.1), r.1 / d.max(0.1));
        }
        if let Some((_, at, _)) = near[1] {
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
            let open = w.t.bounds.margin(q) > 1.0 && w.t.zone_at(q, |z| z.owner == owner || z.owner == MAP_OWNER).is_none();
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
        let speed = bullet_speed(w.cfg.s.bullet_speed, p.skills[BULLET_SPD] as i32);
        let (go, dir) = ((a[0] as f64).hypot(a[1] as f64) > 0.15, (a[1] as f64).atan2(a[0] as f64));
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
        if a[6] > 0.0 {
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

pub fn hello(name: &str, skin: i32) -> Vec<u8> {
    let u: Vec<u16> = name.encode_utf16().collect();
    let mut m = vec![1u8, u.len() as u8];
    u.iter().for_each(|c| m.extend(c.to_be_bytes()));
    m.push(0);
    m.extend(skin.to_be_bytes());
    m.extend(0i32.to_be_bytes());
    m.push(0);
    m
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
}

impl Default for Crew {
    fn default() -> Self {
        Crew { policy: Policy::trained(), brains: Vec::new(), joined: 0 }
    }
}

impl Crew {
    pub fn len(&self) -> usize {
        self.brains.len()
    }
    pub fn is_empty(&self) -> bool {
        self.brains.is_empty()
    }
    pub fn has(&self, id: i32) -> bool {
        self.brains.iter().any(|b| b.id == id)
    }

    /// Keeps `wanted` bots in the room, changing by at most one every second.
    pub fn tick(&mut self, w: &mut World, wanted: usize) {
        self.brains.retain(|b| w.players.contains_key(&b.id));
        if w.tick % TICK_RATE == 0 {
            if self.brains.len() < wanted {
                let id = w.connect(None);
                // The prefix keeps it honest: everybody sees who is a bot.
                let name = format!("bot {}", NAMES[self.joined % NAMES.len()]);
                w.message(id, &hello(&name, 1));
                self.joined += 1;
                self.brains.push(Brain::new(id));
            } else if self.brains.len() > wanted {
                let b = self.brains.remove(0);
                w.leave(b.id);
            }
        }
        for b in &mut self.brains {
            b.play(w, self.policy.likes(), |o| self.policy.run(o));
        }
    }
}
