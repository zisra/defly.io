//! The computer player of the 1v1 mode. It sees what a person sees on the
//! screen, is blinded by flashbangs, and answers with the packets of a client.
//!
//! It works out what each way to fly leads to within the next second, and a
//! neural network that was trained by playing against itself decides the rest:
//! where to fly, what to shoot at, how far to lead, and when and where to use a
//! superpower. It never builds more than one tower at a time, as cover.
//! `examples/duel.rs` trains the network.

use crate::consts::*;
use crate::geom::*;
use crate::room::{Bullet, Player, World};

/// Ticks between two decisions; clients get positions this often, too.
pub const THINK: i32 = 4;
/// Ways to fly: 16 directions and standing still.
pub const MOVES: usize = 17;
/// The answers of the network: where to fly; hold fire, or shoot at one of two
/// helicopters or a tower; how to lead; a use of the superpower; a tower.
pub const HEADS: [usize; 5] = [MOVES, 4, 8, 8, 3];
pub const OUTPUTS: usize = 40;
pub const INPUTS: usize = 163;
const H1: usize = 96;
const H2: usize = 64;
/// Network weights.
pub const PARAMS: usize = net_size(OUTPUTS);
/// How much it likes each upgrade: everything goes into speed, bullet speed, range
/// and reload. It never spends a point on the others.
pub const LIKES: [f32; 7] = [1.0, 1.0, 1.0, 1.0, NEVER, NEVER, NEVER];
pub const NEVER: f32 = f32::MIN;

/// How far ahead it looks: steps of 0.05 seconds.
const STEPS: usize = 20;
const STEP: f64 = 0.05;
/// Ways to fly that end deadly sooner than this are ruled out, if there are others.
const RESERVE: f64 = 0.35;
/// After a flashbang is thrown, the screen turns white when it lands, and comes back.
const FLASH: std::ops::Range<i32> = 90..290;
const REACH: f64 = 20.0;
/// How much it prefers its best answers. It stays a little unpredictable.
pub const SHARP: f32 = 1.5;

pub type Obs = [f32; INPUTS];
/// One bit for each output that is possible right now.
pub type Mask = u64;
pub type Act = [u8; 5];

// ---- network ----

pub const fn net_size(outputs: usize) -> usize {
    (INPUTS + 1) * H1 + (H1 + 1) * H2 + (H2 + 1) * outputs
}

/// Close to tanh, but fast.
fn squash(x: f32) -> f32 {
    let x = x.clamp(-3.0, 3.0);
    x * (27.0 + x * x) / (27.0 + 9.0 * x * x)
}
fn slope(x: f32) -> f32 {
    let x = x.clamp(-3.0, 3.0);
    let r = (x * x - 9.0) / (x * x + 3.0);
    r * r / 9.0
}
/// Adds `x` times the weights of each input (one row per input, the last one is the bias).
fn layer(w: &[f32], x: &[f32], out: &mut [f32]) {
    let n = out.len();
    out.copy_from_slice(&w[x.len() * n..(x.len() + 1) * n]);
    for (x, w) in x.iter().zip(w.chunks_exact(n)) {
        if *x != 0.0 {
            out.iter_mut().zip(w).for_each(|(o, w)| *o += x * w);
        }
    }
}
fn split(w: &[f32]) -> (&[f32], &[f32], &[f32]) {
    let (a, rest) = w.split_at((INPUTS + 1) * H1);
    let (b, c) = rest.split_at((H1 + 1) * H2);
    (a, b, c)
}

/// The values inside the network, needed to train it.
pub struct Trace {
    h1: [f32; H1],
    h2: [f32; H2],
    s1: [f32; H1],
    s2: [f32; H2],
}
pub fn forward(w: &[f32], x: &Obs, out: &mut [f32]) -> Trace {
    let (a, b, c) = split(w);
    let mut t = Trace { h1: [0.0; H1], h2: [0.0; H2], s1: [0.0; H1], s2: [0.0; H2] };
    layer(a, x, &mut t.h1);
    t.s1 = t.h1.map(slope);
    t.h1 = t.h1.map(squash);
    layer(b, &t.h1, &mut t.h2);
    t.s2 = t.h2.map(slope);
    t.h2 = t.h2.map(squash);
    layer(c, &t.h2, out);
    t
}
/// Adds the gradient for the error `d` of the outputs to `g`.
pub fn backward(w: &[f32], x: &Obs, t: &Trace, d: &[f32], g: &mut [f32]) {
    fn back(w: &[f32], x: &[f32], d: &[f32], g: &mut [f32], below: &mut [f32]) {
        let n = d.len();
        for (i, (g, w)) in g.chunks_exact_mut(n).zip(w.chunks_exact(n)).enumerate() {
            let x = if i < x.len() { x[i] } else { 1.0 };
            if x != 0.0 {
                g.iter_mut().zip(d).for_each(|(g, d)| *g += x * d);
            }
            if i < below.len() {
                let mut s = [0f32; 8];
                for (w, d) in w.as_chunks::<8>().0.iter().zip(d.as_chunks::<8>().0) {
                    for k in 0..8 {
                        s[k] += w[k] * d[k];
                    }
                }
                let rest = n / 8 * 8;
                below[i] = s.iter().sum::<f32>() + w[rest..].iter().zip(&d[rest..]).map(|(w, d)| w * d).sum::<f32>();
            }
        }
    }
    let (a, b, c) = split(w);
    let (ga, rest) = g.split_at_mut(a.len());
    let (gb, gc) = rest.split_at_mut(b.len());
    let (mut d2, mut d1) = ([0f32; H2], [0f32; H1]);
    back(c, &t.h2, d, gc, &mut d2);
    d2.iter_mut().zip(&t.s2).for_each(|(d, s)| *d *= s);
    back(b, &t.h1, &d2, gb, &mut d1);
    d1.iter_mut().zip(&t.s1).for_each(|(d, s)| *d *= s);
    back(a, x, &d1, ga, &mut []);
}

/// The probability of every possible answer. `sharp` above 1 prefers the best ones more.
pub fn chances(out: &[f32; OUTPUTS], mask: Mask, sharp: f32) -> [f32; OUTPUTS] {
    let mut p = [0f32; OUTPUTS];
    let mut from = 0;
    for n in HEADS {
        let can = |i: usize| mask >> i & 1 == 1;
        let top = (from..from + n).filter(|i| can(*i)).map(|i| out[i]).fold(f32::MIN, f32::max);
        let mut sum = 0.0;
        for i in (from..from + n).filter(|i| can(*i)) {
            p[i] = ((out[i] - top) * sharp).exp();
            sum += p[i];
        }
        p[from..from + n].iter_mut().for_each(|p| *p /= sum);
        from += n;
    }
    p
}
pub fn choose(p: &[f32; OUTPUTS], mut rand: impl FnMut() -> f64) -> Act {
    let mut a = [0u8; 5];
    let mut from = 0;
    for (a, n) in a.iter_mut().zip(HEADS) {
        let mut x = rand() as f32;
        *a = (0..n).max_by(|i, j| p[from + i].total_cmp(&p[from + j])).unwrap() as u8;
        for i in 0..n {
            x -= p[from + i];
            if x < 0.0 && p[from + i] > 0.0 {
                *a = i as u8;
                break;
            }
        }
        from += n;
    }
    a
}

#[derive(Clone)]
pub struct Policy(pub Vec<f32>);

// ---- what lies ahead ----

fn sub(a: P, b: P) -> P {
    (a.0 - b.0, a.1 - b.1)
}
fn len(a: P) -> f64 {
    a.0.hypot(a.1)
}
fn unit(a: P) -> P {
    let l = len(a).max(1e-9);
    (a.0 / l, a.1 / l)
}

/// Everything dangerous nearby during the next second.
struct Danger {
    /// Where each bullet will be at every step; it ends where something stops it.
    bullets: Vec<Vec<P>>,
    walls: Vec<(P, P)>,
    solid: Vec<(P, P)>,
    /// Where a grenade explodes, and at which step.
    blasts: Vec<(P, usize)>,
    bodies: Vec<(P, P)>,
}

impl Danger {
    /// Seconds until flying this way is deadly (at most 1), and how closely bullets miss.
    fn along(&self, w: &World, mut p: P, mut v: P, dir: Option<P>, f: f64) -> (f64, f64) {
        let s = &w.cfg.rules;
        let mut miss = f64::MAX;
        for i in 0..STEPS {
            match dir {
                Some(d) => v = (v.0 + d.0 * s.player_acceleration * f * STEP, v.1 + d.1 * s.player_acceleration * f * STEP),
                None => {
                    let l = len(v);
                    let k = if l > 1e-9 { (l - s.player_friction * f * STEP).max(0.0) / l } else { 0.0 };
                    v = (v.0 * k, v.1 * k);
                }
            }
            let (l, max) = (len(v), s.player_speed * f);
            if l > max {
                v = (v.0 / l * max, v.1 / l * max);
            }
            let last = p;
            p = w.t.bounds.clamp((p.0 + v.0 * STEP, p.1 + v.1 * STEP));
            for &(a, b) in &self.solid {
                if dist_to_segment(p, a, b) < PLAYER_WALL_RADIUS || segment_cross(last, p, a, b).is_some() {
                    // Slides along the wall.
                    let u = unit(sub(b, a));
                    let on = (v.0 * u.0 + v.1 * u.1) * STEP;
                    p = w.t.bounds.clamp((last.0 + u.0 * on, last.1 + u.1 * on));
                }
            }
            let t = i as f64 * STEP;
            for b in &self.bullets {
                if let Some(b) = b.get(i..i + 2) {
                    let d = dist_to_segment((0.0, 0.0), sub(b[0], last), sub(b[1], p)) - PLAYER_RADIUS - BULLET_RADIUS;
                    miss = miss.min(d);
                    if d < 0.06 {
                        return (t, 0.0);
                    }
                }
            }
            if self.walls.iter().any(|&(a, b)| segment_distance(last, p, a, b) < PLAYER_RADIUS + 0.12)
                || self.blasts.iter().any(|b| b.1 == i && dist(p, b.0) < BLAST_RADIUS + PLAYER_RADIUS + 0.2)
                || t < 0.6 && self.bodies.iter().any(|&(b, v)| dist(p, (b.0 + v.0 * t, b.1 + v.1 * t)) < 2.0 * PLAYER_RADIUS + 0.2)
            {
                return (t, miss.clamp(0.0, 3.0));
            }
        }
        (STEPS as f64 * STEP, miss.clamp(0.0, 3.0))
    }
}

/// Where to aim to hit something at `r` that keeps moving with `v`.
fn intercept(r: P, v: P, speed: f64) -> P {
    let mut t = 0.0;
    for _ in 0..6 {
        t = (len((r.0 + v.0 * t, r.1 + v.1 * t)) - BULLET_SPAWN_OFFSET).max(0.0) / speed;
    }
    (r.0 + v.0 * t, r.1 + v.1 * t)
}

// ---- the player ----

/// What it remembers between decisions.
pub struct Duelist {
    pub id: i32,
    /// Its only tower.
    tower: i32,
    /// Helicopters of the enemy when they were last seen: position and speed.
    bodies: Vec<(P, P)>,
    seen: i32,
    /// The enemy's last shot: number of the bullet and tick.
    shot: (i32, i32),
    // What the answers of the network refer to.
    front: P,
    aims: [[f64; 8]; 2],
    target: Option<P>,
    spots: [P; 8],
    /// When it last shot from within range, until when it has to attack, and where to.
    busy: i32,
    attack: i32,
    goal: P,
    corner: usize,
    /// Which side of somebody peaceful it shoots past next.
    side: f64,
}

struct Pen<'a>(&'a mut Obs, usize);
impl Pen<'_> {
    fn put(&mut self, v: impl IntoIterator<Item = f64>) {
        for v in v {
            self.0[self.1] = v.clamp(-3.0, 3.0) as f32;
            self.1 += 1;
        }
    }
}

impl Duelist {
    pub fn new(id: i32) -> Self {
        Duelist {
            id, tower: 0, bodies: Vec::new(), seen: 0, shot: (0, 0),
            front: (1.0, 0.0), aims: [[0.0; 8]; 2], target: None, spots: [(0.0, 0.0); 8],
            busy: 0, attack: 0, goal: (0.0, 0.0), corner: 0, side: 1.0,
        }
    }

    /// Forgets the last fight.
    pub fn reset(&mut self) {
        *self = Self::new(self.id);
    }

    /// Everything the network knows. Directions are relative to the enemy, so that
    /// it needs to learn everything only once. Also returns what is possible.
    pub fn observe(&mut self, w: &World) -> (Obs, Mask) {
        let me = &w.players[&self.id];
        let owner = w.owner_of(me);
        let s = &w.cfg.rules;
        let tick = w.tick;
        let far = |p: P| (p.0 - me.p.0).abs() > VIEW_WIDTH / 2.0 || (p.1 - me.p.1).abs() > VIEW_HEIGHT / 2.0;

        let flash = |by_me: bool| w.flashes.iter()
            .filter(|f| (f.0 == owner) == by_me && dist(f.1, me.p) < crate::room::BOT_VIEW)
            .map(|f| tick - f.2).filter(|t| *t < FLASH.end).max();
        let (hit, thrown) = (flash(false), flash(true));
        let blind = hit.is_some_and(|t| FLASH.contains(&t));

        // The enemy. Nobody can tell a clone from the original.
        let enemy: Option<&Player> = w.players.values()
            .filter(|e| e.alive && w.owner_of(e) != owner && dist(e.p, me.p) < crate::room::BOT_VIEW)
            .min_by(|a, b| dist(a.p, me.p).total_cmp(&dist(b.p, me.p)));
        if let Some(e) = enemy.filter(|_| !blind) {
            self.bodies = vec![(e.p, e.v)];
            self.bodies.extend(e.clone.as_ref().map(|c| (c.p, c.v)));
            self.bodies.sort_by(|a, b| dist(a.0, me.p).total_cmp(&dist(b.0, me.p)));
            self.seen = tick;
            self.goal = self.bodies[0].0;
        } else if tick - self.seen > 6 * TICK_RATE {
            self.bodies.clear();
        }
        let enemy = enemy.filter(|_| !blind);
        let bodies = self.bodies.clone();
        let front = bodies.first().map_or(if len(me.v) > 0.5 { unit(me.v) } else { self.front }, |b| unit(sub(b.0, me.p)));
        self.front = front;
        // Turns a vector so that the enemy is straight ahead.
        let turn = |v: P| (v.0 * front.0 + v.1 * front.1, v.1 * front.0 - v.0 * front.1);
        let back = |v: P| (v.0 * front.0 - v.1 * front.1, v.0 * front.1 + v.1 * front.0);

        let boost = if me.sp_active && me.sp == SP_SPEED { 1.5 } else { 1.0 };
        let f = speed_factor(me.skills[SPEED] as i32).max(0.1) * boost;
        let speed = bullet_speed(s.bullet_speed, me.skills[BULLET_SPD] as i32);
        let range = speed * bullet_lifetime(s.bullet_lifetime, me.skills[RANGE] as i32) as f64 * DT;
        let reload = reload_ticks(s.reload_time, me.skills[RELOAD] as i32);

        // Walls and towers around.
        let mut ids = Vec::new();
        w.t.lines_in(&Rect::around(me.p, REACH, REACH), &mut ids);
        let mut danger = Danger { bullets: vec![], walls: vec![], solid: vec![], blasts: vec![], bodies: bodies.clone() };
        for l in ids.iter().map(|l| &w.t.lines[l]).filter(|l| l.owner != owner) {
            if l.owner == MAP_OWNER { &mut danger.solid } else { &mut danger.walls }.push((l.pa, l.pb));
        }
        if !w.t.dots.get(&self.tower).is_some_and(|d| d.owner == owner) {
            self.tower = 0;
        }

        // Bullets of the enemy.
        let mut bullets: Vec<_> = if blind { vec![] } else {
            w.bullets.iter().filter(|b| b.owner != owner && !far(b.p)).map(|b| {
                let r = sub(b.p, me.p);
                let t = (-(r.0 * b.v.0 + r.1 * b.v.1) / (b.v.0 * b.v.0 + b.v.1 * b.v.1).max(0.01)).clamp(0.0, 1.5);
                (len((r.0 + b.v.0 * t, r.1 + b.v.1 * t)) + t * 4.0, b)
            }).collect()
        };
        if let Some(b) = bullets.iter().map(|b| b.1.id).max().filter(|b| *b > self.shot.0) {
            self.shot = (b, tick);
        }
        bullets.sort_by(|a, b| a.0.total_cmp(&b.0));
        for (_, b) in bullets.iter().take(10) {
            let (mut p, mut v) = (b.p, b.v);
            let mut path = vec![p];
            'fly: for i in 0..STEPS {
                if (b.life as f64) < i as f64 * STEP * TICK_RATE as f64 {
                    break;
                }
                let mut q = (p.0 + v.0 * STEP, p.1 + v.1 * STEP);
                let area = Rect::of(&[p, q]).grow(1.0);
                w.t.dots_in(&area, &mut ids);
                for d in ids.iter().map(|d| &w.t.dots[d]) {
                    if d.owner != b.owner && dist_to_segment(d.p, p, q) < DOT_RADIUS + BULLET_RADIUS && !w.t.shield_active(d, tick) {
                        break 'fly;
                    }
                }
                w.t.lines_in(&area, &mut ids);
                for l in ids.iter().map(|l| &w.t.lines[l]).filter(|l| l.owner != b.owner) {
                    if let Some(t) = segment_cross(p, q, l.pa, l.pb) {
                        let u = unit(sub(l.pb, l.pa));
                        let on = |v: P| {
                            let k = 2.0 * (v.0 * u.0 + v.1 * u.1);
                            (u.0 * k - v.0, u.1 * k - v.1)
                        };
                        let at = (p.0 + (q.0 - p.0) * t, p.1 + (q.1 - p.1) * t);
                        let rest = on(sub(q, at));
                        v = on(v);
                        q = (at.0 + rest.0, at.1 + rest.1);
                        break;
                    }
                }
                p = q;
                path.push(p);
            }
            danger.bullets.push(path);
        }
        let grenade = w.throws.iter().filter(|t| !t.emp && t.owner != owner && !far(t.p)).min_by_key(|t| t.at);
        danger.blasts.extend(grenade.map(|t| (t.p, ((t.at - tick).max(0) as f64 * DT / STEP) as usize)));

        let mut x = [0f32; INPUTS];
        let mut o = Pen(&mut x, 0);
        let mut mask: Mask = 0;

        // Where every way to fly leads.
        let ways: Vec<(f64, f64)> = (0..MOVES).map(|i| danger.along(w, me.p, me.v, Self::way(i).map(back), f)).collect();
        let best = ways.iter().map(|w| w.0).fold(0.0, f64::max);
        for (i, way) in ways.iter().enumerate() {
            o.put([way.0, way.1 / 3.0]);
            mask |= ((way.0 >= best.min(RESERVE) - 1e-9) as u64) << i;
        }
        // How far it is to walls, all around.
        let b = w.t.bounds;
        for i in 0..16 {
            let u = back(Self::way(i).unwrap());
            let end = (me.p.0 + u.0 * REACH, me.p.1 + u.1 * REACH);
            let first = |walls: &[(P, P)]| walls.iter().filter_map(|l| segment_cross(me.p, end, l.0, l.1)).fold(1.0, f64::min);
            let edge = [(u.0, me.p.0, b.w), (u.1, me.p.1, b.h)].into_iter()
                .map(|(u, p, size)| if u > 1e-6 { (size - p) / u } else if u < -1e-6 { -p / u } else { REACH })
                .fold(REACH, f64::min) / REACH;
            o.put([1.0 - first(&danger.walls), 1.0 - first(&danger.solid).min(edge.max(0.0))]);
        }

        // Itself.
        o.put([turn(me.v).0 / 7.0, turn(me.v).1 / 7.0, f - 1.0, speed / 10.0 - 1.0, range / 25.0 - 1.0, reload as f64 / 30.0]);
        let wait = (reload - (tick - me.last_shot)).max(0) as f64;
        o.put([wait / 15.0, blind as i32 as f64, hit.map_or(0.0, |t| 1.0 - t as f64 / FLASH.end as f64)]);
        o.put([thrown.map_or(0.0, |t| FLASH.contains(&t) as i32 as f64), thrown.map_or(0.0, |t| 1.0 - t as f64 / FLASH.end as f64)]);
        let ready = me.sp >= 0 && !me.sp_active && me.sp_charge >= 100.0 && me.teleport.is_none();
        // While it is on: how much of it is left.
        let charge = if me.sp_active { me.sp_left as f64 / (w.cfg.rules.superpower_duration[me.sp as usize] * 60.0) } else { me.sp_charge / 100.0 };
        o.put((0..7).map(|i| (me.sp == i) as i32 as f64));
        o.put([ready as i32 as f64, me.sp_active as i32 as f64, charge, me.teleport.is_some() as i32 as f64]);
        let own = me.clone.as_ref().map(|c| turn(sub(c.p, me.p)));
        o.put([own.is_some() as i32 as f64, own.map_or(0.0, |c| c.0 / 20.0), own.map_or(0.0, |c| c.1 / 20.0)]);

        // Whether a shot gets there.
        let clear = |to: P| {
            let mut ids = Vec::new();
            let area = Rect::of(&[me.p, to]);
            w.t.lines_in(&area, &mut ids);
            let walls = ids.iter().map(|l| &w.t.lines[l]).any(|l| l.owner != owner && segment_cross(me.p, to, l.pa, l.pb).is_some());
            w.t.dots_in(&area.grow(1.0), &mut ids);
            !walls && !ids.iter().map(|d| &w.t.dots[d]).any(|d| {
                d.owner != owner && dist(d.p, to) > 0.1 && dist_to_segment(d.p, me.p, to) < DOT_RADIUS + BULLET_RADIUS
            })
        };

        // The enemy.
        let power = enemy.filter(|e| e.sp_active).map(|e| e.sp);
        let top = s.player_speed * speed_factor(8) * if power == Some(SP_SPEED) { 1.5 } else { 1.0 };
        let jump = enemy.and_then(|e| e.teleport);
        #[allow(clippy::needless_range_loop)]
        for i in 0..2 {
            let Some(&(at, v)) = bodies.get(i) else {
                o.put([0.0; 9]);
                self.aims[i] = [0.0; 8];
                continue;
            };
            let (r, d) = (sub(at, me.p), dist(at, me.p));
            let u = unit(r);
            let side = |k: f64| (-u.1 * top * k, u.0 * top * k);
            let guess = [v, (0.0, 0.0), (v.0 * 0.5, v.1 * 0.5), side(1.0), side(-1.0), side(0.5), side(-0.5)];
            for (a, v) in self.aims[i].iter_mut().zip(guess) {
                let q = intercept(r, v, speed);
                *a = q.1.atan2(q.0);
            }
            let q = jump.map_or(r, |j| sub(j.0, me.p));
            self.aims[i][7] = q.1.atan2(q.0);
            let (t, m) = (turn(r), turn(v));
            let q = intercept(r, v, speed);
            let open = clear((me.p.0 + q.0, me.p.1 + q.1));
            o.put([1.0, t.0 / 30.0, t.1 / 30.0, (-d / 6.0).exp(), (-d / 15.0).exp(), m.0 / 7.0, m.1 / 7.0, open as i32 as f64, (len(q) / range - 1.0).clamp(-1.0, 1.0)]);
        }
        o.put([power == Some(SP_DUAL), power == Some(SP_SPEED), power == Some(SP_SHIELD), jump.is_some()].map(|b| b as i32 as f64));
        let j = jump.map_or((0.0, 0.0), |j| turn(sub(j.0, me.p)));
        o.put([j.0 / 20.0, j.1 / 20.0, jump.map_or(0.0, |j| (j.1 - tick) as f64 / 30.0)]);
        o.put([((tick - self.shot.1) as f64 / 30.0).min(2.0), ((tick - self.seen) as f64 / 120.0).min(1.0)]);

        // The bullets that come closest.
        for i in 0..4 {
            match bullets.get(i) {
                Some((near, b)) => {
                    let (r, v) = (turn(sub(b.p, me.p)), turn(b.v));
                    o.put([r.0 / 10.0, r.1 / 10.0, v.0 / 15.0, v.1 / 15.0, (-near / 3.0).exp()]);
                }
                None => o.put([0.0; 5]),
            }
        }
        let g = grenade.map(|t| (turn(sub(t.p, me.p)), (t.at - tick) as f64 / GRENADE_FUSE as f64));
        o.put(g.map_or([0.0; 4], |(r, t)| [1.0, r.0 / 15.0, r.1 / 15.0, t]));

        // Enemy towers, best to shoot first.
        w.t.dots_in(&Rect::around(me.p, VIEW_WIDTH / 2.0, VIEW_HEIGHT / 2.0), &mut ids);
        let mut towers: Vec<(f64, P, bool, u8)> = ids.iter().map(|d| &w.t.dots[d])
            .filter(|d| d.owner != owner && d.owner != MAP_OWNER)
            .map(|d| (dist(d.p, me.p) + d.hp as f64 * 3.0, d.p, w.t.shield_active(d, tick), d.hp)).collect();
        towers.sort_by(|a, b| a.0.total_cmp(&b.0));
        let count = towers.len();
        let tower = towers.into_iter().take(6).map(|mut t| {
            let open = clear(t.1);
            t.0 += if open { 0.0 } else { 40.0 } + if t.2 { 15.0 } else { 0.0 };
            (t, open)
        }).min_by(|a, b| a.0.0.total_cmp(&b.0.0));
        self.target = tower.map(|(t, _)| sub(t.1, me.p));
        o.put(match tower {
            Some((t, open)) => {
                let r = turn(sub(t.1, me.p));
                [1.0, r.0 / 20.0, r.1 / 20.0, open as i32 as f64, t.2 as i32 as f64, t.3 as f64 / 5.0, (dist(t.1, me.p) / range - 1.0).clamp(-1.0, 1.0), count as f64 / 10.0]
            }
            None => [0.0; 8],
        });
        // Its own tower.
        let own = w.t.dots.get(&self.tower);
        let r = own.map_or((0.0, 0.0), |d| turn(sub(d.p, me.p)));
        let reach = build_range(me.skills[BUILD] as i32);
        o.put([own.is_some() as i32 as f64, r.0 / 10.0, r.1 / 10.0, own.map_or(0.0, |d| d.hp as f64 / 5.0), reach / 4.0]);
        debug_assert_eq!(o.1, INPUTS, "inputs of the network");

        // What is possible.
        let mut allow = |head: usize, i: usize, yes: bool| mask |= (yes as u64) << (HEADS[..head].iter().sum::<usize>() + i);
        allow(1, 0, true);
        (0..2).for_each(|i| allow(1, 1 + i, bodies.len() > i));
        allow(1, 3, self.target.is_some());
        (0..7).for_each(|i| allow(2, i, true));
        allow(2, 7, jump.is_some());
        // Places for the superpower: at the enemy, behind them, beside them, and away.
        let ahead = bodies.first().map_or(12.0, |b| dist(b.0, me.p));
        let lead = bodies.first().map_or((ahead, 0.0), |b| {
            let v = turn(b.1);
            (ahead + v.0 * 0.5, v.1 * 0.5)
        });
        self.spots = [(0.0, 0.0), lead, (lead.0 + 9.0, lead.1), (ahead, 11.0), (ahead, -11.0), (-25.0, 0.0), (0.0, 25.0), (0.0, -25.0)].map(back);
        allow(3, 0, true);
        #[allow(clippy::needless_range_loop)]
        for i in 1..8 {
            let safe = || {
                if me.sp != SP_TELEPORT {
                    return true;
                }
                let r = self.spots[i];
                let (d, u) = (len(r).clamp(5.0, TELEPORT_RANGE), unit(r));
                let to = b.clamp((me.p.0 + u.0 * d, me.p.1 + u.1 * d));
                !w.t.walled_in(to)
                    && !w.t.lines.values().any(|l| l.owner != owner && dist_to_segment(to, l.pa, l.pb) < 1.8)
            };
            allow(3, i, ready && safe());
        }
        allow(4, 0, true);
        for i in 1..3 {
            let d = reach / i as f64;
            let at = b.clamp((me.p.0 + front.0 * d, me.p.1 + front.1 * d));
            // Never a second one, and none where it could not stand.
            allow(4, i, own.is_none() && me.anchor == 0 && !bodies.is_empty() && (d >= 1.5 || i == 1) && w.t.can_place(at).is_ok());
        }
        (x, self.push(mask, tick, me, range, (w.map.bounds.w, w.map.bounds.h)))
    }

    /// Waiting at a distance never ends a duel. It shoots whenever it sees the enemy
    /// within range. After a few quiet seconds it has to
    /// look for the enemy and shoot, but still only in ways that are safe.
    fn push(&mut self, mut mask: Mask, tick: i32, me: &Player, range: f64, size: P) -> Mask {
        let reach = range * 0.85;
        let near = self.bodies.first().is_some_and(|b| dist(b.0, me.p) < reach);
        if near && tick == self.seen {
            // Holding fire has no advantage: it always shoots at an enemy it can reach.
            self.busy = tick;
            return mask & !(1 << MOVES);
        }
        if self.busy == 0 || near && tick - me.last_shot <= THINK {
            self.busy = tick;
        }
        if tick - self.busy > 3 * TICK_RATE {
            self.attack = tick + 2 * TICK_RATE;
        }
        if tick >= self.attack {
            return mask;
        }
        if near {
            // Not firing is no option.
            return mask & !(1 << MOVES);
        }
        if tick != self.seen && dist(me.p, self.goal) < 8.0 {
            // Nobody here: around the middle of this arena. They lie side by side.
            self.corner = (self.corner + 1) % 4;
            let (x, y) = [(0.38, 0.38), (0.62, 0.38), (0.62, 0.62), (0.38, 0.62)][self.corner];
            self.goal = (((me.p.0 / size.0).floor() + x) * size.0, ((me.p.1 / size.1).floor() + y) * size.1);
        }
        let to = unit(sub(self.goal, me.p));
        let to = (to.0 * self.front.0 + to.1 * self.front.1, to.1 * self.front.0 - to.0 * self.front.1);
        let there = (0..MOVES).filter(|&i| Self::way(i).is_some_and(|v| v.0 * to.0 + v.1 * to.1 > 0.6)).fold(0, |m: Mask, i| m | 1 << i);
        if mask & there != 0 {
            mask &= there | !((1 << MOVES) - 1);
        }
        mask
    }

    /// The direction of a way to fly; the first one is straight ahead.
    fn way(i: usize) -> Option<P> {
        (i < MOVES - 1).then(|| {
            let (s, c) = (i as f64 / 16.0 * std::f64::consts::TAU).sin_cos();
            (c, s)
        })
    }

    /// Sends the packets a client would send for this answer.
    pub fn act(&mut self, w: &mut World, a: &Act) {
        let id = self.id;
        let front = self.front;
        let way = Self::way(a[0] as usize).map(|v| (v.0 * front.0 - v.1 * front.1, v.0 * front.1 + v.1 * front.0));
        let ahead = front.1.atan2(front.0);
        let aim = match (a[1], self.target) {
            (3, Some(t)) => t.1.atan2(t.0),
            (i @ 1..=2, _) => self.aims[i as usize - 1][a[2] as usize],
            _ => self.aims[0][a[2] as usize],
        };
        let fly = |shoot: bool, aim: f64, d: f64| {
            let mut m = vec![2u8, shoot as u8 | (way.is_some() as u8) << 1];
            m.extend((way.map_or(0.0, |v| v.1.atan2(v.0)) as f32).to_be_bytes());
            m.extend((aim as f32).to_be_bytes());
            m.extend(0i16.to_be_bytes());
            m.extend((d as f32).to_be_bytes());
            m
        };
        if a[4] > 0 {
            let reach = build_range(w.players[&id].skills[BUILD] as i32);
            w.message(id, &fly(false, ahead, reach / a[4] as f64));
            w.message(id, &[16]);
            self.tower = w.players[&id].anchor;
        }
        w.message(id, &fly(a[1] > 0, aim, 10.0));
        if a[3] > 0 {
            let to = self.spots[a[3] as usize];
            let mut m = vec![7u8];
            m.extend((to.1.atan2(to.0) as f32).to_be_bytes());
            m.extend((len(to) as f32).to_be_bytes());
            w.message(id, &m);
        }
    }

    /// Against somebody who does not shoot: hovers, now and then moves a bit
    /// closer, and shoots past them, left and right in turn, so that no bullet can catch
    /// them. It backs off when they come too close or when staying would be deadly.
    pub fn spar(&mut self, w: &mut World, mask: Mask) {
        let me = &w.players[&self.id];
        let (at, tick) = (me.p, w.tick);
        let seen = (tick == self.seen).then(|| self.bodies.first().copied()).flatten();
        let ahead = self.front.1.atan2(self.front.0);
        let d = seen.map_or(20.0, |b| dist(b.0, at));
        let solid: Vec<(P, P)> = {
            let mut ids = Vec::new();
            w.t.lines_in(&Rect::around(at, 45.0, 45.0), &mut ids);
            ids.iter().map(|l| &w.t.lines[l]).filter(|l| l.owner != self.id).map(|l| (l.pa, l.pb)).collect()
        };

        let shields: Vec<P> = {
            let mut ids = Vec::new();
            w.t.dots_in(&Rect::around(at, 45.0, 45.0), &mut ids);
            ids.iter().map(|d| &w.t.dots[d]).filter(|d| d.owner != self.id && w.t.shield_active(d, tick)).map(|d| d.p).collect()
        };

        let wall = |i: usize| {
            let turn = i as f64 / 16.0 * std::f64::consts::TAU + ahead;
            let to = (at.0 + turn.cos() * 7.0, at.1 + turn.sin() * 7.0);
            solid.iter().any(|l| segment_cross(at, to, l.0, l.1).is_some())
        };
        let can = |i: usize| mask >> i & 1 == 1;
        let way = if seen.is_none() {
            None
        } else if d < 8.0 || !can(MOVES - 1) {
            let worth = |i: usize| Self::way(i).map_or(-0.5, |v| -v.0 - wall(i) as i32 as f64 * 4.0);
            (0..MOVES).filter(|&i| can(i)).max_by(|&a, &b| worth(a).total_cmp(&worth(b))).and_then(Self::way)
        } else {
            Self::way(0).filter(|_| d > 14.0 && tick % 180 < 24 && can(0) && !wall(0))
        };

        // Shoots only at the moment it looked at. The bullets of a clone would come
        // from somewhere else.
        let loaded = tick + 1 - me.last_shot >= reload_ticks(w.cfg.rules.reload_time, me.skills[RELOAD] as i32).max(UNHURRIED);
        let aim = seen.filter(|_| loaded && me.clone.is_none()).and_then(|(p, v)| {
            let s = &w.cfg.rules;
            let speed = bullet_speed(s.bullet_speed, me.skills[BULLET_SPD] as i32);
            let life = bullet_lifetime(s.bullet_lifetime, me.skills[RANGE] as i32);
            let boost = if w.players.values().any(|e| e.arena == me.arena && e.id != self.id && e.sp_active && e.sp == SP_SPEED) { 1.5 } else { 1.0 };
            let top = s.player_speed * speed_factor(8) * boost;
            // Even flying into its way at full speed is not enough to be hit.
            let wide = (top / speed).min(0.95).asin() + (1.8 / d.max(1.8)).asin();
            let straight = (p.1 - at.1).atan2(p.0 - at.0);
            (0..10).map(|i| straight + self.side * (wide + i as f64 * 0.12)).find(|a| {
                // Nor may it bounce back at them. Rebounds depend on details, so
                // neighboring paths have to be safe, too.
                [0.0, 0.2, -0.2, 0.45, -0.45].iter().all(|&off| {
                    let mut b = Bullet::trial((at.0 - a.sin() * off, at.1 + a.cos() * off), (a.cos() * speed, a.sin() * speed));
                    let mut back = false;
                    for i in 0..life {
                        back |= b.fly(&solid);
                        let t = i as f64 * DT;
                        let then = (p.0 + v.0 * t.min(1.0), p.1 + v.1 * t.min(1.0));
                        // After a bounce, nobody knows where they are by then.
                        let space = if back { 3.0 + top * t } else { 3.0 };
                        // Nobody can tell where a round shield sends it.
                        let shield = shields.iter().any(|s| dist(*s, b.p) < DOT_RADIUS + BULLET_RADIUS + 0.2);
                        if shield || dist(b.p, p) < space || dist(b.p, then) < 3.0 {
                            return false;
                        }
                    }
                    true
                })
            })
        });
        if tick - me.last_shot < THINK || loaded && aim.is_none() && tick % 40 < THINK {
            self.side = -self.side; // Counts from the next decision on.
        }
        let front = self.front;
        let way = way.map(|v| (v.0 * front.1 + v.1 * front.0).atan2(v.0 * front.0 - v.1 * front.1));
        let mut m = vec![2u8, aim.is_some() as u8 | (way.is_some() as u8) << 1];
        m.extend((way.unwrap_or(0.0) as f32).to_be_bytes());
        m.extend((aim.unwrap_or(me.input.aim) as f32).to_be_bytes());
        m.extend(0i16.to_be_bytes());
        m.extend(10f32.to_be_bytes());
        w.message(self.id, &m);
    }

    /// Picks a superpower and spends the points of a new level.
    pub fn prepare(&self, w: &mut World, likes: &[f32], power: Option<u8>) {
        if let Some(p) = power {
            w.message(self.id, &[6, p]);
        }
        for _ in 0..MAX_LEVEL {
            let Some(p) = w.players.get(&self.id).filter(|p| p.points > 0) else { return };
            let caps = w.cfg.s.max_skill_upgrade;
            let want = |i: usize| likes[i] - p.skills[i] as f32 * 0.25;
            let best = (0..7).filter(|&i| likes[i] > NEVER && p.skills[i] < caps[i] as i8).max_by(|&a, &b| want(a).total_cmp(&want(b)));
            let Some(i) = best else { return };
            w.message(self.id, &[5, i as u8]);
        }
    }
}

// ---- the lobby ----

const NAME: &str = "Bot";
/// Superpowers it never takes: no fun to play against.
const UNLOVED: [u8; 2] = [SP_FLASH as u8, SP_TELEPORT as u8];
/// It only fights somebody who shot within this time.
const CALM: i32 = 3 * TICK_RATE;
/// Time between two shots past somebody who does not shoot.
const UNHURRIED: i32 = 40;
/// It waits this long before it accepts, so that people see their request go out.
const POLITE: i32 = TICK_RATE / 2;

/// Keeps one player called "Bot" in the 1v1 lobby, who accepts every request
/// while not playing.
#[derive(Default)]
pub struct Host {
    policy: Option<Policy>,
    brain: Option<Duelist>,
    playing: bool,
    asked: Option<i32>,
    /// Nothing if only superpowers it never takes are allowed.
    power: Option<u8>,
}

impl Policy {
    /// The network that ships with the server.
    pub fn trained() -> Self {
        let raw = include_bytes!("../bots/duelist.bin");
        let p: Vec<f32> = raw.as_chunks::<4>().0.iter().map(|b| f32::from_le_bytes(*b)).collect();
        assert_eq!(p.len(), PARAMS, "bots/duelist.bin does not fit this network: run the training again");
        Policy(p)
    }
}

impl Host {
    pub fn id(&self) -> Option<i32> {
        self.brain.as_ref().map(|b| b.id)
    }

    pub fn tick(&mut self, w: &mut World, wanted: bool) {
        if self.id().is_some_and(|id| !w.players.contains_key(&id)) {
            self.brain = None;
        }
        let Some(brain) = self.brain.as_mut() else {
            if wanted {
                let id = w.connect(None);
                w.message(id, &crate::proto::hello(NAME, 1));
                (self.brain, self.playing, self.asked) = (Some(Duelist::new(id)), false, None);
            }
            return;
        };
        let id = brain.id;
        let p = &w.players[&id];
        if p.arena.is_none() {
            self.playing = false;
            if !wanted {
                w.leave(id);
                self.brain = None;
            } else if let Some(&from) = p.challengers.first() {
                let since = *self.asked.get_or_insert(w.tick);
                if w.tick - since >= POLITE {
                    self.asked = None;
                    let mut m = vec![15u8];
                    m.extend(from.to_be_bytes());
                    m.push(1);
                    w.message(id, &m);
                }
            }
            return;
        }
        let policy = self.policy.get_or_insert_with(Policy::trained);
        if !self.playing {
            (self.playing, self.asked) = (true, None);
            brain.reset();
            let powers: Vec<u8> = w.cfg.s.superpower_list.iter().copied().filter(|p| !UNLOVED.contains(p)).collect();
            let i = (w.rand() * powers.len() as f64) as usize;
            self.power = powers.get(i).copied();
        }
        if w.tick % 15 == 0 {
            brain.prepare(w, &LIKES, self.power);
        }
        if w.tick % THINK == 0 && w.can_act(id) {
            let (x, mask) = brain.observe(w);
            let me = &w.players[&id];
            let quiet = !w.players.values().any(|e| e.id != id && e.arena == me.arena && w.tick - e.last_shot < CALM);
            if quiet {
                return brain.spar(w, mask);
            }
            let mut out = [0f32; OUTPUTS];
            forward(&policy.0, &x, &mut out);
            let a = choose(&chances(&out, mask, SHARP), || w.rand());
            brain.act(w, &a);
        }
    }
}
