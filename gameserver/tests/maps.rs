//! Files written by the map editor must arrive complete.
use defly::geom::Shape;
use defly::maps::Map;
use defly::room::{Config, Mode, World};

/// Exactly what `getMap()` in the client writes.
const EDITOR: &str = "MAP_WIDTH 80\nMAP_HEIGHT 60\nMAP_SHAPE 0\nKOTH 30 20 50 40\nt 0 60 20\nt 1 60 40\ns 1 5 25 0\ns 2 66 25 1\n\
    d 1 30 30\nd 2 40 30\nd 3 40 40\nd 9 10 50 2\nd 10 14 50 2\nl 1 2\nl 2 3\nl 3 1\nl 9 10\nz 1 2 3\n";

#[test]
fn editor_map_is_complete() {
    let m = Map::parse("x", EDITOR).unwrap();
    assert_eq!((m.bounds.w, m.bounds.h, m.koth.unwrap().x1), (80.0, 60.0, 50.0));
    assert_eq!((m.bombs.len(), m.bombs[1].p), (2, (60.0, 40.0)));
    // The editor stores the corner of a 9x9 area; team 2 is blue, 3 is red.
    assert_eq!(m.spawns, [(2, (9.5, 29.5)), (3, (70.5, 29.5))]);
    assert_eq!((m.lines[0].owner, m.lines[3].owner), (1, 2));
    assert!(Map::parse("x", "MAP_WIDTH 80\nMAP_HEIGHT 69\nMAP_SHAPE 1").unwrap().bounds.shape == Shape::Hexagon);
}

#[test]
fn defuse_players_start_in_their_area() {
    let mut w = World::new(Config::new(Mode::Defuse, vec![Map::parse("x", EDITOR).unwrap()]));
    for team in [2, 3] {
        let id = w.connect(None);
        w.message(id, &defly::bots::hello("p", 1));
        w.message(id, &[8, 0, 0, 0, team]);
    }
    w.step();
    for p in w.players.values() {
        let x = if p.team == 2 { 5.0..=14.0 } else { 66.0..=75.0 };
        assert!(p.alive && x.contains(&p.p.0) && (25.0..=34.0).contains(&p.p.1), "team {} at {:?}", p.team, p.p);
    }
}
