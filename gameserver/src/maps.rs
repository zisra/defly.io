//! Map files and their SQLite store.
//!
//! Format, one item per line: `MAP_WIDTH w`, `MAP_HEIGHT h`, `MAP_SHAPE 0|1|2`,
//! `KOTH x1 y1 x2 y2`, `SPAWN team x y`, `BOMB id x y radius`,
//! `d id x y [owner]`, `l from to [owner]`, `z dot dot dot...`.

use crate::geom::{Bounds, Rect, Shape, P};
use crate::settings::Values;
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

#[derive(Clone, Debug)]
pub struct Map {
    pub name: String,
    pub bounds: Bounds,
    pub koth: Option<Rect>,
    pub dots: Vec<MapDot>,
    pub lines: Vec<MapLine>,
    pub zones: Vec<Vec<i32>>,
    pub spawns: Vec<(i32, P)>,
    pub bombs: Vec<BombSpot>,
}

impl Map {
    /// The name without its `[mode]` tag.
    pub fn title(&self) -> &str {
        let s = self.name.as_str();
        s.strip_prefix('[').and_then(|s| s.split_once(']')).map_or(s, |x| x.1).trim()
    }

    /// The field without walls that FFA and Team use when no map is assigned.
    pub fn open_field(size: f64, shape: u8) -> Self {
        let mut m = Map::empty("Open field", size, size);
        m.bounds.shape = Shape::from_id(shape as i32);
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
                "s" => m.spawns.push((int(1)? + 1, (num(2)? + 4.5, num(3)? + 4.5))),
                "SPAWN" => m.spawns.push((int(1)?, (num(2)?, num(3)?))),
                "BOMB" => m.bombs.push(BombSpot { p: (num(2)?, num(3)?), radius: num(4).unwrap_or(6.0) }),
                "d" => m.dots.push(MapDot { id: int(1)?, x: num(2)?, y: num(3)?, owner: int(4).unwrap_or(1) }),
                "l" => m.lines.push(MapLine { from: int(1)?, to: int(2)?, owner: int(3).unwrap_or(0) }),
                "z" => m.zones.push(t[1..].iter().filter_map(|s| s.parse().ok()).collect()),
                _ => {}
            }
        }
        if !(20.0..=5000.0).contains(&m.bounds.w) || !(20.0..=5000.0).contains(&m.bounds.h) {
            return Err("map size must be between 20 and 5000".into());
        }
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
        read().unwrap_or_default().iter().filter_map(|d| serde_json::from_str(d).ok()).collect()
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
        read().unwrap_or_default().into_iter().filter_map(|(m, d)| Some((m, serde_json::from_str(&d).ok()?))).collect()
    }
    pub fn save_settings(&self, mode: i32, v: &Values) -> rusqlite::Result<()> {
        let data = serde_json::to_string(v).unwrap_or_default();
        self.0.execute("INSERT OR REPLACE INTO settings (mode, data) VALUES (?1, ?2)", params![mode, data])?;
        Ok(())
    }
    pub fn delete(&self, id: i64) -> rusqlite::Result<bool> {
        Ok(self.0.execute("DELETE FROM maps WHERE id = ?1", [id])? > 0)
    }
}
