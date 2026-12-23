//! The order of the formations and the routes between them.

use super::{formations::*, *};

pub(super) struct Scene {
    pub(super) kind: Kind,
    /// When they set off, are in formation, and leave again.
    pub(super) from: f64,
    pub(super) at: f64,
    pub(super) until: f64,
    pub(super) line: &'static str,
    pub(super) slots: Vec<P>,
    /// How many of them belong to the figure; the others stand at the edge.
    pub(super) figure: usize,
    /// The slot of every actor.
    pub(super) order: Vec<usize>,
    /// The way there of every actor.
    pub(super) path: Vec<Vec<P>>,
}

pub(super) struct Plan {
    pub(super) scenes: Vec<Scene>,
    pub(super) length: f64,
}

/// Cheapest way to give every row its own column (Hungarian algorithm).
pub(super) fn assign(n: usize, cost: impl Fn(usize, usize) -> f64) -> Vec<usize> {
    let (mut u, mut v, mut p, mut way) = (vec![0.0; n + 1], vec![0.0; n + 1], vec![0; n + 1], vec![0; n + 1]);
    for i in 1..=n {
        p[0] = i;
        let (mut j0, mut min, mut used) = (0, vec![f64::MAX; n + 1], vec![false; n + 1]);
        while p[j0] != 0 {
            used[j0] = true;
            let (i0, mut delta, mut j1) = (p[j0], f64::MAX, 0);
            for j in 1..=n {
                if !used[j] {
                    let c = cost(i0 - 1, j - 1) - u[i0] - v[j];
                    if c < min[j] {
                        (min[j], way[j]) = (c, j0);
                    }
                    if min[j] < delta {
                        (delta, j1) = (min[j], j);
                    }
                }
            }
            for j in 0..=n {
                if used[j] {
                    u[p[j]] += delta;
                    v[j] -= delta;
                } else {
                    min[j] -= delta;
                }
            }
            j0 = j1;
        }
        while j0 != 0 {
            p[j0] = p[way[j0]];
            j0 = way[j0];
        }
    }
    let mut o = vec![0; n];
    (1..=n).for_each(|j| o[p[j] - 1] = j - 1);
    o
}

/// Fills a formation up with places at the edge, evenly spread and never in the way.
pub(super) fn crowd(kind: Kind, seconds: f64) -> (Vec<P>, usize) {
    let mut slots = base(kind);
    assert!(slots.len() <= CREW, "{kind:?} needs {}", slots.len());
    let figure = slots.len();
    let need = CREW - figure;
    let times = (0..=(seconds * 5.0) as usize).map(|i| i as f64 / 5.0);
    let busy: Vec<P> = times.flat_map(|t| slots.iter().enumerate().map(move |(i, p)| (i, *p, t))).map(|(i, p, t)| moved(kind, i, p, t)).collect();
    let mut free: Vec<P> = Vec::new();
    if matches!(kind, Kind::Ahoy | Kind::Rum) {
        // A line between the words and bars next to them.
        let line = (0..12).flat_map(|i| [(25.5 - 2.0 * i as f64, 17.5), (34.5 + 2.0 * i as f64, 17.5)]);
        let bars = (0..14).flat_map(|i| [2.0, 58.0].map(|x| (x, if i < 7 { 2.1 + 2.0 * i as f64 } else { 6.9 + 2.0 * i as f64 })));
        free = line.chain(bars).filter(|p| slots.iter().all(|s| dist(*s, *p) >= 2.0)).take(need).collect();
    }
    for rim in 0..8 {
        let d = 0.8 + 2.0 * rim as f64;
        let (w, h) = (SIZE.0 - 2.0 * d, SIZE.1 - 2.0 * d);
        let (nx, ny) = ((w / 2.05) as usize, (h / 2.05) as usize);
        let mut edge: Vec<P> = (0..nx).map(|i| (d + w * i as f64 / nx as f64, d)).collect();
        edge.extend((0..ny).map(|i| (SIZE.0 - d, d + h * i as f64 / ny as f64)));
        edge.extend((0..nx).map(|i| (SIZE.0 - d - w * i as f64 / nx as f64, SIZE.1 - d)));
        edge.extend((0..ny).map(|i| (d, SIZE.1 - d - h * i as f64 / ny as f64)));
        edge.retain(|p| dist(*p, MIDDLE) > HOLE + 1.0 && busy.iter().chain(&free).all(|b| dist(*p, *b) >= 2.0));
        let left = need - free.len();
        let n = edge.len().min(left);
        let some: Vec<P> = (0..n).map(|i| edge[i * edge.len() / n]).collect();
        free.extend(some);
        if free.len() == need {
            break;
        }
    }
    assert_eq!(free.len(), need, "{kind:?} is too full");
    slots.extend(free);
    (slots, figure)
}

/// Straight ways that are bent until nobody gets too close to anybody or the middle, or
/// beyond `shore`, which only the captain may cross.
pub(super) fn ways(from: &[P], to: &[P], shore: f64) -> Vec<Vec<P>> {
    let n = from.len();
    let straight = |i: usize, k: usize| {
        let f = glide(k as f64 / KNOTS as f64);
        (from[i].0 + (to[i].0 - from[i].0) * f, from[i].1 + (to[i].1 - from[i].1) * f)
    };
    let mut at: Vec<Vec<P>> = (0..=KNOTS).map(|k| (0..n).map(|i| straight(i, k)).collect()).collect();
    for round in 0..400 {
        let mut clean = true;
        for row in at.iter_mut().take(KNOTS).skip(1) {
            let mut by_x: Vec<usize> = (0..n).collect();
            by_x.sort_by(|a, b| row[*a].0.total_cmp(&row[*b].0));
            for a in 0..n {
                for b in a + 1..n {
                    let (i, j) = (by_x[a], by_x[b]);
                    if row[j].0 - row[i].0 > GAP + 0.6 {
                        break;
                    }
                    let d = dist(row[i], row[j]);
                    if d < GAP {
                        clean &= d > GAP - 0.12;
                        let e = if d > 1e-6 { ((row[j].0 - row[i].0) / d, (row[j].1 - row[i].1) / d) } else { (0.0, 1.0) };
                        let by = (GAP + 0.02 - d) * 0.5;
                        row[i] = (row[i].0 - e.0 * by, row[i].1 - e.1 * by);
                        row[j] = (row[j].0 + e.0 * by, row[j].1 + e.1 * by);
                    }
                }
            }
            for (i, p) in row.iter_mut().enumerate() {
                let d = dist(*p, MIDDLE);
                if d < HOLE {
                    clean &= d > HOLE - 0.05;
                    *p = if d > 1e-6 { about(MIDDLE, HOLE + 0.02, (p.1 - MIDDLE.1).atan2(p.0 - MIDDLE.0)) } else { (MIDDLE.0, MIDDLE.1 - HOLE) };
                }
                *p = (p.0.clamp(if i == 0 { 0.7 } else { shore }, SIZE.0 - 0.7), p.1.clamp(0.7, SIZE.1 - 0.7));
            }
        }
        if clean {
            break;
        }
        // Evens out the detours, so that they become curves.
        if round < 360 {
            let off: Vec<Vec<P>> = (0..=KNOTS).map(|k| (0..n).map(|i| { let s = straight(i, k); (at[k][i].0 - s.0, at[k][i].1 - s.1) }).collect()).collect();
            for k in 1..KNOTS {
                for i in 0..n {
                    let mean = ((off[k - 1][i].0 + off[k + 1][i].0) / 2.0, (off[k - 1][i].1 + off[k + 1][i].1) / 2.0);
                    at[k][i].0 += 0.35 * (mean.0 - off[k][i].0);
                    at[k][i].1 += 0.35 * (mean.1 - off[k][i].1);
                }
            }
        }
    }
    (0..n).map(|i| at.iter().map(|r| r[i]).collect()).collect()
}

impl Scene {
    pub(super) fn spot(&self, slot: usize, t: f64) -> P {
        if slot < self.figure { moved(self.kind, slot, self.slots[slot], t) } else { self.slots[slot] }
    }
}

impl Plan {
    pub(super) fn new() -> Self {
        let all: Vec<(Vec<P>, usize)> = PROGRAM.iter().map(|p| crowd(p.0, p.1)).collect();
        let n = PROGRAM.len();
        let mut order: Vec<usize> = (0..CREW).collect();
        let (mut scenes, mut clock): (Vec<Scene>, f64) = (Vec::new(), 0.0);
        for i in 0..=n {
            let (kind, seconds, line) = PROGRAM[i % n];
            let (slots, figure) = all[i % n].clone();
            let (mut path, mut takes) = (Vec::new(), 0.0);
            if i > 0 {
                let (old, end) = (&scenes[i - 1], PROGRAM[i - 1].1);
                let from: Vec<P> = order.iter().map(|&s| old.spot(s, end)).collect();
                order = assign(CREW, |a, s| {
                    let c = closest_on_segment(MIDDLE, from[a], slots[s]);
                    let hole = if dist(c, MIDDLE) < HOLE { 150.0 } else { 0.0 };
                    // The captain has to be the one who builds, also in the next round.
                    // Before that he shows how to dodge, right where he will build.
                    let own = match kind {
                        Kind::Dodge => GUNS + 5,
                        Kind::Fort | Kind::Raid => 0,
                        _ if i == n => 0,
                        _ => usize::MAX,
                    };
                    let wrong = own < CREW && (a == 0) != (s == own);
                    // Long ways cost more than their share, as everybody waits for them.
                    dist(from[a], slots[s]).powf(2.5) + hole + if wrong { 1e7 } else { 0.0 }
                });
                let to: Vec<P> = order.iter().map(|&s| slots[s]).collect();
                path = ways(&from, &to, if kind == Kind::Raid { SHORE } else { 0.7 });
                let step = path.iter().flat_map(|p| p.windows(2)).map(|w| dist(w[0], w[1])).fold(0.0, f64::max);
                takes = (step * KNOTS as f64 / PACE).max(1.2);
            }
            scenes.push(Scene { kind, from: clock, at: clock + takes, until: clock + takes + seconds, line, slots, figure, order: order.clone(), path });
            clock += takes + seconds;
        }
        // The last one leads back to the first, which starts over with other actors.
        let length = scenes[n].at;
        Plan { scenes, length }
    }

    pub(super) fn scene(&self, t: f64) -> &Scene {
        self.scenes.iter().find(|s| t < s.until).unwrap_or(&self.scenes[self.scenes.len() - 1])
    }

    pub(super) fn place(&self, actor: usize, t: f64) -> P {
        let s = self.scene(t);
        if t >= s.at {
            return s.spot(s.order[actor], t - s.at);
        }
        let x = (t - s.from) / (s.at - s.from) * KNOTS as f64;
        let (k, f) = ((x as usize).min(KNOTS - 1), x.fract());
        let p = |k: i32| s.path[actor][k.clamp(0, KNOTS as i32) as usize];
        let (a, b, c, d) = (p(k as i32 - 1), p(k as i32), p(k as i32 + 1), p(k as i32 + 2));
        let curve = |a: f64, b: f64, c: f64, d: f64| b + 0.5 * f * (c - a + f * (2.0 * a - 5.0 * b + 4.0 * c - d + f * (3.0 * (b - c) + d - a)));
        (curve(a.0, b.0, c.0, d.0), curve(a.1, b.1, c.1, d.1))
    }
}

impl Default for Plan {
    fn default() -> Self {
        Self::new()
    }
}

pub(super) static PLAN: LazyLock<Plan> = LazyLock::new(Plan::new);
