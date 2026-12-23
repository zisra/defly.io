//! What every player did in a tournament, over all lives, reconnects and resets
//! of the map, and who won.

use crate::consts::*;
use crate::room::World;
use serde::{Deserialize, Serialize};

/// What decides a tournament.
#[derive(Clone, Copy, Debug, Default, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "lowercase")]
pub enum Win {
    /// Most kills minus deaths.
    #[default]
    Difference,
    Kills,
    /// Holding the hill of the map the longest.
    Hill,
    /// Largest share of the map at the end.
    Land,
    Score,
}

/// One player. Somebody who comes back with the same name continues their line.
#[derive(Clone, Debug, Default, Serialize, Deserialize)]
pub struct Record {
    /// 0 while the player is gone.
    #[serde(skip)]
    pub id: i32,
    /// Tick from which the current life still has to be counted.
    #[serde(skip)]
    pub since: Option<i32>,
    pub name: String,
    /// 0 in free-for-all.
    pub team: i32,
    pub dots: i32,
    pub kills: i32,
    pub deaths: i32,
    /// Lives.
    pub plays: i32,
    pub max_level: u8,
    /// Percent of the map.
    pub max_area: f64,
    pub max_score: i32,
    /// Time alive.
    pub ticks: i64,
    /// Seconds the hill was held (king of the hill, free-for-all).
    pub held: i32,
}

#[derive(Clone, Debug, Serialize, Deserialize)]
pub struct Standing {
    pub name: String,
    pub players: Vec<String>,
    pub kills: i32,
    pub deaths: i32,
    pub score: i32,
    /// Seconds the hill was held (king of the hill).
    pub held: i32,
    /// Percent of the map at the moment, or at the end.
    #[serde(default)]
    pub land: f64,
}

impl World {
    fn recording(&self) -> bool {
        self.cfg.tournament && !self.over
    }
    /// The line of somebody who is playing.
    pub fn record(&mut self, id: i32) -> Option<&mut Record> {
        if !self.recording() || id == 0 {
            return None;
        }
        self.log.iter_mut().find(|r| r.id == id)
    }

    /// A player starts a life.
    pub fn record_life(&mut self, id: i32) {
        if !self.recording() {
            return;
        }
        let tick = self.tick;
        let Some(p) = self.players.get(&id).filter(|p| !p.ghost) else { return };
        let team = if self.cfg.mode.teams() { p.team } else { 0 };
        let i = self.log.iter().position(|r| r.id == id)
            .or_else(|| self.log.iter().position(|r| r.id == 0 && r.name == p.name && r.team == team))
            .unwrap_or_else(|| {
                self.log.push(Record { name: p.name.clone(), team, ..Default::default() });
                self.log.len() - 1
            });
        let r = &mut self.log[i];
        r.id = id;
        r.plays += 1;
        r.since = Some(tick);
    }

    /// Brings the line of a player up to date. Has to happen before their
    /// progress is reset, as a new life starts from zero.
    pub fn record_progress(&mut self, id: i32) {
        let (tick, field) = (self.tick, self.map.bounds.area());
        let Some(p) = self.players.get(&id) else { return };
        let (alive, level, area, score) = (p.alive, p.level, p.max_area / field * 100.0, p.max_score);
        let Some(r) = self.record(id) else { return };
        if let Some(since) = r.since {
            r.ticks += (tick - since) as i64;
            r.since = alive.then_some(tick);
        }
        r.max_level = r.max_level.max(level);
        r.max_area = r.max_area.max(area);
        r.max_score = r.max_score.max(score);
    }
    pub fn record_all(&mut self) {
        if self.recording() {
            for id in self.log.iter().map(|r| r.id).filter(|id| *id != 0).collect::<Vec<_>>() {
                self.record_progress(id);
            }
        }
    }
    pub fn record_leaving(&mut self, id: i32) {
        self.record_progress(id);
        if let Some(r) = self.record(id) {
            (r.id, r.since) = (0, None);
        }
    }

    /// Continues the books of a world that broke down. Everybody was disconnected.
    pub fn take_over(&mut self, old: World) {
        self.log = old.log;
        for r in &mut self.log {
            (r.id, r.since) = (0, None);
        }
        self.hold = old.hold;
        self.started = old.started - old.tick;
        self.over = old.over;
        self.finished = old.over.then_some(0);
        self.settled = old.settled;
    }

    /// Players or teams, the winner first.
    pub fn ranking(&self) -> Vec<Standing> {
        // Once it is over, nothing that still happens changes the result.
        if let Some(r) = &self.settled {
            return r.clone();
        }
        let teams = self.cfg.mode.teams();
        let (areas, field) = (self.areas(), self.map.bounds.area());
        let land = |owner: i32| areas.get(&owner).map_or(0.0, |a| a / field * 100.0);
        let mut out: Vec<(i32, Standing)> = Vec::new();
        for r in &self.log {
            let i = out.iter().position(|s| teams && s.0 == r.team).unwrap_or_else(|| {
                let (name, held, land) = if teams {
                    let name = self.cfg.s.names().get((r.team - 2).max(0) as usize).cloned();
                    (name.unwrap_or(format!("Team {}", r.team - 1)), self.hold.get(&r.team).copied().unwrap_or(0), land(r.team))
                } else {
                    (r.name.clone(), r.held, if r.id == 0 { 0.0 } else { land(r.id) })
                };
                out.push((r.team, Standing { name, players: vec![], kills: 0, deaths: 0, score: 0, held, land }));
                out.len() - 1
            });
            let s = &mut out[i].1;
            s.players.push(r.name.clone());
            s.kills += r.kills;
            s.deaths += r.deaths;
            s.score += r.max_score;
        }
        let mut out: Vec<Standing> = out.into_iter().map(|s| s.1).collect();
        // Ties go to whoever did better in kills minus deaths, kills and score.
        out.sort_by(|a, b| {
            let rest = |s: &Standing| (s.kills - s.deaths, s.kills, s.score);
            self.points(b).total_cmp(&self.points(a)).then(rest(b).cmp(&rest(a)))
        });
        out
    }
    /// What counts for the win.
    fn points(&self, s: &Standing) -> f64 {
        match self.cfg.win {
            Win::Difference => (s.kills - s.deaths) as f64,
            Win::Kills => s.kills as f64,
            Win::Hill => s.held as f64,
            Win::Land => s.land,
            Win::Score => s.score as f64,
        }
    }
    /// Nobody wins a hill or land that nobody held.
    pub fn winner(&self) -> Option<String> {
        let needs_some = matches!(self.cfg.win, Win::Hill | Win::Land);
        self.ranking().into_iter().next().filter(|s| !needs_some || self.points(s) > 0.0).map(|s| s.name)
    }
}

/// The table to download, longest playtime first.
pub fn csv(all: &[Record]) -> String {
    let mut all: Vec<&Record> = all.iter().collect();
    all.sort_by_key(|r| std::cmp::Reverse(r.ticks));
    let mut out = String::from("nickname,dot_destroyed,kills,max_level,plays,max_area_pct,max_score,playtime,kills_plays_ratio,kills_minus_plays\n");
    for r in all {
        // Spreadsheets run text that starts like a formula.
        let mut name = if r.name.starts_with(['=', '+', '-', '@']) { format!("'{}", r.name) } else { r.name.clone() };
        if name.contains([',', '"']) {
            name = format!("\"{}\"", name.replace('"', "\"\""));
        }
        let s = r.ticks / TICK_RATE as i64;
        out += &format!("{name},{},{},{},{},{:?},{}.0,{:02}:{:02}:{:02},{:.4},{}\n",
            r.dots, r.kills, r.max_level, r.plays, (r.max_area * 100.0).round() / 100.0, r.max_score,
            s / 3600, s / 60 % 60, s % 60, r.kills as f64 / r.plays.max(1) as f64, r.kills - r.plays);
    }
    out
}
