//! How long a new FFA player waits until a bot is on the screen:
//! `cargo run --release --example meet <bots> [map]`.
use defly::ffa_bots::Crew;
use defly::maps::Map;
use defly::proto::hello;
use defly::room::{Config, Mode, World};
use std::time::Instant;

fn main() {
    let mut args = std::env::args().skip(1);
    let bots: usize = args.next().and_then(|a| a.parse().ok()).unwrap_or(60);
    let map = args.next().map_or(Map::empty("open field", 800.0, 800.0), |id| defly::library::get(&id).expect("no such map"));
    let mut w = World::new(Config::new(Mode::Ffa, vec![map]));
    w.set_seed(7);
    let mut crew = Crew::default();
    let (mut spent, mut ticks) = (0.0, 0);
    let mut step = |w: &mut World, crew: &mut Crew, person: usize| {
        let s = Instant::now();
        let n = Crew::scaled(bots, w).saturating_sub(person);
        crew.tick(w, n);
        w.step();
        (spent, ticks) = (spent + s.elapsed().as_secs_f64(), ticks + 1);
    };
    for fly in [false, true] {
        let (mut waits, mut visible, mut total, mut close, mut crashed) = (vec![], 0, 0, 0, 0);
        for round in 0..40 {
            let id = w.connect(None);
            w.message(id, &hello("p", 1));
            let (mut met, mut alive) = (None, true);
            for t in 0..60 * 30 {
                if fly && t % 30 == 0 {
                    // Curves slowly, as if looking around.
                    let dir = round as f32 * 1.3 + t as f32 * 0.001;
                    let mut m = vec![2u8, 2];
                    m.extend(dir.to_be_bytes());
                    m.extend(dir.to_be_bytes());
                    m.extend(0i16.to_be_bytes());
                    m.extend(10f32.to_be_bytes());
                    w.message(id, &m);
                }
                step(&mut w, &mut crew, 1);
                let Some(p) = w.players.get(&id).filter(|p| p.alive) else { alive = false; break };
                let n = w.players.values().filter(|b| b.id != id && b.alive && (b.p.0 - p.p.0).abs() < 35.0 && (b.p.1 - p.p.1).abs() < 20.0).count();
                (total, visible, close) = (total + 1, visible + (n > 0) as usize, close.max(n));
                if n > 0 && met.is_none() {
                    met = Some(t as f64 / 60.0);
                }
            }
            match met {
                None if !alive => crashed += 1, // Flew into something before.
                m => waits.push(m.unwrap_or(30.0)),
            }
            w.leave(id);
        }
        waits.sort_by(f64::total_cmp);
        println!("{:<9} first bot after {:>4.1} s (median), {:>4.1} s (9 of 10), {:>4.1} s (worst); one on screen {:>2}% of the time, at most {close}; {crashed} of 40 crashed before",
            if fly { "flying:" } else { "standing:" }, waits[waits.len() / 2], waits[waits.len() * 9 / 10], waits[waits.len() - 1], 100 * visible / total);
    }
    let taken: f64 = w.t.zones.values().filter(|z| z.owner != 1).map(|z| z.area).sum();
    println!("{} bots, {:.0} µs per tick, {:.0}% of the map taken after {} minutes", crew.len(), spent / ticks as f64 * 1e6, 100.0 * taken / w.t.bounds.area(), ticks / 3600);
}
