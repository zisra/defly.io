//! Flying, shooting, building and talking, tick by tick.

use super::{colors::color, formations::*, plan::PLAN, *};
use crate::proto::hello;

struct Pirate {
    id: i32,
    actor: usize,
    died: Option<i32>,
    /// Speed to have after the second of two steps.
    aim_v: P,
    nose: f64,
    skin: i32,
    color: i32,
}

#[derive(Default)]
pub struct Show {
    last: i32,
    /// When the person was brought to the middle.
    called: Option<i32>,
    start: Option<i32>,
    crew: Vec<Pirate>,
    /// Which tower the captain builds next.
    built: usize,
    scene: usize,
    /// Tick, raider's slot and target of the shots that are still to come.
    shots: Vec<(i32, usize, P)>,
    /// The one that is meant for the captain, if he is still there.
    last_shot: i32,
    last_build: i32,
    /// The person who has been told the colors.
    painted: i32,
}

impl Show {
    pub fn len(&self) -> usize {
        self.crew.len()
    }
    pub fn is_empty(&self) -> bool {
        self.crew.is_empty()
    }
    pub fn has(&self, id: i32) -> bool {
        self.crew.iter().any(|p| p.id == id)
    }
    /// Seconds since the curtain went up.
    pub fn clock(&self, w: &World) -> Option<f64> {
        self.start.map(|s| (w.tick - s) as f64 * DT)
    }

    /// Plays one tick, before the world does.
    pub fn tick(&mut self, w: &mut World) {
        if w.tick < self.last {
            *self = Show::default(); // A new world.
        }
        self.last = w.tick;
        self.seat(w);
        let Some(called) = self.called else { return };
        if w.tick < called + 2 * TICK_RATE {
            return;
        }
        let start = *self.start.get_or_insert(w.tick - (SKIP.unwrap_or(1) - 1) * TICK_RATE);
        let mut t = (w.tick - start) as f64 * DT;
        if t >= PLAN.length {
            let next = &PLAN.scenes[PLAN.scenes.len() - 1].order;
            self.crew.iter_mut().for_each(|p| p.actor = next[p.actor]);
            t -= PLAN.length;
            (self.start, self.scene) = (Some(w.tick - (t / DT).round() as i32), 0);
        }
        self.join(w, t);
        let i = PLAN.scenes.iter().position(|s| t < s.until).unwrap_or(0);
        if i != self.scene || t == 0.0 {
            self.scene = i;
            (self.built, self.shots) = (0, Vec::new());
        }
        self.direct(w, t);
        for k in 0..self.crew.len() {
            self.play(w, k, t);
        }
        self.protect(w);
        self.paint(w, t);
    }

    /// Brings the person to the middle, and back there when they leave it.
    fn seat(&mut self, w: &mut World) {
        let away = |p: &crate::room::Player| p.net.is_some() && p.alive && p.teleport.is_none()
            && (dist(p.p, MIDDLE) > LEASH || self.called.is_none());
        let ids: Vec<i32> = w.players.values().filter(|p| away(p)).map(|p| p.id).collect();
        for id in ids {
            let delay = (w.cfg.rules.superpower_duration[SP_TELEPORT as usize] * 30.0) as i32;
            w.players.get_mut(&id).unwrap().teleport = Some((MIDDLE, w.tick + delay));
            w.broadcast(crate::proto::W::op(27).i32(id).f32(MIDDLE.0).f32(MIDDLE.1).done());
            self.called.get_or_insert(w.tick);
        }
        if w.wish.is_none() {
            w.wish = Some(MIDDLE);
        }
    }

    /// One pirate per tick joins, from the left to the right.
    fn join(&mut self, w: &mut World, t: f64) {
        if self.crew.len() < CREW {
            let slots = &PLAN.scenes[0].slots;
            let mut line: Vec<usize> = (1..CREW).collect();
            line.sort_by(|a, b| (slots[*a].0 + slots[*a].1 * 0.4).total_cmp(&(slots[*b].0 + slots[*b].1 * 0.4)));
            let actor = if self.crew.is_empty() { 0 } else { line[self.crew.len() - 1] };
            let id = w.connect(None);
            let skin = SKINS[if actor == 0 { 0 } else { actor % SKINS.len() }];
            w.message(id, &hello(if actor == 0 { "Captain" } else { "\u{2800}" }, skin));
            self.crew.push(Pirate { id, actor, died: None, aim_v: (0.0, 0.0), nose: 0.0, skin, color: 0 });
            appear(w, id, PLAN.place(actor, t));
        }
        for p in &mut self.crew {
            if w.players.get(&p.id).is_none_or(|p| p.alive) {
                p.died = None;
            } else if w.tick - *p.died.get_or_insert(w.tick) >= 2 * TICK_RATE {
                w.message(p.id, &[4, 0, 0, 0, 0]);
                appear(w, p.id, PLAN.place(p.actor, t));
            }
        }
    }

    /// Calls and planned shots of a scene.
    fn direct(&mut self, w: &mut World, t: f64) {
        let s = PLAN.scene(t);
        let now = t - s.at;
        let begins = |at: f64| now + 1e-6 >= at && now - DT + 1e-6 < at;
        if (begins(0.3) || s.at == 0.0 && begins(3.0)) && !(s.at == 0.0 && now < 1.0) {
            self.say(w, s.line);
        }
        if s.kind == Kind::Raid && begins(0.0) {
            self.raid(w);
        }
    }

    /// Every volley takes one layer, and all of its towers at the same moment.
    fn raid(&mut self, w: &World) {
        let speed = bullet_speed(w.cfg.rules.bullet_speed, 8);
        for n in 0..COLS {
            // After the first volley they start to move, and the guns have to be ready again.
            let hit = FIRST + LAYER * n as f64 + if n > 0 { 0.13 } else { 0.0 };
            for row in 0..ROWS {
                let at = tower(row, COLS - 1 - n);
                // The gunner comes closer until the shot.
                let mut t = hit;
                for _ in 0..12 {
                    t = hit - (front(row).0 - advance(t) - at.0 - BULLET_SPAWN_OFFSET - DOT_RADIUS - BULLET_RADIUS) / speed;
                }
                self.shots.push((w.tick + (t / DT).round() as i32, 1 + row, at));
            }
        }
        // The captain goes down with his ship. Often he is hit already, but sometimes
        // the last tower catches the bullet.
        let last = w.tick + ((FIRST + LAYER * COLS as f64 + 0.6) / DT) as i32;
        self.shots.push((last, 1 + LAST_STAND, tower(LAST_STAND, 0)));
        self.last_shot = last;
    }

    fn say(&self, w: &mut World, text: &str) {
        if let Some(c) = self.crew.iter().find(|p| p.actor == 0) {
            w.broadcast(World::chat_line(c.id, text));
        }
    }

    fn play(&mut self, w: &mut World, k: usize, t: f64) {
        let (id, actor) = (self.crew[k].id, self.crew[k].actor);
        let Some(p) = w.players.get(&id).filter(|p| p.alive) else { return };
        let (at, v, factor) = (p.p, p.v, speed_factor(p.skills[SPEED] as i32));
        if p.points > 0 {
            // As fast as possible, fast guns, and a long arm for the captain.
            if let Some(skill) = [SPEED, if actor == 0 { BUILD } else { BULLET_SPD }, RELOAD].into_iter().find(|&s| p.skills[s] < 8) {
                w.message(id, &[5, skill as u8]);
            }
        }
        let s = PLAN.scene(t);
        let (now, slot) = (t - s.at, s.order[actor]);
        let builds = s.kind == Kind::Fort && slot == 0 && now > 0.0;
        let (mut cursor, mut click) = (None, false);
        let goal = if builds {
            let todo = &*CURSOR;
            cursor = Some(todo[self.built.max(1) - 1].0).filter(|_| self.built > 0);
            if let Some(&(next, new)) = todo.get(self.built) {
                let rested = !new || w.tick - self.last_build >= BUILD_COOLDOWN;
                if rested && dist(at, next) < build_range(8) - 0.05 {
                    (cursor, click) = (Some(next), new);
                    self.built += 1;
                    if new {
                        self.last_build = w.tick;
                    }
                }
            }
            // The middle of what comes next.
            let next = &todo[self.built.min(todo.len() - 1)..(self.built + AHEAD).min(todo.len())];
            let sum = next.iter().fold((0.0, 0.0), |s, a| (s.0 + a.0.0, s.1 + a.0.1));
            let middle = (sum.0 / next.len() as f64, sum.1 / next.len() as f64);
            // Never so far that the next one is out of reach.
            let (first, d) = (next[0].0, dist(middle, next[0].0));
            if next.len() < 2 { tower(LAST_STAND, 1) } else if d < 3.2 { middle } else {
                (first.0 + (middle.0 - first.0) * 3.2 / d, first.1 + (middle.1 - first.1) * 3.2 / d)
            }
        } else {
            PLAN.place(actor, t)
        };

        let afloat = self.crew.iter().any(|c| c.actor == 0 && w.players.get(&c.id).is_some_and(|c| c.alive));
        // Speed changes in steps of a fixed size, so two of them together make the
        // speed that is wanted. Positions are sent after an even number of steps.
        let me = &mut self.crew[k];
        let push = w.cfg.rules.player_acceleration * factor * DT;
        if w.tick % 2 == 0 {
            let ahead = if builds { goal } else { PLAN.place(actor, t + 2.0 * DT) };
            let plan = ((ahead.0 - goal.0) / (2.0 * DT), (ahead.1 - goal.1) / (2.0 * DT));
            let want = (plan.0 + 5.0 * (goal.0 - at.0), plan.1 + 5.0 * (goal.1 - at.1));
            let k = (8.9 / want.0.hypot(want.1).max(1e-9)).min(1.0);
            me.aim_v = (want.0 * k, want.1 * k);
        }
        let mut still = me.aim_v.0.hypot(me.aim_v.1) < 0.25;
        let mut to = me.aim_v;
        let gap = dist(v, to);
        if w.tick % 2 == 0 && gap < 2.0 * push {
            // Takes the detour on the slower side.
            let e = if gap > 1e-6 { ((to.0 - v.0) / gap, (to.1 - v.1) / gap) } else { let a = v.1.atan2(v.0) + PI / 2.0; (a.cos(), a.sin()) };
            let (m, h) = (((v.0 + to.0) / 2.0, (v.1 + to.1) / 2.0), (push * push - gap * gap / 4.0).max(0.0).sqrt());
            let (a, b) = ((m.0 - e.1 * h, m.1 + e.0 * h), (m.0 + e.1 * h, m.1 - e.0 * h));
            to = if a.0.hypot(a.1) < b.0.hypot(b.1) { a } else { b };
        }
        let mut dir = (to.1 - v.1).atan2(to.0 - v.0);
        // Whoever stands somewhere only taps the key and lets the friction do the rest.
        let stands = !builds && dist(PLAN.place(actor, t + 2.0 * DT), goal) < 1e-3 && now > 0.0;
        if stands && dist(at, goal) < 0.4 && v.0.hypot(v.1) < 3.0 {
            still = v.0.hypot(v.1) > 0.1 || dist(at, goal) < 0.04;
            dir = (goal.1 - at.1).atan2(goal.0 - at.0);
        }

        let mut shoot = false;
        let nose = match s.kind {
            _ if cursor.is_some() => { let c = cursor.unwrap(); (c.1 - at.1).atan2(c.0 - at.0) }
            _ if now < 0.0 => if v.0.hypot(v.1) > 1.5 { v.1.atan2(v.0) } else { me.nose },
            Kind::Wave => -PI / 2.0 + 0.5 * (now * 2.6 - at.0 * 0.21).sin(),
            Kind::Ahoy | Kind::Rum => -PI / 2.0 + TAU * smooth((now - 0.8 - at.0 * 0.02) / 0.9) - TAU * smooth((now - 2.6 - at.0 * 0.02) / 0.9),
            Kind::Rings => {
                let outer = dist(s.slots[slot], MIDDLE) > 15.0;
                shoot = outer && [3.5, 4.5, 5.5, 6.5, 7.5].iter().any(|b| now + 1e-6 >= *b && now - DT + 1e-6 < *b);
                if outer && (2.8..8.0).contains(&now) { (at.1 - MIDDLE.1).atan2(at.0 - MIDDLE.0) } else { v.1.atan2(v.0) }
            }
            Kind::Dodge => {
                if slot < GUNS {
                    // Those behind fire a little earlier, so that all bullets fly in one line.
                    let early = (slot % 2) as f64 * 2.0 / bullet_speed(w.cfg.rules.bullet_speed, 8);
                    let n = |now: f64| ((now + early - START) / VOLLEY + 1e-6).floor() as i32;
                    shoot = n(now) >= 0 && n(now) != n(now - DT) && now < 9.0 && n(now) as usize % 2 == slot % 2;
                }
                if slot < GUNS && slot % 4 < 2 { PI / 2.0 } else { -PI / 2.0 }
            }
            Kind::Raid if slot > 0 => {
                let mine = self.shots.iter().filter(|x| x.1 == slot && x.0 >= w.tick).min_by_key(|x| x.0);
                shoot = mine.is_some_and(|x| x.0 == w.tick && (x.0 != self.last_shot || afloat));
                match mine {
                    Some(x) => (x.2.1 - at.1).atan2(x.2.0 - at.0),
                    None => PI,
                }
            }
            Kind::Fort | Kind::Spiral if v.0.hypot(v.1) > 1.0 => v.1.atan2(v.0),
            _ => -PI / 2.0,
        };
        me.nose = nose;
        let reach = cursor.map_or(0.01, |c| dist(c, at).max(0.01));
        let mut m = vec![2u8, shoot as u8 | ((!still) as u8) << 1];
        m.extend((dir as f32).to_be_bytes());
        m.extend((nose as f32).to_be_bytes());
        m.extend(0i16.to_be_bytes());
        m.extend((reach as f32).to_be_bytes());
        w.message(id, &m);
        if click {
            w.message(id, &[16]);
        }
    }

    /// Colors the crew for the next formation, in a wave from the left to the right.
    ///
    /// In FFA the client picks a random color for everybody it has not been told a team
    /// for. So it is told one, only for the pirates, with the packets that it knows.
    fn paint(&mut self, w: &mut World, t: f64) {
        use crate::proto::W;
        let Some((person, base)) = w.players.values().filter(|p| p.joined).find_map(|p| Some((p.id, p.net.as_ref()?.base))) else { return };
        if self.painted != person {
            self.painted = person;
            self.crew.iter_mut().for_each(|p| p.color = 0);
            for team in 1..=12 {
                // Nobody has these numbers, they only stand for a color.
                w.send(person, W::op(29).i32(-100 - team).str("").i32(1).i32(team).u8(0).done());
            }
        }
        let s = PLAN.scene(t);
        let mut fresh = Vec::new();
        for p in &mut self.crew {
            let wanted = color(s, s.order[p.actor]);
            let Some(at) = w.players.get(&p.id).filter(|p| p.alive) else { continue };
            if p.color == wanted || fresh.len() == 12 || (t - s.from) < at.p.0 / SIZE.0 {
                continue;
            }
            p.color = wanted;
            fresh.push(p.id);
            let name = at.name.clone();
            w.send(person, W::op(29).i32(p.id).str(&name).i32(p.skin).i32(wanted).u8(0).done());
            w.send(person, W::op(25).i32(p.id).i32(-100 - wanted).done());
        }
        if fresh.is_empty() {
            return;
        }
        // The client colors a helicopter when it appears. So these are gone in one
        // packet and back in the next, too quickly to be seen.
        for without in [&fresh[..], &[]] {
            let all: Vec<_> = w.players.values().filter(|p| p.alive && !without.contains(&p.id)).collect();
            let mut b = W::op(4).i32(w.tick - base).i16(all.len() as i16);
            for p in all {
                b = b.i32(p.id).f32(p.p.0).f32(p.p.1).f32(p.v.0).f32(p.v.1).f32(p.input.aim).u8(255);
            }
            w.send(person, b.done());
        }
    }

    /// Cannonballs of the crew sink before they get to the person.
    fn protect(&self, w: &mut World) {
        let near: Vec<P> = w.players.values().filter(|p| p.net.is_some() && p.alive).map(|p| p.p).collect();
        let gone: Vec<i32> = w.bullets.iter()
            .filter(|b| near.iter().any(|p| dist(*p, b.p) < 1.8) && self.has(b.owner)).map(|b| b.id).collect();
        w.bullets.retain(|b| !gone.contains(&b.id));
        gone.into_iter().for_each(|b| w.hide_bullet(b, true));
    }
}

/// Puts a pirate right into the formation, with enough experience for its upgrades.
fn appear(w: &mut World, id: i32, at: P) {
    if let Some(p) = w.players.get_mut(&id) {
        (p.alive, p.p, p.v) = (true, at, (0.0, 0.0));
    }
    w.add_xp(id, 5500.0);
}
