//! Map files and their SQLite store.
//!
//! Format, one item per line: `MAP_WIDTH w`, `MAP_HEIGHT h`, `MAP_SHAPE 0|1|2`,
//! `KOTH x1 y1 x2 y2`, `SPAWN team x y`, `BOMB id x y radius`,
//! `d id x y [owner]`, `l from to [owner]`, `z dot dot dot...`.

use crate::geom::{signed_area, Bounds, Rect, Shape, P};
use crate::settings::{modernize, Common, Values};
use rusqlite::{params, Connection, OptionalExtension};
use serde::Serialize;

#[derive(Clone, Debug)]
pub struct MapDot {
    pub id: i32,
    pub x: f64,
    pub y: f64,
    pub owner: i32,
}
#[derive(Clone, Debug)]
pub struct MapLine {
    pub from: i32,
    pub to: i32,
    pub owner: i32,
}
#[derive(Clone, Copy, Debug)]
pub struct BombSpot {
    pub p: P,
    pub radius: f64,
}

/// Where a team starts: a 9x9 area with 16 places in a 4x4 grid.
#[derive(Clone, Copy, Debug, PartialEq)]
pub struct Spawn {
    pub team: i32,
    pub center: P,
    /// Which side the first places are on, as numbered by the map editor.
    pub direction: i32,
}
impl Spawn {
    /// The place with this number, exactly as the map editor draws it.
    pub fn place(&self, n: usize) -> P {
        let (row, column) = ((n % 4) as f64 * 3.0, (n / 4 % 4) as f64 * 3.0);
        let (x, y) = match self.direction {
            1 => (9.0 - column, row),
            2 => (row, column),
            3 => (row, 9.0 - column),
            _ => (column, row),
        };
        (self.center.0 - 4.5 + x, self.center.1 - 4.5 + y)
    }
}

#[derive(Clone, Debug)]
pub struct Map {
    pub name: String,
    pub bounds: Bounds,
    pub koth: Option<Rect>,
    pub dots: Vec<MapDot>,
    pub lines: Vec<MapLine>,
    pub zones: Vec<Vec<i32>>,
    pub spawns: Vec<Spawn>,
    pub bombs: Vec<BombSpot>,
}

impl Map {
    /// The map as a mode with this many teams sees it. Bases of teams that do not
    /// play are left out; colors that no team can have are decoration.
    pub fn for_teams(&self, teams: usize) -> Map {
        let mut m = self.clone();
        for d in m.dots.iter_mut().filter(|d| !(1..=13).contains(&d.owner)) {
            d.owner = 1;
        }
        m.dots.retain(|d| d.owner <= teams as i32 + 1);
        let kept: std::collections::HashSet<i32> = m.dots.iter().map(|d| d.id).collect();
        for l in m.lines.iter_mut().filter(|l| !(1..=13).contains(&l.owner)) {
            l.owner = 1;
        }
        m.lines.retain(|l| kept.contains(&l.from) && kept.contains(&l.to));
        m.zones.retain(|z| z.iter().all(|d| kept.contains(d)));
        m
    }

    /// The field without walls that FFA and Team use when no map is chosen.
    /// Only a square one can have a height of its own; 0 makes it as high as it is wide.
    pub fn open_field(width: f64, height: f64, shape: u8) -> Self {
        let shape = Shape::from_id(shape as i32);
        let height = match shape {
            Shape::Square if height > 0.0 => height,
            // A regular one, as in the map editor. The client counts on it for the share of the map.
            Shape::Hexagon => width * 3f64.sqrt() / 2.0,
            _ => width,
        };
        let mut m = Map::empty("Open field", width, height);
        m.bounds.shape = shape;
        m
    }

    pub fn empty(name: &str, w: f64, h: f64) -> Self {
        Map {
            // The client puts map names into its page as they are.
            name: name.replace(['<', '>', '&', '"'], ""),
            bounds: Bounds { w, h, shape: Shape::Square },
            koth: None,
            dots: vec![],
            lines: vec![],
            zones: vec![],
            spawns: vec![],
            bombs: vec![],
        }
    }

    pub fn parse(name: &str, text: &str) -> Result<Self, String> {
        let mut m = Map::empty(name, 800.0, 800.0);
        for (n, line) in text.lines().enumerate() {
            let t: Vec<&str> = line.split_whitespace().collect();
            let Some(&kind) = t.first() else { continue };
            let bad = || format!("line {}: cannot read `{}`", n + 1, line.trim());
            let num = |i: usize| {
                t.get(i).and_then(|s| s.parse::<f64>().ok()).filter(|v| v.is_finite()).ok_or_else(bad)
            };
            let int = |i: usize| t.get(i).and_then(|s| s.parse::<i32>().ok()).ok_or_else(bad);
            match kind {
                "MAP_WIDTH" => m.bounds.w = num(1)?,
                "MAP_HEIGHT" => m.bounds.h = num(1)?,
                "MAP_SHAPE" => m.bounds.shape = Shape::from_id(int(1)?),
                "KOTH" => m.koth = Some(Rect { x0: num(1)?, y0: num(2)?, x1: num(3)?, y1: num(4)? }),
                // Written by the map editor: `t` is a bomb spot, `s` the corner of
                // a 9x9 spawn area (1 blue, 2 red).
                "t" => m.bombs.push(BombSpot { p: (num(2)?, num(3)?), radius: 6.0 }),
                "s" => m.spawns.push(Spawn { team: int(1)? + 1, center: (num(2)? + 4.5, num(3)? + 4.5), direction: int(4).unwrap_or(0) }),
                "SPAWN" => m.spawns.push(Spawn { team: int(1)?, center: (num(2)?, num(3)?), direction: 0 }),
                "BOMB" => m.bombs.push(BombSpot { p: (num(2)?, num(3)?), radius: num(4).unwrap_or(6.0) }),
                "d" if t.get(2..4).is_some_and(|p| p.contains(&"NaN")) => {} // Left by a bug of old editors.
                "d" => m.dots.push(MapDot { id: int(1)?, x: num(2)?, y: num(3)?, owner: int(4).unwrap_or(1) }),
                "l" => m.lines.push(MapLine { from: int(1)?, to: int(2)?, owner: int(3).unwrap_or(0) }),
                "z" => m.zones.push(t[1..].iter().filter_map(|s| s.parse().ok()).collect()),
                _ => {}
            }
        }
        if !(20.0..=5000.0).contains(&m.bounds.w) || !(20.0..=5000.0).contains(&m.bounds.h) {
            return Err("map size must be between 20 and 5000".into());
        }
        // Some authors filled the whole field with grey, which would leave no place to play.
        let at: std::collections::HashMap<i32, P> = m.dots.iter().map(|d| (d.id, (d.x, d.y))).collect();
        let field = m.bounds.w * m.bounds.h;
        m.zones.retain(|z| signed_area(&z.iter().filter_map(|d| at.get(d).copied()).collect::<Vec<_>>()).abs() < 0.98 * field);
        m.bombs.truncate(2); // The client only knows spots A and B.
        // Walls without an owner belong to whoever owns the tower they start at.
        let owners: std::collections::HashMap<i32, i32> = m.dots.iter().map(|d| (d.id, d.owner)).collect();
        for l in m.lines.iter_mut().filter(|l| l.owner == 0) {
            l.owner = owners.get(&l.from).copied().unwrap_or(1);
        }
        Ok(m)
    }
}

#[derive(Serialize)]
pub struct MapRow {
    pub id: i64,
    pub name: String,
    pub data: String,
    #[serde(rename = "createdAt")]
    pub created_at: String,
}

pub struct Store(Connection);

/// Reads a stored tournament or preset, also from older versions.
fn event<T: serde::de::DeserializeOwned>(data: &str) -> Option<T> {
    let mut v: serde_json::Value = serde_json::from_str(data).ok()?;
    let settings = v.get_mut("settings").and_then(|s| s.as_object_mut());
    let hill = settings.is_some_and(|s| {
        modernize(s);
        Common::split(s);
        s.get("KOTH_MODE").is_some_and(|k| k == true)
    });
    // King of the hill used to decide the winner without being asked.
    if hill && v.get("win").is_none() {
        v["win"] = serde_json::json!("hill");
    }
    serde_json::from_value(v).ok()
}

impl Store {
    pub fn open(path: &str) -> rusqlite::Result<Self> {
        let c = Connection::open(path)?;
        c.execute_batch(include_str!("schema.sql"))?;
        Ok(Store(c))
    }
    fn row(r: &rusqlite::Row) -> rusqlite::Result<MapRow> {
        Ok(MapRow { id: r.get(0)?, name: r.get(1)?, data: r.get(2)?, created_at: r.get(3)? })
    }
    pub fn all(&self) -> rusqlite::Result<Vec<MapRow>> {
        let mut q = self.0.prepare("SELECT id, name, data, createdAt FROM maps ORDER BY createdAt, id")?;
        let rows = q.query_map([], Self::row)?.collect();
        rows
    }
    pub fn get(&self, id: i64) -> rusqlite::Result<Option<MapRow>> {
        self.0
            .query_row("SELECT id, name, data, createdAt FROM maps WHERE id = ?1", [id], Self::row)
            .optional()
    }
    pub fn add(&self, name: &str, data: &str) -> rusqlite::Result<i64> {
        self.0.execute("INSERT INTO maps (name, data) VALUES (?1, ?2)", params![name, data])?;
        Ok(self.0.last_insert_rowid())
    }
    pub fn update(&self, id: i64, name: &str, data: &str) -> rusqlite::Result<bool> {
        Ok(self.0.execute("UPDATE maps SET name = ?1, data = ?2 WHERE id = ?3", params![name, data, id])? > 0)
    }
    pub fn tournaments(&self) -> Vec<crate::hub::Tournament> {
        let read = || -> rusqlite::Result<Vec<String>> {
            let mut q = self.0.prepare("SELECT data FROM tournaments ORDER BY code")?;
            let rows = q.query_map([], |r| r.get(0))?.collect();
            rows
        };
        read().unwrap_or_default().iter().filter_map(|d| event(d)).collect()
    }
    pub fn save_tournaments(&mut self, all: &[crate::hub::Tournament]) -> rusqlite::Result<()> {
        let tx = self.0.transaction()?;
        tx.execute("DELETE FROM tournaments", [])?;
        for t in all {
            let data = serde_json::to_string(t).unwrap_or_default();
            tx.execute("INSERT INTO tournaments (code, data) VALUES (?1, ?2)", params![t.code, data])?;
        }
        tx.commit()
    }
    /// Changed settings per mode.
    pub fn settings(&self) -> Vec<(i32, Values)> {
        let read = || -> rusqlite::Result<Vec<(i32, String)>> {
            let mut q = self.0.prepare("SELECT mode, data FROM settings")?;
            let rows = q.query_map([], |r| Ok((r.get(0)?, r.get(1)?)))?.collect();
            rows
        };
        read().unwrap_or_default().into_iter().filter_map(|(m, d)| {
            let mut v = serde_json::from_str(&d).ok()?;
            modernize(&mut v);
            Some((m, v))
        }).collect()
    }
    pub fn save_settings(&self, mode: i32, v: &Values) -> rusqlite::Result<()> {
        let data = serde_json::to_string(v).unwrap_or_default();
        self.0.execute("INSERT OR REPLACE INTO settings (mode, data) VALUES (?1, ?2)", params![mode, data])?;
        Ok(())
    }
    pub fn presets(&self) -> rusqlite::Result<Vec<crate::hub::Preset>> {
        let mut q = self.0.prepare("SELECT data FROM presets ORDER BY name COLLATE NOCASE")?;
        let rows: Vec<String> = q.query_map([], |r| r.get(0))?.collect::<Result<_, _>>()?;
        Ok(rows.iter().filter_map(|d| event(d)).collect())
    }
    pub fn save_preset(&self, p: &crate::hub::Preset) -> rusqlite::Result<()> {
        let data = serde_json::to_string(p).unwrap_or_default();
        self.0.execute("INSERT OR REPLACE INTO presets (name, data) VALUES (?1, ?2)", params![p.name, data])?;
        Ok(())
    }
    pub fn delete_preset(&self, name: &str) -> rusqlite::Result<bool> {
        Ok(self.0.execute("DELETE FROM presets WHERE name = ?1", [name])? > 0)
    }
    pub fn delete(&self, id: i64) -> rusqlite::Result<bool> {
        Ok(self.0.execute("DELETE FROM maps WHERE id = ?1", [id])? > 0)
    }
}
