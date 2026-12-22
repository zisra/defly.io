//! The network that ships with the server must be able to play.
use defly::bots::Crew;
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
