//! Flies the whole show without a client.

use super::{formations::*, plan::*, *};
use crate::proto::hello;

#[test]
fn the_plan_keeps_everybody_apart() {
    let plan = Plan::new();
    let (mut near, mut hole, mut fast) = ((9.0, 0.0), (99.0, 0.0), (0.0, 0.0));
    for n in 0..(plan.length * 30.0) as usize {
        let t = n as f64 / 30.0;
        let at: Vec<P> = (0..CREW).map(|a| plan.place(a, t)).collect();
        let next: Vec<P> = (0..CREW).map(|a| plan.place(a, t + 0.01)).collect();
        for a in 0..CREW {
            assert!(at[a].0 >= 0.0 && at[a].1 >= 0.0 && at[a].0 <= SIZE.0 && at[a].1 <= SIZE.1, "{a} leaves the field at {t}: {:?}", at[a]);
            hole = if dist(at[a], MIDDLE) < hole.0 { (dist(at[a], MIDDLE), t) } else { hole };
            let v = dist(at[a], next[a]) / 0.01;
            fast = if v > fast.0 && v < 40.0 { (v, t) } else { fast };
            for b in 0..a {
                near = if dist(at[a], at[b]) < near.0 { (dist(at[a], at[b]), t) } else { near };
            }
        }
    }
    for s in &plan.scenes {
        println!("{:?} from {:.1} at {:.1} until {:.1}", s.kind, s.from, s.at, s.until);
    }
    println!("captain ends at {:?}", plan.place(0, plan.scenes[8].until - 0.01));
    println!("closest {near:.2?}, middle {hole:.2?}, fastest {fast:.2?}, {:.0} s", plan.length);
    assert!(near.0 > 1.6 && hole.0 > HOLE - 0.1 && fast.0 < 9.05);
}

/// Two rounds of the show under the normal rules, with somebody who flies around.
#[test]
fn nobody_crashes_and_the_person_survives() {
    let mut w = World::new(stage(Config::new(Mode::Ffa, vec![Map::open_field(60.0, 35.0, 0)])));
    let (tx, mut rx) = tokio::sync::mpsc::channel(4000);
    let me = w.connect(Some(tx));
    w.message(me, &hello("Hi", 1));
    let mut show = Show::default();
    let plan = Plan::new();
    let raid = plan.scenes.iter().find(|s| s.kind == Kind::Raid).unwrap();
    // Three walls per tower, less at the edges, and two triangles.
    let (walls, triangles) = ((COLS - 1) * ROWS + (2 * COLS - 1) * (ROWS - 1), 2 * (COLS - 1) * (ROWS - 1));
    let (mut deaths, mut top, mut was, mut built) = (Vec::new(), 0.0f64, 0, false);
    let (mut colors, mut seen) = (std::collections::HashMap::new(), std::collections::HashMap::new());
    let (mut volleys, mut layer) = (0, 0);
    let mut alive: std::collections::HashMap<i32, P> = Default::default();
    for n in 0..((2.0 * plan.length + 8.0) * 60.0) as usize {
        let mut m = vec![2u8, 2];
        m.extend(((n / 200) as f32).to_be_bytes());
        m.extend(0f32.to_be_bytes());
        m.extend([0, 0]);
        m.extend(1f32.to_be_bytes());
        w.message(me, &m);
        show.tick(&mut w);
        w.step();
        while let Ok(b) = rx.try_recv() {
            let int = |i: usize| i32::from_be_bytes(b[i..i + 4].try_into().unwrap());
            match b[0] {
                25 => { colors.insert(int(1), int(5)); }
                4 => {
                    let ids: Vec<i32> = (0..i16::from_be_bytes([b[5], b[6]]) as usize).map(|i| int(7 + 25 * i)).collect();
                    // A new color needs a packet without the helicopter.
                    let shown = colors.iter().filter(|(id, _)| !ids.contains(id)).map(|(id, c)| (*id, *c)).collect::<Vec<_>>();
                    seen.extend(shown);
                }
                _ => {}
            }
        }
        let clock = show.clock(&w).unwrap_or(-9.0);
        if !w.players[&me].alive {
            let mut near: Vec<_> = w.players.values().filter(|p| p.id != me).map(|p| (dist(p.p, w.players[&me].p), p.name.clone(), p.alive)).collect();
            near.sort_by(|a, b| a.0.total_cmp(&b.0));
            let shots: Vec<_> = w.bullets.iter().filter(|b| dist(b.p, w.players[&me].p) < 4.0).map(|b| (b.p, b.v)).collect();
            panic!("the person died at {clock:.2}, {:?}, near {:?}, shots {shots:?}, deaths {deaths:?}", w.players[&me].p, &near[..3]);
        }
        if clock > 1.0 {
            assert!(dist(w.players[&me].p, MIDDLE) < LEASH + 0.3);
        }
        for p in w.players.values().filter(|p| p.net.is_none()) {
            if p.alive {
                alive.insert(p.id, p.p);
                top = top.max(p.v.0.hypot(p.v.1));
            } else if let Some(at) = alive.remove(&p.id) {
                deaths.push((format!("{clock:.1}"), p.name.clone(), (at.0 as i32, at.1 as i32)));
            }
        }
        let into = clock - raid.from;
        for s in plan.scenes.iter().filter(|s| (s.at..s.at + 1.0 / 60.0).contains(&clock) && clock > 4.0) {
            let mut used: std::collections::BTreeMap<i32, usize> = Default::default();
            colors.values().for_each(|c: &i32| *used.entry(-c - 100).or_default() += 1);
            println!("{:?}: {used:?}", s.kind);
            assert!(colors.len() == CREW && used.keys().all(|c| (2..=12).contains(c)) && colors == seen, "everybody has the right color");
        }
        let now = w.t.dots.len();
        if now != was && (now % 40 == 0 || now == 1 || (0.0..14.0).contains(&into)) {
            println!("{clock:.2} ({into:.2}): {now} towers, {} walls, {} areas", w.t.lines.len(), w.t.zones.len());
        }
        was = now;
        if (0.0..1.0 / 60.0).contains(&into) {
            assert_eq!((now, w.t.lines.len(), w.t.zones.len()), (COLS * ROWS, walls, triangles));
            assert!(w.t.lines.values().all(|l| (dist(l.pa, l.pb) - TIGHT).abs() < 1e-3), "perfect layers");
            built = true;
        }
        // Every volley takes a layer; the captain still stands when the last one falls.
        if now < 240 && now % ROWS == 0 && into > 0.0 && into < 11.0 && now != layer {
            layer = now;
            volleys += 1;
        }
        if (raid.until - raid.from - 0.1..raid.until - raid.from).contains(&into) {
            assert_eq!(now, 0, "nothing is left");
        }
    }
    assert_eq!(volleys, 2 * COLS, "one volley per layer");
    println!("{} pirates, top speed {top:.2}, deaths {deaths:?}", show.len());
    assert!(built && show.len() == CREW && top <= 9.1 + 1e-6);
    assert!(deaths.iter().all(|d| d.1 == "Captain") && deaths.len() == 2, "{deaths:?}");
}
