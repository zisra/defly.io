//! Every map that comes with the server must work in the modes it is offered for.
use defly::geom::{dist_to_segment, Shape};
use defly::library::{self, Info};
use defly::maps::Map;
use defly::room::{Config, Mode, World};
use std::time::{Duration, Instant};

#[test]
fn all_maps_are_complete() {
    assert_eq!(library::infos().iter().filter(|i| !i.generated).count(), 143, "140 original maps, the crossing and two arenas");
    let mut titles: Vec<String> = library::infos().iter().map(|i| i.title.to_lowercase()).collect();
    titles.sort();
    titles.dedup();
    assert_eq!(titles.len(), library::infos().len(), "players must be able to tell maps apart in a vote");
    for i in library::infos() {
        let (m, text) = (library::get(&i.id).unwrap(), library::text(&i.id).unwrap());
        let lines = |k: &str| text.lines().filter(|l| l.split_whitespace().next() == Some(k)).count();
        let broken = text.matches("NaN").count();
        assert_eq!((m.dots.len(), m.lines.len(), m.zones.len()), (lines("d") - broken, lines("l"), lines("z") - (i.id == "map-defuse-blitz") as usize), "{}", i.id);
        assert!(!i.modes.is_empty(), "{} fits no mode", i.id);
        assert!(m.svg().len() < 400_000 && m.svg().ends_with("</svg>"), "{}: {}", i.id, m.svg().len());
        // Walls outside of the field would mean a wrong shape. A few maps have stray towers.
        let out = m.dots.iter().filter(|d| m.bounds.margin((d.x, d.y)) < -0.02 * m.bounds.w).count();
        assert!(out <= 16, "{}: {out} towers are outside", i.id);
    }
    println!("all pictures: {} KB", library::infos().iter().map(|i| library::get(&i.id).unwrap().svg().len()).sum::<usize>() / 1024);
    for i in library::infos().iter().filter(|i| i.generated) {
        let mode = library::text(&i.id).unwrap().lines().find_map(|l| l.strip_prefix("# Mode ")).expect("made by maps/build.js");
        let mode = ["ffa", "team", "defuse", "", "duel"].iter().position(|m| *m == mode).unwrap() as i32;
        assert!(i.modes.contains(&mode), "{} does not fit its mode", i.id);
    }
    for id in library::DEFUSE_MAPS {
        assert!(library::get(id).unwrap().suits(Mode::Defuse), "{id}");
    }
}

/// The client turns the gray towers within the hill gold. Without any, there is no goal.
#[test]
fn every_hill_has_towers() {
    for i in library::infos().iter().filter(|i| i.koth) {
        let m = library::get(&i.id).unwrap();
        let k = m.koth.unwrap();
        let gold = m.dots.iter().filter(|d| d.owner == 1 && d.x >= k.x0 && d.x <= k.x1 && d.y >= k.y0 && d.y <= k.y1).count();
        // The corners of this original map's hill are the wrong way around.
        assert_eq!(gold > 0, i.id != "Polaris_Final", "{}: {gold} towers in the hill", i.id);
        if !i.generated {
            continue;
        }
        // Whoever builds around the goal gets it.
        let mut t = defly::territory::Territory::new(m.bounds);
        t.load(&m, (0.0, 0.0));
        let corners = [(k.x0 - 4.0, k.y0 - 4.0), (k.x1 + 4.0, k.y0 - 4.0), (k.x1 + 4.0, k.y1 + 4.0), (k.x0 - 4.0, k.y1 + 4.0)];
        let ring: Vec<i32> = corners.iter().map(|p| {
            assert!(t.can_place(*p).is_ok(), "{}: no room at {p:?}", i.id);
            t.add_dot(12, 12, *p, 1, 0.5, 0)
        }).collect();
        for n in 0..4 {
            t.add_line(12, 12, ring[n], ring[(n + 1) % 4]);
        }
        t.verify();
        let middle = ((k.x0 + k.x1) / 2.0, (k.y0 + k.y1) / 2.0);
        assert!(t.zone_at(middle, |z| z.owner == 12).is_some(), "{}: surrounding the hill does not take it", i.id);
    }
}

#[test]
fn all_maps_can_be_played() {
    let jobs: Vec<(&Info, Mode)> = library::infos().iter()
        .flat_map(|i| i.modes.iter().map(move |m| (i, Mode::from_id(*m).unwrap()))).collect();
    let next = std::sync::atomic::AtomicUsize::new(0);
    std::thread::scope(|s| {
        for _ in 0..8 {
            s.spawn(|| {
                while let Some((i, mode)) = jobs.get(next.fetch_add(1, std::sync::atomic::Ordering::Relaxed)) {
                    play(i, *mode);
                }
            });
        }
    });
}

fn play(i: &Info, mode: Mode) {
    let mut cfg = Config::new(mode, vec![library::get(&i.id).unwrap()]);
    if i.teams > 0 && mode == Mode::Team {
        cfg.s.team_count = i.teams.max(2) as usize;
    }
    let count = if mode == Mode::Team { cfg.s.team_count } else { 2 };
    let start = Instant::now();
    let mut w = World::new(cfg);
    let load = start.elapsed();
    let mut ids = vec![];
    for n in 0..count {
        let id = w.connect(None);
        w.message(id, &defly::proto::hello("p", 1));
        if mode.teams() {
            w.message(id, &[8, 0, 0, 0, n as u8 + 2]);
        }
        ids.push(id);
    }
    if mode == Mode::Duel {
        let mut m = vec![14u8];
        m.extend(ids[1].to_be_bytes());
        w.message(ids[0], &m);
        let mut m = vec![15u8];
        m.extend(ids[0].to_be_bytes());
        m.push(1);
        w.message(ids[1], &m);
        for _ in 0..600 {
            if ids.iter().all(|i| w.players[i].alive) { break; }
            w.step();
        }
    }
    w.step();
    for id in &ids {
        let p = &w.players[id];
        assert!(p.alive, "{} {mode:?}: nobody could spawn", i.id);
        assert!(w.t.bounds.margin(p.p) > 0.0, "{} {mode:?}: spawned outside", i.id);
        assert!(w.t.zone_at(p.p, |z| z.owner == 1).is_none(), "{} {mode:?}: spawned inside a wall", i.id);
        assert!(w.t.lines.values().filter(|l| l.owner == 1).all(|l| dist_to_segment(p.p, l.pa, l.pb) > 0.5), "{} {mode:?}: spawned on a wall", i.id);
        // Teams with a base start in it.
        if mode == Mode::Team && w.t.zones.values().any(|z| z.owner == p.team) {
            assert!(w.t.zone_at(p.p, |z| z.owner == p.team).is_some(), "{}: team {} is not at home", i.id, p.team);
        }
    }
    w.t.verify();
    if mode == Mode::Duel {
        let (a, b) = (w.players[&ids[0]].p, w.players[&ids[1]].p);
        assert!(defly::geom::dist(a, b) > 10.0, "{}: the players start at {a:?} and {b:?}", i.id);
    }
    let start = Instant::now();
    for _ in 0..60 {
        w.step();
    }
    let tick = start.elapsed() / 60;
    if load > Duration::from_millis(150) || tick > Duration::from_micros(400) {
        println!("{} {mode:?}: loads in {load:?}, {tick:?} per tick", i.id);
    }
    assert!(load < Duration::from_secs(3) && tick < Duration::from_millis(8), "{} {mode:?}: {load:?}, {tick:?}", i.id);
}

#[test]
fn bases_of_missing_teams_are_left_out() {
    let m = Map::parse("m", "d 1 10 10\nd 2 20 10\nd 3 20 20\nl 1 2\nl 2 3\nl 3 1\nz 1 2 3\n\
        d 4 40 10 3\nd 5 50 10 3\nd 6 50 20 3\nl 4 5\nl 5 6\nl 6 4\nz 4 5 6\nd 7 80 80 14").unwrap();
    assert_eq!((m.teams(), m.for_teams(2).dots.len(), m.for_teams(2).zones.len()), (2, 7, 2));
    let ffa = m.for_teams(0);
    assert_eq!((ffa.dots.len(), ffa.lines.len(), ffa.zones.len()), (4, 3, 1));
    assert!(ffa.dots.iter().all(|d| d.owner == 1), "color 14 is decoration");
    assert_eq!(library::get("superlargehex").unwrap().bounds.shape, Shape::Hexagon);
}

/// Small Defuse maps used to be offered for 1v1 as well.
#[test]
fn only_arenas_are_offered_for_1v1() {
    let duel: Vec<&str> = library::infos().iter().filter(|i| !i.generated && i.modes.contains(&4)).map(|i| i.id.as_str()).collect();
    assert_eq!(duel, ["arena", "whirlpool"]);
    for i in library::infos().iter().filter(|i| i.bombs > 0) {
        assert_eq!(i.modes, [2], "{} is only for Defuse", i.id);
    }
}

#[test]
fn maps_with_team_bases_are_not_offered_for_ffa() {
    for i in library::infos().iter().filter(|i| i.bombs == 0) {
        assert_eq!(i.modes.contains(&0), i.teams == 0, "{}", i.id);
        assert!(i.modes.contains(&1), "{}", i.id);
    }
}
