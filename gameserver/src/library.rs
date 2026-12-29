//! The maps that come with the server, and what the dashboard shows of any map.

use crate::geom::{dist_to_segment, in_polygon, Shape, P};
use crate::maps::{Map, MapDot, MapLine};
use crate::room::{Mode, World};
use serde::Serialize;
use std::fmt::Write;
use std::sync::LazyLock;

/// Walls, then the colors of the teams in the client.
const COLORS: [&str; 13] = [
    "#4d4d4d", "#3d5dff", "#fd3535", "#008037", "#ff8b42", "#924bff", "#55d5ff", "#18e21f", "#f65aff", "#f7fe3a", "#ff5fae", "#93fd00", "#00ffbc",
];
/// Longer side of the pictures.
const PICTURE: f64 = 480.0;

static FILES: &[(&str, &str, bool)] = include!(concat!(env!("OUT_DIR"), "/library.rs"));

/// The maps the original servers used for defuse.
pub const DEFUSE_MAPS: &[&str] = &[
    "map-defuse-sector4", "map-defuse-prismcity", "map-defuse-castle", "map-defuse-blitz", "map-defuse-warzone",
    "map-defuse-pandorasbox", "map-defuse-soupfactory", "map-defuse-townsquare", "map-defuse-beehive",
    "map-defuse-claustrophobia", "map-defuse-verjatakk", "map-defuse-grotto", "map-defuse-funnel",
    "map-defuse-bigboycave", "map-defuse-eyeseeyou", "map-defuse-fogofchaos",
];

/// What the map picker knows about a map.
#[derive(Clone, Debug, Serialize)]
pub struct Info {
    /// The file name for maps of the library, the number for stored ones.
    pub id: String,
    pub title: String,
    pub library: bool,
    /// Made by maps/build.js.
    pub generated: bool,
    pub width: f64,
    pub height: f64,
    pub shape: i32,
    pub towers: usize,
    /// How many teams are needed so that all bases are used; 0 without bases.
    pub teams: i32,
    /// The places in the team list (from 0) that have a base.
    pub bases: Vec<i32>,
    pub koth: bool,
    pub bombs: usize,
    /// Modes the map can be played in.
    pub modes: Vec<i32>,
}

impl Info {
    pub fn new(id: &str, library: bool, m: &Map) -> Self {
        Info {
            id: id.into(),
            title: m.name.clone(),
            library,
            generated: false,
            width: m.bounds.w.round(),
            height: m.bounds.h.round(),
            shape: m.bounds.shape as i32,
            towers: m.dots.len(),
            teams: m.teams(),
            bases: (0..12).filter(|t| m.dots.iter().any(|d| d.owner == t + 2)).collect(),
            koth: m.koth.is_some(),
            bombs: m.bombs.len(),
            modes: [Mode::Ffa, Mode::Team, Mode::Defuse, Mode::Duel].into_iter().filter(|x| m.suits(*x)).map(|x| x.id()).collect(),
        }
    }
}

static TITLES: LazyLock<Vec<String>> = LazyLock::new(|| {
    let mut all: Vec<String> = Vec::new();
    // Files called map-… are the versions the servers used, so they get the plain name.
    let mut order: Vec<usize> = (0..FILES.len()).collect();
    order.sort_by_key(|i| !FILES[*i].0.starts_with("map-"));
    let mut out = vec![String::new(); FILES.len()];
    for i in order {
        let base = title(FILES[i].0);
        let mut t = base.clone();
        let mut n = 2;
        while all.iter().any(|o| o.eq_ignore_ascii_case(&t)) {
            t = format!("{base} ({n})");
            n += 1;
        }
        all.push(t.clone());
        out[i] = t;
    }
    out
});

static INFOS: LazyLock<Vec<Info>> = LazyLock::new(|| {
    FILES.iter().filter_map(|(id, _, generated)| Some(Info { generated: *generated, ..Info::new(id, true, &get(id)?) })).collect()
});

/// A readable name from a file name.
fn title(file: &str) -> String {
    let mut s = file.strip_suffix("-deflyMap").unwrap_or(file);
    for start in ["map-", "defuse-", "defuse_"] {
        s = s.strip_prefix(start).unwrap_or(s);
    }
    let words: Vec<String> = s.split(['-', '_', ' ']).filter(|w| !w.is_empty()).map(|w| {
        let mut c = w.chars();
        c.next().map_or(String::new(), |f| f.to_uppercase().chain(c).collect())
    }).collect();
    words.join(" ")
}

pub fn text(id: &str) -> Option<&'static str> {
    FILES.binary_search_by(|f| f.0.cmp(id)).ok().map(|i| FILES[i].1)
}
pub fn get(id: &str) -> Option<Map> {
    let i = FILES.binary_search_by(|f| f.0.cmp(id)).ok()?;
    Map::parse(&TITLES[i], FILES[i].1).map_err(|e| eprintln!("map {id}: {e}")).ok()
}
pub fn infos() -> &'static [Info] {
    &INFOS
}

/// The number under which `Map::svg` paints this owner. Everybody in FFA gets one of the colors.
fn paint(w: &World, owner: i32) -> i32 {
    match owner {
        ..=1 => 1,
        o if w.cfg.mode.teams() => w.cfg.s.team_colors.get(o as usize - 2).map_or(o, |c| *c as i32 + 1).min(13),
        o => 2 + o % 12,
    }
}

/// What is happening in a room, for the dashboard.
pub fn live(w: &World) -> String {
    let t = &w.t;
    let map = Map {
        name: String::new(),
        bounds: t.bounds,
        koth: w.map.koth,
        dots: t.dots.values().map(|d| MapDot { id: d.id, x: d.p.0, y: d.p.1, owner: paint(w, d.owner) }).collect(),
        lines: t.lines.values().map(|l| MapLine { from: l.a, to: l.b, owner: paint(w, l.owner) }).collect(),
        zones: t.zones.values().map(|z| z.dots.clone()).collect(),
        spawns: vec![],
        bombs: if w.cfg.mode == Mode::Defuse { w.map.bombs.clone() } else { vec![] },
    };
    let mut s = map.svg();
    s.truncate(s.len() - "</svg>".len());
    let scale = PICTURE / t.bounds.w.max(t.bounds.h);
    for p in w.players.values().filter(|p| p.alive) {
        let color = COLORS[paint(w, w.owner_of(p)) as usize - 1];
        let (x, y) = (p.p.0 * scale, p.p.1 * scale);
        let name = p.name.replace('&', "&amp;").replace('<', "&lt;");
        let _ = write!(s, "<circle cx=\"{x:.1}\" cy=\"{y:.1}\" r=\"4\" fill=\"{color}\" stroke=\"#000\"/>\
            <text x=\"{x:.1}\" y=\"{:.1}\" text-anchor=\"middle\" font-family=\"sans-serif\" font-size=\"9\" fill=\"#111\">{name}</text>", y - 7.0);
    }
    s + "</svg>"
}

impl Map {
    /// Bases are towers in a team's color, starting with number 2.
    pub fn teams(&self) -> i32 {
        self.dots.iter().map(|d| d.owner).filter(|o| (2..=13).contains(o)).max().map_or(0, |o| o - 1)
    }

    /// Where the two players of a duel start, relative to the arena.
    pub fn duel_spawns(&self) -> [P; 2] {
        let of = |team| self.spawns.iter().find(|s| s.team == team).map(|s| s.center);
        let c = self.bounds.center();
        match (of(2), of(3)) {
            (Some(a), Some(b)) => [a, b],
            _ => {
                let at = |d: f64| [(c.0 - d, c.1), (c.0 + d, c.1)];
                let far = at(28.0); // Live. Smaller maps start closer together.
                let fits = far.iter().all(|p| self.bounds.margin(*p) > 2.0 && self.free(*p));
                if fits { far } else { at(20.0) }
            }
        }
    }

    /// Whether the map has what a mode needs.
    pub fn suits(&self, mode: Mode) -> bool {
        match mode {
            Mode::Ffa => self.bombs.is_empty() && self.teams() == 0,
            Mode::Team => self.bombs.is_empty(), // Without bases, teams start anywhere.
            Mode::Defuse => !self.bombs.is_empty(),
            // Maps made for another mode are no arenas. Fifty copies are loaded side by side.
            Mode::Duel => {
                let b = self.bounds;
                self.bombs.is_empty() && self.koth.is_none() && self.teams() == 0
                    && b.shape == Shape::Square && b.w <= 240.0 && b.h <= 240.0 && self.dots.len() <= 600
                    && self.duel_spawns().iter().all(|p| b.margin(*p) > 2.0 && self.free(*p))
            }
        }
    }

    fn free(&self, p: P) -> bool {
        let at: std::collections::HashMap<i32, P> = self.dots.iter().map(|d| (d.id, (d.x, d.y))).collect();
        self.lines.iter().all(|l| match (at.get(&l.from), at.get(&l.to)) {
            (Some(a), Some(b)) => dist_to_segment(p, *a, *b) > 1.0,
            _ => true,
        }) && self.zones.iter().all(|z| !in_polygon(p, &z.iter().filter_map(|i| at.get(i).copied()).collect::<Vec<_>>()))
    }

    /// A small picture of the map.
    pub fn svg(&self) -> String {
        let b = self.bounds;
        let scale = PICTURE / b.w.max(b.h);
        let at = |p: P| ((p.0 * scale).round() as i32, (p.1 * scale).round() as i32);
        let (w, h) = at((b.w, b.h));
        let mut s = format!("<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"-3 -3 {} {}\">", w + 6, h + 6);
        let field = "fill=\"#f3f8ff\" stroke=\"#9aa3b2\" stroke-width=\"2\"";
        let _ = match b.shape {
            Shape::Square => write!(s, "<path d=\"M0 0H{w}V{h}H0Z\" {field}/>"),
            Shape::Hexagon => write!(s, "<path d=\"M0 {m}L{q} 0H{r}L{w} {m}L{r} {h}H{q}Z\" {field}/>", m = h / 2, q = w / 4, r = w - w / 4),
            Shape::Circle => write!(s, "<ellipse cx=\"{x}\" cy=\"{y}\" rx=\"{x}\" ry=\"{y}\" {field}/>", x = w / 2, y = h / 2),
        };
        let dots: std::collections::HashMap<i32, (i32, (i32, i32))> = self.dots.iter()
            .map(|d| (d.id, (if (2..=13).contains(&d.owner) { d.owner } else { 1 }, at((d.x, d.y))))).collect();
        for owner in 1..=13 {
            let color = COLORS[owner as usize - 1];
            let mut areas = String::new();
            for z in &self.zones {
                let p: Vec<_> = z.iter().filter_map(|i| dots.get(i)).collect();
                if p.len() > 2 && p[0].0 == owner {
                    for (i, (_, (x, y))) in p.iter().enumerate() {
                        let _ = write!(areas, "{}{x} {y}", if i == 0 { 'M' } else { 'L' });
                    }
                    areas.push('Z');
                }
            }
            let mut walls: Vec<_> = self.lines.iter().filter_map(|l| {
                let (a, b) = (dots.get(&l.from)?, dots.get(&l.to)?);
                (a.0 == owner).then_some((a.1.min(b.1), a.1.max(b.1)))
            }).chain(self.dots.iter().filter_map(|d| { // Single towers.
                let d = dots[&d.id];
                (d.0 == owner).then_some((d.1, d.1))
            })).collect();
            walls.sort_unstable();
            walls.dedup();
            let mut path = String::new();
            for ((x0, y0), (x1, y1)) in walls {
                let _ = write!(path, "M{x0} {y0}L{x1} {y1}");
            }
            if !areas.is_empty() {
                let _ = write!(s, "<path d=\"{areas}\" fill=\"{color}\" fill-opacity=\".45\"/>");
            }
            if !path.is_empty() {
                let _ = write!(s, "<path d=\"{path}\" stroke=\"{color}\" stroke-width=\"2\" stroke-linecap=\"round\"/>");
            }
        }
        if let Some(k) = self.koth {
            let ((x0, y0), (x1, y1)) = (at((k.x0, k.y0)), at((k.x1, k.y1)));
            let _ = write!(s, "<path d=\"M{x0} {y0}H{x1}V{y1}H{x0}Z\" fill=\"#e0a000\" fill-opacity=\".35\" stroke=\"#c98a00\" stroke-width=\"3\"/>");
        }
        // A single start area is a leftover: they only count in pairs.
        for spawn in self.spawns.iter().filter(|_| self.spawns.len() > 1) {
            let (x, y) = at(spawn.center);
            let color = COLORS.get((spawn.team - 1).max(0) as usize).unwrap_or(&COLORS[0]);
            let r = (4.5 * scale).round().max(6.0) as i32;
            let _ = write!(s, "<rect x=\"{}\" y=\"{}\" width=\"{}\" height=\"{}\" fill=\"{color}\"/>", x - r, y - r, 2 * r, 2 * r);
        }
        for (i, b) in self.bombs.iter().enumerate() {
            let (x, y) = at(b.p);
            let _ = write!(s, "<circle cx=\"{x}\" cy=\"{y}\" r=\"15\" fill=\"#e07000\"/><text x=\"{x}\" y=\"{}\" text-anchor=\"middle\" font-family=\"sans-serif\" font-size=\"20\" font-weight=\"700\" fill=\"#fff\">{}</text>", y + 7, if i == 0 { 'A' } else { 'B' });
        }
        s + "</svg>"
    }
}
