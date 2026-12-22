//! Packets that only appear in special situations, checked at the offsets the
//! client (`src/scripts.js`) reads them from.
use bytes::Bytes;
use defly::consts::*;
use defly::maps::Map;
use defly::room::{Config, Mode, World};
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
        w.message(id, &defly::bots::hello(name, 1));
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
    // Somebody who died asks to respawn instead, and stays in the game.
    w.kill(b.id, 3, a.id, 0);
    b.read();
    w.message(b.id, &[4, 0, 0, 0, 1]);
    assert_eq!(b.read().last().unwrap()[..], [1]);
    assert!(w.players[&b.id].joined);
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
    let maps = ["[ffa] One", "[ffa] Two", "[ffa] <Three>"].map(|n| field(n, 200.0, 200.0)).to_vec();
    let mut w = World::new(Config::new(Mode::Ffa, maps));
    let mut a = Client::join(&mut w, "a");
    let mut b = Client::join(&mut w, "b");
    w.message(a.id, &[13, 2]); // Too early, must not count.
    w.open_vote();
    let p = &a.only(48)[0];
    assert_eq!(p[1], 3);
    let mut at = 2;
    let mut list = vec![];
    for _ in 0..3 {
        list.push((p[at], text_at(p, at + 1)));
        at += 2 + p[at + 1] as usize * 2;
    }
    assert_eq!(at, p.len());
    assert_eq!(list, [(1, "Two".into()), (2, "Three".into()), (0, "One".into())]);
    assert_eq!(b.only(48).len(), 1);
    w.message(a.id, &[13, 2]);
    w.message(b.id, &[13, 99]); // Not on the ballot.
    w.next_map();
    assert_eq!(w.map.title(), "Three");
    w.open_vote();
    w.next_map();
    assert_eq!(w.map.title(), "One", "without votes the rotation goes on");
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
fn organizer_watches_and_restarts() {
    let mut cfg = Config::new(Mode::Ffa, vec![field("f", 400.0, 200.0)]);
    cfg.organizer_code = Some("CODE".into());
    cfg.duration = Some(100_000);
    let mut w = World::new(cfg);
    let mut a = Client::join(&mut w, "a");
    let b = Client::join(&mut w, "b");
    let mut o = Client::join(&mut w, "org");
    let id = o.id;
    organizer(&mut w, id, 1, "WRONG");
    assert!(!w.players[&id].ghost);
    a.read();
    organizer(&mut w, id, 1, "CODE");
    assert_eq!(i32_at(&a.only(52)[0], 1), id, "others clear what the organizer had built");
    let got = o.read();
    let init = got.iter().rfind(|p| p[0] == 2).unwrap();
    assert_eq!(i32_at(init, 73), MAP_OWNER, "flies through walls on the client");
    assert_eq!(got.iter().rfind(|p| p[0] == 37).unwrap().len(), 1);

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
    // Building shows up with the exact spot.
    w.message(b.id, &[16]);
    let aim = o.only(58);
    let at = w.players[&b.id].p;
    assert!(aim.iter().any(|p| f32_at(p, 14) == at.0 as f32 && f32_at(p, 18) == at.1 as f32));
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
fn defuse_kill_is_worth_1000_and_waiting_unfreezes() {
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
    assert_eq!(w.players[&a.id].score, 1000);
    steps(&mut w, 2);
    let end = a.read().into_iter().rfind(|p| p[0] == 44).unwrap();
    assert_eq!((end[1], end[6], end[7]), (3, 2, 1));
    // The other team leaves during the break: the next init packet must not be
    // followed by a shop phase, in which the client freezes everybody.
    w.leave(b.id);
    steps(&mut w, 11 * TICK_RATE);
    let got = a.read();
    let init = got.iter().position(|p| p[0] == 2).expect("map reset");
    assert!(!got[init..].iter().any(|p| p[0] == 44));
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
