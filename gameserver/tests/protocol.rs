//! Packets that only appear in special situations, checked at the offsets the
//! client (`src/scripts.js`) reads them from.
use bytes::Bytes;
use defly::consts::*;
use defly::maps::Map;
use defly::modes::Phase;
use defly::room::{Config, Mode, World, CAUSE_BULLET};
use tokio::sync::mpsc::{channel, Receiver};

fn i32_at(b: &[u8], i: usize) -> i32 {
    i32::from_be_bytes(b[i..i + 4].try_into().unwrap())
}
fn f32_at(b: &[u8], i: usize) -> f32 {
    f32::from_be_bytes(b[i..i + 4].try_into().unwrap())
}
fn text_at(b: &[u8], i: usize) -> String {
    let u: Vec<u16> = (0..b[i] as usize).map(|k| u16::from_be_bytes([b[i + 1 + k * 2], b[i + 2 + k * 2]])).collect();
    String::from_utf16(&u).unwrap()
}
fn field(name: &str, w: f64, h: f64) -> Map {
    Map::empty(name, w, h)
}

struct Client {
    id: i32,
    rx: Receiver<Bytes>,
}
impl Client {
    fn join(w: &mut World, name: &str) -> Client {
        let (tx, rx) = channel(20_000);
        let id = w.connect(Some(tx));
        w.message(id, &defly::proto::hello(name, 1));
        Client { id, rx }
    }
    /// Everything received since the last call.
    fn read(&mut self) -> Vec<Bytes> {
        std::iter::from_fn(|| self.rx.try_recv().ok()).collect()
    }
    fn only(&mut self, op: u8) -> Vec<Bytes> {
        self.read().into_iter().filter(|b| b[0] == op).collect()
    }
}
fn organizer(w: &mut World, id: i32, cmd: u8, code: &str) {
    let mut m = vec![128, cmd, code.len() as u8];
    code.encode_utf16().for_each(|c| m.extend(c.to_be_bytes()));
    w.message(id, &m);
}
fn pick(w: &mut World, id: i32, team: i32) {
    let mut m = vec![8];
    m.extend(team.to_be_bytes());
    w.message(id, &m);
}
fn steps(w: &mut World, n: i32) {
    (0..n).for_each(|_| w.step());
}

#[test]
fn admin_chat_line_is_red_and_prefixed() {
    let packet = World::admin_line("<hello>");
    assert_eq!(packet[0], 41);
    assert_eq!(i32_at(&packet, 1), -1);
    assert_eq!(text_at(&packet, 5), "Admin: &lt;hello&gt;");
}

#[test]
fn organizer_chat_is_red_and_prefixed() {
    let mut cfg = Config::new(Mode::Ffa, vec![field("f", 400.0, 200.0)]);
    cfg.organizer_code = Some("CODE".into());
    cfg.tournament = true;
    let mut w = World::new(cfg);
    let mut player = Client::join(&mut w, "Player");
    steps(&mut w, 2);
    let mut organizer_client = Client::join(&mut w, "Owner");
    organizer(&mut w, organizer_client.id, 1, "CODE");
    player.read();
    organizer_client.read();

    let chat = defly::proto::W::op(10).str("<hello>").into_vec();
    w.message(organizer_client.id, &chat);

    let packet = player.only(41).pop().expect("organizer chat reaches players");
    assert_eq!(i32_at(&packet, 1), -1);
    assert_eq!(text_at(&packet, 5), "Admin: &lt;hello&gt;");
}

/// Closes a triangle of towers and walls for `owner`.
fn triangle(w: &mut World, owner: i32, by: i32, at: (f64, f64), size: f64) -> Vec<i32> {
    let t = w.tick;
    let d: Vec<i32> = [(0.0, 0.0), (size, 0.0), (0.0, size)].iter()
        .map(|o| w.t.add_dot(owner, by, (at.0 + o.0, at.1 + o.1), 1, 0.0, t)).collect();
    for i in 0..3 {
        w.t.add_line(owner, by, d[i], d[(i + 1) % 3]);
    }
    d
}

/// Capture the left side of a 60 by 30 field.
fn capture_strip(w: &mut World, id: i32, width: f64) {
    let owner = w.owner_id(id);
    let d = [(0.0, 0.0), (width, 0.0), (width, 30.0), (0.0, 30.0)]
        .map(|p| w.t.add_dot(owner, id, p, 1, 0.0, w.tick));
    for i in 0..4 {
        w.t.add_line(owner, id, d[i], d[(i + 1) % 4]);
    }
}

#[test]
fn solo_capture_wins_without_a_kill_prompt() {
    for mode in [Mode::Ffa, Mode::Team] {
        for width in [47.0, 48.0, 60.0] {
            let mut cfg = Config::new(mode, vec![Map::open_field(60.0, 30.0, 0)]);
            cfg.s.bots = 0;
            cfg.s.respawn_xp = 10500;
            let mut w = World::new(cfg);
            let mut a = Client::join(&mut w, "solo");
            if mode == Mode::Team {
                pick(&mut w, a.id, 2);
            }
            assert!(w.players[&a.id].alive);
            a.read();
            capture_strip(&mut w, a.id, width);
            steps(&mut w, LEADERBOARD_INTERVAL);
            let packets = a.read();
            let win = packets.iter().position(|p| p[0] == 40);
            assert_eq!(win.is_some(), width >= 48.0, "{mode:?}, width {width}");
            if let Some(win) = win {
                let score = packets[..win].iter().find(|p| p[0] == 11).expect("final stats before victory");
                assert_eq!(f32_at(score, 9), (width * 30.0) as f32);
                assert!(!packets.iter().any(|p| p[0] == 54));
            }
        }
    }
}

#[test]
fn capture_waits_for_a_live_rival_but_not_one_who_left() {
    let mut w = World::new(Config::new(Mode::Ffa, vec![field("f", 60.0, 30.0)]));
    let mut a = Client::join(&mut w, "leader");
    let b = Client::join(&mut w, "rival");
    w.players.get_mut(&a.id).unwrap().p = (10.0, 15.0);
    w.players.get_mut(&b.id).unwrap().p = (55.0, 15.0);
    capture_strip(&mut w, a.id, 48.0);
    steps(&mut w, LEADERBOARD_INTERVAL);
    assert!(w.finished.is_none() && w.players[&b.id].alive);
    assert_eq!(a.only(54).len(), 1);
    w.leave(b.id);
    steps(&mut w, LEADERBOARD_INTERVAL);
    assert_eq!(a.only(40).len(), 1);
}

#[test]
fn no_room_to_spawn_asks_the_client_to_retry() {
    let mut w = World::new(Config::new(Mode::Ffa, vec![field("tiny", 20.0, 20.0)]));
    let mut a = Client::join(&mut w, "a");
    let mut b = Client::join(&mut w, "b");
    // Fill the map with an area, so that nobody else fits.
    w.players.get_mut(&a.id).unwrap().p = (1.0, 1.0);
    let d: Vec<i32> = [(0.1, 0.1), (19.9, 0.1), (19.9, 19.9), (0.1, 19.9)].iter().map(|p| w.t.add_dot(a.id, a.id, *p, 1, 0.0, 0)).collect();
    for i in 0..4 {
        w.t.add_line(a.id, a.id, d[i], d[(i + 1) % 4]);
    }
    assert!(a.read().iter().any(|p| p[0] == 2));
    b.read();
    let mut c = Client::join(&mut w, "c");
    let got = c.read();
    assert_eq!(got.iter().map(|p| p[0]).collect::<Vec<_>>(), [1], "a newcomer reconnects");
    assert!(!w.players[&c.id].joined);
    assert!(w.crowded(), "the next one goes to another room");
    // Somebody who died asks to respawn instead, and stays in the game.
    w.kill(b.id, 3, a.id, 0);
    b.read();
    w.message(b.id, &[4, 0, 0, 0, 1]);
    assert_eq!(b.read().last().unwrap()[..], [1]);
    assert!(w.players[&b.id].joined);
    w.tick += TURNED_AWAY;
    assert!(!w.crowded(), "after a while this one gets another chance");
}

#[test]
fn minimap_sends_changes_and_flashes_losses() {
    let mut w = World::new(Config::new(Mode::Ffa, vec![field("wide", 400.0, 100.0)]));
    let mut a = Client::join(&mut w, "a");
    assert_eq!(a.only(36), [Bytes::from_static(&[36])]);
    let id = a.id;
    let d = triangle(&mut w, id, id, (300.0, 60.0), 30.0);
    w.flush_events(0);
    steps(&mut w, 60);
    let won = a.only(31);
    assert_eq!((won.len(), i32_at(&won[0], 1)), (1, id));
    let cells: Vec<&[u8]> = won[0][5..].chunks(3).collect();
    // The client's canvas is 96 wide and ceil(96 / 400 * 100) = 24 high.
    assert!(cells.iter().all(|c| c.len() == 3 && (14..=21).contains(&c[0]) && c[1] >= 72 && c[1] <= c[2] && c[2] <= 80), "{cells:?}");
    w.t.destroy_dot(d[0], 0);
    w.flush_events(0);
    steps(&mut w, 60);
    let lost = a.only(31);
    assert_eq!((lost.len(), i32_at(&lost[0], 1)), (1, -id));
    assert_eq!(lost[0][5..], won[0][5..]);
    steps(&mut w, 60);
    assert!(a.only(31).is_empty(), "nothing changed");
}

#[test]
fn a_destroyed_tower_tells_where_it_was() {
    let mut w = World::new(Config::new(Mode::Ffa, vec![field("f", 800.0, 800.0)]));
    let mut a = Client::join(&mut w, "a");
    let dot = w.t.add_dot(77, 77, (12.0, 700.0), 1, 0.0, 0);
    w.t.destroy_dot(dot, 5);
    w.flush_events(0);
    let p = &a.only(9)[0];
    assert_eq!((p.len(), i32_at(p, 1), i32_at(p, 5), i32_at(p, 9)), (21, dot, 5, 77));
    assert_eq!((f32_at(p, 13), f32_at(p, 17)), (12.0, 700.0));
}

#[test]
fn maps_are_voted_for() {
    let maps = ["One", "Two", "<Three>"].map(|n| field(n, 200.0, 200.0)).to_vec();
    let mut w = World::new(Config::new(Mode::Defuse, maps));
    let mut a = Client::join(&mut w, "a");
    let mut b = Client::join(&mut w, "b");
    pick(&mut w, a.id, 2);
    pick(&mut w, b.id, 3);
    w.message(a.id, &[13, 2]); // Too early, must not count.
    w.open_vote();
    let p = &a.only(48)[0];
    assert_eq!(p[1], 2);
    let mut at = 2;
    let mut list = vec![];
    for _ in 0..p[1] {
        list.push((p[at], text_at(p, at + 1)));
        at += 2 + p[at + 1] as usize * 2;
    }
    assert_eq!(at, p.len());
    assert_eq!(list, [(1, "Two".into()), (2, "Three".into())]);
    assert_eq!(b.only(48).len(), 1);
    w.message(a.id, &[13, 2]);
    w.message(b.id, &[13, 99]); // Not on the ballot.
    w.next_map();
    assert_eq!(w.map.name, "Three");
    w.open_vote();
    assert_eq!(w.ballot, [0, 1]);
    w.message(a.id, &[13, 2]); // Cannot vote to replay the current map.
    w.next_map();
    assert_eq!(w.map.name, "One", "without votes the rotation goes on");
}

#[test]
fn defuse_votes_after_each_practice_round_and_every_fifth_competitive_round() {
    let maps = ["One", "Two", "Three"].map(|n| field(n, 200.0, 200.0)).to_vec();
    let mut cfg = Config::new(Mode::Defuse, maps);
    cfg.s.defuse_timer_starting = 1;
    cfg.s.defuse_timer_playing = 1;
    cfg.s.defuse_timer_ending = 1;
    let mut w = World::new(cfg);
    let mut a = Client::join(&mut w, "a");
    pick(&mut w, a.id, 2);
    steps(&mut w, 2 * TICK_RATE);
    assert!(a.only(48).is_empty(), "no vote on joining or during practice");
    steps(&mut w, 1);
    assert_eq!(a.only(48).len(), 1);
    assert_eq!(w.ballot, [1, 2]);
    w.message(a.id, &[13, 2]);
    steps(&mut w, 10 * TICK_RATE);
    assert_eq!(w.map.name, "Three", "the solo player chose the next practice map");
    assert!(w.ballot.is_empty());
    steps(&mut w, 2 * TICK_RATE);
    assert_eq!(a.only(48).len(), 1);
    assert_eq!(w.ballot, [0, 1]);
    w.message(a.id, &[13, 0]);
    // The other team joins during the vote. Start round one on the selected map.
    let b = Client::join(&mut w, "b");
    pick(&mut w, b.id, 3);
    steps(&mut w, 1);
    assert!(w.ballot.is_empty());
    assert_eq!((w.round.number, w.map.name.as_str()), (1, "One"));
    steps(&mut w, 14 * TICK_RATE - 1);
    assert!(a.only(48).is_empty(), "no vote before the end of round five");
    steps(&mut w, 1);
    assert_eq!(a.only(48).len(), 1);
    assert_eq!(w.ballot, [1, 2]);
    w.message(a.id, &[13, 2]);
    steps(&mut w, 10 * TICK_RATE);
    assert_eq!(w.map.name, "Three");
    assert!(w.ballot.is_empty());
}

#[test]
fn team_choice_knows_names_and_event_looks() {
    let mut cfg = Config::new(Mode::Team, vec![field("f", 400.0, 400.0)]);
    cfg.s.team_count = 2;
    cfg.s.team_names = vec!["Foxes".into(), "Owls".into()];
    cfg.s.team_colors = vec![5, 9];
    cfg.s.random_skins = vec![3, 12];
    cfg.s.disable_teammates_positions = true;
    let mut w = World::new(cfg);
    let mut a = Client::join(&mut w, "anna");
    let got = a.read();
    assert_eq!(got.iter().map(|p| p[0]).collect::<Vec<_>>(), [64, 57, 59, 35], "looks come before the first list");
    assert_eq!((text_at(&got[0], 1), text_at(&got[1], 1), text_at(&got[2], 1)), ("3 12".into(), "5-9".into(), "Foxes;Owls".into()));
    pick(&mut w, a.id, 2);
    let init = a.only(2);
    assert_eq!(init[0][82], 1, "option flags");
    let mut b = Client::join(&mut w, "ben");
    let got = b.read();
    let meta = got.iter().position(|p| p[0] == 29 && text_at(p, 5) == "anna").expect("name of a member");
    assert!(meta < got.iter().position(|p| p[0] == 35).unwrap());
    assert!(!got.iter().any(|p| p[0] == 2));
}

#[test]
fn organizer_camera_has_no_name_or_badge() {
    for mode in [Mode::Ffa, Mode::Team] {
        let mut cfg = Config::new(mode, vec![field("f", 400.0, 200.0)]);
        cfg.tournament = true;
        cfg.organizer_code = Some("CODE".into());
        let mut w = World::new(cfg);
        let mut o = Client::join(&mut w, "Player");
        w.step();
        organizer(&mut w, o.id, 1, "CODE");
        steps(&mut w, 3);
        let got = o.read();
        assert_eq!(got.iter().filter(|p| p[0] == 2).count(), 1, "no ordinary spawn first");
        let camera = got.iter().find(|p| p[0] == 29 && i32_at(p, 1) == o.id).unwrap();
        assert_eq!(text_at(camera, 5), "");
        assert_eq!(camera.last(), Some(&0));
        assert!(w.players[&o.id].ghost && !w.players[&o.id].alive && w.log.is_empty());
    }
}

#[test]
fn organizer_watches_and_restarts() {
    let mut cfg = Config::new(Mode::Ffa, vec![field("f", 400.0, 200.0)]);
    cfg.organizer_code = Some("CODE".into());
    cfg.tournament = true;
    let mut w = World::new(cfg);
    let mut a = Client::join(&mut w, "a");
    let b = Client::join(&mut w, "b");
    let mut o = Client::join(&mut w, "org");
    let id = o.id;
    steps(&mut w, 2); // Also support switching to organizer after a normal spawn.
    let guess = Client::join(&mut w, "guess");
    organizer(&mut w, guess.id, 1, "WRONG");
    assert!(!w.players.contains_key(&guess.id), "the client could not play any more");
    a.read();
    organizer(&mut w, id, 1, "CODE");
    assert_eq!(i32_at(&a.only(52)[0], 1), id, "others clear what the organizer had built");
    let got = o.read();
    let init = got.iter().rfind(|p| p[0] == 2).unwrap();
    assert_eq!(i32_at(init, 73), MAP_OWNER, "flies through walls on the client");
    assert_eq!(got.iter().rfind(|p| p[0] == 37).unwrap().len(), 1);

    let lines: Vec<String> = got.iter().filter(|p| p[0] == 41).map(|p| text_at(p, 5)).collect();
    for key in ["O: ", "R: ", "T: ", "M or F: ", "I: ", "N: "] {
        assert!(lines.iter().any(|l| l.contains(key)), "{key} is explained");
    }
    assert!(!lines.iter().any(|l| l.contains("H: ")), "there are no teams to list");

    // Own position comes first, and everybody is visible from anywhere.
    steps(&mut w, 8);
    let pos = o.only(4).pop().unwrap();
    assert_eq!((i16::from_be_bytes([pos[5], pos[6]]), i32_at(&pos, 7)), (3, id));

    // The minimap of an organizer is 256 wide: ceil(256 / 400 * 200) = 128 high.
    triangle(&mut w, a.id, a.id, (350.0, 150.0), 40.0);
    w.flush_events(0);
    steps(&mut w, 60);
    let map = o.only(31);
    assert_eq!(i32_at(&map[0], 1), a.id);
    assert!(map[0][5..].chunks(3).all(|c| (96..128).contains(&c[0]) && c[1] >= 224));

    organizer(&mut w, id, 2, "");
    assert_eq!(i32_at(&o.only(28)[0], 1), a.id);
    organizer(&mut w, id, 5, "");
    assert_eq!(i32_at(&o.only(28)[0], 1), b.id, "moves on to somebody else");
    // No packet 58: the client would draw dots, which streams of the live game do not show.
    w.message(b.id, &[16]);
    steps(&mut w, 20);
    assert!(o.only(58).is_empty());
    w.kill(b.id, 3, a.id, 0);
    let got = o.read();
    let gone = got.iter().position(|p| p[0] == 28 && i32_at(p, 1) == 0).expect("told that the player is gone");
    assert!(got.iter().position(|p| p[0] == 10).unwrap() < gone);
    assert_eq!(w.players[&id].spectate, 0);

    organizer(&mut w, id, 6, "");
    assert!(w.t.zones.is_empty() && w.players[&b.id].alive && w.players[&id].ghost);
    assert_eq!(o.read().iter().filter(|p| p[0] == 2).count(), 1);
}

#[test]
fn organizers_fly_three_times_as_fast_and_see_the_map_in_time() {
    let mut cfg = Config::new(Mode::Ffa, vec![field("f", 400.0, 200.0)]);
    cfg.organizer_code = Some("CODE".into());
    cfg.tournament = true;
    let mut w = World::new(cfg);
    let mut a = Client::join(&mut w, "a");
    steps(&mut w, 2);
    let speed = |c: &mut Client| {
        let init = c.only(2).pop().unwrap();
        [37, 41, 45].map(|i| f32_at(&init, i))
    };
    let normal = speed(&mut a);
    let mut o = Client::join(&mut w, "org");
    organizer(&mut w, o.id, 1, "CODE");
    assert_eq!(speed(&mut o), normal.map(|v| v * 3.0), "the client predicts the same flight");

    // Towers all along the way.
    for x in 0..12 {
        triangle(&mut w, a.id, a.id, (20.0 + x as f64 * 30.0, 100.0), 6.0);
    }
    w.flush_events(0);
    w.players.get_mut(&o.id).unwrap().p = (10.0, 100.0);
    steps(&mut w, 2);
    let from = w.players[&o.id].p.0;
    let mut right = vec![2, 2];
    right.extend([0; 18]);
    for _ in 0..15 {
        w.message(o.id, &right);
        for _ in 0..TICK_RATE {
            w.step();
            let p = w.players[&o.id].p;
            let known = &w.players[&o.id].net.as_ref().unwrap().dots;
            for d in w.t.dots.values() {
                let on_screen = (d.p.0 - p.0).abs() < VIEW_WIDTH / 2.0 + 5.0;
                assert!(!on_screen || known.contains(&d.id), "tower {} is missing at {p:?}", d.id);
            }
        }
    }
    let flown = w.players[&o.id].p.0 - from;
    let expected = normal[0] as f64 * 3.0 * 15.0;
    assert!((flown - expected).abs() < 5.0, "flew {flown}, not {expected}");
}

#[test]
fn defuse_kill_is_worth_1000_and_the_rest_may_practise() {
    let map = Map::parse("d", "MAP_WIDTH 120\nMAP_HEIGHT 80\nBOMB 0 60 20 6\nBOMB 1 60 60 6\nBOMB 2 10 10 6").unwrap();
    assert_eq!(map.bombs.len(), 2);
    let mut w = World::new(Config::new(Mode::Defuse, vec![map.clone(), map]));
    let mut a = Client::join(&mut w, "a");
    let b = Client::join(&mut w, "b");
    pick(&mut w, a.id, 2);
    pick(&mut w, b.id, 3);
    steps(&mut w, 11 * TICK_RATE);
    a.read();
    w.kill(b.id, 1, a.id, a.id);
    assert_eq!(w.players[&a.id].score, 1500, "1000 for the kill, 500 for winning the round");
    steps(&mut w, 2);
    let end = a.read().into_iter().rfind(|p| p[0] == 44).unwrap();
    assert_eq!((end[1], end[6], end[7]), (3, 2, 1));
    // The other team leaves during the break: a practice round starts, which
    // nobody wins just because the other team is empty.
    w.leave(b.id);
    steps(&mut w, 25 * TICK_RATE);
    let phases: Vec<u8> = a.read().iter().filter(|p| p[0] == 44).map(|p| p[1]).collect();
    assert_eq!(phases, [1, 2]);
    assert!(!w.frozen(&w.players[&a.id]));
}

#[test]
fn challenges_disappear_with_the_challenger() {
    let mut w = World::new(Config::new(Mode::Duel, vec![field("arena", 60.0, 60.0)]));
    let a = Client::join(&mut w, "a");
    let mut b = Client::join(&mut w, "b");
    let mut m = vec![14];
    m.extend(b.id.to_be_bytes());
    w.message(a.id, &m);
    let p = &b.only(62)[0];
    assert_eq!((i32_at(p, 1), i32_at(p, 5), i32_at(p, 9)), (a.id, 1, a.id));
    w.leave(a.id);
    let got = b.read();
    let list = got.iter().position(|p| p[0] == 62).unwrap();
    assert_eq!((i32_at(&got[list], 1), i32_at(&got[list], 5)), (0, 0));
    assert!(list < got.iter().position(|p| p[0] == 61).unwrap(), "while the client still knows the name");
}

#[test]
fn only_error_codes_the_client_knows() {
    use defly::territory::BuildError::*;
    for e in [CrossesWall, TooCloseToDot, TooLong, EnemyDot, TooCloseToWall, RouteTooLong] {
        assert!((1..=5).contains(&e.code()));
    }
}

const BOMBS: &str = "MAP_WIDTH 120\nMAP_HEIGHT 80\nBOMB 0 60 20 6\nBOMB 1 60 60 6\nd 1 5 5\nd 2 9 5\nl 1 2";
fn actions(p: &[Bytes]) -> Vec<(u8, u8, i32)> {
    p.iter().filter(|p| p[0] == 45).map(|p| (p[1], p[2], i32_at(p, 3))).collect()
}
fn fly(w: &mut World, id: i32, on: bool) {
    let mut m = vec![2, if on { 2 } else { 0 }];
    m.extend([0; 14]);
    w.message(id, &m);
}

#[test]
fn defuse_alone_has_a_countdown_and_a_bomb() {
    let mut w = World::new(Config::new(Mode::Defuse, vec![Map::parse("d", BOMBS).unwrap()]));
    let mut a = Client::join(&mut w, "a");
    pick(&mut w, a.id, 3);
    steps(&mut w, 2);
    let start = a.read().into_iter().rfind(|p| p[0] == 44).expect("a countdown");
    assert_eq!((start[1], f32_at(&start, 2)), (1, 10.0));
    steps(&mut w, 11 * TICK_RATE);
    w.players.get_mut(&a.id).unwrap().p = (60.0, 21.0);
    fly(&mut w, a.id, false);
    steps(&mut w, TICK_RATE);
    fly(&mut w, a.id, true);
    steps(&mut w, 2);
    assert_eq!(actions(&a.read()), [(0, 0, 5000), (1, 0, 0)], "moving cancels it");
    fly(&mut w, a.id, false);
    w.players.get_mut(&a.id).unwrap().p = (60.0, 60.0);
    steps(&mut w, 6 * TICK_RATE);
    let got = a.read();
    assert_eq!(actions(&got), [(0, 1, 5000), (2, 1, 0)]);
    assert!(got.iter().any(|p| p[0] == 44 && p[1] == 4 && f32_at(p, 2) == 60.0));
    // Somebody joins the other team: the real game begins.
    let mut b = Client::join(&mut w, "b");
    pick(&mut w, b.id, 2);
    steps(&mut w, 2);
    assert_eq!(b.read().into_iter().rfind(|p| p[0] == 44).unwrap()[1], 1);
    assert!([a.id, b.id].iter().all(|i| w.players[i].alive && w.players[i].gear.money == 1000));
}

#[test]
fn defusing_takes_ten_seconds_and_the_bomb_clears_the_map() {
    for defused in [true, false] {
        let mut w = World::new(Config::new(Mode::Defuse, vec![Map::parse("d", BOMBS).unwrap()]));
        let (red, mut blue) = (Client::join(&mut w, "r"), Client::join(&mut w, "b"));
        pick(&mut w, red.id, 3);
        pick(&mut w, blue.id, 2);
        steps(&mut w, 11 * TICK_RATE);
        w.players.get_mut(&red.id).unwrap().p = (60.0, 20.0);
        steps(&mut w, 6 * TICK_RATE);
        w.t.add_dot(2, blue.id, (30.0, 40.0), 1, 0.0, 0);
        w.t.add_dot(3, red.id, (90.0, 40.0), 1, 0.0, 0);
        let mut late = Client::join(&mut w, "l");
        pick(&mut w, late.id, 2);
        assert_eq!(actions(&late.read()), [(0, 0, 1), (2, 0, 0)], "newcomers see the bomb");
        w.players.get_mut(&red.id).unwrap().p = (100.0, 70.0);
        blue.read();
        w.players.get_mut(&blue.id).unwrap().p = (60.0, 20.0);
        steps(&mut w, 9 * TICK_RATE);
        if !defused {
            w.players.get_mut(&blue.id).unwrap().p = (30.0, 60.0);
        }
        steps(&mut w, 2 * TICK_RATE);
        assert_eq!(actions(&blue.read()), [(0, 0, 10000), (if defused { 1 } else { 2 }, 0, 0)], "the spot stays marked until the bomb is defused");
        if !defused {
            steps(&mut w, 60 * TICK_RATE);
            assert!(w.t.dots.len() == 2 && w.t.dots.values().all(|d| d.owner == 1), "only the map is left");
        }
        let money = |i: i32| w.players[&i].gear.money;
        // 1000 at the start, 1000 for planting, 4000 for defusing, 2000 for the explosion, 1000 for losing.
        assert_eq!((money(red.id), money(blue.id)), if defused { (3000, 5000) } else { (4000, 2000) });
    }
}

/// Measured in the live game on 2026-12-23: ticks between shots, bullets per shot,
/// speed, lifetime and the largest deviation in degrees.
#[test]
fn vehicles_shoot_as_in_the_live_game() {
    let map = Map::parse("d", "MAP_WIDTH 120\nMAP_HEIGHT 80\nBOMB 0 60 20 6\nBOMB 1 60 60 6").unwrap();
    let mut w = World::new(Config::new(Mode::Defuse, vec![map.clone(), map]));
    let mut a = Client::join(&mut w, "a");
    let b = Client::join(&mut w, "b");
    pick(&mut w, a.id, 2);
    pick(&mut w, b.id, 3);
    // Buying still works long after the round started.
    steps(&mut w, 30 * TICK_RATE);
    let live = [(45, 1, 10.0, 112, 0.0), (60, 5, 10.0, 75, 30.0), (30, 1, 11.25, 100, 10.0), (45, 1, 12.5, 125, 5.0), (12, 1, 10.0, 87, 15.0), (120, 1, 20.0, 150, 1.0)];
    for (v, (reload, bullets, speed, life, spread)) in live.into_iter().enumerate() {
        w.players.get_mut(&a.id).unwrap().gear.money = 5000;
        w.trade(a.id, v as u8, false);
        assert_eq!(w.players[&a.id].gear.vehicle, v as u8);
        steps(&mut w, 125);
        a.read();
        w.players.get_mut(&a.id).unwrap().input.shoot = true;
        steps(&mut w, 10 * reload);
        w.players.get_mut(&a.id).unwrap().input.shoot = false;
        let f = |m: &[u8], i: usize| f32::from_be_bytes(m[i..i + 4].try_into().unwrap()) as f64;
        let mut seen = std::collections::HashSet::new();
        let shots: Vec<(i32, f64, f64, i32)> = a.only(13).iter().filter(|m| seen.insert(i32_at(m, 5)))
            .map(|m| (i32_at(m, 1), f(m, 25).hypot(f(m, 29)), f(m, 29).atan2(f(m, 25)).to_degrees(), i32_at(m, 33))).collect();
        assert_eq!(shots.len(), 10 * bullets, "vehicle {v}");
        assert!(shots.chunks(bullets).collect::<Vec<_>>().windows(2).all(|s| s[1][0].0 - s[0][0].0 == reload), "vehicle {v}");
        assert!(shots.iter().all(|s| (s.1 - speed).abs() < 1e-3 && s.3 == life && s.2.abs() <= spread + 1e-3), "vehicle {v}: {shots:?}");
        let widest = shots.iter().map(|s| s.2.abs()).fold(0.0, f64::max);
        assert!(widest >= spread * 0.3, "vehicle {v}: {widest}");
    }
}

/// In the live game, bullets keep flying during the countdown.
#[test]
fn shots_during_the_defuse_countdown_do_no_harm() {
    let map = Map::parse("d", "MAP_WIDTH 120\nMAP_HEIGHT 80\nBOMB 0 60 20 6\nBOMB 1 60 60 6").unwrap();
    let mut w = World::new(Config::new(Mode::Defuse, vec![map.clone(), map]));
    let mut a = Client::join(&mut w, "a");
    let b = Client::join(&mut w, "b");
    pick(&mut w, a.id, 2);
    pick(&mut w, b.id, 3);
    let phase = |w: &World| w.round.phase as u8;
    while phase(&w) != 1 { steps(&mut w, 1); }
    a.read();
    let near = |w: &mut World| {
        let at = w.players[&a.id].p;
        w.players.get_mut(&b.id).unwrap().p = (at.0 + 5.0, at.1);
    };
    near(&mut w);
    let at = w.players[&a.id].p;
    let p = w.players.get_mut(&a.id).unwrap();
    (p.input.shoot, p.input.moving) = (true, true);
    steps(&mut w, 200);
    assert_eq!(phase(&w), 1);
    let ids: std::collections::HashSet<i32> = a.only(13).iter().map(|m| i32_at(m, 5)).collect();
    assert!(ids.len() >= 4, "the bullets are shown: {}", ids.len());
    assert!(w.players[&b.id].alive, "and hurt nobody");
    assert_eq!(w.players[&a.id].p, at, "nobody can move yet");
    w.players.get_mut(&a.id).unwrap().input.moving = false;
    while phase(&w) != 2 { steps(&mut w, 1); }
    steps(&mut w, 100);
    assert!(!w.players[&b.id].alive, "the round has started");
}

/// Packet 12 names the last tower. The client looks it up at once, and without it
/// there is no preview of the next wall.
#[test]
fn the_last_tower_is_known_before_it_is_named() {
    let mut w = World::new(Config::new(Mode::Ffa, vec![field("t", 200.0, 200.0)]));
    let mut a = Client::join(&mut w, "a");
    let mut known = std::collections::HashSet::new();
    let mut named = 0;
    let mut check = |a: &mut Client| {
        for b in a.read() {
            match b[0] {
                49 => known.extend((0..i16::from_be_bytes([b[1], b[2]]) as usize).map(|k| i32_at(&b, 3 + k * 26))),
                9 => {
                    known.remove(&i32_at(&b, 1));
                }
                12 => {
                    named = i32_at(&b, 1);
                    assert!(named == 0 || known.contains(&named), "tower {named} was named before it was sent");
                }
                _ => {}
            }
        }
        named
    };
    let id = a.id;
    let aim = |w: &mut World, dir: f32| {
        let mut m = vec![2u8, 0, 0, 0, 0, 0];
        m.extend(dir.to_be_bytes());
        m.extend([0, 0]);
        m.extend(3f32.to_be_bytes());
        w.message(id, &m);
    };
    steps(&mut w, 5);
    for i in 0..4 {
        aim(&mut w, i as f32 * 1.5);
        w.message(a.id, &[16]);
        steps(&mut w, 1);
        let anchor = w.players[&a.id].anchor;
        assert!(anchor != 0);
        assert_eq!(check(&mut a), anchor, "new tower {i}");
        steps(&mut w, 30);
    }
    // Losing it takes the preview away.
    let last = w.players[&a.id].anchor;
    w.t.destroy_dot(last, 0);
    steps(&mut w, 1);
    assert_eq!(check(&mut a), 0);
    // The next tower brings it back.
    w.message(a.id, &[16]);
    steps(&mut w, 2);
    assert_eq!(check(&mut a), w.players[&a.id].anchor);
}

/// In Defuse everybody looks like the vehicle they bought, not like their skin.
#[test]
fn defuse_shows_the_vehicle() {
    let map = Map::parse("d", "MAP_WIDTH 120\nMAP_HEIGHT 80\nBOMB 0 60 20 6\nBOMB 1 60 60 6").unwrap();
    let mut w = World::new(Config::new(Mode::Defuse, vec![map]));
    let a = Client::join(&mut w, "a");
    let mut b = Client::join(&mut w, "b");
    w.players.get_mut(&a.id).unwrap().skin = 129;
    pick(&mut w, a.id, 2);
    pick(&mut w, b.id, 3);
    let looks = |b: &mut Client| -> Vec<i32> {
        b.read().iter().filter(|p| p[0] == 29 && i32_at(p, 1) == a.id).map(|p| i32_at(p, 8)).collect()
    };
    steps(&mut w, 11 * TICK_RATE);
    let seen = looks(&mut b);
    assert!(!seen.is_empty() && seen.iter().all(|s| *s == 3), "{seen:?}");
    for (vehicle, skin) in [(1, 5), (2, 7), (3, 1), (4, 12), (5, 8), (0, 3)] {
        w.players.get_mut(&a.id).unwrap().gear.money = 9000;
        w.message(a.id, &[11, vehicle, 0]);
        assert_eq!(looks(&mut b), [skin], "vehicle {vehicle}");
    }
    w.message(a.id, &[11, 100, 0]);
    assert_eq!(looks(&mut b), [0; 0], "other gear does not change the look");
}

/// Team mates hear of a newcomer; the newcomer and the other team do not.
#[test]
fn nobody_hears_of_their_own_arrival() {
    let mut w = World::new(Config::new(Mode::Team, vec![field("t", 300.0, 300.0)]));
    let (mut a, mut b, mut c) = (Client::join(&mut w, "a"), Client::join(&mut w, "b"), Client::join(&mut w, "c"));
    let news = |c: &mut Client| -> Vec<String> { c.read().iter().filter(|p| p[0] == 39).map(|p| text_at(p, 1)).collect() };
    pick(&mut w, a.id, 2);
    pick(&mut w, c.id, 3);
    assert!(news(&mut a).is_empty());
    pick(&mut w, b.id, 2);
    assert_eq!(news(&mut a), ["b joined your team"]);
    assert!(news(&mut b).is_empty() && news(&mut c).is_empty());
}

#[test]
fn a_crash_leaves_the_walls_on_the_screen() {
    let mut w = World::new(Config::new(Mode::Ffa, vec![field("One", 400.0, 400.0)]));
    let (mut a, b) = (Client::join(&mut w, "anna"), Client::join(&mut w, "ben"));
    w.players.get_mut(&b.id).unwrap().p = (350.0, 350.0); // Far away from the own walls.
    let at = (60.0, 60.0);
    let dots = triangle(&mut w, b.id, b.id, at, 8.0);
    w.players.get_mut(&a.id).unwrap().p = (50.0, 50.0);
    steps(&mut w, 5);
    assert!(a.only(49).iter().any(|p| i32_at(p, 3) == dots[0] || p.len() > 40), "the towers are known");
    w.players.get_mut(&a.id).unwrap().p = (64.0, 60.0);
    let gone = |all: &[Bytes]| all.iter().any(|p| match p[0] {
        16 | 18 => 60.0 < f32_at(p, 1),
        17 | 19 => 60.0 >= f32_at(p, 1),
        _ => false,
    });
    steps(&mut w, 1);
    assert!(!w.players[&a.id].alive && w.players[&b.id].alive && w.t.dots.len() == 3);
    assert_eq!(w.players[&a.id].spectate, b.id);
    steps(&mut w, CAMERA_ARRIVES - 2);
    assert!(!gone(&a.read()), "the camera still shows them");
    steps(&mut w, 5);
    assert!(gone(&a.read()), "the camera is with ben now");
}

/// Measured live in Defuse on 2026-12-23.
#[test]
fn an_emp_destroys_towers_but_not_helicopters() {
    let map = Map::parse("d", BOMBS).unwrap();
    let mut w = World::new(Config::new(Mode::Defuse, vec![map.clone(), map]));
    let (blue, red) = (Client::join(&mut w, "b"), Client::join(&mut w, "r"));
    pick(&mut w, blue.id, 2);
    pick(&mut w, red.id, 3);
    steps(&mut w, 11 * TICK_RATE);
    w.players.get_mut(&red.id).unwrap().p = (40.0, 40.0);
    let b = w.players.get_mut(&blue.id).unwrap();
    b.p = (60.0, 40.0);
    (b.gear.items[0], b.gear.shield) = (1, 1);
    w.players.get_mut(&red.id).unwrap().gear.items[1] = 1;
    let near = w.t.add_dot(2, blue.id, (60.0, 45.7), 1, 0.0, 0);
    let strong = w.t.add_dot(2, blue.id, (63.0, 42.0), 5, 1.0, 0);
    let far = w.t.add_dot(2, blue.id, (60.0, 34.1), 1, 0.0, 0);
    let own = w.t.add_dot(3, red.id, (57.0, 40.0), 1, 0.0, 0);
    let money = w.players[&red.id].gear.money;
    w.use_emp(red.id, 0.0, 20.0);
    steps(&mut w, 170);
    assert!(w.t.dots.contains_key(&near), "it takes 3 seconds");
    steps(&mut w, 20);
    assert!(!w.t.dots.contains_key(&strong), "health and shields do not help");
    assert!(!w.t.dots.contains_key(&near) && w.t.dots.contains_key(&far) && w.t.dots.contains_key(&own));
    assert!(w.players[&blue.id].alive && w.players[&blue.id].gear.shield == 1, "helicopters keep their shield");
    assert_eq!(w.players[&red.id].gear.money, money, "no money for towers");
}

/// Whoever comes to Defuse after the bomb was planted, or after the end of the round,
/// watches a teammate until the next round (client and changelog of 2019-01-31).
#[test]
fn latecomers_watch_once_the_bomb_is_planted() {
    for (planted, ended, red_dead) in [(false, false, false), (true, false, false), (true, false, true), (true, true, false), (false, true, false)] {
        let map = Map::parse("d", BOMBS).unwrap();
        let mut w = World::new(Config::new(Mode::Defuse, vec![map.clone(), map]));
        let (blue, mut red) = (Client::join(&mut w, "b"), Client::join(&mut w, "r"));
        pick(&mut w, blue.id, 2);
        pick(&mut w, red.id, 3);
        steps(&mut w, 11 * TICK_RATE);
        let round = w.round.number;
        w.players.get_mut(&blue.id).unwrap().p = (10.0, 10.0);
        if planted {
            w.players.get_mut(&red.id).unwrap().p = (60.0, 20.0);
            steps(&mut w, 310);
            assert!(w.round.phase == Phase::Planted);
        }
        if red_dead {
            w.kill(red.id, CAUSE_BULLET, blue.id, blue.id);
            assert!(w.round.phase == Phase::Planted, "the bomb can still win it for Red");
        }
        if ended {
            w.kill(blue.id, CAUSE_BULLET, red.id, red.id);
            assert!(w.round.phase == Phase::Ended);
        }
        red.read();
        let late = planted || ended;
        let mut new = Client::join(&mut w, "late");
        pick(&mut w, new.id, 3);
        assert_eq!(w.players[&new.id].alive, !late, "{planted} {ended}");
        let got = new.read();
        let watch: Vec<i32> = got.iter().filter(|b| b[0] == 28).map(|b| i32_at(b, 1)).collect();
        assert_eq!(watch, if !late { vec![] } else if red_dead { vec![0] } else { vec![red.id] });
        // The client needs its own helicopter from packet 2 to start watching.
        let at = |op: u8| got.iter().position(|b| b[0] == op);
        assert!(!late || at(2) < at(28));
        if late {
            // They cannot sneak in, and nobody sees them.
            w.message(new.id, &[3]);
            steps(&mut w, 60);
            assert!(!w.players[&new.id].alive);
            for b in red.only(4) {
                let ids: Vec<i32> = (0..i16::from_be_bytes([b[5], b[6]]) as usize).map(|k| i32_at(&b, 7 + 25 * k)).collect();
                assert!(!ids.contains(&new.id));
            }
            while w.round.number == round {
                w.step();
            }
            assert!(w.players[&new.id].alive, "in the next round they play");
        }
    }
}

/// Changelog of 2019-01-31. The client repeats its input every 0.5 s.
#[test]
fn a_lost_connection_stops_the_helicopter() {
    let mut w = World::new(Config::new(Mode::Ffa, vec![field("wide", 800.0, 800.0)]));
    let a = Client::join(&mut w, "a");
    w.players.get_mut(&a.id).unwrap().p = (100.0, 400.0);
    for _ in 0..6 {
        fly(&mut w, a.id, true);
        steps(&mut w, 30);
    }
    let speed = |w: &World| w.players[&a.id].v.0;
    let top = speed(&w);
    assert!(top > 5.0);
    steps(&mut w, 25);
    assert_eq!(speed(&w), top, "one late packet does not matter");
    steps(&mut w, 240);
    assert_eq!(speed(&w), 0.0);
    assert!(w.players[&a.id].alive);
    fly(&mut w, a.id, true);
    steps(&mut w, 20);
    assert!(speed(&w) > 0.0, "it goes on by itself");
}

#[test]
fn latecomers_may_be_allowed_to_play_at_once() {
    let map = Map::parse("d", BOMBS).unwrap();
    let mut cfg = Config::new(Mode::Defuse, vec![map.clone(), map]);
    assert!(cfg.s.defuse_late_spectate, "they watch by default");
    cfg.s.defuse_late_spectate = false;
    let mut w = World::new(cfg);
    let (blue, red) = (Client::join(&mut w, "b"), Client::join(&mut w, "r"));
    pick(&mut w, blue.id, 2);
    pick(&mut w, red.id, 3);
    steps(&mut w, 11 * TICK_RATE);
    w.players.get_mut(&red.id).unwrap().p = (60.0, 20.0);
    steps(&mut w, 310);
    assert!(w.round.phase == Phase::Planted);
    let late = Client::join(&mut w, "late");
    pick(&mut w, late.id, 3);
    assert!(w.players[&late.id].alive);
    w.kill(blue.id, CAUSE_BULLET, red.id, red.id);
    assert!(w.round.phase == Phase::Ended);
    let last = Client::join(&mut w, "last");
    pick(&mut w, last.id, 2);
    assert!(!w.players[&last.id].alive, "a round that is over is still over");
}

/// Three crashes of the last two players, seen live: Red won each time.
#[test]
fn red_wins_when_the_last_two_crash() {
    for red_first in [true, false] {
        let map = Map::parse("d", BOMBS).unwrap();
        let mut w = World::new(Config::new(Mode::Defuse, vec![map.clone(), map]));
        let (mut a, b) = (Client::join(&mut w, "a"), Client::join(&mut w, "b"));
        pick(&mut w, a.id, if red_first { 3 } else { 2 });
        pick(&mut w, b.id, if red_first { 2 } else { 3 });
        steps(&mut w, 11 * TICK_RATE);
        a.read();
        w.players.get_mut(&a.id).unwrap().p = (40.0, 40.0);
        w.players.get_mut(&b.id).unwrap().p = (41.36, 40.0);
        steps(&mut w, 2);
        assert!(w.players[&a.id].alive, "1.36 apart is fine");
        w.players.get_mut(&b.id).unwrap().p = (41.34, 40.0);
        steps(&mut w, 2);
        assert!(!w.players[&a.id].alive && !w.players[&b.id].alive);
        let end = a.only(44).pop().unwrap();
        assert_eq!((end[1], end[6], end[7]), (3, 3, 1));
    }
}

/// Recorded on the live server.
#[test]
fn duels_start_and_end_like_the_live_ones() {
    let mut w = World::new(Config::new(Mode::Duel, vec![field("arena", 164.0, 164.0)]));
    let mut a = Client::join(&mut w, "a");
    let b = Client::join(&mut w, "b");
    let start = |w: &mut World, a: &mut Client| {
        let mut m = vec![14];
        m.extend(b.id.to_be_bytes());
        w.message(a.id, &m);
        let mut m = vec![15];
        m.extend(a.id.to_be_bytes());
        m.push(1);
        w.message(b.id, &m);
        assert_eq!(w.players[&b.id].p.0 - w.players[&a.id].p.0, 56.0);
        a.read();
    };
    let ops = |p: &[Bytes]| p.iter().map(|p| p[0]).filter(|o| [10, 40, 41, 60, 61].contains(o)).collect::<Vec<_>>();
    // Shooting is possible at once, moving after 5 seconds.
    start(&mut w, &mut a);
    let from = w.players[&a.id].p;
    let mut m = vec![2, 3];
    m.extend([0; 14]);
    w.message(a.id, &m);
    steps(&mut w, 290);
    assert_eq!(w.players[&a.id].p, from);
    assert!(a.read().iter().filter(|p| p[0] == 13).count() >= 6);
    fly(&mut w, a.id, true);
    steps(&mut w, 20);
    assert!(w.players[&a.id].p.0 > from.0);
    // A crash: a death for each, a kill for nobody.
    let at = w.players[&b.id].p;
    w.players.get_mut(&a.id).unwrap().p = at;
    a.read();
    steps(&mut w, 2);
    let got = a.read();
    assert_eq!(ops(&got), [10, 10, 40, 60, 41]);
    let end = got.iter().find(|p| p[0] == 40).unwrap();
    assert_eq!((i32_at(end, 1), i32_at(end, 5), end[9]), (0, b.id, 0));
    let count = |w: &World, i: i32| (w.players[&i].kills, w.players[&i].deaths);
    assert_eq!((count(&w, a.id), count(&w, b.id)), ((0, 1), (0, 1)));
    // Leaving: cancelled, no kill for the other one.
    start(&mut w, &mut a);
    w.leave(b.id);
    let got = a.read();
    assert_eq!(ops(&got), [10, 10, 40, 60, 41, 61]);
    let out: Vec<u8> = got.iter().filter(|p| p[0] == 10).map(|p| p[5]).collect();
    assert_eq!(out, [0, 6]);
    assert_eq!(got.iter().find(|p| p[0] == 40).unwrap()[9], 1);
    assert_eq!(count(&w, a.id), (0, 1));
}
