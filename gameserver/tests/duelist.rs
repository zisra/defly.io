//! The opponent in the 1v1 lobby: it must accept, fight well and keep its rules.
use defly::bots::{hello, Crew};
use defly::consts::*;
use defly::geom::*;
use defly::library;
use defly::room::{Config, Mode, World};

fn lobby(seed: u64) -> (World, Crew, i32) {
    lobby_on("arena", seed)
}
fn lobby_on(map: &str, seed: u64) -> (World, Crew, i32) {
    let mut w = World::new(Config::new(Mode::Duel, vec![library::get(map).unwrap()]));
    w.set_seed(seed);
    let id = w.connect(None);
    w.message(id, &hello("person", 1));
    let mut crew = Crew::default();
    crew.host.tick(&mut w, true);
    (w, crew, id)
}
fn ask(w: &mut World, id: i32, to: i32) {
    let mut m = vec![14u8];
    m.extend(to.to_be_bytes());
    w.message(id, &m);
}
fn shoot(w: &mut World, id: i32, way: Option<f64>, aim: f64) {
    let mut m = vec![2u8, 1 | (way.is_some() as u8) << 1];
    m.extend((way.unwrap_or(0.0) as f32).to_be_bytes());
    m.extend((aim as f32).to_be_bytes());
    m.extend([0, 0]);
    m.extend(10f32.to_be_bytes());
    w.message(id, &m);
}
fn steps(w: &mut World, crew: &mut Crew, n: i32) {
    for _ in 0..n {
        crew.host.tick(w, true);
        w.step();
    }
}

#[test]
fn accepts_everybody_while_not_playing() {
    let (mut w, mut crew, a) = lobby(1);
    let bot = crew.host.id().unwrap();
    assert_eq!((w.players[&bot].name.as_str(), crew.len(), crew.has(bot)), ("Bot", 1, true));
    let b = w.connect(None);
    w.message(b, &hello("other", 1));
    for person in [a, b, a] {
        ask(&mut w, person, bot);
        steps(&mut w, &mut crew, 60);
        assert!(w.players[&person].arena.is_some() && w.players[&bot].arena == w.players[&person].arena);
        // Somebody else has to wait.
        let late = if person == a { b } else { a };
        ask(&mut w, late, bot);
        steps(&mut w, &mut crew, 60);
        assert!(w.players[&late].arena.is_none());
        w.leave_duel(person);
        steps(&mut w, &mut crew, 5);
        assert!(w.players[&bot].arena.is_none());
    }
    crew.host.tick(&mut w, false);
    assert!(!w.players.contains_key(&bot) && crew.is_empty());
}

#[test]
fn beats_somebody_who_circles_and_shoots() {
    fights("arena");
}
#[test]
fn fights_on_the_other_map_as_well() {
    fights("whirlpool");
}
fn fights(map: &str) {
    let (mut wins, mut losses) = (0, 0);
    for seed in 0..12 {
        let (mut w, mut crew, me) = lobby_on(map, seed + 10);
        let bot = crew.host.id().unwrap();
        ask(&mut w, me, bot);
        steps(&mut w, &mut crew, 60);
        for t in 0..60 * 60 {
            let (p, e) = (&w.players[&me], &w.players[&bot]);
            if p.arena.is_none() {
                break;
            }
            let own = w.t.dots.values().filter(|d| d.owner == bot).count();
            let walls = w.t.lines.values().filter(|l| l.owner == bot).count();
            assert!(own <= 1 && walls == 0, "{own} towers, {walls} walls");
            let lead = dist(p.p, e.p) / 10.0;
            let aim = (e.p.1 + e.v.1 * lead - p.p.1).atan2(e.p.0 + e.v.0 * lead - p.p.0) as f32;
            let mut m = vec![2u8, 3];
            m.extend((t as f32 / 40.0).to_be_bytes());
            m.extend(aim.to_be_bytes());
            m.extend([0, 0]);
            m.extend(10f32.to_be_bytes());
            w.message(me, &m);
            steps(&mut w, &mut crew, 1);
        }
        wins += w.players[&me].deaths;
        losses += w.players[&bot].deaths;
    }
    println!("{map}: {wins} won, {losses} lost");
    assert!(wins >= 10 && losses <= 2, "{map}: {wins} won, {losses} lost");
}

/// A person who hides behind walls is reached by shooting towers, not by flying into them.
#[test]
fn shoots_towers_and_avoids_walls() {
    let (mut broken, mut deaths) = (0, 0);
    for seed in 0..10 {
        let (mut w, mut crew, me) = lobby(seed + 50);
        let bot = crew.host.id().unwrap();
        ask(&mut w, me, bot);
        steps(&mut w, &mut crew, 60);
        let at = w.players[&me].p;
        let ring: Vec<i32> = (0..6).map(|i| {
            let (s, c) = (i as f64 / 6.0 * std::f64::consts::TAU).sin_cos();
            w.t.add_dot(me, me, (at.0 + c * 7.0, at.1 + s * 7.0), 1, 0.0, w.tick)
        }).collect();
        for i in 0..6 {
            w.t.add_line(me, me, ring[i], ring[(i + 1) % 6]);
        }
        for _ in 0..60 * 30 {
            if w.players[&me].arena.is_none() {
                break;
            }
            // Somebody who shoots away from the bot is still in the fight.
            let (p, e) = (w.players[&me].p, w.players[&bot].p);
            shoot(&mut w, me, None, (p.1 - e.1).atan2(p.0 - e.0));
            broken = broken.max(6 - w.t.dots.values().filter(|d| d.owner == me).count().min(6));
            steps(&mut w, &mut crew, 1);
        }
        deaths += w.players[&bot].deaths;
        assert!(w.players[&me].deaths == 1 || w.t.dots.values().filter(|d| d.owner != MAP_OWNER).count() < 6);
    }
    assert!(broken > 0 && deaths == 0, "{broken} towers broken, {deaths} deaths");
}

/// Bullets and grenades of the last duel must not hit anybody in the next one.
#[test]
fn quick_rematches_start_clean() {
    let (mut w, mut crew, me) = lobby(3);
    let bot = crew.host.id().unwrap();
    for _ in 0..30 {
        ask(&mut w, me, bot);
        steps(&mut w, &mut crew, 40);
        assert!(w.players[&me].arena.is_some());
        steps(&mut w, &mut crew, 270);
        assert!(w.players[&me].alive && w.players[&bot].alive, "somebody died in the countdown");
        for _ in 0..60 * 60 {
            if w.players[&me].arena.is_none() {
                break;
            }
            let mut m = vec![2u8, 1];
            m.extend([0; 14]);
            w.message(me, &m);
            steps(&mut w, &mut crew, 1);
        }
        assert!(w.players[&me].arena.is_none(), "the bot did not finish somebody who does not move");
        assert!(w.bullets.is_empty() && w.throws.is_empty(), "shots of the last duel are still there");
    }
}

/// The switch in the dashboard: a running duel is still played to its end.
#[test]
fn leaves_when_switched_off() {
    let (mut w, mut crew, me) = lobby(4);
    let bot = crew.host.id().unwrap();
    ask(&mut w, me, bot);
    steps(&mut w, &mut crew, 40);
    assert!(w.players[&me].arena.is_some());
    for _ in 0..60 * 60 {
        shoot(&mut w, me, None, 0.0);
        crew.host.tick(&mut w, false);
        w.step();
        if w.players[&me].arena.is_none() {
            break;
        }
        assert!(w.players.contains_key(&bot), "left in the middle of a duel");
    }
    crew.host.tick(&mut w, false);
    assert!(crew.is_empty() && !w.players.contains_key(&bot));
    crew.host.tick(&mut w, true);
    assert_eq!(crew.len(), 1);
}

/// Somebody who only flies around is never killed, but shot past on both sides.
#[test]
fn spares_those_who_do_not_shoot() {
    for seed in 0..60 {
        let (mut w, mut crew, me) = lobby(seed + 100);
        let bot = crew.host.id().unwrap();
        ask(&mut w, me, bot);
        steps(&mut w, &mut crew, 60);
        let (mut left, mut right, mut way) = (0, 0, 0.0f64);
        let mut moved = 0;
        for t in 0..90 * 60 {
            if t % 40 == 0 {
                way = w.rand() * 6.28;
            }
            // A third stands still, a third flies around, a third follows the bot.
            let (p, e) = (&w.players[&me], &w.players[&bot]);
            assert!(p.arena.is_some(), "seed {seed}: over after {t} ticks, person dead {}, bot dead {}", p.deaths, e.deaths);
            let ahead = (e.p.1 - p.p.1).atan2(e.p.0 - p.p.0);
            let way = if seed % 3 == 2 && dist(p.p, e.p) > 6.0 { ahead } else { way };
            let mut m = vec![2u8, (seed % 3 > 0) as u8 * 2];
            m.extend((way as f32).to_be_bytes());
            m.extend([0; 10]);
            w.message(me, &m);
            let before = w.players[&bot].last_shot;
            steps(&mut w, &mut crew, 1);
            let (p, e) = (&w.players[&me], &w.players[&bot]);
            if e.last_shot != before {
                let turn = (e.input.aim - (p.p.1 - e.p.1).atan2(p.p.0 - e.p.0)).sin();
                if turn > 0.0 { left += 1 } else { right += 1 }
            }
            // The first seconds count as a fight.
            moved += (t > 300 && e.input.moving) as i32;
            assert!(!(e.sp_active || w.t.dots.values().any(|d| d.owner == bot)));
            assert!(![4, 5].contains(&e.sp), "flashbang and teleport are never taken");
        }
        // It hovers and only moves a bit closer at times, unless it is followed.
        assert!(seed % 3 == 2 || moved < 90 * 60 / 4, "seed {seed}: moved for {moved} ticks");
        assert!(left > 15 && right > 15 && left.max(right) < 3 * left.min(right), "seed {seed}: {left} left, {right} right");
    }
}
