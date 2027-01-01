//! Files written by the map editor must arrive complete.
use defly::geom::Shape;
use defly::maps::Map;
use defly::room::{Config, Mode, World};

/// Exactly what `getMapText()` in the client writes.
const EDITOR: &str = "MAP_WIDTH 80\nMAP_HEIGHT 60\nMAP_SHAPE 0\nKOTH 30 20 50 40\nt 0 60 20\nt 1 60 40\ns 1 5 25 0\ns 2 66 25 1\n\
    d 1 30 30\nd 2 40 30\nd 3 40 40\nd 9 10 50 2\nd 10 14 50 2\nl 1 2\nl 2 3\nl 3 1\nl 9 10\nz 1 2 3\n";

#[test]
fn editor_map_is_complete() {
    let m = Map::parse("x", EDITOR).unwrap();
    assert_eq!((m.bounds.w, m.bounds.h, m.koth.unwrap().x1), (80.0, 60.0, 50.0));
    assert_eq!((m.bombs.len(), m.bombs[1].p), (2, (60.0, 40.0)));
    // The editor stores the corner of a 9x9 area; team 2 is blue, 3 is red.
    assert_eq!(m.spawns.iter().map(|s| (s.team, s.center, s.direction)).collect::<Vec<_>>(), [(2, (9.5, 29.5), 0), (3, (70.5, 29.5), 1)]);
    // Places 1, 2 and 5 as the editor numbers them.
    assert_eq!([0, 1, 4].map(|n| m.spawns[0].place(n)), [(5.0, 25.0), (5.0, 28.0), (8.0, 25.0)]);
    assert_eq!([0, 1, 4].map(|n| m.spawns[1].place(n)), [(75.0, 25.0), (75.0, 28.0), (72.0, 25.0)]);
    assert_eq!((m.lines[0].owner, m.lines[3].owner), (1, 2));
    assert!(Map::parse("x", "MAP_WIDTH 80\nMAP_HEIGHT 69\nMAP_SHAPE 1").unwrap().bounds.shape == Shape::Hexagon);
}

#[test]
fn defuse_players_start_in_their_area() {
    let mut w = World::new(Config::new(Mode::Defuse, vec![Map::parse("x", EDITOR).unwrap()]));
    for team in [2, 3] {
        let id = w.connect(None);
        w.message(id, &defly::proto::hello("p", 1));
        w.message(id, &[8, 0, 0, 0, team]);
    }
    w.step();
    for p in w.players.values() {
        let x = if p.team == 2 { 5.0..=14.0 } else { 66.0..=75.0 };
        assert!(p.alive && x.contains(&p.p.0) && (25.0..=34.0).contains(&p.p.1), "team {} at {:?}", p.team, p.p);
    }
}

#[test]
fn only_grey_areas_of_a_map_have_shields() {
    // A grey area, a plain grey wall and the base of the blue team.
    let map = Map::parse("m", "MAP_WIDTH 100\nMAP_HEIGHT 100\nd 1 10 10\nd 2 20 10\nd 3 20 20\nl 1 2\nl 2 3\nl 3 1\nz 1 2 3\n\
        d 4 40 10\nd 5 50 10\nl 4 5\nd 6 70 10 2\nd 7 80 10 2\nd 8 80 20 2\nl 6 7\nl 7 8\nl 8 6\nz 6 7 8").unwrap();
    let mut t = defly::territory::Territory::new(map.bounds);
    t.load(&map, (0.0, 0.0));
    for d in t.dots.values() {
        let grey_area = d.p.0 < 30.0;
        for tick in [0, 100, 299, 5000] {
            assert_eq!(t.shield_active(d, tick), grey_area, "tower at {:?}", d.p);
        }
        // The client draws the shield of any tower in an area that has a value here.
        assert_eq!(d.shield > 0.0, d.owner == 1);
    }

    // The same goes for towers of players: a shield needs a complete area.
    let mut dots = vec![];
    for p in [(40.0, 60.0), (50.0, 60.0), (50.0, 70.0)] {
        dots.push(t.add_dot(12, 12, p, 1, 0.5, 0));
    }
    assert!(!t.shield_active(&t.dots[&dots[0]], 0));
}
