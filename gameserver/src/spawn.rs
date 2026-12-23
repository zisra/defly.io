//! Where players enter the game: in their own land if they have some, never in
//! danger, close to the action, and still not predictable.

use crate::consts::*;
use crate::geom::*;
use crate::room::{Mode, World};
use crate::territory::Territory;

/// Spots that are compared; the best one wins.
const CANDIDATES: usize = 48;
/// How much chance counts against the other wishes, which add up to about 2.5.
const CHANCE: f64 = 0.9;
/// Enemies at this distance are just outside of the screen.
const ACTION: f64 = 45.0;

/// The parts of the field a helicopter can fly around in. Pockets that map walls
/// close off are not among them.
#[derive(Default)]
pub struct Reach {
    cell: f64,
    cols: usize,
    open: Vec<bool>,
}

impl Reach {
    pub fn of(t: &Territory) -> Self {
        let b = t.bounds;
        if !t.lines.values().any(|l| l.owner == MAP_OWNER) {
            return Self::default();
        }
        let cell = (b.w.max(b.h) / 2000.0).max(1.0);
        let (cols, rows) = ((b.w / cell).ceil() as usize, (b.h / cell).ceil() as usize);
        let center = |i: usize| ((i % cols) as f64 * cell + cell / 2.0, (i / cols) as f64 * cell + cell / 2.0);
        // 0 free, 1 wall, from 2 on the number of the part.
        let mut part = vec![0u32; cols * rows];
        // Wide enough that no gap opens between the cells of a slanted wall.
        let thick = cell * 0.8;
        for l in t.lines.values().filter(|l| l.owner == MAP_OWNER) {
            let r = Rect::of(&[l.pa, l.pb]).grow(thick);
            let to = |v: f64, n: usize| ((v / cell).max(0.0) as usize).min(n - 1);
            for y in to(r.y0, rows)..=to(r.y1, rows) {
                for x in to(r.x0, cols)..=to(r.x1, cols) {
                    let i = y * cols + x;
                    if dist_to_segment(center(i), l.pa, l.pb) < thick {
                        part[i] = 1;
                    }
                }
            }
        }
        for (i, c) in part.iter_mut().enumerate() {
            if *c == 0 && b.margin(center(i)) < 0.0 {
                *c = 1;
            }
        }
        let mut sizes = vec![0usize; 2];
        let mut todo = Vec::new();
        for start in 0..part.len() {
            if part[start] != 0 {
                continue;
            }
            let n = sizes.len() as u32;
            let mut size = 0;
            part[start] = n;
            todo.push(start);
            while let Some(i) = todo.pop() {
                size += 1;
                let (x, y) = (i % cols, i / cols);
                for (go, j) in [(x > 0, i.wrapping_sub(1)), (x + 1 < cols, i + 1), (y > 0, i.wrapping_sub(cols)), (y + 1 < rows, i + cols)] {
                    if go && part[j] == 0 {
                        part[j] = n;
                        todo.push(j);
                    }
                }
            }
            // Grey areas have walls all around, so one cell tells for the whole part.
            sizes.push(if t.zone_at(center(start), |z| z.owner == MAP_OWNER).is_some() { 0 } else { size });
        }
        // Some maps are split into halves on purpose, so large parts all count.
        let least = sizes.iter().max().unwrap_or(&0) / 8;
        Reach { cell, cols, open: part.iter().map(|&n| n > 1 && sizes[n as usize] >= least.max(1)).collect() }
    }

    pub fn has(&self, p: P) -> bool {
        self.open.is_empty() || p.0 >= 0.0 && p.1 >= 0.0
            && self.open.get((p.1 / self.cell) as usize * self.cols + (p.0 / self.cell) as usize) == Some(&true)
    }

    /// Like `has`, but exact next to walls, where the cells are not.
    fn open_at(&self, t: &Territory, p: P) -> bool {
        if self.has(p) {
            return true;
        }
        let mut lines = Vec::new();
        t.lines_in(&Rect::around(p, 2.0 * self.cell, 2.0 * self.cell), &mut lines);
        (-2..=2).flat_map(|x| (-2..=2).map(move |y| (x, y))).any(|(x, y)| {
            let c = |v: f64, by: i32| ((v / self.cell).floor() + by as f64 + 0.5) * self.cell;
            let q = (c(p.0, x), c(p.1, y));
            self.has(q) && !lines.iter().map(|l| &t.lines[l]).any(|l| l.owner == MAP_OWNER && segment_cross(p, q, l.pa, l.pb).is_some())
        })
    }
}

impl World {
    /// Whether nobody may be here: in a grey area or on a map wall. Closed places
    /// without grey are fine.
    pub fn off_limits(&self, p: P) -> bool {
        let mut lines = Vec::new();
        self.t.lines_in(&Rect::around(p, 1.0, 1.0), &mut lines);
        self.t.zone_at(p, |z| z.owner == MAP_OWNER).is_some()
            || lines.iter().map(|l| &self.t.lines[l]).any(|l| l.owner == MAP_OWNER && dist_to_segment(p, l.pa, l.pb) < PLAYER_WALL_RADIUS)
    }

    /// A spot for a player to enter, or none if every place is dangerous.
    pub fn spawn_point(&mut self, id: i32) -> Option<P> {
        match self.cfg.mode {
            Mode::Defuse => return Some(self.defuse_spawn(id)),
            Mode::Duel => return self.duel_spawn(id),
            _ => {}
        }
        let owner = self.owner_id(id);
        // Areas that an enemy has closed in are not in this list.
        let mut home: Vec<(i32, f64)> = self.t.zones.values().filter(|z| z.owner == owner).map(|z| (z.id, z.area)).collect();
        home.sort_by_key(|h| h.0);
        let wish = self.wish.take();
        // The wanted distances shrink step by step when there is no room for them.
        let steps = [1.0, 0.5, 0.25];
        if !home.is_empty() {
            for ease in steps.into_iter().chain([0.0]) {
                if let Some(p) = self.best_spot(owner, ease, 400, |w| w.spot_at_home(&home)) {
                    return Some(p);
                }
            }
        }
        if let Some(c) = wish {
            let near = |w: &mut World| Some((c.0 + w.rand() * 16.0 - 8.0, c.1 + w.rand() * 16.0 - 8.0));
            if let Some(p) = self.best_spot(owner, 1.0, 30, near) {
                return Some(p);
            }
        }
        let b = self.t.bounds;
        let free = steps.into_iter().find_map(|ease| self.best_spot(owner, ease, 600, |w| Some((w.rand() * b.w, w.rand() * b.h))));
        if free.is_some() || !self.cfg.tournament || self.cfg.reset_on_win {
            return free;
        }
        // Nobody else could ever come back once somebody owns the whole map.
        self.invade = true;
        let spot = steps.into_iter().find_map(|ease| self.best_spot(owner, ease, 600, |w| Some((w.rand() * b.w, w.rand() * b.h))));
        self.invade = false;
        spot
    }

    /// A random place in the own land, larger areas more often.
    fn spot_at_home(&mut self, home: &[(i32, f64)]) -> Option<P> {
        let mut n = self.rand() * home.iter().map(|h| h.1).sum::<f64>();
        let z = home.iter().find(|h| { n -= h.1; n <= 0.0 }).unwrap_or(&home[0]).0;
        let r = self.t.zones[&z].rect;
        let p = (r.x0 + self.rand() * (r.x1 - r.x0), r.y0 + self.rand() * (r.y1 - r.y0));
        in_polygon(p, &self.t.zones[&z].poly).then_some(p)
    }

    fn best_spot(&mut self, owner: i32, ease: f64, tries: usize, mut spot: impl FnMut(&mut Self) -> Option<P>) -> Option<P> {
        let mut best: Option<(f64, P)> = None;
        let mut found = 0;
        for _ in 0..tries {
            let Some(p) = spot(self) else { continue };
            if !self.safe(owner, p, ease) {
                continue;
            }
            let score = self.appeal(owner, p) + self.rand() * CHANCE;
            if best.is_none_or(|b| score > b.0) {
                best = Some((score, p));
            }
            found += 1;
            if found == CANDIDATES {
                break;
            }
        }
        best.map(|b| b.1)
    }

    /// Whether nothing at this spot kills or traps a player.
    fn safe(&self, owner: i32, p: P, ease: f64) -> bool {
        let touch = WALL_WIDTH + PLAYER_RADIUS;
        let home = self.t.zone_at(p, |z| z.owner == owner).is_some();
        if self.t.bounds.margin(p) < if home { touch } else { 4.0 } || self.off_limits(p) || !self.reach.open_at(&self.t, p) || self.t.zone_at(p, |z| z.owner != owner && !self.invade).is_some() {
            return false;
        }
        let s = &self.cfg.s;
        let wall = (s.min_spawn_distance_to_line * ease).max(if home { touch } else { 4.0 });
        let (mut dots, mut lines) = (Vec::new(), Vec::new());
        self.t.lines_in(&Rect::around(p, wall, wall), &mut lines);
        if lines.iter().map(|l| &self.t.lines[l]).any(|l| {
            l.owner != owner && dist_to_segment(p, l.pa, l.pb) < match l.owner {
                MAP_OWNER if home => touch,
                MAP_OWNER => 4.0,
                _ => wall,
            }
        }) {
            return false;
        }
        self.t.dots_in(&Rect::around(p, 4.0, 4.0), &mut dots);
        if dots.iter().map(|d| &self.t.dots[d]).any(|d| d.owner != owner && dist(d.p, p) < if home { DOT_RADIUS + PLAYER_RADIUS } else { 4.0 }) {
            return false;
        }
        // Even in the tightest corner nobody starts right in front of an enemy.
        let far = (s.min_spawn_distance_to_player * ease).max(s.min_spawn_distance_to_player.min(5.0));
        !self.players.values().any(|o| o.alive && self.owner_of(o) != owner && dist(o.p, p) < far)
            && !self.bullets.iter().any(|b| b.owner != owner && {
                // One second of its flight.
                dist_to_segment(p, b.p, (b.p.0 + b.v.0, b.p.1 + b.v.1)) < 2.5
            })
    }

    /// How good a safe spot is: near fights and towers, not at the edge.
    fn appeal(&self, owner: i32, p: P) -> f64 {
        let t = &self.t;
        let enemy = self.players.values().filter(|o| o.alive && self.owner_of(o) != owner)
            .map(|o| dist(o.p, p)).min_by(f64::total_cmp);
        let ideal = ACTION.max(self.cfg.s.min_spawn_distance_to_player);
        let action = enemy.map_or(0.0, |d| if d < ideal { d / ideal } else { (-(d - ideal) / 60.0).exp() });

        let mut dots = Vec::new();
        t.dots_in(&Rect::around(p, VIEW_WIDTH / 2.0, VIEW_WIDTH / 2.0), &mut dots);
        let tower = dots.iter().map(|d| &t.dots[d]).filter(|d| d.owner != MAP_OWNER)
            .map(|d| dist(d.p, p)).min_by(f64::total_cmp);
        let towers = tower.map_or(0.0, |d| 1.0 - d / (VIEW_WIDTH / 2.0 * std::f64::consts::SQRT_2));

        // The edge counts for a tenth of the field, at most one screen.
        let rim = (t.bounds.w.min(t.bounds.h) / 10.0).min(VIEW_HEIGHT);
        let edge = 1.5 * (1.0 - (t.bounds.margin(p) / rim).clamp(0.0, 1.0));
        // In the own land: away from its walls too.
        let inside = t.zone_at(p, |z| z.owner == owner).map_or(0.0, |z| {
            let n = z.poly.len();
            let d = (0..n).map(|i| dist_to_segment(p, z.poly[i], z.poly[(i + 1) % n])).fold(f64::MAX, f64::min);
            (d / 6.0).min(1.0)
        });
        action + 0.7 * towers + inside - edge
    }
}
