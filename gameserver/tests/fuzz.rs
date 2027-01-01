//! Random players sending random, often malformed, packets in every mode. The
//! world must never panic, and its data and each client's view must stay sound.
use bytes::Bytes;
use defly::maps::Map;
use defly::room::{Config, Mode, World};
use std::collections::{HashMap, HashSet};
use tokio::sync::mpsc::{channel, Receiver};

struct Rng(u64);
impl Rng {
    fn n(&mut self, n: usize) -> usize {
        self.0 ^= self.0 << 13;
        self.0 ^= self.0 >> 7;
        self.0 ^= self.0 << 17;
        (self.0 >> 8) as usize % n
    }
}

/// Follows the packets like the client does and fails where it would log an error.
#[derive(Default)]
struct View {
    dots: HashMap<i32, (i32, f32, f32)>,
    lines: HashMap<i32, (i32, i32, i32)>,
    zones: HashMap<i32, (i32, Vec<i32>)>,
    /// Where the client's camera is, if it knows.
    camera: Option<(f64, f64)>,
}
fn int(b: &[u8], i: usize) -> i32 {
    i32::from_be_bytes(b[i..i + 4].try_into().unwrap())
}
fn float(b: &[u8], i: usize) -> f32 {
    f32::from_be_bytes(b[i..i + 4].try_into().unwrap())
}
fn short(b: &[u8], i: usize) -> usize {
    i16::from_be_bytes(b[i..i + 2].try_into().unwrap()) as usize
}

impl View {
    /// `isDotOutOfView` in the client: far enough off screen to be forgotten.
    fn off_screen(&self, dot: i32) -> bool {
        let Some(c) = self.camera else { return true };
        let d = self.dots[&dot];
        let cells = |a: f64, b: f32| ((a / 4.0).floor() - (b as f64 / 4.0).floor()).abs();
        cells(c.0, d.1) > 9.0 || cells(c.1, d.2) > 5.0
    }
    /// `removeDotIfUnused` in the client: a tower that lost its last wall.
    fn forget_dot(&mut self, dot: i32) {
        if self.dots.contains_key(&dot) && !self.lines.values().any(|l| l.1 == dot || l.2 == dot) && self.off_screen(dot) {
            self.dots.remove(&dot);
        }
    }
    /// `removeZone` in the client: an area disappears, and with it what is off screen.
    fn drop_zone(&mut self, id: i32) {
        let Some((_, walls)) = self.zones.remove(&id) else { return };
        for w in walls {
            let Some(&(_, a, b)) = self.lines.get(&w) else { continue };
            if !self.zones.values().any(|z| z.1.contains(&w)) && self.off_screen(a) && self.off_screen(b) {
                self.lines.remove(&w);
                self.forget_dot(a);
                self.forget_dot(b);
            }
        }
    }
    fn wipe(&mut self, o: i32) {
        self.zones.retain(|_, z| z.0 != o);
        self.lines.retain(|_, l| l.0 != o);
        self.dots.retain(|_, d| d.0 != o);
    }
    fn apply(&mut self, b: &[u8], teams: bool) {
        match b[0] {
            2 => *self = View { camera: self.camera, ..View::default() },
            10 if !teams => self.wipe(int(b, 1)),
            52 => self.wipe(int(b, 1)),
            49 => {
                for i in 0..short(b, 1) {
                    let o = 3 + i * 26;
                    self.dots.entry(int(b, o)).or_insert((int(b, o + 4), float(b, o + 8), float(b, o + 12)));
                }
                assert_eq!(b.len(), 3 + short(b, 1) * 26);
            }
            50 => {
                for i in 0..short(b, 1) {
                    let o = 3 + i * 24;
                    let (p, q) = (int(b, o + 8), int(b, o + 12));
                    assert!(self.dots.contains_key(&p) && self.dots.contains_key(&q), "wall without tower");
                    self.lines.entry(int(b, o)).or_insert((int(b, o + 4), p, q));
                }
            }
            51 => {
                let mut o = 1;
                for _ in 0..2 {
                    let n = short(b, o);
                    o += 2;
                    for _ in 0..n {
                        let (id, owner, k) = (int(b, o), int(b, o + 4), short(b, o + 12));
                        o += 14;
                        let ls: Vec<i32> = (0..k).map(|i| int(b, o + i * 5)).collect();
                        o += k * 5;
                        assert!(ls.iter().all(|l| self.lines.contains_key(l)), "area without wall");
                        self.zones.entry(id).or_insert((owner, ls));
                    }
                }
                assert_eq!(o + 2, b.len());
            }
            15 | 32 => self.drop_zone(int(b, 1)),
            9 => {
                let d = int(b, 1);
                let gone: Vec<(i32, i32)> = self.lines.iter().filter(|(_, l)| l.1 == d || l.2 == d)
                    .map(|(id, l)| (*id, if l.1 == d { l.2 } else { l.1 })).collect();
                self.dots.remove(&d);
                self.lines.retain(|l, _| !gone.iter().any(|g| g.0 == *l));
                for (wall, other) in gone {
                    let open: Vec<i32> = self.zones.iter().filter(|(_, z)| z.1.contains(&wall)).map(|z| *z.0).collect();
                    open.into_iter().for_each(|z| self.drop_zone(z));
                    self.forget_dot(other);
                }
            }
            16..=19 => {
                let (axis, above, at) = (b[0] < 18, b[0] % 2 == 1, float(b, 1));
                let dots = &self.dots;
                let out = |d: i32| {
                    let d = dots[&d];
                    let v = if axis { d.1 } else { d.2 };
                    if above { v >= at } else { v < at }
                };
                let lines = &self.lines;
                self.zones.retain(|_, z| !z.1.iter().all(|l| out(lines[l].1) && out(lines[l].2)));
                let used: HashSet<i32> = self.zones.values().flat_map(|z| z.1.clone()).collect();
                self.lines.retain(|i, l| used.contains(i) || !(out(l.1) && out(l.2)));
                let tied: HashSet<i32> = self.lines.values().flat_map(|l| [l.1, l.2]).collect();
                let drop: Vec<i32> = self.dots.keys().copied().filter(|d| !tied.contains(d) && out(*d)).collect();
                for d in drop {
                    self.dots.remove(&d);
                }
            }
            _ => {}
        }
    }
    /// Everything on screen must be known, and nothing may be a leftover.
    fn check(&self, w: &World, at: (f64, f64)) {
        let near = |p: (f64, f64)| (p.0 - at.0).abs() < 35.0 && (p.1 - at.1).abs() < 20.0;
        for d in w.t.dots.values().filter(|d| near(d.p)) {
            assert!(self.dots.contains_key(&d.id), "tick {}: tower {} is missing on screen", w.tick, d.id);
        }
        for l in w.t.lines.values().filter(|l| near(l.pa) || near(l.pb)) {
            assert!(self.lines.contains_key(&l.id), "wall {} is missing on screen", l.id);
        }
        for z in w.t.zones.values().filter(|z| z.poly.iter().any(|p| near(*p))) {
            assert!(self.zones.contains_key(&z.id), "area {} is missing on screen", z.id);
        }
        for d in self.dots.keys() {
            assert!(w.t.dots.contains_key(d), "tick {}: ghost tower {d}", w.tick);
        }
        for z in self.zones.keys() {
            assert!(w.t.zones.contains_key(z), "tick {}: ghost area {z}", w.tick);
        }
    }
}

fn storm(mode: Mode, map: Map, seed: u64) -> (usize, usize) {
    let mut cfg = Config::new(mode, vec![map]);
    if mode == Mode::Ffa {
        cfg.s.respawn_xp = 5444; // Level 24: superpowers and upgrades from the start.
    }
    let mut w = World::new(cfg);
    let mut r = Rng(seed);
    let mut clients: Vec<(i32, Receiver<Bytes>, View)> = Vec::new();
    let (mut deaths, mut captures) = (0, 0);
    let mut trail: std::collections::VecDeque<HashMap<i32, (f64, f64)>> = Default::default();
    for t in 0..60 * 100 {
        if clients.len() < 14 && r.n(20) == 0 {
            let (tx, rx) = channel(5000);
            let id = w.connect(Some(tx));
            w.message(id, &[&[1u8, 1, 0, 65, 0][..], &[0, 0, 0, 1, 0, 0, 0, 0, 7]].concat());
            clients.push((id, rx, View::default()));
        }
        if r.n(400) == 0 && !clients.is_empty() {
            let (id, ..) = clients.swap_remove(r.n(clients.len()));
            w.leave(id);
        }
        let ids: Vec<i32> = clients.iter().map(|c| c.0).collect();
        for &id in &ids {
            if r.n(6) != 0 {
                continue;
            }
            let other = ids[r.n(ids.len())];
            let angle = (r.n(628) as f32) / 100.0;
            let m: Vec<u8> = match r.n(24) {
                0..=7 => [&[2u8, r.n(4) as u8 | 2][..], &angle.to_be_bytes(), &angle.to_be_bytes(), &[0, 0], &(r.n(30) as f32).to_be_bytes()].concat(),
                8..=14 => vec![16],
                15 => vec![4, 0, 0, 0, r.n(30) as u8],
                16 => vec![5, r.n(9) as u8],
                17 => vec![6, r.n(8) as u8],
                18 => [&[7u8][..], &angle.to_be_bytes(), &20f32.to_be_bytes()].concat(),
                19 => vec![8, 0, 0, 0, 2 + r.n(2) as u8],
                20 => vec![11, [0, 1, 2, 5, 100, 101, 102, 103, 104, 200][r.n(10)], r.n(2) as u8],
                21 => [&[[12u8, 0][0], r.n(2) as u8][..], &other.to_be_bytes()].concat(),
                22 => match r.n(3) {
                    0 => [&[14u8][..], &other.to_be_bytes()].concat(),
                    _ => [&[15u8][..], &other.to_be_bytes(), &[1]].concat(),
                },
                _ => (0..r.n(30)).map(|_| r.n(256) as u8).collect(),
            };
            w.message(id, &m);
        }
        w.step();
        // The camera is late by a slow connection, or half a teleport.
        trail.push_back(w.players.values().filter(|p| p.alive).map(|p| (p.id, p.p)).collect());
        let late = if trail.len() > 12 { trail.pop_front() } else { None }.unwrap_or_default();
        for (id, rx, view) in &mut clients {
            view.camera = late.get(id).copied();
            while let Ok(b) = rx.try_recv() {
                deaths += (b[0] == 10) as usize;
                captures += (b[0] == 51) as usize;
                view.apply(&b, mode.teams());
            }
            if t % 10 == 0 {
                if let Some(p) = w.players.get(id).filter(|p| p.alive) {
                    view.check(&w, p.p);
                }
            }
        }
        clients.retain(|c| w.players.contains_key(&c.0));
        if t % 20 == 0 {
            w.t.verify();
        }
    }
    (deaths, captures)
}

/// Spawns are random, so one run can be calm; all runs of a mode together must not be.
fn storms(mode: Mode, map: fn() -> Map, runs: u64) {
    let (mut deaths, mut captures) = (0, 0);
    for seed in 1..=runs {
        let (d, c) = storm(mode, map(), seed * 991);
        deaths += d;
        captures += c;
    }
    println!("{mode:?}: {deaths} deaths, {captures} area packets");
    assert!(deaths > 5 && captures > 5, "{mode:?}: too quiet ({deaths} deaths, {captures} area packets)");
}

fn field(n: f64) -> Map {
    Map::empty("small", n, n)
}
/// Bomb spots next to the spawns and a block in between.
fn pit() -> Map {
    let text = "MAP_WIDTH 70\nMAP_HEIGHT 50\nSPAWN 2 20 25\nSPAWN 3 48 25\nBOMB 0 45 25 6\nBOMB 1 20 25 6\n\
        d 1 32 20\nd 2 36 20\nd 3 36 30\nd 4 32 30\nl 1 2\nl 2 3\nl 3 4\nl 4 1\nz 1 2 3 4";
    Map::parse("pit", text).unwrap()
}
fn file(f: &str) -> Map {
    Map::parse(f, &std::fs::read_to_string(format!("maps/library/{f}.txt")).unwrap()).unwrap()
}

#[test]
fn ffa() {
    storms(Mode::Ffa, || field(150.0), 8);
}
#[test]
fn team() {
    storms(Mode::Team, || field(60.0), 8);
}
#[test]
fn defuse() {
    storms(Mode::Defuse, pit, 8);
}
#[test]
fn duel() {
    storms(Mode::Duel, || file("arena"), 6);
}
