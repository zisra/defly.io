//! Towers, walls and areas.
//!
//! Every owner's towers and walls form a planar graph. An area is a bounded
//! face of that graph, found by walking half-edges with the interior on the
//! right. Walls that do not bound anything (dead ends) are not part of an area
//! and keep zone id 0 on both sides. Rules checked against the live game:
//!
//! * closing a loop creates one animated area, whose size is the face only,
//!   never the neighbouring areas it leans on;
//! * a wall across an area silently removes it and creates two new ids,
//!   without changing the score;
//! * destroying a tower removes every area that touches it.
//!
//! Loops nested inside another area do not count twice: the inner one is kept
//! in `buried` and comes back when the outer area is gone. That goes for the grey
//! areas of a map, too: inside the area of a player only their walls remain.

use crate::consts::*;
use crate::geom::*;
use rustc_hash::{FxHashMap, FxHashSet};

#[derive(Clone, Debug)]
pub struct Dot {
    pub id: i32,
    pub owner: i32,
    pub creator: i32,
    pub p: P,
    pub hp: u8,
    pub max_hp: u8,
    pub shield: f64,
    /// Stats restored when the tower is no longer inside an enemy area.
    pub base_hp: u8,
    pub base_shield: f64,
    pub weak: bool,
    pub created: i32,
    /// Tick of the last repair.
    pub repaired: Option<i32>,
    pub lines: Vec<i32>,
}

#[derive(Clone, Debug)]
pub struct Line {
    pub id: i32,
    pub owner: i32,
    pub a: i32,
    pub b: i32,
    pub left: i32,
    pub right: i32,
    pub pa: P,
    pub pb: P,
}

#[derive(Clone, Debug)]
pub struct Zone {
    pub id: i32,
    pub owner: i32,
    pub creator: i32,
    pub area: f64,
    /// (line id, side): side 1 means the area is right of a→b, side 0 left.
    pub lines: Vec<(i32, u8)>,
    pub dots: Vec<i32>,
    pub poly: Vec<P>,
    pub rect: Rect,
}

impl Zone {
    /// Territory points: a quarter of the area, rounded down.
    pub fn points(&self) -> i32 {
        (self.area / 4.0).floor() as i32
    }
}

/// What happened, in order. The room turns these into packets and score.
#[derive(Clone, Debug)]
pub enum Event {
    DotAdded(i32),
    DotChanged(i32),
    /// Full health again, everything else as it was.
    DotRepaired(i32),
    LineAdded(i32),
    /// `animated` is a genuine capture; otherwise a split, merge or load.
    ZoneAdded { id: i32, animated: bool },
    ZoneRemoved { zone: Box<Zone>, silent: bool },
    /// `linked` are the towers that had a wall to it.
    DotRemoved { dot: Box<Dot>, bullet: i32, linked: Vec<i32> },
    /// Territory points for `creator` (negative when lost).
    Points { creator: i32, points: i32, area: f64 },
}

#[derive(Clone, Copy, Debug, PartialEq, Eq)]
#[repr(u8)]
pub enum BuildError {
    CrossesWall = 1,
    TooCloseToDot = 2,
    TooLong = 3,
    EnemyDot = 4,
    TooCloseToWall = 5,
    RouteTooLong = 6,
}

impl BuildError {
    /// The client knows the messages 1 to 5.
    pub fn code(self) -> u8 {
        if self == BuildError::RouteTooLong { BuildError::TooLong as u8 } else { self as u8 }
    }
}

pub struct Territory {
    pub bounds: Bounds,
    pub max_line: f64,
    /// Least distance between two towers.
    pub min_gap: f64,
    pub dots: FxHashMap<i32, Dot>,
    pub lines: FxHashMap<i32, Line>,
    pub zones: FxHashMap<i32, Zone>,
    pub buried: FxHashMap<i32, Zone>,
    pub events: Vec<Event>,
    dot_grid: Grid,
    line_grid: Grid,
    zone_grid: Grid,
    next: i32,
    scratch: Vec<i32>,
}

/// A directed wall: `fwd` walks a→b.
type Half = (i32, bool);

struct Cycle {
    halves: Vec<Half>,
    dots: Vec<i32>,
    poly: Vec<P>,
    area: f64,
}

impl Territory {
    pub fn new(bounds: Bounds) -> Self {
        let g = |c| Grid::new(bounds.w, bounds.h, c);
        Territory {
            bounds,
            max_line: 30.0,
            min_gap: 2.0,
            dots: FxHashMap::default(),
            lines: FxHashMap::default(),
            zones: FxHashMap::default(),
            buried: FxHashMap::default(),
            events: Vec::new(),
            dot_grid: g(10.0),
            line_grid: g(10.0),
            zone_grid: g(40.0),
            next: 1000,
            scratch: Vec::new(),
        }
    }

    fn id(&mut self) -> i32 {
        self.next += 1;
        self.next
    }

    /// Ids are never reused, not even after a map reload, because packets about
    /// old objects may still be on their way.
    pub fn last_id(&self) -> i32 {
        self.next
    }
    pub fn skip_ids(&mut self, used: i32) {
        self.next = self.next.max(used);
    }

    // ---- queries ----

    pub fn dots_in(&self, r: &Rect, out: &mut Vec<i32>) {
        self.dot_grid.query(r, out);
        out.retain(|i| r.has(self.dots[i].p));
    }
    pub fn lines_in(&self, r: &Rect, out: &mut Vec<i32>) {
        self.line_grid.query(r, out);
        out.retain(|i| {
            let l = &self.lines[i];
            Rect::of(&[l.pa, l.pb]).hits(r)
        });
    }
    pub fn zones_in(&self, r: &Rect, out: &mut Vec<i32>) {
        self.zone_grid.query(r, out);
        out.retain(|i| self.zones[i].rect.hits(r));
    }

    /// The area at `p` that satisfies `f`.
    pub fn zone_at(&self, p: P, f: impl Fn(&Zone) -> bool) -> Option<&Zone> {
        let mut ids = Vec::new();
        self.zone_grid.query(&Rect::around(p, 0.0, 0.0), &mut ids);
        ids.iter().map(|i| &self.zones[i]).find(|z| f(z) && z.rect.has(p) && in_polygon(p, &z.poly))
    }

    /// A tower's shield only runs while it is part of a complete area.
    pub fn shield_active(&self, d: &Dot, tick: i32) -> bool {
        let in_area = || d.lines.iter().any(|l| self.lines.get(l).is_some_and(|l| l.left != 0 || l.right != 0));
        if d.shield <= 0.0 || d.weak || !in_area() {
            return false;
        }
        if d.owner == MAP_OWNER {
            return true;
        }
        ((tick - d.created).rem_euclid(SHIELD_CYCLE) as f64) < d.shield * SHIELD_CYCLE as f64
    }

    /// All grey areas of the map, also those inside the area of a player.
    pub fn grey_areas(&self) -> impl Iterator<Item = &Zone> {
        self.zones.values().chain(self.buried.values()).filter(|z| z.owner == MAP_OWNER)
    }
    /// Whether `p` lies behind grey walls, surrounded or not.
    pub fn walled_in(&self, p: P) -> bool {
        self.zone_at(p, |z| z.owner == MAP_OWNER).is_some()
            || self.buried.values().any(|z| z.owner == MAP_OWNER && z.rect.has(p) && in_polygon(p, &z.poly))
    }

    pub fn area_of(&self, owner: i32) -> f64 {
        self.zones.values().filter(|z| z.owner == owner).map(|z| z.area).sum()
    }

    pub fn linked(&self, a: i32, b: i32) -> bool {
        self.dots.get(&a).is_some_and(|d| {
            d.lines.iter().any(|l| {
                let l = &self.lines[l];
                l.a == b || l.b == b
            })
        })
    }

    // ---- building blocks ----

    pub fn add_dot(&mut self, owner: i32, creator: i32, p: P, hp: u8, shield: f64, tick: i32) -> i32 {
        let id = self.id();
        self.insert_dot(id, owner, creator, p, hp, shield, tick);
        id
    }

    #[allow(clippy::too_many_arguments)]
    fn insert_dot(&mut self, id: i32, owner: i32, creator: i32, p: P, hp: u8, shield: f64, tick: i32) {
        let weak = self.zone_at(p, |z| z.owner != owner && z.owner != MAP_OWNER).is_some();
        let (h, s) = if weak { (1, 0.0) } else { (hp, shield) };
        self.dots.insert(id, Dot {
            id, owner, creator, p, hp: h, max_hp: h, shield: s,
            base_hp: hp, base_shield: shield, weak, created: tick, repaired: None, lines: Vec::new(),
        });
        self.dot_grid.insert(id, &Rect::around(p, 0.0, 0.0));
        self.events.push(Event::DotAdded(id));
    }

    /// Brings a tower back to full health.
    pub fn repair(&mut self, id: i32, tick: i32) {
        if let Some(d) = self.dots.get_mut(&id).filter(|d| d.hp < d.max_hp) {
            d.hp = d.max_hp;
            d.repaired = Some(tick);
            self.events.push(Event::DotRepaired(id));
        }
    }

    /// Repairs a tower and raises it to the builder's skills where they are better.
    pub fn upgrade(&mut self, id: i32, hp: u8, shield: f64, tick: i32) {
        let Some(d) = self.dots.get_mut(&id) else { return };
        if d.hp == d.max_hp && d.base_hp >= hp && d.base_shield >= shield {
            return;
        }
        d.repaired = Some(tick);
        d.base_hp = d.base_hp.max(hp);
        d.base_shield = d.base_shield.max(shield);
        if !d.weak {
            d.hp = d.base_hp;
            d.max_hp = d.base_hp;
            d.shield = d.base_shield;
            self.events.push(Event::DotChanged(id));
        }
    }

    fn insert_line(&mut self, owner: i32, a: i32, b: i32) -> i32 {
        let id = self.id();
        let (pa, pb) = (self.dots[&a].p, self.dots[&b].p);
        self.lines.insert(id, Line { id, owner, a, b, left: 0, right: 0, pa, pb });
        self.dots.get_mut(&a).unwrap().lines.push(id);
        self.dots.get_mut(&b).unwrap().lines.push(id);
        self.line_grid.insert(id, &Rect::of(&[pa, pb]));
        self.events.push(Event::LineAdded(id));
        id
    }

    fn drop_line(&mut self, id: i32) {
        let Some(l) = self.lines.remove(&id) else { return };
        self.line_grid.remove(id, &Rect::of(&[l.pa, l.pb]));
        for d in [l.a, l.b] {
            if let Some(d) = self.dots.get_mut(&d) {
                d.lines.retain(|&x| x != id);
            }
        }
    }

    // ---- half-edge walking ----

    fn ends(&self, h: Half) -> (i32, i32) {
        let l = &self.lines[&h.0];
        if h.1 { (l.a, l.b) } else { (l.b, l.a) }
    }

    /// The next half-edge of the face on the right of `h`.
    fn turn(&self, h: Half) -> Half {
        let (from, at) = self.ends(h);
        let d = &self.dots[&at];
        let ang = |o: i32| {
            let q = self.dots[&o].p;
            (q.1 - d.p.1).atan2(q.0 - d.p.0)
        };
        let back = ang(from);
        let mut best = (f64::MIN, (h.0, !h.1));
        for &l in &d.lines {
            if l == h.0 {
                continue;
            }
            let line = &self.lines[&l];
            let fwd = line.a == at;
            let a = ang(if fwd { line.b } else { line.a });
            // Largest angle below `back`, wrapping around.
            let key = if a < back { a } else { a - std::f64::consts::TAU };
            if key > best.0 {
                best = (key, (l, fwd));
            }
        }
        best.1
    }

    /// Walks the face right of `start` and returns its outer boundary with dead
    /// ends, bridges and holes removed; `None` when the face is unbounded.
    fn face(&self, start: Half) -> Option<Cycle> {
        let mut stack: Vec<Half> = Vec::new();
        let mut seen: FxHashMap<i32, usize> = FxHashMap::default();
        let mut found: Option<Cycle> = None;
        let mut h = start;
        let mut guard = self.lines.len() * 2 + 2;
        loop {
            let (from, to) = self.ends(h);
            seen.entry(from).or_insert(stack.len());
            stack.push(h);
            if let Some(&i) = seen.get(&to) {
                let halves = stack.split_off(i);
                let dots: Vec<i32> = halves.iter().map(|&h| self.ends(h).0).collect();
                for d in &dots {
                    if *d != to {
                        seen.remove(d);
                    }
                }
                if halves.len() > 2 {
                    let poly: Vec<P> = dots.iter().map(|d| self.dots[d].p).collect();
                    let area = signed_area(&poly);
                    if area > 1e-6 && found.as_ref().is_none_or(|f| area > f.area) {
                        found = Some(Cycle { halves, dots, poly, area });
                    }
                }
            }
            h = self.turn(h);
            guard -= 1;
            if h == start || guard == 0 {
                return found;
            }
        }
    }

    fn side_zone(&self, h: Half) -> i32 {
        let l = &self.lines[&h.0];
        if h.1 { l.right } else { l.left }
    }

    /// True when `z` is still exactly the cycle `c`.
    fn same(z: &Zone, c: &Cycle) -> bool {
        z.lines.len() == c.halves.len() && {
            let s: FxHashSet<(i32, u8)> = z.lines.iter().copied().collect();
            c.halves.iter().all(|h| s.contains(&(h.0, h.1 as u8)))
        }
    }

    /// True while the walls of `z` still trace the same face.
    fn intact(&self, z: &Zone) -> bool {
        z.lines.iter().all(|(l, _)| self.lines.contains_key(l))
            && self.face((z.lines[0].0, z.lines[0].1 == 1)).is_some_and(|c| Self::same(z, &c))
    }

    fn zone_from(&mut self, c: Cycle, owner: i32, creator: i32) -> Zone {
        Zone {
            id: self.id(),
            owner,
            creator,
            area: c.area,
            lines: c.halves.iter().map(|h| (h.0, h.1 as u8)).collect(),
            rect: Rect::of(&c.poly),
            dots: c.dots,
            poly: c.poly,
        }
    }

    fn set_sides(&mut self, z: &Zone, id: i32) {
        for &(l, s) in &z.lines {
            if let Some(l) = self.lines.get_mut(&l) {
                let side = if s == 1 { &mut l.right } else { &mut l.left };
                if id != 0 || *side == z.id {
                    *side = id;
                }
            }
        }
    }

    fn show(&mut self, z: Zone, animated: bool) {
        self.set_sides(&z, z.id);
        self.zone_grid.insert(z.id, &z.rect);
        self.events.push(Event::ZoneAdded { id: z.id, animated });
        self.zones.insert(z.id, z);
    }

    fn hide(&mut self, id: i32, silent: bool) -> Option<Zone> {
        let z = self.zones.remove(&id)?;
        self.zone_grid.remove(id, &z.rect);
        self.set_sides(&z, 0);
        self.events.push(Event::ZoneRemoved { zone: Box::new(z.clone()), silent });
        Some(z)
    }

    fn points(&mut self, z: &Zone, sign: i32) {
        if z.owner != MAP_OWNER {
            self.events.push(Event::Points {
                creator: z.creator, points: sign * z.points(), area: sign as f64 * z.area,
            });
        }
    }

    /// A point strictly inside a simple polygon with the interior on the right.
    fn inner_point(poly: &[P]) -> P {
        let n = poly.len();
        for i in 0..n {
            let (a, b) = (poly[i], poly[(i + 1) % n]);
            let len = dist(a, b).max(1e-9);
            let m = ((a.0 + b.0) / 2.0, (a.1 + b.1) / 2.0);
            let eps = (len * 1e-3).min(1e-3);
            let q = (m.0 - (b.1 - a.1) / len * eps, m.1 + (b.0 - a.0) / len * eps);
            if in_polygon(q, poly) {
                return q;
            }
        }
        poly[0]
    }

    /// The visible area that completely covers `z`, if any.
    fn cover_of(&self, z: &Zone) -> Option<i32> {
        let q = Self::inner_point(&z.poly);
        self.zone_at(q, |o| o.id != z.id && o.owner != MAP_OWNER && o.area > z.area).map(|o| o.id)
    }

    // ---- public operations ----

    /// Adds a wall between two towers of the same owner and updates the areas.
    pub fn add_line(&mut self, owner: i32, creator: i32, a: i32, b: i32) {
        if a == b || self.linked(a, b) {
            return;
        }
        let (pa, pb) = (self.dots[&a].p, self.dots[&b].p);
        let mid = ((pa.0 + pb.0) / 2.0, (pa.1 + pb.1) / 2.0);
        let parent = self.zone_at(mid, |z| z.owner == owner).map(|z| z.id);
        let id = self.insert_line(owner, a, b);
        let faces: Vec<Cycle> = [(id, true), (id, false)].into_iter().filter_map(|h| self.face(h)).collect();
        // A dead end or a bridge has no face of its own.
        let faces: Vec<Cycle> = faces.into_iter().filter(|c| c.halves.iter().any(|h| h.0 == id)).collect();
        // The wall may lie in a nested loop, in which case the parent is untouched.
        let split = faces.len() == 2 && parent.is_some_and(|p| !self.intact(&self.zones[&p]));
        match parent {
            Some(p) if split => {
                let old_creator = self.zones[&p].creator;
                self.hide(p, true);
                for c in faces {
                    let z = self.zone_from(c, owner, old_creator);
                    self.show(z, false);
                }
                self.settle(None);
            }
            // A closed loop hanging free inside an existing area adds nothing now,
            // but counts once that area is gone.
            Some(_) => {
                for c in faces {
                    let z = self.zone_from(c, owner, creator);
                    self.buried.insert(z.id, z);
                }
                self.settle(None);
            }
            None => {
                for c in faces {
                    let z = self.zone_from(c, owner, creator);
                    self.capture(z);
                }
            }
        }
        self.refresh_weak();
    }

    /// Shows a freshly closed loop and buries every area it swallowed.
    fn capture(&mut self, z: Zone) {
        if self.cover_of(&z).is_some() {
            self.buried.insert(z.id, z);
            return;
        }
        let mut ids = Vec::new();
        self.zones_in(&z.rect, &mut ids);
        let mut own_points = 0;
        let mut own_area = 0.0;
        for i in ids {
            let o = &self.zones[&i];
            if o.area >= z.area || !in_polygon(Self::inner_point(&o.poly), &z.poly) {
                continue;
            }
            let own = o.owner == z.owner;
            let o = self.hide(i, own).unwrap();
            if own && o.creator == z.creator {
                own_points += o.points();
                own_area += o.area;
            } else {
                self.points(&o, -1);
            }
            self.buried.insert(o.id, o);
        }
        self.events.push(Event::Points {
            creator: z.creator,
            points: (z.points() - own_points).max(0),
            area: (z.area - own_area).max(0.0),
        });
        self.show(z, true);
    }

    /// Brings back buried areas that nothing covers any more, largest first.
    /// `score` is None during splits, where the score must not move.
    fn settle(&mut self, score: Option<()>) {
        if self.buried.is_empty() {
            return;
        }
        let mut buried = std::mem::take(&mut self.buried);
        // Nothing destroys the walls of the map, and its areas may overlap.
        buried.retain(|_, z| z.owner == MAP_OWNER || self.intact(z));
        self.buried = buried;
        let mut order: Vec<(f64, i32)> = self.buried.values().map(|z| (z.area, z.id)).collect();
        order.sort_by(|a, b| b.0.total_cmp(&a.0));
        for (_, id) in order {
            let z = &self.buried[&id];
            // Its boundary may have been re-used by a newer area.
            let taken = z.owner != MAP_OWNER && z.lines.iter().any(|&(l, s)| self.side_zone((l, s == 1)) != 0);
            if taken {
                self.buried.remove(&id);
            } else if self.cover_of(z).is_none() {
                let z = self.buried.remove(&id).unwrap();
                if score.is_some() {
                    self.points(&z, 1);
                }
                self.show(z, score.is_some());
            }
        }
    }

    /// Destroys a tower with its walls. Areas that merge because a dividing wall
    /// went away are replaced silently; areas that open up are lost.
    pub fn destroy_dot(&mut self, id: i32, bullet: i32) {
        let Some(d) = self.dots.get(&id) else { return };
        if d.owner == MAP_OWNER {
            return;
        }
        let owner = d.owner;
        let walls = d.lines.clone();
        let mut lost: Vec<Zone> = Vec::new();
        for w in &walls {
            for z in [self.lines[w].left, self.lines[w].right] {
                if z != 0 && !lost.iter().any(|l| l.id == z) {
                    lost.push(self.zones[&z].clone());
                }
            }
        }
        let linked = walls.iter().map(|w| &self.lines[w]).map(|l| if l.a == id { l.b } else { l.a }).collect();
        for w in walls {
            self.drop_line(w);
        }
        let dot = self.dots.remove(&id).unwrap();
        self.dot_grid.remove(id, &Rect::around(dot.p, 0.0, 0.0));

        // Look for faces that are still closed around the lost areas.
        let mut merged: Vec<Cycle> = Vec::new();
        for z in &lost {
            for &(l, s) in &z.lines {
                if !self.lines.contains_key(&l) || merged.iter().any(|m| m.halves.contains(&(l, s == 1))) {
                    continue;
                }
                if let Some(c) = self.face((l, s == 1)) {
                    if c.halves.contains(&(l, s == 1)) && !merged.iter().any(|m| m.halves[0] == c.halves[0]) {
                        merged.push(c);
                    }
                }
            }
        }
        for z in &lost {
            let q = Self::inner_point(&z.poly);
            let kept = merged.iter().any(|m| in_polygon(q, &m.poly));
            self.hide(z.id, kept);
            if !kept {
                self.points(z, -1);
            }
        }
        self.events.push(Event::DotRemoved { dot: Box::new(dot), bullet, linked });
        for c in merged {
            // The merged area belongs to whoever created its largest part.
            let mut parts: Vec<&Zone> =
                lost.iter().filter(|z| in_polygon(Self::inner_point(&z.poly), &c.poly)).collect();
            parts.sort_by(|a, b| b.area.total_cmp(&a.area));
            let Some(main) = parts.first().map(|z| z.creator) else { continue };
            for z in &parts {
                if z.creator != main {
                    self.points(z, -1);
                    self.events.push(Event::Points { creator: main, points: z.points(), area: z.area });
                }
            }
            let z = self.zone_from(c, owner, main);
            self.show(z, false);
        }
        self.settle(Some(()));
        self.refresh_weak();
    }

    /// Removes everything `owner` built, as when a player dies in free-for-all.
    pub fn wipe(&mut self, owner: i32) {
        let ids = |m: &FxHashMap<i32, Zone>| -> Vec<i32> {
            m.values().filter(|z| z.owner == owner).map(|z| z.id).collect()
        };
        for z in ids(&self.zones) {
            self.hide(z, false);
        }
        self.buried.retain(|_, z| z.owner != owner);
        let lines: Vec<i32> = self.lines.values().filter(|l| l.owner == owner).map(|l| l.id).collect();
        for l in lines {
            self.drop_line(l);
        }
        let dots: Vec<i32> = self.dots.values().filter(|d| d.owner == owner).map(|d| d.id).collect();
        for d in dots {
            let dot = self.dots.remove(&d).unwrap();
            self.dot_grid.remove(d, &Rect::around(dot.p, 0.0, 0.0));
        }
        self.settle(Some(()));
        self.refresh_weak();
    }

    /// Towers inside an enemy area drop to one hit and lose their shield. Grey ones
    /// lose the shield, too, but nothing destroys them.
    /// Only looks at towers under areas that changed since the last call.
    fn refresh_weak(&mut self) {
        let mut rects: Vec<Rect> = Vec::new();
        for e in &self.events {
            match e {
                Event::ZoneAdded { id, .. } => rects.extend(self.zones.get(id).map(|z| z.rect)),
                Event::ZoneRemoved { zone, .. } => rects.push(zone.rect),
                _ => {}
            }
        }
        let mut ids = std::mem::take(&mut self.scratch);
        let mut done: FxHashSet<i32> = FxHashSet::default();
        for r in rects {
            self.dots_in(&r, &mut ids);
            for &i in &ids {
                let d = &self.dots[&i];
                if !done.insert(i) {
                    continue;
                }
                let owner = d.owner;
                let weak = self.zone_at(d.p, |z| z.owner != owner && z.owner != MAP_OWNER).is_some();
                let d = self.dots.get_mut(&i).unwrap();
                if weak != d.weak {
                    d.weak = weak;
                    let (hp, sh) = if weak { (1, 0.0) } else { (d.base_hp, d.base_shield) };
                    d.hp = if weak { 1 } else { hp };
                    d.max_hp = hp;
                    d.shield = sh;
                    self.events.push(Event::DotChanged(i));
                }
            }
        }
        self.scratch = ids;
    }

    // ---- placement rules ----

    /// Checks whether a new tower may stand at `p`.
    pub fn can_place(&self, p: P) -> Result<(), BuildError> {
        if self.zone_at(p, |z| z.owner == MAP_OWNER).is_some() {
            return Err(BuildError::TooCloseToWall);
        }
        let mut ids = Vec::new();
        self.dot_grid.query(&Rect::around(p, self.min_gap, self.min_gap), &mut ids);
        for i in &ids {
            let d = &self.dots[i];
            if dist(d.p, p) < self.min_gap {
                return Err(BuildError::TooCloseToDot);
            }
        }
        self.line_grid.query(&Rect::around(p, WALL_GAP, WALL_GAP), &mut ids);
        for i in &ids {
            let l = &self.lines[i];
            // Right next to a gray wall is fine (0.02 worked in the live game).
            if l.owner != MAP_OWNER && dist_to_segment(p, l.pa, l.pb) < WALL_GAP {
                return Err(BuildError::TooCloseToWall);
            }
        }
        Ok(())
    }

    /// Plans the walls from tower `from` to `to`, which stands at `to_p` and may
    /// not exist yet. Own towers on the way are linked; an own wall in the way
    /// redirects the route through its nearer tower; anything else blocks it.
    pub fn route(&self, from: i32, to: Option<i32>, to_p: P, owner: i32) -> Result<Vec<Option<i32>>, BuildError> {
        const TARGET: i32 = -1;
        let goal = to.unwrap_or(TARGET);
        let pos = |i: i32| if i == goal { to_p } else { self.dots[&i].p };
        let mut out = Vec::new();
        let mut at = from;
        let mut total = 0.0;
        let mut ids = Vec::new();
        for _ in 0..24 {
            if at == goal {
                return if total > 2.0 * self.max_line { Err(BuildError::RouteTooLong) } else { Ok(out) };
            }
            let mut next = goal;
            for _ in 0..8 {
                let (a, b) = (pos(at), pos(next));
                let len2 = (b.0 - a.0).powi(2) + (b.1 - a.1).powi(2);
                let area = Rect::of(&[a, b]);
                // Nearest obstacle along the way: (t, own, tower to go through, error).
                let mut hit: Option<(f64, bool, i32, bool, BuildError)> = None;
                let mut offer = |h: (f64, bool, i32, bool, BuildError)| {
                    if hit.is_none_or(|x| h.0 < x.0) {
                        hit = Some(h);
                    }
                };
                self.dot_grid.query(&area.grow(1.0), &mut ids);
                for &i in &ids {
                    let d = &self.dots[&i];
                    if i == at || i == next || d.owner == MAP_OWNER {
                        continue;
                    }
                    let t = ((d.p.0 - a.0) * (b.0 - a.0) + (d.p.1 - a.1) * (b.1 - a.1)) / len2.max(1e-9);
                    if t > 1e-4 && t < 1.0 - 1e-4 && dist_to_segment(d.p, a, b) <= DOT_RADIUS + WALL_WIDTH * 0.4 {
                        offer((t, d.owner == owner, i, true, BuildError::EnemyDot));
                    }
                }
                self.line_grid.query(&area, &mut ids);
                for &i in &ids {
                    let l = &self.lines[&i];
                    if [l.a, l.b].contains(&at) || [l.a, l.b].contains(&next) {
                        continue;
                    }
                    if let Some(t) = segment_cross(a, b, l.pa, l.pb) {
                        let q = (a.0 + (b.0 - a.0) * t, a.1 + (b.1 - a.1) * t);
                        let near = if dist(q, l.pa) <= dist(q, l.pb) { l.a } else { l.b };
                        offer((t, l.owner == owner, near, false, BuildError::CrossesWall));
                    }
                }
                match hit {
                    None => break,
                    Some((_, false, _, _, e)) => return Err(e),
                    Some((_, true, via, _, _)) => {
                        if via == next {
                            return Err(BuildError::CrossesWall);
                        }
                        next = via;
                    }
                }
            }
            let len = dist(pos(at), pos(next));
            if len > self.max_line + 1e-6 {
                return Err(BuildError::TooLong);
            }
            total += len;
            let step = (next != TARGET).then_some(next);
            if out.contains(&step) {
                return Err(BuildError::CrossesWall);
            }
            out.push(step);
            at = next;
        }
        Err(BuildError::CrossesWall)
    }

    // ---- map loading ----

    /// Loads map walls and areas. Ids are remapped into this world's id space.
    pub fn load(&mut self, map: &crate::maps::Map, offset: P) {
        let mut ids = FxHashMap::default();
        for d in &map.dots {
            let id = self.id();
            let p = (d.x + offset.0, d.y + offset.1);
            self.insert_dot(id, d.owner, d.owner, p, 1, 0.0, 0);
            ids.insert(d.id, id);
        }
        for l in &map.lines {
            if let (Some(&a), Some(&b)) = (ids.get(&l.from), ids.get(&l.to)) {
                if a != b && !self.linked(a, b) {
                    self.insert_line(l.owner, a, b);
                }
            }
        }
        for z in &map.zones {
            let mut dots: Vec<i32> = z.iter().filter_map(|d| ids.get(d).copied()).collect();
            if dots.len() < 3 {
                continue;
            }
            let pts = |s: &Self, d: &[i32]| -> Vec<P> { d.iter().map(|i| s.dots[i].p).collect() };
            if signed_area(&pts(self, &dots)) < 0.0 {
                dots.reverse();
            }
            let mut halves = Vec::new();
            for i in 0..dots.len() {
                let (a, b) = (dots[i], dots[(i + 1) % dots.len()]);
                let l = self.dots[&a].lines.iter().copied().find(|l| {
                    let l = &self.lines[l];
                    l.a == b || l.b == b
                });
                let l = l.unwrap_or_else(|| self.insert_line(MAP_OWNER, a, b));
                halves.push((l, self.lines[&l].a == a));
            }
            let poly = pts(self, &dots);
            let area = signed_area(&poly);
            let owner = self.dots[&dots[0]].owner;
            let z = self.zone_from(Cycle { halves, dots, poly, area }, owner, owner);
            self.show(z, false);
        }
        // Only grey towers come with a shield, and only on the outside: bases of teams
        // have none, and nothing gets at towers with grey all around them.
        for id in ids.into_values().filter(|id| self.dots[id].owner == MAP_OWNER).collect::<Vec<_>>() {
            let at = self.dots[&id].p;
            let outside = (0..16).any(|i| {
                let (s, c) = ((i as f64 + 0.37) / 16.0 * std::f64::consts::TAU).sin_cos();
                self.zone_at((at.0 + c * 0.3, at.1 + s * 0.3), |z| z.owner == MAP_OWNER).is_none()
            });
            let d = self.dots.get_mut(&id).unwrap();
            d.base_shield = outside as u8 as f64;
            d.shield = d.base_shield;
        }
        self.events.clear();
    }

    /// Consistency check used by the tests.
    pub fn verify(&self) {
        for z in self.zones.values() {
            assert!((signed_area(&z.poly) - z.area).abs() < 1e-6, "area of {}", z.id);
            for (i, &(l, s)) in z.lines.iter().enumerate() {
                let line = self.lines.get(&l).unwrap_or_else(|| panic!("zone {} uses dead line {l}", z.id));
                // The grey areas of a map may overlap.
                assert!(z.owner == MAP_OWNER || if s == 1 { line.right } else { line.left } == z.id, "side of line {l}");
                let (a, b) = if s == 1 { (line.a, line.b) } else { (line.b, line.a) };
                assert_eq!((a, b), (z.dots[i], z.dots[(i + 1) % z.dots.len()]), "path of {}", z.id);
            }
        }
        for l in self.lines.values() {
            for z in [l.left, l.right] {
                assert!(z == 0 || self.zones.contains_key(&z), "line {} points at dead zone {z}", l.id);
            }
        }
    }
}
