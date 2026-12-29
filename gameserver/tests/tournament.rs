//! Resets, ends and player stats of tournaments.
use bytes::Bytes;
use defly::maps::Map;
use defly::room::{Config, Mode, World, CAUSE_BULLET};
use defly::stats::{csv, Record};
use tokio::sync::mpsc::{channel, Receiver};

fn world(mode: Mode, change: impl Fn(&mut Config)) -> World {
    let mut c = Config::new(mode, ["One", "Two"].map(|n| Map::empty(n, 100.0, 100.0)).to_vec());
    c.tournament = true;
    c.s.restart_delay = 5;
    c.s.team_count = 2;
    change(&mut c);
    World::new(c)
}
fn join(w: &mut World, name: &str, team: i32) -> (i32, Receiver<Bytes>) {
    let (tx, rx) = channel(20_000);
    let id = w.connect(Some(tx));
    w.message(id, &defly::proto::hello(name, 1));
    if team > 0 {
        let mut m = vec![8];
        m.extend(team.to_be_bytes());
        w.message(id, &m);
    }
    assert!(w.players[&id].alive);
    (id, rx)
}
fn run(w: &mut World, seconds: i32) {
    (0..seconds * 60).for_each(|_| w.step());
}
fn got(rx: &mut Receiver<Bytes>, op: u8) -> usize {
    std::iter::from_fn(|| rx.try_recv().ok()).filter(|b| b[0] == op).count()
}
/// Gives `owner` 81% of the map.
fn conquer(w: &mut World, owner: i32, by: i32) {
    let t = w.tick;
    let d = [(5.0, 5.0), (95.0, 5.0), (95.0, 95.0), (5.0, 95.0)].map(|p| w.t.add_dot(owner, by, p, 1, 0.0, t));
    for i in 0..4 {
        w.t.add_line(owner, by, d[i], d[(i + 1) % 4]);
    }
}
fn line<'a>(w: &'a World, name: &str) -> &'a Record {
    let all: Vec<_> = w.log.iter().filter(|r| r.name == name).collect();
    assert_eq!(all.len(), 1, "{name}");
    all[0]
}

#[test]
fn stats_go_on_after_a_reset_and_a_reconnect() {
    let mut w = world(Mode::Ffa, |_| {});
    let ((a, mut ax), (b, _bx)) = (join(&mut w, "anna", 0), join(&mut w, "ben", 0));
    run(&mut w, 4);
    w.kill(b, CAUSE_BULLET, a, a);
    conquer(&mut w, a, a);
    run(&mut w, 3);
    assert!(w.finished.is_some() && !w.over, "a win");
    run(&mut w, 6);
    assert!(w.players.is_empty() && w.finished.is_none() && w.t.zones.is_empty(), "a fresh map");
    assert_eq!(w.map.name, "Two", "maps take turns");
    let (mut votes, mut off) = (0, 0);
    while let Ok(p) = ax.try_recv() {
        (votes, off) = (votes + (p[0] == 48) as i32, off + (p[0] == 98) as i32);
    }
    assert_eq!((votes, off), (0, 1), "votes only exist in Defuse");

    let (a, _ax) = join(&mut w, "anna", 0);
    let (b, _bx) = join(&mut w, "ben", 0);
    w.kill(a, CAUSE_BULLET, b, b);
    run(&mut w, 2);
    w.record_all();
    let (x, y) = (line(&w, "anna"), line(&w, "ben"));
    assert_eq!((x.kills, x.deaths, x.plays), (1, 1, 2));
    assert_eq!((y.kills, y.deaths, y.plays), (1, 1, 2));
    assert!((80.9..81.1).contains(&x.max_area), "{}", x.max_area);
    assert!((11 * 60..=13 * 60).contains(&x.ticks), "{} ticks alive", x.ticks);
    assert!((6 * 60..=6 * 60 + 2).contains(&y.ticks), "{} ticks alive", y.ticks);
    // Two players may share a name while both are here.
    join(&mut w, "ben", 0);
    assert_eq!(w.log.iter().filter(|r| r.name == "ben").count(), 2);
}

#[test]
fn without_resets_a_win_changes_nothing() {
    for mode in [Mode::Ffa, Mode::Team] {
        let mut w = world(mode, |c| c.reset_on_win = false);
        let teams = if mode == Mode::Team { [2, 3] } else { [0, 0] };
        let ((a, mut ax), (b, _bx)) = (join(&mut w, "anna", teams[0]), join(&mut w, "ben", teams[1]));
        w.kill(b, CAUSE_BULLET, a, a);
        let owner = w.owner_of(&w.players[&a]);
        conquer(&mut w, owner, a);
        run(&mut w, 10);
        assert!(w.dominant == 0 && w.finished.is_none() && !w.t.zones.is_empty(), "{mode:?}");
        assert_eq!(got(&mut ax, 40), 0);
        w.message(b, &[4]);
        run(&mut w, 1);
        assert_eq!(line(&w, "ben").plays, 2, "{mode:?}: can come back");
    }
}

#[test]
fn a_win_resets_team_tournaments_too() {
    let mut w = world(Mode::Team, |_| {});
    let ((a, _ax), (b, _bx)) = (join(&mut w, "anna", 2), join(&mut w, "ben", 3));
    w.kill(b, CAUSE_BULLET, a, a);
    conquer(&mut w, 2, a);
    run(&mut w, 9);
    assert!(w.players.is_empty() && !w.over && w.t.zones.is_empty());
    assert_eq!(w.ranking()[0].kills, 1);
}

#[test]
fn time_or_an_admin_ends_it_and_nothing_counts_afterwards() {
    let mut w = world(Mode::Team, |c| (c.duration, c.organizer_code) = (Some(60 * 10), Some("CODE".into())));
    let ((a, mut ax), (b, _bx)) = (join(&mut w, "anna", 2), join(&mut w, "ben", 3));
    w.kill(a, CAUSE_BULLET, b, b);
    run(&mut w, 12);
    assert!(w.over && w.parked, "finished tournament parks immediately");
    assert_eq!(w.ranking()[0].name, "Red");
    let packets: Vec<Bytes> = std::iter::from_fn(|| ax.try_recv().ok()).collect();
    assert!(!packets.iter().any(|p| p[0] == 40), "it would congratulate everybody");
    assert!(packets.iter().any(|p| p[0] == 98), "sent home immediately");
    let before = w.log.iter().map(|r| (r.kills, r.plays, r.ticks)).collect::<Vec<_>>();
    w.message(a, &[4]);
    w.kill(b, CAUSE_BULLET, a, a);
    run(&mut w, 2);
    assert_eq!(w.log.iter().map(|r| (r.kills, r.plays, r.ticks)).collect::<Vec<_>>(), before);
    let (tx, _zx) = channel(20_000);
    let z = w.connect(Some(tx));
    w.message(z, &defly::proto::hello("late", 1));
    w.message(z, &[8, 0, 0, 0, 2]);
    assert!(!w.players.contains_key(&z), "nobody gets in any more");
    w.t.add_dot(3, b, (50.0, 50.0), 1, 0.0, 0);
    assert!(w.parked && w.log.len() == 2);
    assert!(w.players[&a].net.is_none() && w.players[&b].net.is_none() && !w.players.contains_key(&z));
    assert_eq!(w.t.dots.len(), 1, "everything stays");
    let (tick, at) = (w.tick, w.players[&a].p);
    run(&mut w, 60);
    assert!(w.tick > tick && w.players[&a].p == at && w.ranking()[0].name == "Red");

    // Only with the code can somebody still look around.
    let (tx, mut rx) = channel(20_000);
    let o = w.connect(Some(tx));
    w.message(o, &defly::proto::hello("admin", 1));
    let command = |code: &str| [&[128, 1, code.len() as u8][..], &code.bytes().flat_map(|b| [0, b]).collect::<Vec<_>>()].concat();
    w.message(o, &command("CODE"));
    run(&mut w, 2);
    assert!(w.players[&o].ghost);
    let seen: Vec<u8> = std::iter::from_fn(|| rx.try_recv().ok()).map(|b| b[0]).collect();
    for op in [2, 29, 4] {
        assert!(seen.contains(&op), "packet {op}");
    }
    let (tx, _rx) = channel(20_000);
    let o = w.connect(Some(tx));
    w.message(o, &defly::proto::hello("curious", 1));
    w.message(o, &command("WRONG"));
    assert!(!w.players.contains_key(&o));

    let mut w = world(Mode::Ffa, |_| {});
    join(&mut w, "anna", 0);
    run(&mut w, 100);
    assert!(!w.over, "no fixed end");
    w.end_tournament();
    assert!(w.over);
}

/// King of the hill: nobody is announced, and organizers find the final map.
#[test]
fn organizers_see_who_holds_the_hill_after_the_end() {
    let mut w = world(Mode::Team, |c| {
        c.organizer_code = Some("CODE".into());
        c.maps[0].koth = Some(defly::geom::Rect::around((50.0, 50.0), 10.0, 10.0));
    });
    let ((a, mut ax), (b, _bx)) = (join(&mut w, "anna", 2), join(&mut w, "ben", 3));
    let d: Vec<i32> = [(35.0, 35.0), (62.0, 35.0), (62.0, 62.0), (35.0, 62.0)].iter().map(|p| w.t.add_dot(3, b, *p, 1, 0.0, 0)).collect();
    for i in 0..4 {
        w.t.add_line(3, b, d[i], d[(i + 1) % 4]);
    }
    run(&mut w, 1);
    w.end_tournament();
    let sent: Vec<Bytes> = std::iter::from_fn(|| ax.try_recv().ok()).collect();
    assert!(sent.iter().any(|p| p[0] == 56), "players see the hill of the map without a setting");
    let text = |p: &Bytes| p[6..].chunks(2).map(|c| c[1] as char).collect::<String>();
    let banners: Vec<String> = sent.iter().filter(|p| p[0] == 41 && p[1..5] == (-2i32).to_be_bytes()).map(text).collect();
    assert_eq!(banners.last().map(|b| b.as_str()), Some("The tournament is over"), "nobody is declared the winner");
    assert_eq!((sent.iter().filter(|p| p[0] == 98).count(), w.players[&a].net.is_none()), (1, true), "sent home at once");

    let (tx, mut rx) = tokio::sync::mpsc::channel(20_000);
    let o = w.connect(Some(tx));
    w.message(o, &defly::proto::hello("org", 1));
    let mut m = vec![128, 1, 4];
    "CODE".encode_utf16().for_each(|c| m.extend(c.to_be_bytes()));
    w.message(o, &m);
    run(&mut w, 1);
    let ops: Vec<u8> = std::iter::from_fn(|| rx.try_recv().ok()).map(|p| p[0]).collect();
    assert!(ops.contains(&56) && ops.contains(&2) && !ops.contains(&98), "sees the hill and stays: {ops:?}");
    let zone = w.t.zone_at((50.0, 50.0), |_| true).expect("the area is still there");
    assert_eq!(zone.owner, 3);
}

#[test]
fn the_ranking_goes_by_kills_minus_deaths() {
    let mut w = world(Mode::Ffa, |c| c.reset_on_win = false);
    let ids = ["anna", "ben", "cleo", "dora"].map(|n| join(&mut w, n, 0));
    conquer(&mut w, ids[2].0, ids[2].0);
    w.record_all();
    for (r, (kills, deaths, score)) in w.log.iter_mut().zip([(3, 3, 5), (2, 1, 5), (0, 0, 5), (0, 0, 900)]) {
        (r.kills, r.deaths, r.max_score) = (kills, deaths, score);
    }
    let names: Vec<String> = w.ranking().into_iter().map(|s| s.name).collect();
    assert_eq!(names, ["ben", "anna", "dora", "cleo"], "ties go by kills, then score");
}

#[test]
fn old_results_keep_their_territory() {
    let old_standing: defly::stats::Standing =
        serde_json::from_str(r#"{"name":"Team","players":[],"kills":0,"deaths":0,"score":0,"held":0,"land":42.5}"#).unwrap();
    assert_eq!(old_standing.territory, 42.5);
    let new_standing = serde_json::to_value(old_standing).unwrap();
    assert_eq!(new_standing["territory"], 42.5);
    assert!(new_standing.get("land").is_none());
}

#[test]
fn table_for_spreadsheets() {
    let r = |name: &str, seconds: i64, kills, plays| Record {
        name: name.into(), dots: 5, kills, plays, max_level: 32, max_area: 7.698, max_score: 12312, ticks: seconds * 60, ..Default::default()
    };
    let text = csv(&[r("=1+1", 61, 0, 1), r("a \"b\", c", 3725, 78, 57), r("👑", 5, 1, 3)]);
    let lines: Vec<&str> = text.lines().collect();
    assert_eq!(lines[0], "nickname,dot_destroyed,kills,max_level,plays,max_area_pct,max_score,playtime,kills_plays_ratio,kills_minus_plays");
    assert_eq!(lines[1], "\"a \"\"b\"\", c\",5,78,32,57,7.7,12312.0,01:02:05,1.3684,21");
    assert_eq!(lines[2], "'=1+1,5,0,32,1,7.7,12312.0,00:01:01,0.0000,-1");
    assert_eq!(lines[3], "👑,5,1,32,3,7.7,12312.0,00:00:05,0.3333,-2");
}
