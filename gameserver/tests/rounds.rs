//! What happens between two games of FFA.
use defly::maps::Map;
use defly::room::{Config, Mode, World};

#[test]
fn after_a_win_people_reload_and_bots_stay() {
    let mut w = World::new(Config::new(Mode::Ffa, vec![Map::empty("field", 200.0, 200.0)]));
    let (tx, mut rx) = tokio::sync::mpsc::channel(4096);
    let person = w.connect(Some(tx));
    let bot = w.connect(None);
    for id in [person, bot] {
        w.message(id, &defly::proto::hello("p", 1));
    }
    w.step();
    assert!(w.players[&person].alive && w.players[&bot].alive);

    w.finished = Some(w.tick);
    for _ in 0..120 {
        w.step();
    }
    let mut last = None;
    while let Ok(b) = rx.try_recv() {
        last = Some(b);
    }
    assert_eq!(last.as_deref(), Some(&[98u8][..]), "the client reloads on this packet");
    assert!(rx.is_closed(), "and its socket is closed");
    assert!(w.players.len() == 1 && w.players[&bot].alive);
    assert!(w.finished.is_none() && w.dominant == 0);
}
