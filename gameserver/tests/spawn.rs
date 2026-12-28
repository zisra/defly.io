//! Where players enter: safe, at home, near the action and not predictable.
use defly::geom::{dist, dist_to_segment, P};
use defly::library;
use defly::maps::Map;
use defly::room::{Config, Mode, World};

fn world(mode: Mode, map: Map) -> World {
    let mut c = Config::new(mode, vec![map]);
    c.s.bots = 0;
    if mode == Mode::Team { c.s.team_count = 2; c.s.max_team_player_difference = 100; c.s.players_per_team = 50; }
    World::new(c)
}
fn add(w: &mut World, team: u8) -> i32 {
    let id = w.connect(None);
    w.message(id, &defly::proto::hello("p", 1));
    if team > 0 { w.message(id, &[8, 0, 0, 0, team]); }
    id
}
fn square(w: &mut World, owner: i32, c: P, r: f64) {
    let at = [(-r, -r), (r, -r), (r, r), (-r, r)].map(|d| w.t.add_dot(owner, owner, (c.0 + d.0, c.1 + d.1), 1, 0.0, 0));
    for i in 0..4 { w.t.add_line(owner, owner, at[i], at[(i + 1) % 4]); }
}
fn spots(w: &mut World, id: i32, n: usize) -> Vec<P> {
    (0..n).map(|_| w.spawn_point(id).expect("a spot")).collect()
}

#[test]
fn own_land_first() {
    let mut w = world(Mode::Team, Map::empty("m", 800.0, 800.0));
    let (a, b) = (add(&mut w, 2), add(&mut w, 3));
    w.players.get_mut(&a).unwrap().alive = false;
    square(&mut w, 2, (200.0, 200.0), 12.0);
    square(&mut w, 2, (600.0, 600.0), 12.0);
    let at_home = |p: &P, c: f64| (p.0 - c).abs() < 12.0 && (p.1 - c).abs() < 12.0;
    let s = spots(&mut w, a, 200);
    assert!(s.iter().all(|p| at_home(p, 200.0) || at_home(p, 600.0)));
    assert!(s.iter().filter(|p| (p.0 - 200.0).abs().max((p.1 - 200.0).abs()) > 10.0 && (p.0 - 600.0).abs().max((p.1 - 600.0).abs()) > 10.0).count() < 20, "rarely at the walls");
    // An enemy in the middle of one: only the other is safe.
    w.players.get_mut(&b).unwrap().p = (200.0, 200.0);
    assert!(spots(&mut w, a, 100).iter().all(|p| at_home(p, 600.0)));
    // An enemy closes in the last one: it is no longer a home.
    square(&mut w, 3, (600.0, 600.0), 30.0);
    square(&mut w, 3, (200.0, 200.0), 30.0);
    for p in spots(&mut w, a, 200) {
        assert!([200.0, 600.0].iter().all(|c| (p.0 - c).abs().max((p.1 - c).abs()) > 33.9), "{p:?} is in enemy land");
    }
}

#[test]
fn near_the_action_but_random() {
    let mut w = world(Mode::Ffa, Map::empty("m", 800.0, 800.0));
    let (a, b) = (add(&mut w, 0), add(&mut w, 0));
    w.players.get_mut(&a).unwrap().alive = false;
    w.players.get_mut(&b).unwrap().p = (300.0, 500.0);
    square(&mut w, b, (300.0, 500.0), 10.0);
    let s = spots(&mut w, a, 300);
    let mut d: Vec<f64> = s.iter().map(|p| dist(*p, (300.0, 500.0))).collect();
    d.sort_by(f64::total_cmp);
    println!("distance to the only enemy: nearest {:.0}, median {:.0}, farthest {:.0}", d[0], d[150], d[299]);
    assert!(d[0] >= 20.0 && d[150] < 130.0);
    assert!(s.iter().filter(|p| w.t.bounds.margin(**p) < 20.0).count() <= 6, "hardly ever at the edge");
    // All directions around the enemy are possible.
    for q in 0..4 {
        assert!(s.iter().filter(|p| (p.0 > 300.0) as usize + 2 * (p.1 > 500.0) as usize == q).count() > 20);
    }
}

#[test]
fn never_in_a_closed_pocket() {
    // A ring of map walls that is not filled with grey.
    let m = Map::parse("m", "MAP_WIDTH 200\nMAP_HEIGHT 200\nd 1 60 60\nd 2 110 70\nd 3 100 120\nd 4 50 110\nl 1 2\nl 2 3\nl 3 4\nl 4 1").unwrap();
    let mut w = world(Mode::Ffa, m);
    let a = add(&mut w, 0);
    let ring = [(60.0, 60.0), (110.0, 70.0), (100.0, 120.0), (50.0, 110.0)];
    assert!(spots(&mut w, a, 500).iter().all(|p| !defly::geom::in_polygon(*p, &ring)));
}

#[test]
fn safe_on_every_map() {
    let jobs: Vec<_> = library::infos().iter().flat_map(|i| [Mode::Ffa, Mode::Team].into_iter().filter(|m| i.modes.contains(&m.id())).map(move |m| (i, m))).collect();
    let next = std::sync::atomic::AtomicUsize::new(0);
    std::thread::scope(|s| for _ in 0..8 { s.spawn(|| while let Some((i, mode)) = jobs.get(next.fetch_add(1, std::sync::atomic::Ordering::Relaxed)) {
        let start = std::time::Instant::now();
        let mut w = world(*mode, library::get(&i.id).unwrap());
        let load = start.elapsed();
        let ids: Vec<i32> = (0..12).map(|n| add(&mut w, if *mode == Mode::Team { 2 + n % 2 } else { 0 })).collect();
        w.step();
        let start = std::time::Instant::now();
        for id in &ids {
            assert!(w.players[id].alive, "{} {mode:?}", i.id);
            for _ in 0..10 {
                let p = w.spawn_point(*id).unwrap();
                let owner = w.owner_id(*id);
                assert!(w.t.zone_at(p, |z| z.owner != owner).is_none(), "{} {mode:?}: {p:?} in grey or enemy land", i.id);
                let home = w.t.zone_at(p, |z| z.owner == owner).is_some();
                assert!(home || !w.t.zones.values().any(|z| z.owner == owner), "{} {mode:?}: not at home", i.id);
                assert!(home || w.reach.has(p), "{} {mode:?}: closed in", i.id);
                assert!(w.t.lines.values().filter(|l| l.owner != owner).all(|l| dist_to_segment(p, l.pa, l.pb) > 1.0));
            }
        }
        let each = start.elapsed() / 120;
        if load.as_millis() > 150 || each.as_micros() > 1500 { println!("{} {mode:?}: load {load:?}, spawn {each:?}", i.id); }
    }); });
}

/// Neither in the grey area nor in a pocket without a way out, though both lie in
/// the own land.
#[test]
fn own_land_around_grey() {
    let m = Map::parse("m", "MAP_WIDTH 200\nMAP_HEIGHT 200\nd 1 70 70\nd 2 95 70\nd 3 95 130\nd 4 70 130\nl 1 2\nl 2 3\nl 3 4\nl 4 1\nz 1 2 3 4\n\
        d 5 105 70\nd 6 130 70\nd 7 130 130\nd 8 105 130\nl 5 6\nl 6 7\nl 7 8\nl 8 5").unwrap();
    let mut w = world(Mode::Ffa, m);
    let a = add(&mut w, 0);
    square(&mut w, a, (100.0, 100.0), 45.0);
    for p in spots(&mut w, a, 500) {
        assert!((55.0..145.0).contains(&p.0) && (55.0..145.0).contains(&p.1), "at home: {p:?}");
        assert!(!((70.0..95.0).contains(&p.0) || (105.0..130.0).contains(&p.0)) || !(70.0..130.0).contains(&p.1), "{p:?}");
    }
    // Teleporting into grey is refused as well; a closed place without grey is fine.
    for (x, ok) in [(80.0, false), (120.0, true), (95.2, false), (100.0, true)] {
        let p = w.players.get_mut(&a).unwrap();
        (p.p, p.sp, p.sp_active, p.sp_charge, p.teleport) = ((x, 60.0), 5, false, 100.0, None);
        let mut m = vec![7u8];
        m.extend(std::f32::consts::FRAC_PI_2.to_be_bytes());
        m.extend(25f32.to_be_bytes());
        w.message(a, &m);
        assert_eq!(w.players[&a].teleport.is_some(), ok, "to x {x}");
    }
}
