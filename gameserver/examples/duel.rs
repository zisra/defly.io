//! Trains the 1v1 player by self-play:
//! `cargo run --release --example duel -- [seconds] [threads] [fresh]`.
//! `cargo run --release --example duel -- test [threads]` measures it instead.
//! `compare <threads> <network> [other]` and `hunt <threads> <seconds> <network>` compare versions.
//!
//! Proximal policy optimization: many duels run at the same time in the real 1v1
//! mode, and the network moves towards the answers that went better than
//! expected. Opponents are itself, earlier versions, scripted players, the bots of
//! FFA (which build walls), and exploiters: every few minutes, a copy is trained
//! only to beat the current network, and stays as an opponent to learn from.
use defly::ffa_bots::{Brain, Policy as OldPolicy};
use defly::consts::*;
use defly::duel_bot::*;
use defly::geom::*;
use defly::library;
use defly::proto::hello;
use defly::room::{Config, Mode, World};
use std::collections::VecDeque;
use std::sync::Arc;
use std::time::Instant;

struct Rng(u64);
impl Rng {
    fn new(s: u64) -> Self {
        Rng(s.wrapping_mul(0x9E37_79B9_7F4A_7C15) | 1)
    }
    fn unit(&mut self) -> f64 {
        self.0 ^= self.0 << 13;
        self.0 ^= self.0 >> 7;
        self.0 ^= self.0 << 17;
        (self.0 >> 11) as f64 / (1u64 << 53) as f64
    }
    fn below(&mut self, n: usize) -> usize {
        (self.unit() * n as f64) as usize
    }
    fn normal(&mut self) -> f32 {
        ((-2.0 * self.unit().max(1e-300).ln()).sqrt() * (std::f64::consts::TAU * self.unit()).cos()) as f32
    }
}

/// Decisions per second.
const RATE: usize = (TICK_RATE / THINK) as usize;
/// A duel ends as a draw after this many decisions.
const LIMIT: usize = 45 * RATE;
const GAMMA: f32 = 0.995;
const LAMBDA: f32 = 0.95;
/// Decisions per duel in one round of training.
const T: usize = 128;

/// Who plays against the network.
#[derive(Clone)]
enum Rival {
    /// The network itself, which learns from both sides.
    Same,
    Past(Arc<Vec<f32>>),
    /// The bots of FFA.
    Old,
    /// Flies around, builds loops and shoots at the enemy, leading a little.
    Builder,
    /// Dodges and leads well, but reacts a fifth of a second late and aims a little off.
    Person,
    /// The same, but better: expects the enemy to keep moving as it did lately, keeps
    /// its distance, and places towers as cover.
    Ace,
    /// Hardly moves or not at all, and shoots now and then.
    Still,
}

/// What a duel should look like; `None` means anything.
#[derive(Clone, Default)]
struct Setup {
    powers: [Option<u8>; 2],
    likes: [Option<Vec<f32>>; 2],
    rival: Option<Rival>,
    /// Exactly as people get it: start places, and an empty arena.
    plain: bool,
}

#[derive(Default, Clone, Copy, Debug)]
struct Tally {
    duels: f64,
    wins: f64,
    losses: f64,
    draws: f64,
    crashes: f64,
    walls: f64,
    towers: f64,
    built: f64,
    seconds: f64,
    shots_at_towers: f64,
    used: f64,
}

struct Duel {
    w: World,
    ids: [i32; 2],
    brains: [Duelist; 2],
    old: Brain,
    rival: Rival,
    age: usize,
    r: Rng,
    goal: P,
    habit: Act,
    seen: [(i32, i32, i32); 2],
    /// Where the first player was lately, and how fast.
    trail: VecDeque<(P, P)>,
    /// How the scripted player leads right now: by recent, current or half the speed.
    lead: usize,
    /// The distance it likes: some rush in, others stay far away.
    style: (f64, f64),
}

impl Duel {
    fn new(seed: u64) -> Self {
        let mut cfg = Config::new(Mode::Duel, vec![library::get("arena").unwrap()]);
        cfg.s.superpower_list = (0..7).collect();
        let mut w = World::new(cfg);
        w.set_seed(seed);
        let ids = [0, 1].map(|_| {
            let id = w.connect(None);
            w.message(id, &hello("p", 1));
            id
        });
        Duel { w, ids, brains: ids.map(Duelist::new), old: Brain::new(ids[1]), rival: Rival::Same, age: 0, r: Rng::new(seed + 99), goal: (82.0, 82.0), habit: [0; 5], seen: [(0, 0, 0); 2], trail: VecDeque::new(), lead: 0, style: (0.0, 0.0) }
    }

    fn start(&mut self, setup: &Setup) {
        let [a, b] = self.ids;
        while self.w.players[&a].arena.is_some() {
            self.w.step(); // The last duel is settled in the tick after a death.
        }
        self.w.wipe(a);
        self.w.wipe(b);
        self.w.challenge(a, b);
        self.w.answer(b, a, true);
        assert!(self.w.players[&a].arena.is_some());
        self.rival = setup.rival.clone().unwrap_or(Rival::Same);
        for i in 0..2 {
            self.brains[i].reset();
            let power = setup.powers[i].unwrap_or_else(|| if self.r.unit() < 0.06 { 6 } else { self.r.below(6) as u8 });
            // Many ways to spend the points, so that it copes with all of them.
            let likes = setup.likes[i].clone().unwrap_or_else(|| (0..7).map(|_| (self.r.unit() * 1.6) as f32).collect());
            self.brains[i].prepare(&mut self.w, &likes, Some(power));
        }
        for _ in 0..300 {
            self.w.step();
        }
        self.w.bullets.clear();
        self.age = 0;
        self.trail.clear();
        self.style = [(3.0, 7.0), (11.0, 24.0), (22.0, 32.0)][self.r.below(3)];
        if !setup.plain {
            let middle = (82.0, 82.0);
            if self.r.unit() < 0.6 {
                for i in 0..2 {
                    let p = (middle.0 + self.r.unit() * 56.0 - 28.0, middle.1 + self.r.unit() * 56.0 - 28.0);
                    self.w.players.get_mut(&self.ids[i]).unwrap().p = p;
                }
            }
            for id in self.ids {
                let p = self.w.players.get_mut(&id).unwrap();
                if self.r.unit() < 0.4 {
                    p.sp_charge = self.r.unit() * 100.0;
                }
            }
            if self.r.unit() < 0.4 {
                self.structures(middle);
            }
        }
        self.seen = self.ids.map(|i| self.stats(i));
    }

    /// Loops of walls that belong to the second player.
    fn structures(&mut self, middle: P) {
        let owner = self.ids[1];
        let at = self.ids.map(|i| self.w.players[&i].p);
        for k in 0..1 + self.r.below(4) {
            let size = 4.0 + self.r.unit() * 8.0;
            let c = (middle.0 + self.r.unit() * 44.0 - 22.0, middle.1 + self.r.unit() * 44.0 - 22.0);
            if at.iter().any(|p| dist(*p, c) < size + 3.0) {
                continue;
            }
            let n = 3 + self.r.below(5);
            let turn = self.r.unit() * 6.0;
            let ring: Vec<P> = (0..n).map(|i| {
                let (s, co) = (turn + i as f64 / n as f64 * std::f64::consts::TAU).sin_cos();
                (c.0 + co * size, c.1 + s * size)
            }).collect();
            let free = ring.iter().all(|p| self.w.t.can_place(*p).is_ok())
                && (0..n).all(|i| {
                    let (a, b) = (ring[i], ring[(i + 1) % n]);
                    self.w.t.lines.values().all(|l| segment_distance(a, b, l.pa, l.pb) > 1.0)
                });
            if !free {
                continue;
            }
            let hp = 1 + self.r.below(3) as u8;
            let shield = if self.r.unit() < 0.2 { 0.5 } else { 0.0 };
            let dots: Vec<i32> = ring.iter().map(|p| self.w.t.add_dot(owner, owner, *p, hp, shield, self.w.tick)).collect();
            let open = (k == 0) as usize * self.r.below(2);
            for i in 0..n - open {
                self.w.t.add_line(owner, owner, dots[i], dots[(i + 1) % n]);
            }
        }
        self.w.flush_events(0);
    }

    fn stats(&self, id: i32) -> (i32, i32, i32) {
        let p = &self.w.players[&id];
        (p.kills, p.deaths, p.score)
    }

    fn packet(way: Option<f64>, aim: f64, shoot: bool, d: f32) -> Vec<u8> {
        let mut m = vec![2u8, shoot as u8 | (way.is_some() as u8) << 1];
        m.extend((way.unwrap_or(0.0) as f32).to_be_bytes());
        m.extend((aim as f32).to_be_bytes());
        m.extend(0i16.to_be_bytes());
        m.extend(d.to_be_bytes());
        m
    }

    fn person(&mut self) {
        let b = self.ids[1];
        if self.age.is_multiple_of(3) {
            let (_, mask) = self.brains[1].observe(&self.w);
            let can = |i: usize| mask >> i & 1 == 1;
            // Keeps flying the same way unless it gets dangerous.
            if !can(self.habit[0] as usize) || self.r.unit() < 0.12 {
                let mut way = self.r.below(MOVES);
                while !can(way) {
                    way = self.r.below(MOVES);
                }
                self.habit[0] = way as u8;
            }
            let ready = (30..37).any(can);
            self.habit[1] = if can(MOVES + 1) { 1 } else if can(MOVES + 3) { 3 } else { 0 };
            self.habit[2] = [0, 0, 0, 2, 1][self.r.below(5)];
            self.habit[3] = if ready && can(MOVES + 1) && self.r.unit() < 0.06 { 1 + self.r.below(7) as u8 } else { 0 };
            if !can(29 + self.habit[3] as usize) {
                self.habit[3] = 0;
            }
            self.habit[4] = 0;
        }
        let a = self.habit;
        self.brains[1].act(&mut self.w, &a);
        self.habit[3] = 0;
        // A shaky hand.
        let off = self.r.normal() as f64 * 0.05;
        self.w.players.get_mut(&b).unwrap().input.aim += off;
    }

    fn ace(&mut self) {
        const LATE: usize = 3;
        let [a, b] = self.ids;
        let e = &self.w.players[&a];
        self.trail.push_front((e.p, e.v));
        self.trail.truncate(12);
        let (_, mask) = self.brains[1].observe(&self.w);
        let can = |i: usize| mask >> i & 1 == 1;
        let me = self.w.players[&b].p;
        let (at, v) = self.trail[LATE.min(self.trail.len() - 1)];
        let d = dist(at, me);
        if !can(self.habit[0] as usize) || self.r.unit() < 0.14 {
            // Direction 0 is straight at the enemy.
            let (close, wide) = self.style;
            let wish = if d > wide { 0.7 } else if d < close { -0.7 } else { 0.0 };
            self.habit[0] = (0..5).map(|_| {
                let mut way = self.r.below(MOVES);
                while !can(way) {
                    way = self.r.below(MOVES);
                }
                let ahead = if way == MOVES - 1 { -0.3 } else { (way as f64 / 16.0 * std::f64::consts::TAU).cos() };
                (way as u8, ahead * wish + self.r.unit() * 0.5)
            }).max_by(|a, b| a.1.total_cmp(&b.1)).unwrap().0;
        }
        self.habit[1] = if can(MOVES + 1) { 1 } else if can(MOVES + 3) { 3 } else { 0 };
        self.habit[2] = 0;
        self.habit[3] = 0;
        if can(MOVES + 1) && self.r.unit() < 0.05 {
            let to = 1 + self.r.below(7);
            self.habit[3] = if can(29 + to) { to as u8 } else { 0 };
        }
        self.habit[4] = (can(38) && self.r.unit() < 0.015) as u8;
        let act = self.habit;
        self.brains[1].act(&mut self.w, &act);
        if act[1] != 1 {
            return;
        }
        if self.r.unit() < 0.1 {
            self.lead = self.r.below(4);
        }
        let n = self.trail.len() as f64;
        let mean = self.trail.iter().fold((0.0, 0.0), |s, t| (s.0 + t.1.0 / n, s.1 + t.1.1 / n));
        let v = [mean, mean, v, (v.0 * 0.5, v.1 * 0.5)][self.lead];
        let p = &self.w.players[&b];
        let speed = bullet_speed(self.w.cfg.rules.bullet_speed, p.skills[BULLET_SPD] as i32);
        let late = (LATE as i32 * THINK) as f64 / TICK_RATE as f64;
        let mut q = at;
        for _ in 0..5 {
            let t = late + dist(q, me) / speed;
            q = (at.0 + v.0 * t, at.1 + v.1 * t);
        }
        let aim = (q.1 - me.1).atan2(q.0 - me.0) + self.r.normal() as f64 * 0.03;
        self.w.players.get_mut(&b).unwrap().input.aim = aim;
    }

    fn still(&mut self) {
        let [a, b] = self.ids;
        let (e, me) = (self.w.players[&a].p, self.w.players[&b].p);
        let aim = (e.1 - me.1).atan2(e.0 - me.0);
        if self.age == 0 || self.r.unit() < 0.002 {
            self.habit = [self.r.below(2) as u8, self.r.below(2) as u8, 0, 0, 0];
        }
        let way = (self.habit[0] == 1 && self.r.unit() < 0.03).then(|| self.r.unit() * std::f64::consts::TAU);
        self.w.message(b, &Self::packet(way, aim, self.habit[1] == 1, dist(e, me) as f32));
    }

    fn builder(&mut self) {
        let [a, b] = self.ids;
        let (me, e) = (&self.w.players[&b], &self.w.players[&a]);
        if dist(me.p, self.goal) < 3.0 || self.r.unit() < 0.02 {
            self.goal = (54.0 + self.r.unit() * 56.0, 54.0 + self.r.unit() * 56.0);
        }
        let to = (self.goal.0 - me.p.0, self.goal.1 - me.p.1);
        let d = dist(me.p, e.p);
        let lead = d / 14.0;
        let q = (e.p.0 + e.v.0 * lead - me.p.0, e.p.1 + e.v.1 * lead - me.p.1);
        let aim = q.1.atan2(q.0) + (self.r.unit() - 0.5) * 0.12;
        let ready = me.sp_charge >= 100.0;
        if self.r.unit() < 0.06 {
            self.w.message(b, &Self::packet(Some(to.1.atan2(to.0)), to.1.atan2(to.0), false, 3.0));
            self.w.message(b, &[16]);
        }
        self.w.message(b, &Self::packet(Some(to.1.atan2(to.0)), aim, d < 34.0, 0.01));
        if ready && d < 25.0 && self.r.unit() < 0.02 {
            let mut m = vec![7u8];
            m.extend((aim as f32).to_be_bytes());
            m.extend((d as f32).to_be_bytes());
            self.w.message(b, &m);
        }
    }

    /// Flies on until the next decision. Returns the rewards, and whether it is over.
    fn advance(&mut self, old: &OldPolicy, built: [bool; 2]) -> ([f32; 2], bool, [(i32, i32, i32); 2]) {
        match self.rival {
            Rival::Builder => self.builder(),
            Rival::Person => self.person(),
            Rival::Ace => self.ace(),
            Rival::Still => self.still(),
            _ => {}
        }
        for _ in 0..THINK {
            if matches!(self.rival, Rival::Old) && self.w.players[&self.ids[1]].alive {
                self.old.play(&mut self.w, old.likes(), |o| old.run(o));
            }
            self.w.step();
        }
        self.age += 1;
        let now = self.ids.map(|i| self.stats(i));
        let diff = [0, 1].map(|i| (now[i].0 - self.seen[i].0, now[i].1 - self.seen[i].1, now[i].2 - self.seen[i].2));
        self.seen = now;
        let over = diff.iter().any(|d| d.1 > 0) || self.ids.iter().any(|i| self.w.players[i].arena.is_none());
        let late = self.age >= LIMIT;
        let rewards = [0, 1].map(|i| {
            let (kills, deaths, score) = diff[i];
            let rest = (score - kills * KILL_SCORE).max(0);
            // Standoffs cost both, and towers are not worth building without need.
            let mut r = -0.001 - built[i] as i32 as f32 * 0.04;
            if deaths > 0 {
                r -= 1.0; // Ramming the enemy is no win.
            } else if kills > 0 {
                r += 1.0;
            }
            r += (rest / KILL_SCORE) as f32 * 0.1 + (rest % KILL_SCORE / DOT_SCORE) as f32 * 0.02;
            if late && !over { r - 0.5 } else { r }
        });
        if late && !over {
            // Nobody wins: both go back to the lobby.
            self.w.leave_duel(self.ids[1]);
        }
        (rewards, over || late, diff)
    }
}

/// What was seen, answered and earned. Two sides per duel, `T` steps each.
struct Memory {
    obs: Vec<Obs>,
    mask: Vec<Mask>,
    act: Vec<Act>,
    old: Vec<f32>,
    value: Vec<f32>,
    reward: Vec<f32>,
    done: Vec<bool>,
    learn: Vec<bool>,
    gain: Vec<f32>,
}
impl Memory {
    fn new(duels: usize) -> Self {
        let n = duels * 2 * T;
        Memory {
            obs: vec![[0.0; INPUTS]; n], mask: vec![0; n], act: vec![[0; 5]; n], old: vec![0.0; n], value: vec![0.0; n],
            reward: vec![0.0; n], done: vec![false; n], learn: vec![false; n], gain: vec![0.0; n],
        }
    }
}

fn log_of(p: &[f32; OUTPUTS], a: &Act) -> f32 {
    let mut from = 0;
    let mut sum = 0.0;
    for (a, n) in a.iter().zip(HEADS) {
        sum += p[from + *a as usize].max(1e-10).ln();
        from += n;
    }
    sum
}
fn worth(critic: &[f32], x: &Obs) -> f32 {
    let mut v = [0f32];
    forward(critic, x, &mut v);
    v[0]
}
fn answer(net: &[f32], x: &Obs, mask: Mask, sharp: f32, r: &mut Rng) -> (Act, f32) {
    let mut out = [0f32; OUTPUTS];
    forward(net, x, &mut out);
    let p = chances(&out, mask, sharp);
    let a = choose(&p, || r.unit());
    (a, log_of(&p, &a))
}

/// Networks to train against.
#[derive(Default)]
struct Pool {
    past: Vec<Arc<Vec<f32>>>,
    exploiters: Vec<Arc<Vec<f32>>>,
    /// Set while an exploiter is trained: its only opponent.
    prey: Option<Arc<Vec<f32>>>,
}

fn draw(r: &mut Rng, pool: &Pool) -> Setup {
    let x = r.unit();
    let any = |v: &[Arc<Vec<f32>>], r: &mut Rng| if v.is_empty() { Rival::Same } else { Rival::Past(v[r.below(v.len())].clone()) };
    let rival = if let Some(p) = &pool.prey { Rival::Past(p.clone()) }
        else if x < 0.34 { Rival::Same }
        else if x < 0.44 { any(&pool.past, r) }
        else if x < 0.66 { any(&pool.exploiters, r) }
        else if x < 0.84 { Rival::Ace }
        else if x < 0.88 { Rival::Person }
        else if x < 0.93 { Rival::Still }
        else if x < 0.95 { Rival::Old }
        else { Rival::Builder };
    // People may spend their points in any way, but often in the same as the bot.
    let same = pool.prey.is_some() || matches!(rival, Rival::Same) || r.unit() < 0.6;
    Setup { rival: Some(rival), plain: r.unit() < 0.4, likes: [Some(LIKES.to_vec()), same.then(|| LIKES.to_vec())], ..Setup::default() }
}

/// Plays `T` decisions of every duel.
fn collect(duels: &mut [Duel], m: &mut Memory, net: &[f32], critic: &[f32], pool: &Pool, old: &OldPolicy) -> Tally {
    let mut sum = Tally::default();
    for (e, d) in duels.iter_mut().enumerate() {
        for t in 0..T {
            let mut built = [false; 2];
            for s in 0..2 {
                let i = (e * 2 + s) * T + t;
                let mine = s == 0 || matches!(d.rival, Rival::Same);
                m.learn[i] = mine;
                m.done[i] = false;
                if !mine && !matches!(d.rival, Rival::Past(_)) {
                    continue;
                }
                let (x, mask) = d.brains[s].observe(&d.w);
                let (a, log) = match &d.rival {
                    Rival::Past(p) if s == 1 => answer(p, &x, mask, 1.0, &mut d.r),
                    _ => answer(net, &x, mask, 1.0, &mut d.r),
                };
                if mine {
                    m.value[i] = worth(critic, &x);
                    (m.obs[i], m.mask[i], m.act[i], m.old[i]) = (x, mask, a, log);
                }
                built[s] = a[4] > 0;
                d.brains[s].act(&mut d.w, &a);
            }
            let (rewards, over, diff) = d.advance(old, built);
            for s in 0..2 {
                m.reward[(e * 2 + s) * T + t] = rewards[s];
                m.done[(e * 2 + s) * T + t] = over;
            }
            if over {
                let same = matches!(d.rival, Rival::Same);
                if !same {
                    sum.duels += 1.0;
                    sum.wins += (diff[0].0 > 0 && diff[0].1 == 0) as i32 as f64;
                    sum.losses += (diff[0].1 > 0) as i32 as f64;
                } else {
                    sum.draws += 1.0;
                }
                sum.seconds += d.age as f64 / RATE as f64;
                let next = draw(&mut d.r, pool);
                d.start(&next);
            }
        }
        for s in 0..2 {
            let base = (e * 2 + s) * T;
            if !m.learn[base + T - 1] && !m.learn[base..base + T].iter().any(|l| *l) {
                continue;
            }
            let mut next = if m.done[base + T - 1] || !m.learn[base + T - 1] { 0.0 } else { worth(critic, &d.brains[s].observe(&d.w).0) };
            let mut gain = 0.0;
            for i in (base..base + T).rev() {
                if m.done[i] {
                    (next, gain) = (0.0, 0.0);
                }
                let delta = m.reward[i] + GAMMA * next - m.value[i];
                gain = delta + GAMMA * LAMBDA * gain;
                m.gain[i] = gain;
                next = m.value[i];
            }
        }
    }
    sum
}

struct Adam {
    m: Vec<f32>,
    v: Vec<f32>,
    t: i32,
}
impl Adam {
    fn new(n: usize) -> Self {
        Adam { m: vec![0.0; n], v: vec![0.0; n], t: 0 }
    }
    fn step(&mut self, w: &mut [f32], g: &[f32], rate: f32, most: f32) {
        self.t += 1;
        let size = g.iter().map(|g| g * g).sum::<f32>().sqrt();
        let k = if size > most { most / size } else { 1.0 };
        let (a, b) = (1.0 - 0.9f32.powi(self.t), 1.0 - 0.999f32.powi(self.t));
        for i in 0..g.len() {
            let g = g[i] * k;
            self.m[i] = 0.9 * self.m[i] + 0.1 * g;
            self.v[i] = 0.999 * self.v[i] + 0.001 * g * g;
            w[i] -= rate * (self.m[i] / a) / ((self.v[i] / b).sqrt() + 1e-5);
        }
    }
}

/// Gradients of the network and of the critic for some decisions.
fn learn(ms: &[Memory], part: &[(u32, u32)], net: &[f32], critic: &[f32], scale: (f32, f32), entropy: f32) -> (Vec<f32>, Vec<f32>, [f64; 3]) {
    let mut g = vec![0f32; net_size(OUTPUTS)];
    let mut gc = vec![0f32; net_size(1)];
    let mut info = [0f64; 3];
    for &(j, i) in part {
        let (m, i) = (&ms[j as usize], i as usize);
        let x = &m.obs[i];
        let mut out = [0f32; OUTPUTS];
        let trace = forward(net, x, &mut out);
        let p = chances(&out, m.mask[i], 1.0);
        let log = log_of(&p, &m.act[i]);
        let ratio = (log - m.old[i]).min(10.0).exp();
        let a = (m.gain[i] - scale.0) / scale.1;
        let clipped = (a > 0.0 && ratio > 1.2) || (a < 0.0 && ratio < 0.8);
        let push = if clipped { 0.0 } else { a * ratio };
        info[0] += (m.old[i] - log) as f64;
        info[1] += clipped as i32 as f64;
        let mut d = [0f32; OUTPUTS];
        let mut from = 0;
        for (h, n) in HEADS.into_iter().enumerate() {
            let q = &p[from..from + n];
            let chaos: f32 = -q.iter().filter(|p| **p > 0.0).map(|p| p * p.max(1e-10).ln()).sum::<f32>();
            info[2] += chaos as f64;
            for k in 0..n {
                if q[k] > 0.0 {
                    let hit = (k == m.act[i][h] as usize) as i32 as f32;
                    d[from + k] = -push * (hit - q[k]) + entropy * q[k] * (q[k].max(1e-10).ln() + chaos);
                }
            }
            from += n;
        }
        backward(net, x, &trace, &d, &mut g);
        let mut v = [0f32];
        let trace = forward(critic, x, &mut v);
        let want = m.gain[i] + m.value[i];
        backward(critic, x, &trace, &[(v[0] - want).clamp(-1.0, 1.0)], &mut gc);
    }
    (g, gc, info)
}

/// Plays duels as set up and counts what happens to the first player.
fn trial(net: &[f32], setup: &Setup, n: usize, threads: usize, seed: u64, sharp: f32) -> Tally {
    let old = OldPolicy::trained();
    let parts: Vec<Tally> = std::thread::scope(|sc| {
        let hs: Vec<_> = (0..threads).map(|k| {
            let old = &old;
            sc.spawn(move || {
                let mut d = Duel::new(seed * 1000 + k as u64);
                let mut c = Tally::default();
                for _ in 0..n.div_ceil(threads) {
                    d.start(setup);
                    let mut crash = false;
                    loop {
                        for s in 0..2 {
                            let (x, mut mask) = match (&d.rival, s) {
                                (Rival::Old | Rival::Builder | Rival::Person | Rival::Ace | Rival::Still, 1) => continue,
                                _ => d.brains[s].observe(&d.w),
                            };
                            if s == 0 && !FORECAST.load(std::sync::atomic::Ordering::Relaxed) {
                                mask |= (1 << MOVES) - 1;
                            }
                            let (a, _) = match (&d.rival, s) {
                                (Rival::Past(p), 1) => answer(p, &x, mask, sharp, &mut d.r),
                                _ => answer(net, &x, mask, sharp, &mut d.r),
                            };
                            if s == 0 {
                                c.built += (a[4] > 0) as i32 as f64;
                                c.used += (a[3] > 0) as i32 as f64;
                                c.shots_at_towers += (a[1] == 3) as i32 as f64;
                                let (id, p) = (d.ids[0], &d.w.players[&d.ids[0]]);
                                let mut ids = Vec::new();
                                d.w.t.lines_in(&Rect::around(p.p, 2.5, 2.5), &mut ids);
                                crash = ids.iter().any(|l| { let l = &d.w.t.lines[l]; l.owner != id && l.owner != MAP_OWNER && dist_to_segment(p.p, l.pa, l.pb) < 1.9 })
                                    && !d.w.bullets.iter().any(|b| b.owner != id && dist(b.p, p.p) < 3.0);
                            }
                            d.brains[s].act(&mut d.w, &a);
                        }
                        let (_, over, diff) = d.advance(old, [false; 2]);
                        c.towers += ((diff[0].2 - diff[0].0 * KILL_SCORE).max(0) % KILL_SCORE / DOT_SCORE) as f64;
                        if over {
                            c.duels += 1.0;
                            c.seconds += d.age as f64 / RATE as f64;
                            let (dead, won) = (diff[0].1 > 0, diff[1].1 > 0);
                            c.crashes += (dead && won) as i32 as f64;
                            c.wins += (won && !dead) as i32 as f64;
                            c.losses += (dead && !won) as i32 as f64;
                            c.draws += (!won && !dead) as i32 as f64;
                            c.walls += (dead && !won && crash) as i32 as f64;
                            break;
                        }
                    }
                }
                c
            })
        }).collect();
        hs.into_iter().map(|h| h.join().unwrap()).collect()
    });
    let mut c = Tally::default();
    for p in parts {
        c.duels += p.duels; c.wins += p.wins; c.losses += p.losses; c.draws += p.draws; c.crashes += p.crashes; c.walls += p.walls;
        c.towers += p.towers; c.built += p.built; c.seconds += p.seconds; c.shots_at_towers += p.shots_at_towers; c.used += p.used;
    }
    c
}
fn show(name: &str, c: &Tally) {
    let n = c.duels;
    println!("{name:<26} won {:>5.1}%  lost {:>5.1}%  crash {:>4.1}%  draw {:>4.1}%  into walls {:>4.1}% | {:>4.1}s, towers {:.1}, built {:.1}, power {:.1}",
        c.wins / n * 100.0, c.losses / n * 100.0, c.crashes / n * 100.0, c.draws / n * 100.0, c.walls / n * 100.0, c.seconds / n, c.towers / n, c.built / n, c.used / n);
}

const PATH: &str = concat!(env!("CARGO_MANIFEST_DIR"), "/bots/duelist.bin");
fn load(path: &str) -> Option<Vec<f32>> {
    let raw = std::fs::read(path).ok()?;
    let p: Vec<f32> = raw.as_chunks::<4>().0.iter().map(|b| f32::from_le_bytes(*b)).collect();
    (p.len() == PARAMS).then_some(p)
}
fn save(path: &str, w: &[f32]) {
    std::fs::write(path, w.iter().flat_map(|w| w.to_le_bytes()).collect::<Vec<u8>>()).expect("cannot save the network");
}

fn test(threads: usize) {
    let p = Policy(load(PATH).expect("no trained network"));
    let like = Some(LIKES.to_vec());
    const NAMES: [&str; 7] = ["Dual fire", "Speed boost", "Clone", "Shield", "Flashbang", "Teleport", "Grenade"];
    let mut rivals = vec![("FFA bots", Rival::Old), ("builder", Rival::Builder), ("person", Rival::Person), ("ace", Rival::Ace), ("still one", Rival::Still)];
    // Another version of the network, to see whether it got better.
    if let Some(p) = std::env::args().nth(3).and_then(|p| load(&p)) {
        rivals.push(("other version", Rival::Past(Arc::new(p))));
    }
    for (name, rival) in rivals {
        let s = Setup { rival: Some(rival.clone()), plain: true, likes: [like.clone(), like.clone()], ..Setup::default() };
        show(&format!("against the {name}"), &trial(&p.0, &s, 600, threads, 5, SHARP));
        show("  with walls around", &trial(&p.0, &Setup { plain: false, ..s }, 600, threads, 6, SHARP));
    }
    for (i, name) in NAMES.iter().enumerate() {
        let s = Setup { powers: [Some(i as u8), None], rival: Some(Rival::Person), plain: true, likes: [like.clone(), None] };
        show(&format!("{name} / person"), &trial(&p.0, &s, 300, threads, 7, SHARP));
        let s = Setup { rival: Some(Rival::Same), likes: [like.clone(), like.clone()], ..s };
        show(&format!("{name} / itself"), &trial(&p.0, &s, 600, threads, 8, SHARP));
    }
}

/// Whether deadly ways to fly are ruled out; turned off only to measure what that is worth.
static FORECAST: std::sync::atomic::AtomicBool = std::sync::atomic::AtomicBool::new(true);

/// `compare <threads> <network> [other network]`: both against the same opponents,
/// against each other, and how often a copy trained only for that beats them.
fn compare(threads: usize, paths: &[String]) {
    let like = Some(LIKES.to_vec());
    let line = |name: &str, c: &Tally| {
        let share = |k: f64| {
            let p = k / c.duels;
            format!("{:.1} +- {:.1}", p * 100.0, 196.0 * (p * (1.0 - p) / c.duels).sqrt())
        };
        println!("{name:<34} won {}  lost {}  draw/crash {}  {:.1}s  n={}", share(c.wins), share(c.losses), share(c.draws + c.crashes), c.seconds / c.duels, c.duels);
    };
    let mut r = Rng::new(5);
    let nets: Vec<(String, Vec<f32>)> = paths.iter().map(|p| {
        let raw = load(p).unwrap_or_else(|| {
            let mut w = vec![0f32; PARAMS];
            let mut at = 0;
            for (i, o, k) in [(INPUTS, 96, 1.0), (96, 64, 1.0), (64, OUTPUTS, 0.05)] {
                w[at..at + i * o].iter_mut().for_each(|v| *v = r.normal() * k / (i as f32).sqrt());
                at += (i + 1) * o;
            }
            w
        });
        (p.rsplit('/').next().unwrap().to_string(), raw)
    }).collect();
    let on = std::env::var("BLIND").is_err();
    FORECAST.store(on, std::sync::atomic::Ordering::Relaxed);
    for (name, net) in &nets {
        for (who, rival) in [("ffa", Rival::Old), ("builder", Rival::Builder), ("person", Rival::Person), ("ace", Rival::Ace), ("still", Rival::Still)] {
            let s = Setup { rival: Some(rival), plain: true, likes: [like.clone(), like.clone()], ..Setup::default() };
            line(&format!("{name} / {who}"), &trial(net, &s, 2000, threads, 21, SHARP));
        }
    }
    if nets.len() == 2 {
        for plain in [true, false] {
            let s = Setup { rival: Some(Rival::Past(Arc::new(nets[1].1.clone()))), plain, likes: [like.clone(), like.clone()], ..Setup::default() };
            line(&format!("{} / {}{}", nets[0].0, nets[1].0, if plain { "" } else { " walls" }), &trial(&nets[0].1, &s, 3000, threads, 22, SHARP));
        }
    }
}

/// `hunt <threads> <seconds> <network>`: trains a copy only to beat this network.
fn hunt(threads: usize, seconds: f64, path: &str) {
    let net = load(path).expect("no network");
    let critic = load_any(std::env::temp_dir().join("defly-duel-critic.bin").to_str().unwrap()).expect("no critic");
    let mut pool = Pool { prey: Some(Arc::new(net.clone())), ..Pool::default() };
    let mut hunter = Student::new(net.clone(), critic, threads, 500, &pool);
    let like = Some(LIKES.to_vec());
    for k in 1..=4 {
        hunter.train(&mut pool, seconds / 4.0, 4e-4, 0.006);
        let s = Setup { rival: Some(Rival::Past(Arc::new(net.clone()))), plain: true, likes: [like.clone(), like.clone()], ..Setup::default() };
        let c = trial(&hunter.net, &s, 1500, threads, 23, SHARP);
        println!("{path} hunted {:.0}s: hunter won {:.1}% lost {:.1}%", seconds / 4.0 * k as f64, c.wins / c.duels * 100.0, c.losses / c.duels * 100.0);
    }
}
fn load_any(path: &str) -> Option<Vec<f32>> {
    let raw = std::fs::read(path).ok()?;
    Some(raw.as_chunks::<4>().0.iter().map(|b| f32::from_le_bytes(*b)).collect())
}

const DUELS: usize = 28;

/// A network in training.
struct Student {
    net: Vec<f32>,
    critic: Vec<f32>,
    opt: Adam,
    opt_v: Adam,
    envs: Vec<Vec<Duel>>,
    mem: Vec<Memory>,
    r: Rng,
    round: usize,
}

impl Student {
    fn new(net: Vec<f32>, critic: Vec<f32>, threads: usize, seed: u64, pool: &Pool) -> Self {
        let envs = (0..threads).map(|k| (0..DUELS).map(|i| {
            let mut d = Duel::new(seed * 10_000 + (k * DUELS + i) as u64 + 1);
            let s = draw(&mut d.r, pool);
            d.start(&s);
            d.age = d.r.below(LIMIT / 2);
            d
        }).collect()).collect();
        Student {
            opt: Adam::new(net.len()), opt_v: Adam::new(critic.len()), net, critic, envs,
            mem: (0..threads).map(|_| Memory::new(DUELS)).collect(), r: Rng::new(seed), round: 0,
        }
    }

    /// Trains for some seconds. `rate` and `entropy` stay the same meanwhile.
    fn train(&mut self, pool: &mut Pool, seconds: f64, rate: f32, entropy: f32) -> (Tally, usize) {
        let threads = self.envs.len();
        let begin = Instant::now();
        let old = OldPolicy::trained();
        let (mut total, mut steps) = (Tally::default(), 0);
        while begin.elapsed().as_secs_f64() < seconds {
            let tallies: Vec<Tally> = std::thread::scope(|sc| {
                let hs: Vec<_> = self.envs.iter_mut().zip(&mut self.mem).map(|(e, m)| {
                    let (net, critic, pool, old) = (&self.net, &self.critic, &*pool, &old);
                    sc.spawn(move || collect(e, m, net, critic, pool, old))
                }).collect();
                hs.into_iter().map(|h| h.join().unwrap()).collect()
            });
            // Only the last half counts, when it has learned something.
            if begin.elapsed().as_secs_f64() > seconds / 2.0 {
                for t in tallies {
                    total.duels += t.duels; total.wins += t.wins; total.losses += t.losses; total.draws += t.draws; total.seconds += t.seconds;
                }
            }
            let (mem, r) = (&self.mem, &mut self.r);
            let mut all: Vec<(u32, u32)> = mem.iter().enumerate()
                .flat_map(|(j, m)| (0..m.learn.len()).filter(|i| m.learn[*i]).map(move |i| (j as u32, i as u32))).collect();
            let n = all.len() as f32;
            let mean = all.iter().map(|&(j, i)| mem[j as usize].gain[i as usize]).sum::<f32>() / n;
            let var = all.iter().map(|&(j, i)| (mem[j as usize].gain[i as usize] - mean).powi(2)).sum::<f32>() / n;
            let scale = (mean, var.sqrt().max(1e-4));
            steps += all.len();
            'epochs: for _ in 0..4 {
                for i in (1..all.len()).rev() {
                    all.swap(i, r.below(i + 1));
                }
                let mut drift = 0.0;
                for batch in all.chunks(4096).filter(|b| b.len() > 2048) {
                    let size = batch.len().div_ceil(threads);
                    let (net, critic) = (&self.net, &self.critic);
                    let gs: Vec<_> = std::thread::scope(|sc| {
                        let hs: Vec<_> = batch.chunks(size).map(|b| sc.spawn(move || learn(mem, b, net, critic, scale, entropy))).collect();
                        hs.into_iter().map(|h| h.join().unwrap()).collect()
                    });
                    let (mut g, mut gc) = (vec![0f32; net.len()], vec![0f32; critic.len()]);
                    for (a, b, i) in gs {
                        g.iter_mut().zip(a).for_each(|(g, a)| *g += a / batch.len() as f32);
                        gc.iter_mut().zip(b).for_each(|(g, a)| *g += a / batch.len() as f32);
                        drift += i[0];
                    }
                    self.opt.step(&mut self.net, &g, rate, 0.5);
                    self.opt_v.step(&mut self.critic, &gc, rate * 2.0, 0.5);
                }
                if drift / all.len() as f64 > 0.03 {
                    break 'epochs;
                }
            }
            self.round += 1;
            if pool.prey.is_none() && self.round % 40 == 0 {
                pool.past.push(Arc::new(self.net.clone()));
                if pool.past.len() > 16 {
                    pool.past.remove(self.r.below(8));
                }
            }
        }
        (total, steps)
    }
}

fn main() {
    let arg = |i: usize| std::env::args().nth(i);
    if arg(1).as_deref() == Some("test") {
        return test(arg(2).and_then(|s| s.parse().ok()).unwrap_or(4));
    }
    if arg(1).as_deref() == Some("compare") {
        return compare(arg(2).and_then(|s| s.parse().ok()).unwrap_or(4), &std::env::args().skip(3).collect::<Vec<_>>());
    }
    if arg(1).as_deref() == Some("hunt") {
        return hunt(arg(2).and_then(|s| s.parse().ok()).unwrap_or(4), arg(3).and_then(|s| s.parse().ok()).unwrap_or(240.0), &arg(4).expect("which network?"));
    }
    let seconds: f64 = arg(1).and_then(|s| s.parse().ok()).unwrap_or(600.0);
    let threads: usize = arg(2).and_then(|s| s.parse().ok()).unwrap_or(4);
    let mut r = Rng::new(11);
    let init = |w: &mut [f32], outs: usize, last: f32, r: &mut Rng| {
        let sizes = [(INPUTS, 96, 1.0), (96, 64, 1.0), (64, outs, last)];
        let mut at = 0;
        for (i, o, k) in sizes {
            for v in &mut w[at..at + i * o] {
                *v = r.normal() * k / (i as f32).sqrt();
            }
            at += (i + 1) * o;
        }
    };
    let value_path = std::env::temp_dir().join("defly-duel-critic.bin");
    let value_path = value_path.to_str().unwrap();
    let mut critic = vec![0f32; net_size(1)];
    init(&mut critic, 1, 0.3, &mut r);
    let (net, fresh) = match load(PATH).filter(|_| arg(3).as_deref() != Some("fresh")) {
        Some(net) => (net, false),
        None => {
            let mut net = vec![0f32; net_size(OUTPUTS)];
            init(&mut net, OUTPUTS, 0.05, &mut r);
            (net, true)
        }
    };
    if let Ok(raw) = std::fs::read(value_path).map_err(|_| ()).and_then(|r| if fresh { Err(()) } else { Ok(r) }) {
        let c: Vec<f32> = raw.as_chunks::<4>().0.iter().map(|b| f32::from_le_bytes(*b)).collect();
        if c.len() == critic.len() {
            critic = c;
        }
    }
    // A trained network only needs smaller corrections.
    let top_rate = if fresh { 8e-4 } else { 3e-4 };
    let mut pool = Pool::default();
    if !fresh {
        pool.past.push(Arc::new(net.clone()));
    }
    let mut main = Student::new(net, critic, threads, 1, &pool);
    let begin = Instant::now();
    // A cycle: the exploiter gets a third of the time.
    let cycle = (seconds / 5.0).clamp(20.0, 540.0);
    let mut k = 0;
    while begin.elapsed().as_secs_f64() < seconds {
        let left = (1.0 - begin.elapsed().as_secs_f64() / seconds) as f32;
        let (c, steps) = main.train(&mut pool, cycle * 0.67, top_rate * left.max(0.1), 0.01 * left.max(0.15));
        k += 1;
        println!("{:>5.0}s cycle {k}: {:.1}M steps | others: won {:.1}% lost {:.1}% | {:.1}s per duel",
            begin.elapsed().as_secs_f64(), steps as f64 / 1e6, c.wins / c.duels * 100.0, c.losses / c.duels * 100.0, c.seconds / (c.duels + c.draws));
        save(PATH, &main.net);
        save(value_path, &main.critic);
        if begin.elapsed().as_secs_f64() + cycle * 0.5 > seconds {
            break; // No exploiter without time to learn from it.
        }
        let mut hunt = Pool { prey: Some(Arc::new(main.net.clone())), ..Pool::default() };
        let mut hunter = Student::new(main.net.clone(), main.critic.clone(), threads, 100 + k, &hunt);
        let (c, _) = hunter.train(&mut hunt, cycle * 0.33, 4e-4, 0.006);
        println!("{:>5.0}s exploiter {k}: beats it {:.1}%, loses {:.1}%", begin.elapsed().as_secs_f64(), c.wins / c.duels * 100.0, c.losses / c.duels * 100.0);
        pool.exploiters.push(Arc::new(hunter.net));
    }
    if seconds > 200.0 { test(threads); }
}
