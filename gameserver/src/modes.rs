//! Rules that only apply to one game mode: team choice, defuse rounds, duels.

use crate::consts::*;
use crate::geom::*;
use crate::maps::{MapDot, MapLine, Spawn};
use crate::proto::*;
use crate::room::*;
use crate::territory::Territory;
use bytes::Bytes;
use rustc_hash::FxHashMap;

pub const BLUE: i32 = 2;
pub const RED: i32 = 3;

// Defuse timing and prices. Live values except where noted.
const VOTE_SECONDS: i32 = 10; // assumed: a longer break while people vote for a map
const VEHICLE_COST: [i32; 6] = [0, 2000, 1000, 2000, 3000, 4000];
/// The skin of each vehicle, as pictured in the client's shop.
pub const VEHICLE_SKIN: [i32; 6] = [3, 5, 7, 1, 12, 8];
/// Speed, bullet speed, range, reload, build range, tower shield, tower health.
/// As the live game sends them.
const VEHICLE_SKILLS: [[i8; 7]; 6] = [
    [12, 0, 2, -18, 0, 0, 0],
    [8, 0, -4, -24, 0, 0, 0],
    [8, 2, 0, -12, 0, 0, 0],
    [6, 4, 4, -18, 0, 0, 0],
    [0, 0, -2, -56, 0, 0, 0],
    [2, 16, 8, -48, 0, 0, 0],
];
/// Ticks between two shots, measured in the live game. They do not follow from the
/// reload skills above. They count for the original RELOAD_TIME of 45 ticks.
const VEHICLE_RELOAD: [i32; 6] = [45, 60, 30, 45, 12, 120];
/// Bullets deviate at random by up to this many degrees, measured in the live game.
/// The shop's accuracy bars show the same: 100% is 0 and 0% is 30 degrees.
const VEHICLE_SPREAD: [f64; 6] = [0.0, 30.0, 10.0, 5.0, 15.0, 1.0];
/// The shotgun fires five bullets at once, each in its own direction.
const SHOTGUN: usize = 1;
/// Items 100..104: helicopter shield, EMP, tower health, tower shield, build range.
const GEAR_COST: [i32; 5] = [3000, 1000, 2000, 2000, 3000];
const GEAR_MAX: [u8; 5] = [1, 2, 1, 2, 2];

#[derive(Clone, Copy, PartialEq, Eq, Debug, Default)]
#[repr(u8)]
pub enum Phase {
    /// Nobody has joined yet.
    #[default]
    Waiting = 0,
    Buy = 1,
    Running = 2,
    Ended = 3,
    Planted = 4,
}

#[derive(Default)]
pub struct Round {
    pub phase: Phase,
    pub until: i32,
    pub number: i32,
    /// Someone is planting or defusing: (player, spot, tick when done).
    action: Option<(i32, usize, i32)>,
    spot: usize,
    /// Who planted the bomb.
    planter: i32,
    /// Only one team has players, who practise until somebody joins the other.
    solo: bool,
}

#[derive(Clone, Copy, Default)]
pub struct Gear {
    pub vehicle: u8,
    pub shield: u8,
    pub items: [u8; 5],
    pub money: i32,
    spent: i32,
    earned: i32,
}

impl Gear {
    fn value(&self) -> i32 {
        VEHICLE_COST[self.vehicle as usize] + (0..5).map(|i| GEAR_COST[i] * self.items[i] as i32).sum::<i32>()
    }
    fn skills(&self) -> [i8; 7] {
        let mut s = VEHICLE_SKILLS[self.vehicle as usize];
        s[HEALTH] += 2 * self.items[2] as i8;
        s[SHIELD] += 4 * self.items[3] as i8;
        s[BUILD] += 4 * self.items[4] as i8;
        s
    }
    fn fresh(money: i32) -> Self {
        Gear { money, ..Default::default() }
    }
}

#[derive(Default)]
pub struct Duel {
    /// Arena number → (player, player, start tick).
    pub matches: FxHashMap<usize, (i32, i32, i32)>,
}
const ARENA_COLS: usize = 10;
const ARENA_ROWS: usize = 5;
/// The client keeps both players frozen for its first 300 ticks (live).
const DUEL_COUNTDOWN: i32 = 300;

impl World {
    pub fn tick_mode(&mut self) {
        match self.cfg.mode {
            Mode::Defuse => self.tick_defuse(),
            Mode::Duel => self.tick_duels(),
            _ => {}
        }
    }

    pub fn frozen(&self, p: &Player) -> bool {
        match self.cfg.mode {
            _ if self.parked => true,
            Mode::Defuse => self.round.phase == Phase::Buy,
            Mode::Duel => p.arena.and_then(|a| self.duel.matches.get(&a)).is_none_or(|m| self.tick - m.2 < DUEL_COUNTDOWN),
            _ => false,
        }
    }

    // ---- team choice ----

    pub fn members(&self, team: i32) -> Vec<i32> {
        let mut v: Vec<i32> =
            self.players.values().filter(|p| p.joined && !p.ghost && p.team == team).map(|p| p.id).collect();
        v.sort_unstable();
        v
    }

    fn team_open(&self, team: i32, areas: &FxHashMap<i32, f64>) -> bool {
        let size = |t: i32| self.members(t).len();
        let s = &self.cfg.s;
        let sizes: Vec<usize> = (2..2 + s.team_count as i32).map(size).collect();
        let (least, all) = (sizes.iter().min().copied().unwrap_or(0), sizes.iter().sum::<usize>());
        // The first player of a team is always welcome, or nobody could start.
        let share = s.max_team_player_percentage.get((team - 2) as usize).copied().filter(|p| *p > 0.0);
        let fair = size(team) == 0 || share.is_none_or(|p| (size(team) + 1) as f64 / (all + 1) as f64 * 100.0 <= p);
        let percent = areas.get(&team).copied().unwrap_or(0.0) / self.map.bounds.area() * 100.0;
        size(team) < s.players_per_team
            && size(team) < least + s.max_team_player_difference
            && fair
            && (percent <= TEAM_JOIN_MAX_PERCENT || s.tournament_mode)
            && (self.dominant == 0 || self.dominant == team)
    }

    pub fn send_teams(&mut self, id: i32) {
        if !self.players[&id].joined {
            self.send_metas(id); // Without them the client lists "Unknown" players.
        }
        let areas = self.areas();
        let mut w = W::op(35).u8(self.cfg.s.players_per_team as u8).u8(self.cfg.s.team_count as u8);
        for t in 2..2 + self.cfg.s.team_count as i32 {
            let m = self.members(t);
            w = w.i32(t)
                .f32(areas.get(&t).copied().unwrap_or(0.0) / self.map.bounds.area() * 100.0)
                .u8(self.team_open(t, &areas) as u8)
                .u8(m.len() as u8);
            for i in m {
                w = w.i32(i);
            }
        }
        self.send(id, w.done());
    }

    pub fn choose_team(&mut self, id: i32, team: i32) {
        if self.players[&id].joined {
            return;
        }
        if !(2..2 + self.cfg.s.team_count as i32).contains(&team) || !self.team_open(team, &self.areas()) {
            return self.send_teams(id);
        }
        let p = self.players.get_mut(&id).unwrap();
        p.joined = true;
        p.team = team;
        p.gear = Gear::fresh(self.cfg.s.defuse_start_money);
        let name = p.name.clone();
        self.reset_progress(id, 0.0);
        self.announce(id);
        self.enter(id);
        if !self.players[&id].joined {
            return; // No room; the client asks again.
        }
        if self.cfg.mode == Mode::Defuse {
            self.apply_gear(id);
            self.show_vehicle(id);
            self.show_round(id);
            let planted = self.round.phase == Phase::Planted && self.cfg.s.defuse_late_spectate;
            if planted || self.round.phase == Phase::Ended {
                self.players.get_mut(&id).unwrap().alive = false;
                self.spectate(id, 0, None);
            }
        }
        if self.cfg.s.disable_join_log {
            return;
        }
        self.send_ghosts(W::op(39).str(&format!("{name} joined the game in team #{team}")).done());
        let b = W::op(39).str(&format!("{name} joined your team")).done();
        for p in self.players.values_mut().filter(|p| p.team == team && p.id != id) {
            if let Some(n) = p.net.as_mut() {
                n.send(b.clone());
            }
        }
    }

    // ---- defuse ----

    pub fn defuse_spawn(&mut self, id: i32) -> P {
        let team = self.players[&id].team;
        let b = self.map.bounds;
        let fallback = (b.w * if team == BLUE { 0.2 } else { 0.8 }, b.h / 2.0);
        let spot = self.map.spawns.iter().copied().find(|s| s.team == team)
            .unwrap_or(Spawn { team, center: fallback, direction: if team == BLUE { 1 } else { 0 } });
        let mut near = Vec::new();
        let places = (0..16).map(|n| spot.place(n)).chain([spot.center]);
        for p in places {
            self.t.lines_in(&Rect::around(p, 1.0, 1.0), &mut near);
            if b.margin(p) > 0.8
                && near.iter().all(|l| dist_to_segment(p, self.t.lines[l].pa, self.t.lines[l].pb) > 0.8)
                && !self.t.walled_in(p)
                && !self.players.values().any(|o| o.id != id && o.alive && dist(o.p, p) < 2.0)
            {
                return p;
            }
        }
        spot.center
    }

    fn round_packet(&self) -> Bytes {
        let left = (self.round.until - self.tick).max(0) as f64 / 60.0;
        W::op(44).u8(self.round.phase as u8).f32(left).done()
    }

    fn show_round(&mut self, id: i32) {
        for (i, b) in self.map.bombs.clone().iter().enumerate() {
            self.send(id, W::op(42).i32(i as i32).f32(b.p.0).f32(b.p.1).f32(b.radius).done());
        }
        if !matches!(self.round.phase, Phase::Waiting | Phase::Ended) {
            self.send(id, self.round_packet());
        }
        if self.round.phase == Phase::Planted {
            // Shows where the bomb is: the client marks a spot when an action starts
            // there, and fills it when the action is complete.
            let spot = self.round.spot as u8;
            self.send(id, W::op(45).u8(0).u8(spot).i32(1).done());
            self.send(id, W::op(45).u8(2).u8(spot).i32(0).done());
        }
    }

    fn send_money(&mut self, id: i32) {
        let g = self.players[&id].gear;
        let b = W::op(46).f32(g.money as f64).f32(g.spent as f64).f32(g.earned as f64).u8(g.vehicle).raw(&g.items).done();
        self.send(id, b);
    }

    /// Tells everybody; the client redraws the helicopter.
    fn show_vehicle(&mut self, id: i32) {
        let b = self.meta(&self.players[&id]);
        self.broadcast(b);
    }

    fn apply_gear(&mut self, id: i32) {
        let p = self.players.get_mut(&id).unwrap();
        p.skills = p.gear.skills();
        p.gear.shield = p.gear.items[0];
        self.sync_level(id, true);
        self.send_money(id);
    }

    fn pay(&mut self, id: i32, amount: i32) {
        if let Some(p) = self.players.get_mut(&id) {
            let room = (self.cfg.s.defuse_max_money - p.gear.value() - p.gear.money).max(0);
            let got = amount.min(room);
            p.gear.money += got;
            p.gear.earned += got;
            self.send_money(id);
        }
    }

    pub fn reward_kill(&mut self, id: i32) {
        if self.cfg.mode == Mode::Defuse {
            self.pay(id, self.cfg.s.defuse_kill_money);
        }
    }
    pub fn reward_damage(&mut self, id: i32, hp: u8) {
        if self.cfg.mode == Mode::Defuse {
            self.pay(id, 10 * hp as i32);
        }
    }

    pub fn trade(&mut self, id: i32, item: u8, sell: bool) {
        let open = match self.round.phase {
            // Live, buying still worked 90 s into a round. The client closes the shop by itself.
            Phase::Waiting | Phase::Buy | Phase::Running => true,
            _ => false,
        };
        let p = self.players.get_mut(&id).unwrap();
        if !open || !p.alive {
            return;
        }
        let g = &mut p.gear;
        let cost = if item < 6 {
            let new = if sell { 0 } else { item as usize };
            let cost = VEHICLE_COST[new] - VEHICLE_COST[g.vehicle as usize];
            if (sell && item != g.vehicle) || cost > g.money {
                return;
            }
            g.vehicle = new as u8;
            cost
        } else if (100..105).contains(&item) {
            let i = item as usize - 100;
            if sell {
                if g.items[i] == 0 {
                    return;
                }
                g.items[i] -= 1;
                -GEAR_COST[i]
            } else {
                if g.items[i] >= GEAR_MAX[i] || GEAR_COST[i] > g.money {
                    return;
                }
                g.items[i] += 1;
                GEAR_COST[i]
            }
        } else {
            return;
        };
        g.money -= cost;
        g.spent += cost;
        self.apply_gear(id);
        if item < 6 {
            self.show_vehicle(id);
        }
    }

    /// The directions of the bullets of one shot, relative to the aim.
    pub fn spread(&mut self, id: i32) -> Vec<f64> {
        if self.cfg.mode != Mode::Defuse {
            return vec![0.0];
        }
        let v = self.players[&id].gear.vehicle as usize;
        let bullets = if v == SHOTGUN { 5 } else { 1 };
        (0..bullets).map(|_| ((self.rand() * 2.0 - 1.0) * VEHICLE_SPREAD[v]).to_radians()).collect()
    }

    /// Ticks between two shots of a player.
    pub fn reload_of(&self, p: &Player) -> i32 {
        let base = self.cfg.rules.reload_time;
        if self.cfg.mode == Mode::Defuse {
            return (VEHICLE_RELOAD[p.gear.vehicle as usize] * base / 45).max(1);
        }
        reload_ticks(base, p.skills[RELOAD] as i32)
    }

    /// People can already shoot during the countdown of Defuse and 1v1 (live).
    pub fn may_warm_up(&self) -> bool {
        self.warming_up() || self.cfg.mode == Mode::Duel && !self.parked
    }

    /// Shots during the countdown of Defuse do no harm. Those of 1v1 do not reach the opponent.
    pub fn warming_up(&self) -> bool {
        self.cfg.mode == Mode::Defuse && self.round.phase == Phase::Buy && !self.parked
    }

    pub fn break_gear_shield(&mut self, id: i32) -> bool {
        let g = &mut self.players.get_mut(&id).unwrap().gear;
        if g.shield == 0 {
            return false;
        }
        g.shield = 0;
        g.items[0] = 0;
        self.send_money(id);
        true
    }

    pub fn use_emp(&mut self, id: i32, dir: f64, d: f64) {
        let g = &mut self.players.get_mut(&id).unwrap().gear;
        if g.items[1] > 0 {
            g.items[1] -= 1;
            self.throw(id, true, dir, d);
            self.send_money(id);
        }
    }

    fn alive_in(&self, team: i32) -> usize {
        self.players.values().filter(|p| p.alive && p.team == team).count()
    }

    fn set_phase(&mut self, phase: Phase, seconds: i32) {
        self.round.phase = phase;
        self.round.until = self.tick + seconds * TICK_RATE;
    }

    /// Moves the latest arrivals to the smaller team until the sizes are even.
    fn balance_teams(&mut self) {
        loop {
            let (blue, red) = (self.members(BLUE), self.members(RED));
            let (big, to, spare) = if blue.len() > red.len() { (blue, RED, red.len()) } else { (red, BLUE, blue.len()) };
            let Some(&id) = big.last().filter(|_| big.len() >= spare + 2) else { return };
            self.players.get_mut(&id).unwrap().team = to;
            self.send(id, World::chat_line(0, "You were moved to the other team to keep the teams even"));
        }
    }

    /// Resets the map and brings everybody back, switching sides every few rounds.
    pub fn start_round(&mut self) {
        self.begin(Phase::Buy);
    }

    fn begin(&mut self, phase: Phase) {
        self.round.number += 1;
        self.round.action = None;
        let every = |w: &World, n: i32| w.round.number > 1 && (w.round.number - 1) % n == 0;
        // A practice vote also applies if the other team arrives during the break.
        let map = !self.ballot.is_empty() || (!self.round.solo && every(self, self.cfg.s.defuse_switch_map_every));
        if map {
            self.next_map();
        }
        self.adopt();
        let sides = self.cfg.s.defuse_switch_teams_every;
        let switch = every(self, sides);
        if phase != Phase::Waiting && !self.cfg.s.defuse_disable_team_balancing {
            self.balance_teams();
        }
        self.load_map();
        let mut ids: Vec<i32> = self.players.values().filter(|p| p.joined && !p.ghost).map(|p| p.id).collect();
        ids.sort_unstable();
        for id in &ids {
            let p = self.players.get_mut(id).unwrap();
            if switch {
                p.team = if p.team == BLUE { RED } else { BLUE };
                p.gear = Gear::fresh(self.cfg.s.defuse_start_money);
            }
            p.alive = false;
            p.gear.spent = 0;
            p.gear.earned = 0;
        }
        self.round.solo = phase != Phase::Waiting && (self.members(BLUE).is_empty() || self.members(RED).is_empty());
        self.set_phase(phase, self.cfg.s.defuse_timer_starting);
        for &id in &ids {
            self.enter(id);
            self.apply_gear(id);
            self.show_vehicle(id);
            self.show_round(id);
        }
        let ghosts: Vec<i32> = self.players.values().filter(|p| p.ghost).map(|p| p.id).collect();
        for id in ghosts {
            self.show_world(id);
            self.show_round(id);
        }
        if phase == Phase::Waiting {
            return;
        }
        if self.round.solo {
            self.broadcast(World::chat_line(0, "Practice round: the game starts when both teams have players"));
        } else {
            let left = sides - (self.round.number - 1) % sides;
            self.broadcast(World::chat_line(0, &format!("Teams will switch in {left} round(s)")));
        }
        if map && self.cfg.maps.len() > 1 {
            let text = format!("The map is now: {}", self.map.name);
            self.broadcast(World::chat_line(0, &text));
        }
    }

    /// Reasons: 0 time ran out, 1 everybody killed, 2 bomb exploded, 3 defused.
    /// The round ends with the first team that has nobody left, even if the last two
    /// players crash into each other (live).
    pub fn check_wiped(&mut self, team: i32) {
        let playing = self.round.phase == Phase::Running || (self.round.phase == Phase::Planted && team == BLUE);
        if playing && !self.round.solo && self.alive_in(team) == 0 {
            self.end_round(if team == BLUE { RED } else { BLUE }, 1);
        }
    }

    fn end_round(&mut self, winner: i32, reason: u8) {
        self.stop_action();
        let s = &self.cfg.s;
        let ask = !s.defuse_disable_map_vote && (self.round.solo || self.round.number % s.defuse_switch_map_every == 0);
        let end = s.defuse_timer_ending;
        let vote = ask && self.open_vote();
        let seconds = if vote { end.max(VOTE_SECONDS) } else { end };
        self.set_phase(Phase::Ended, seconds);
        let b = W::op(44).u8(3).f32(seconds as f64).u8(winner as u8).u8(reason).done();
        self.broadcast(b);
        if reason == 2 {
            self.explode();
            self.pay(self.round.planter, self.cfg.s.defuse_explosion_money);
        }
        let loss = self.cfg.s.defuse_loss_money;
        let ids: Vec<(i32, i32)> = self.players.values().filter(|p| p.joined).map(|p| (p.id, p.team)).collect();
        for (id, team) in ids {
            if team == winner {
                self.award(id, ROUND_SCORE, 0.0);
            } else {
                self.pay(id, loss);
            }
        }
    }

    /// The bomb destroys everything but the walls of the map.
    fn explode(&mut self) {
        let mut ids: Vec<i32> = self.t.dots.values().filter(|d| d.owner != MAP_OWNER).map(|d| d.id).collect();
        ids.sort_unstable();
        for id in ids {
            self.t.destroy_dot(id, 0);
        }
    }

    fn stop_action(&mut self) {
        if let Some((_, spot, _)) = self.round.action.take() {
            // A planted bomb stays marked when somebody stops defusing it.
            let planted = self.round.phase == Phase::Planted;
            self.broadcast(W::op(45).u8(if planted { 2 } else { 1 }).u8(spot as u8).i32(0).done());
        }
    }

    /// The player of `team` who stands still inside a usable bomb spot.
    fn holder(&self, team: i32, only: Option<usize>) -> Option<(i32, usize)> {
        let mut ids: Vec<&Player> = self.players.values().filter(|p| {
            p.alive && p.team == team && !p.input.moving
        }).collect();
        // Whoever started keeps going.
        ids.sort_by_key(|p| (self.round.action.is_none_or(|a| a.0 != p.id), p.id));
        ids.iter().find_map(|p| {
            self.map.bombs.iter().enumerate()
                .find(|(i, b)| only.is_none_or(|o| o == *i) && dist(b.p, p.p) <= b.radius)
                .map(|(i, _)| (p.id, i))
        })
    }

    /// Runs planting or defusing; returns the player who just finished.
    fn progress(&mut self, team: i32, only: Option<usize>, seconds: i32) -> Option<(i32, usize)> {
        let holder = self.holder(team, only);
        if self.round.action.map(|a| (a.0, a.1)) != holder {
            self.stop_action();
            if let Some((id, spot)) = holder {
                self.round.action = Some((id, spot, self.tick + seconds * TICK_RATE));
                self.broadcast(W::op(45).u8(0).u8(spot as u8).i32(seconds * 1000).done());
            }
        }
        let (id, spot, at) = self.round.action?;
        if self.tick < at {
            return None;
        }
        self.round.action = None;
        // 2 marks the planted bomb, 1 clears a defused one.
        let status = if team == RED { 2 } else { 1 };
        self.broadcast(W::op(45).u8(status).u8(spot as u8).i32(0).done());
        Some((id, spot))
    }

    fn tick_defuse(&mut self) {
        let over = self.tick >= self.round.until;
        let solo = self.round.solo;
        let members = [self.members(BLUE).len(), self.members(RED).len()];
        if solo && members.iter().all(|m| *m > 0) {
            // The practice is over; everybody starts the real game with the same money.
            self.stop_action();
            for p in self.players.values_mut() {
                p.gear = Gear::fresh(self.cfg.s.defuse_start_money);
            }
            self.round.number = 0;
            return self.start_round();
        }
        match self.round.phase {
            Phase::Waiting => {
                if members != [0, 0] {
                    self.round.number = 0;
                    self.start_round();
                }
            }
            Phase::Buy => {
                if over {
                    self.set_phase(Phase::Running, self.cfg.s.defuse_timer_playing);
                    self.broadcast(self.round_packet());
                }
            }
            Phase::Running => {
                if self.alive_in(RED) == 0 && !(solo && members[1] == 0) {
                    self.end_round(BLUE, 1);
                } else if self.alive_in(BLUE) == 0 && !(solo && members[0] == 0) {
                    self.end_round(RED, 1);
                } else if let Some((id, spot)) = self.progress(RED, None, self.cfg.s.defuse_plant_time) {
                    self.round.spot = spot;
                    self.round.planter = id;
                    self.pay(id, self.cfg.s.defuse_plant_money);
                    self.set_phase(Phase::Planted, self.cfg.s.defuse_timer_captured);
                    self.broadcast(self.round_packet());
                } else if over {
                    self.end_round(BLUE, 0);
                }
            }
            Phase::Planted => {
                if self.alive_in(BLUE) == 0 && !solo {
                    self.end_round(RED, 1);
                } else if let Some((id, _)) = self.progress(BLUE, Some(self.round.spot), self.cfg.s.defuse_defuse_time) {
                    self.pay(id, self.cfg.s.defuse_defused_money);
                    self.end_round(BLUE, 3);
                } else if over {
                    self.end_round(RED, 2);
                }
            }
            Phase::Ended => {
                if over {
                    if members == [0, 0] {
                        self.begin(Phase::Waiting);
                    } else {
                        self.start_round();
                    }
                }
            }
        }
    }

    /// A dead player loses the vehicle and everything bought.
    pub fn lose_gear(&mut self, id: i32) {
        let g = &mut self.players.get_mut(&id).unwrap().gear;
        *g = Gear { money: g.money, spent: g.spent, earned: g.earned, ..Default::default() };
    }

    // ---- duels ----

    /// 50 copies of the arena map side by side, as on the live server.
    pub fn load_arenas(&mut self) {
        let (w, h) = (self.map.bounds.w, self.map.bounds.h);
        self.t = Territory::new(Bounds { w: w * ARENA_COLS as f64, h: h * ARENA_ROWS as f64, shape: Shape::Square });
        let mut map = self.map.for_teams(0);
        // Closes arenas whose map has no walls along its border.
        let corners = [(0.0, 0.0), (w, 0.0), (w, h), (0.0, h)];
        if !corners.iter().all(|c| map.dots.iter().any(|d| dist((d.x, d.y), *c) < 0.5)) {
            let first = map.dots.iter().map(|d| d.id).max().unwrap_or(0) + 1;
            for (i, c) in (0..).zip(corners) {
                map.dots.push(MapDot { id: first + i, x: c.0, y: c.1, owner: MAP_OWNER });
                map.lines.push(MapLine { from: first + i, to: first + (i + 1) % 4, owner: MAP_OWNER });
            }
        }
        for i in 0..ARENA_COLS * ARENA_ROWS {
            self.t.load(&map, ((i % ARENA_COLS) as f64 * w, (i / ARENA_COLS) as f64 * h));
        }
    }

    fn arena_center(&self, i: usize) -> P {
        let b = self.map.bounds;
        ((i % ARENA_COLS) as f64 * b.w + b.w / 2.0, (i / ARENA_COLS) as f64 * b.h + b.h / 2.0)
    }

    pub fn duel_spawn(&self, id: i32) -> Option<P> {
        let a = self.players[&id].arena?;
        let p = self.map.duel_spawns()[(self.duel.matches.get(&a)?.0 != id) as usize];
        let (c, mid) = (self.arena_center(a), self.map.bounds.center());
        Some((c.0 - mid.0 + p.0, c.1 - mid.1 + p.1))
    }

    fn lobby_entry(&self, ids: &[i32]) -> Bytes {
        let mut w = W::op(60).i32(ids.len() as i32);
        for i in ids {
            let p = &self.players[i];
            w = w.i32(*i).i32(p.kills).i32(p.deaths).u8(p.arena.is_some() as u8);
        }
        w.done()
    }

    pub fn enter_lobby(&mut self, id: i32) {
        let c = self.arena_center(0);
        let p = self.players.get_mut(&id).unwrap();
        p.joined = true;
        p.p = c;
        if let Some(n) = p.net.as_mut() {
            n.base = self.tick - 1000;
        }
        self.send_init(id);
        let mut ids: Vec<i32> = self.players.values().filter(|p| p.joined && p.id != id).map(|p| p.id).collect();
        for i in &ids {
            self.send(id, self.meta(&self.players[i]));
        }
        self.send(id, self.meta(&self.players[&id]));
        self.announce(id);
        let own = self.lobby_entry(&[id]);
        for i in &ids {
            self.send(*i, own.clone());
        }
        ids.push(id);
        self.send(id, self.lobby_entry(&ids));
        self.welcome(id);
    }

    pub fn challenge(&mut self, id: i32, to: i32) {
        let free = |w: &World, i: i32| w.players.get(&i).is_some_and(|p| p.joined && p.arena.is_none());
        if id == to || !free(self, id) || !free(self, to) {
            return;
        }
        let list = &mut self.players.get_mut(&to).unwrap().challengers;
        if !list.contains(&id) {
            list.push(id);
            self.send_challenges(to, id);
        }
    }

    fn send_challenges(&mut self, id: i32, newest: i32) {
        let list = self.players[&id].challengers.clone();
        let mut w = W::op(62).i32(newest).i32(list.len() as i32);
        for c in list {
            w = w.i32(c);
        }
        self.send(id, w.done());
    }

    pub fn answer(&mut self, id: i32, from: i32, yes: bool) {
        let p = self.players.get_mut(&id).unwrap();
        let Some(i) = p.challengers.iter().position(|&c| c == from) else { return };
        p.challengers.remove(i);
        let busy = p.arena.is_some();
        self.send_challenges(id, 0);
        let ready = !busy && self.players.get(&from).is_some_and(|p| p.arena.is_none());
        let arena = (0..ARENA_COLS * ARENA_ROWS).find(|a| !self.duel.matches.contains_key(a));
        let Some(arena) = arena.filter(|_| yes && ready) else {
            return self.send(from, W::op(63).i32(id).u8(0).done());
        };
        self.send(from, W::op(63).i32(id).u8(1).done());
        self.send(id, W::op(63).i32(from).u8(2).done());
        self.duel.matches.insert(arena, (from, id, self.tick));
        for i in [from, id] {
            let p = self.players.get_mut(&i).unwrap();
            p.arena = Some(arena);
            p.challengers.clear();
            self.send_challenges(i, 0); // Clears the list on their screen.
            self.reset_progress(i, 0.0);
        }
        self.enter(from);
        self.enter(id);
        let b = self.lobby_entry(&[from, id]);
        self.broadcast(b);
    }

    fn tick_duels(&mut self) {
        let done: Vec<(usize, i32, i32)> = self.duel.matches.iter().filter_map(|(a, m)| {
            let dead = |i: i32| self.players.get(&i).is_none_or(|p| !p.alive);
            match (dead(m.0), dead(m.1)) {
                (false, false) => None,
                (true, true) => Some((*a, 0, m.1)),
                (true, false) => Some((*a, m.1, m.0)),
                (false, true) => Some((*a, m.0, m.1)),
            }
        }).collect();
        for (a, winner, loser) in done {
            self.finish_duel(a, winner, loser, false);
        }
    }

    fn finish_duel(&mut self, arena: usize, winner: i32, loser: i32, cancelled: bool) {
        let Some((a, b, _)) = self.duel.matches.remove(&arena) else { return };
        // They would hit somebody in the countdown of a quick rematch.
        self.clear_shots([a, b]);
        let result = W::op(40).i32(winner).i32(loser).u8(cancelled as u8).done();
        let code = if cancelled { 2 } else if winner == 0 { 1 } else { 0 };
        // Everything in the order of the live server. Leaving counts as a death, not as a kill.
        if cancelled {
            self.kill(loser, 0, 0, 0);
        }
        for i in [a, b] {
            if self.players.get(&i).is_some_and(|p| p.alive) {
                self.players.get_mut(&i).unwrap().alive = false;
                let cause = if cancelled { CAUSE_CANCELLED } else { CAUSE_REMOVED };
                self.broadcast(W::op(10).i32(i).u8(cause).i32(0).f32(DEATH_BLAST_RADIUS).done());
            }
            self.wipe(i);
        }
        for i in [a, b] {
            self.send(i, result.clone());
        }
        for i in [a, b] {
            if let Some(p) = self.players.get_mut(&i) {
                p.arena = None;
            }
        }
        let still: Vec<i32> = [a, b].into_iter().filter(|i| self.players.contains_key(i)).collect();
        let list = self.lobby_entry(&still);
        self.broadcast(list);
        let other = if winner == 0 { if loser == a { b } else { a } } else { winner };
        self.broadcast(World::chat_line(0, &format!("1v1RESULT/{code}/{loser}/{other}")));
    }

    pub fn leave_duel(&mut self, id: i32) {
        if let Some(a) = self.players.get(&id).and_then(|p| p.arena) {
            if let Some(m) = self.duel.matches.get(&a) {
                let other = if m.0 == id { m.1 } else { m.0 };
                self.finish_duel(a, other, id, true);
            }
        }
        if self.players.get(&id).is_some_and(|p| p.joined) {
            // Before packet 61, while the client still knows the name.
            let asked: Vec<i32> = self.players.values().filter(|p| p.challengers.contains(&id)).map(|p| p.id).collect();
            for i in asked {
                self.players.get_mut(&i).unwrap().challengers.retain(|c| *c != id);
                self.send_challenges(i, 0);
            }
            self.broadcast(W::op(61).i32(id).done());
        }
    }
}
