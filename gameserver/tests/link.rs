//! Connecting towers without a click: what counts is the point where the build
//! range ends (or the cursor, if it is closer), never the helicopter itself.
use bytes::Bytes;
use defly::maps::Map;
use defly::room::{Config, Mode, World};
use tokio::sync::mpsc::{channel, Receiver};

/// A player at (40, 100) who flies to the right with the keys.
fn flying(speed: u8, range: u8) -> (World, i32, Receiver<Bytes>) {
    let mut w = World::new(Config::new(Mode::Ffa, vec![Map::empty("Field", 200.0, 200.0)]));
    let (tx, rx) = channel(50_000);
    let id = w.connect(Some(tx));
    w.message(id, &defly::proto::hello("anna", 1));
    let p = w.players.get_mut(&id).unwrap();
    p.skills[defly::consts::SPEED] = speed as _;
    p.skills[defly::consts::BUILD] = range as _;
    (p.p, p.v) = ((40.0, 100.0), (0.0, 0.0));
    (w, id, rx)
}
/// `d` is the distance of the mouse. A resting mouse is sent twice a second.
fn fly(w: &mut World, id: i32, aim: f64, d: f64) {
    for i in 0..900 {
        if i % 30 == 0 {
            let mut m = vec![2, 2];
            m.extend(0f32.to_be_bytes());
            m.extend((aim as f32).to_be_bytes());
            m.extend(0i16.to_be_bytes());
            m.extend((d as f32).to_be_bytes());
            w.message(id, &m);
        }
        w.step();
        if w.players[&id].p.0 > 75.0 {
            return;
        }
    }
    panic!("did not get there");
}
fn tower(w: &mut World, owner: i32, x: f64, y: f64) -> i32 {
    let t = w.tick;
    w.t.add_dot(owner, owner, (x, y), 1, 0.0, t)
}
const DOWN: f64 = std::f64::consts::FRAC_PI_2;

#[test]
fn every_tower_passed_by_the_build_point_is_connected() {
    let mut missed = 0;
    for (speed, shift) in (0..=8).flat_map(|l| (0..12).map(move |s| (l, s as f64 / 2.0))) {
        // Range 10 is 5 units. The mouse is farther away, so the range decides.
        let (mut w, id, _rx) = flying(speed, 10);
        let a = tower(&mut w, id, 45.0, 112.0);
        let b = tower(&mut w, id, 58.0 + shift, 105.5);
        w.set_anchor(id, a);
        fly(&mut w, id, DOWN, 30.0);
        missed += (!w.t.linked(a, b) || w.players[&id].anchor != b) as i32;
    }
    assert_eq!(missed, 0, "of 108");
}

#[test]
fn the_helicopter_itself_connects_nothing() {
    let (mut w, id, _rx) = flying(4, 10);
    let a = tower(&mut w, id, 45.0, 112.0);
    let b = tower(&mut w, id, 58.0, 100.0);
    w.set_anchor(id, a);
    fly(&mut w, id, DOWN, 30.0);
    assert!(!w.t.linked(a, b) && w.players[&id].anchor == a);
    // With the mouse closer than the range, the mouse decides.
    let (mut w, id, _rx) = flying(4, 10);
    let a = tower(&mut w, id, 45.0, 112.0);
    let b = tower(&mut w, id, 58.0, 105.0);
    let c = tower(&mut w, id, 60.0, 102.0);
    w.set_anchor(id, a);
    fly(&mut w, id, DOWN, 2.0);
    assert!(!w.t.linked(a, b) && w.t.linked(a, c));
}

#[test]
fn a_touched_tower_is_the_new_start_even_without_a_wall() {
    // Not connected to anything before.
    let (mut w, id, _rx) = flying(4, 10);
    let b = tower(&mut w, id, 58.0, 105.0);
    fly(&mut w, id, DOWN, 30.0);
    assert_eq!(w.players[&id].anchor, b);
    // Too far away for a wall.
    let (mut w, id, _rx) = flying(4, 10);
    let a = tower(&mut w, id, 20.0, 140.0);
    let b = tower(&mut w, id, 58.0, 105.0);
    w.set_anchor(id, a);
    fly(&mut w, id, DOWN, 30.0);
    assert!(!w.t.linked(a, b) && w.players[&id].anchor == b);
}
