//! Load test of one room, without sockets: `cargo run --release --example bench`.
//! With ids of library maps as arguments, 100 players play on each of them.
//! Bots fly, shoot and build all the time, and every bot has a real client queue
//! so that visibility, packet building and sending are part of the measurement.
use defly::maps::Map;
use defly::room::{Config, Mode, World};
use std::time::Instant;

fn handshake(name: &str) -> Vec<u8> {
    let mut m = vec![1u8, name.len() as u8];
    name.encode_utf16().for_each(|c| m.extend(c.to_be_bytes()));
    m.push(0);
    m.extend(1i32.to_be_bytes());
    m.extend(0i32.to_be_bytes());
    m
}

fn main() {
    println!("{:>7} {:>7} {:>6} {:>10} {:>9} {:>9} {:>12}", "players", "towers", "areas", "mean µs", "p99 µs", "max µs", "KB/s/player");
    let maps: Vec<Map> = std::env::args().skip(1).map(|id| defly::library::get(&id).unwrap_or_else(|| panic!("no map {id}"))).collect();
    let mut rooms: Vec<(usize, Map)> = maps.into_iter().map(|m| (100, m)).collect();
    if rooms.is_empty() {
        rooms.extend([50, 100, 200].map(|n| (n, Map::empty("open field", 800.0, 800.0))));
    }
    for (bots, map) in rooms {
        println!("{}", map.name);
        let mut w = World::new(Config::new(Mode::Ffa, vec![map]));
        let mut rx = Vec::new();
        let mut ids = Vec::new();
        for i in 0..bots {
            let (tx, r) = tokio::sync::mpsc::channel(4096);
            let id = w.connect(Some(tx));
            w.message(id, &handshake(&format!("bot{i}")));
            ids.push(id);
            rx.push(r);
        }
        let (mut times, mut bytes) = (Vec::new(), 0usize);
        const TICKS: usize = 60 * 90;
        const WARMUP: usize = 60 * 30;
        for t in 0..TICKS {
            for (i, id) in ids.iter().enumerate() {
                if (t + i) % 6 == 0 {
                    // Zigzag loops: closes areas and meets the neighbours.
                    let dir = ((t + i * 37) / 75) as f32 * 1.9 + i as f32;
                    let mut m = vec![2u8, 3];
                    m.extend(dir.to_be_bytes());
                    m.extend((dir + t as f32 * 0.01).to_be_bytes());
                    m.extend(0i16.to_be_bytes());
                    m.extend(10f32.to_be_bytes());
                    w.message(*id, &m);
                }
                if (t + i * 7) % 75 == 0 {
                    w.message(*id, &[16]);
                }
                if (t + i) % 240 == 0 {
                    w.message(*id, &[4, 0, 0, 0, 1]);
                    w.message(*id, &[5, (t % 7) as u8]);
                }
            }
            let s = Instant::now();
            w.step();
            if t >= WARMUP {
                times.push(s.elapsed().as_nanos() as f64 / 1000.0);
            }
            for r in &mut rx {
                while let Ok(b) = r.try_recv() {
                    if t >= WARMUP {
                        bytes += b.len();
                    }
                }
            }
        }
        assert_eq!(w.players.len(), bots, "a bot was dropped");
        w.t.verify();
        times.sort_by(f64::total_cmp);
        println!(
            "{:>7} {:>7} {:>6} {:>10.1} {:>9.1} {:>9.1} {:>12.1}",
            bots, w.t.dots.len(), w.t.zones.len(),
            times.iter().sum::<f64>() / times.len() as f64,
            times[times.len() * 99 / 100], times[times.len() - 1],
            bytes as f64 / 1024.0 / ((TICKS - WARMUP) as f64 / 60.0) / bots as f64,
        );
    }
}
