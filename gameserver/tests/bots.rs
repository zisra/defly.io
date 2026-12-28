//! The network that ships with the server must be able to play.
use defly::ffa_bots::Crew;
use defly::maps::Map;
use defly::room::{Config, Mode, World};

#[test]
fn trained_bots_take_land() {
    let mut w = World::new(Config::new(Mode::Ffa, vec![Map::empty("field", 400.0, 400.0)]));
    w.set_seed(1);
    let mut crew = Crew::default();
    for _ in 0..60 * 120 {
        crew.tick(&mut w, 8);
        w.step();
    }
    w.t.verify();
    assert_eq!(w.players.len(), 8);
    let scores: Vec<i32> = w.players.values().map(|p| p.max_score).collect();
    assert!(scores.iter().filter(|s| **s > 100).count() >= 6, "{scores:?}");

    // They leave again when nobody wants them.
    for _ in 0..60 * 10 {
        crew.tick(&mut w, 0);
        w.step();
    }
    assert!(w.players.is_empty() && crew.is_empty());
}

#[test]
fn people_soon_meet_a_bot() {
    let mut w = World::new(Config::new(Mode::Ffa, vec![Map::empty("field", 800.0, 800.0)]));
    w.set_seed(3);
    let mut crew = Crew::default();
    let mut waits = vec![];
    for round in 0..15 {
        // The first one enters a room without any bots, as after a quiet night.
        let id = w.connect(None);
        w.message(id, &defly::proto::hello("p", 1));
        let mut wait = 60 * 20;
        for t in 0..60 * 20 {
            let n = Crew::scaled(60, &w) - 1;
            crew.tick(&mut w, n);
            w.step();
            let Some(p) = w.players.get(&id).filter(|p| p.alive) else { break };
            if w.players.values().any(|b| b.id != id && b.alive && (b.p.0 - p.p.0).abs() < 35.0 && (b.p.1 - p.p.1).abs() < 20.0) {
                wait = t;
                break;
            }
        }
        waits.push(wait / 60);
        assert!(round > 0 || wait < 60 * 5, "the first person waits {wait} ticks");
        w.leave(id);
    }
    waits.sort();
    assert!(waits[7] <= 3 && waits[12] <= 8, "seconds: {waits:?}");
    assert_eq!(crew.len(), 59);
    w.t.verify();
}

#[test]
fn larger_maps_get_more_bots() {
    let on = |w: f64, h: f64, n| Crew::scaled(n, &World::new(Config::new(Mode::Ffa, vec![Map::empty("f", w, h)])));
    assert_eq!((on(800.0, 800.0, 60), on(400.0, 800.0, 60), on(1600.0, 800.0, 60), on(3000.0, 3000.0, 60)), (60, 30, 120, 300));
    assert_eq!((on(100.0, 100.0, 60), on(100.0, 100.0, 1), on(800.0, 800.0, 0)), (4, 1, 0));
    // Tiny ones keep room for people.
    assert_eq!((on(60.0, 60.0, 60), on(30.0, 30.0, 60), on(20.0, 20.0, 60)), (4, 1, 0));
}
