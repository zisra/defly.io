//! Trains the 1v1 player by self-play:
//! `cargo run --release --example duel -- [seconds] [threads] [fresh]`.
//! `cargo run --release --example duel -- test [threads]` measures it instead.
//!
//! Proximal policy optimization: many duels run at the same time in the real 1v1
//! mode, and the network moves towards the answers that went better than
//! expected. Opponents are itself, earlier versions, the bots of FFA (which
//! build walls), and a scripted builder.
use defly::bots::{hello, Brain, Policy as OldPolicy};
use defly::consts::*;
use defly::duelist::*;
use defly::geom::*;
use defly::library;
use defly::room::{Config, Mode, World};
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
        Duel { w, ids, brains: ids.map(Duelist::new), old: Brain::new(ids[1]), rival: Rival::Same, age: 0, r: Rng::new(seed + 99), goal: (82.0, 82.0), habit: [0; 5], seen: [(0, 0, 0); 2] }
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
            self.brains[i].prepare(&mut self.w, &likes, power);
        }
        for _ in 0..300 {
            self.w.step();
        }
        self.w.bullets.clear();
        self.age = 0;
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

fn draw(r: &mut Rng, past: &[Arc<Vec<f32>>]) -> Setup {
    let x = r.unit();
    let rival = if x < 0.5 || past.is_empty() && x < 0.65 { Rival::Same }
        else if x < 0.65 { Rival::Past(past[r.below(past.len())].clone()) }
        else if x < 0.8 { Rival::Person }
        else if x < 0.9 { Rival::Still }
        else if x < 0.93 { Rival::Old }
        else { Rival::Builder };
    Setup { rival: Some(rival), plain: r.unit() < 0.25, ..Setup::default() }
}

/// Plays `T` decisions of every duel.
fn collect(duels: &mut [Duel], m: &mut Memory, net: &[f32], critic: &[f32], past: &[Arc<Vec<f32>>], old: &OldPolicy) -> Tally {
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
                let next = draw(&mut d.r, past);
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
                            let (x, mask) = match (&d.rival, s) {
                                (Rival::Old | Rival::Builder | Rival::Person | Rival::Still, 1) => continue,
                                _ => d.brains[s].observe(&d.w),
                            };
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
    let like = Some(p.likes().to_vec());
    const NAMES: [&str; 7] = ["Dual fire", "Speed boost", "Clone", "Shield", "Flashbang", "Teleport", "Grenade"];
    let mut rivals = vec![("FFA bots", Rival::Old), ("builder", Rival::Builder), ("person", Rival::Person), ("still one", Rival::Still)];
    // Another version of the network, to see whether it got better.
    if let Some(p) = std::env::args().nth(3).and_then(|p| load(&p)) {
        rivals.push(("other version", Rival::Past(Arc::new(p))));
    }
    for (name, rival) in rivals {
        let s = Setup { rival: Some(rival.clone()), plain: true, likes: [like.clone(), None], ..Setup::default() };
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

/// Tries many ways to spend the points against each other and keeps the best.
fn skills(threads: usize) {
    let mut p = load(PATH).expect("no trained network");
    let mut r = Rng::new(3);
    let mut all: Vec<(f64, Vec<f32>)> = (0..40).map(|_| (0.0, (0..7).map(|_| (r.unit() * 2.0) as f32).collect())).collect();
    let mut n = 240;
    while all.len() > 1 {
        for (k, a) in all.iter_mut().enumerate() {
            let mut lead = 0.0;
            for rival in [Rival::Past(Arc::new(p.clone())), Rival::Person] {
                let s = Setup { rival: Some(rival), likes: [Some(a.1.clone()), None], ..Setup::default() };
                let c = trial(&p, &s, n, threads, 100 + n as u64 + k as u64 % 2, 1.0);
                lead += (c.wins - c.losses) / c.duels;
            }
            a.0 = lead;
        }
        all.sort_by(|a, b| b.0.total_cmp(&a.0));
        all.truncate(all.len() / 3);
        n *= 3;
        for a in all.iter().take(4) {
            println!("{:.3} {:.2?}", a.0, a.1);
        }
        println!();
    }
    p.truncate(PARAMS - 7);
    p.extend(&all[0].1);
    save(PATH, &p);
}

fn main() {
    let arg = |i: usize| std::env::args().nth(i);
    if arg(1).as_deref() == Some("test") {
        return test(arg(2).and_then(|s| s.parse().ok()).unwrap_or(4));
    }
    if arg(1).as_deref() == Some("skills") {
        return skills(arg(2).and_then(|s| s.parse().ok()).unwrap_or(4));
    }
    let seconds: f64 = arg(1).and_then(|s| s.parse().ok()).unwrap_or(600.0);
    let threads: usize = arg(2).and_then(|s| s.parse().ok()).unwrap_or(4);
    let mut r = Rng::new(11);
    let (mut net, mut critic, mut likes) = (vec![0f32; net_size(OUTPUTS)], vec![0f32; net_size(1)], vec![0.8f32; 7]);
    let value_path = std::env::temp_dir().join("defly-duel-critic.bin");
    let mut start_fresh = true;
    if arg(3).as_deref() != Some("fresh") {
        if let Some(p) = load(PATH) {
            likes = p[PARAMS - 7..].to_vec();
            net = p[..PARAMS - 7].to_vec();
            start_fresh = false;
        }
    }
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
    if start_fresh {
        init(&mut net, OUTPUTS, 0.05, &mut r);
    }
    init(&mut critic, 1, 0.3, &mut r);
    if !start_fresh {
        if let Ok(raw) = std::fs::read(&value_path) {
            let c: Vec<f32> = raw.as_chunks::<4>().0.iter().map(|b| f32::from_le_bytes(*b)).collect();
            if c.len() == critic.len() {
                critic = c;
            }
        }
    }
    // A trained network only needs small corrections.
    let top_rate = if start_fresh { 8e-4 } else { 3e-4 };
    const DUELS: usize = 28;
    let old = OldPolicy::trained();
    let mut past: Vec<Arc<Vec<f32>>> = Vec::new();
    let mut envs: Vec<Vec<Duel>> = (0..threads).map(|k| (0..DUELS).map(|i| {
        let mut d = Duel::new((k * DUELS + i) as u64 + 1);
        let s = draw(&mut d.r, &[]);
        d.start(&s);
        d.age = d.r.below(LIMIT / 2);
        d
    }).collect()).collect();
    let mut mem: Vec<Memory> = (0..threads).map(|_| Memory::new(DUELS)).collect();
    let (mut opt, mut opt_v) = (Adam::new(net.len()), Adam::new(critic.len()));
    let begin = Instant::now();
    let (mut round, mut steps) = (0usize, 0usize);
    let mut total = Tally::default();
    loop {
        let part = begin.elapsed().as_secs_f64() / seconds;
        if part >= 1.0 {
            break;
        }
        let tallies: Vec<Tally> = std::thread::scope(|sc| {
            let hs: Vec<_> = envs.iter_mut().zip(&mut mem).map(|(e, m)| {
                let (net, critic, past, old) = (&net, &critic, &past, &old);
                sc.spawn(move || collect(e, m, net, critic, past, old))
            }).collect();
            hs.into_iter().map(|h| h.join().unwrap()).collect()
        });
        for t in tallies {
            total.duels += t.duels; total.wins += t.wins; total.losses += t.losses; total.draws += t.draws; total.seconds += t.seconds;
        }
        let mut all: Vec<(u32, u32)> = mem.iter().enumerate()
            .flat_map(|(j, m)| (0..m.learn.len()).filter(|i| m.learn[*i]).map(move |i| (j as u32, i as u32))).collect();
        let n = all.len() as f32;
        let mean = all.iter().map(|&(j, i)| mem[j as usize].gain[i as usize]).sum::<f32>() / n;
        let var = all.iter().map(|&(j, i)| (mem[j as usize].gain[i as usize] - mean).powi(2)).sum::<f32>() / n;
        let scale = (mean, var.sqrt().max(1e-4));
        steps += all.len();
        let left = 1.0 - part as f32;
        let (rate, entropy) = (top_rate * left.max(0.06), 0.012 * left.max(0.12));
        let mut info = [0f64; 3];
        let mut seen = 0usize;
        'epochs: for _ in 0..4 {
            for i in (1..all.len()).rev() {
                all.swap(i, r.below(i + 1));
            }
            let mut drift = 0.0;
            for batch in all.chunks(4096).filter(|b| b.len() > 2048) {
                let size = batch.len().div_ceil(threads);
                let gs: Vec<_> = std::thread::scope(|sc| {
                    let hs: Vec<_> = batch.chunks(size).map(|b| {
                        let (net, critic, mem) = (&net, &critic, &mem);
                        sc.spawn(move || learn(mem, b, net, critic, scale, entropy))
                    }).collect();
                    hs.into_iter().map(|h| h.join().unwrap()).collect()
                });
                let (mut g, mut gc) = (vec![0f32; net.len()], vec![0f32; critic.len()]);
                for (a, b, i) in gs {
                    g.iter_mut().zip(a).for_each(|(g, a)| *g += a / batch.len() as f32);
                    gc.iter_mut().zip(b).for_each(|(g, a)| *g += a / batch.len() as f32);
                    (0..3).for_each(|k| info[k] += i[k]);
                    drift += i[0];
                }
                seen += batch.len();
                opt.step(&mut net, &g, rate, 0.5);
                opt_v.step(&mut critic, &gc, rate * 2.0, 0.5);
            }
            if drift / all.len() as f64 > 0.03 {
                break 'epochs;
            }
        }
        round += 1;
        if round % 25 == 0 {
            past.push(Arc::new(net.clone()));
            if past.len() > 24 {
                past.remove(r.below(12));
            }
        }
        if round % 50 == 0 {
            let k = |i: usize| info[i] / seen as f64;
            println!("{round:>5} {:>5.0}s {:>6.1}M steps | others: won {:>5.1}% lost {:>5.1}% | {:>4.1}s per duel | drift {:.4} clipped {:.2} chaos {:.2}",
                begin.elapsed().as_secs_f64(), steps as f64 / 1e6, total.wins / total.duels * 100.0, total.losses / total.duels * 100.0,
                total.seconds / (total.duels + total.draws), k(0), k(1), k(2));
            total = Tally::default();
            let mut all = net.clone();
            all.extend(&likes);
            save(PATH, &all);
            save(value_path.to_str().unwrap(), &critic);
        }
    }
    let mut all = net.clone();
    all.extend(&likes);
    save(PATH, &all);
    save(value_path.to_str().unwrap(), &critic);
    test(threads);
}
