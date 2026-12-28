//! Shows how the trained bots do in a full-size room: `cargo run --release --example watch`.
use defly::ffa_bots::Crew;
use defly::maps::Map;
use defly::room::{Config, Mode, World};

fn main() {
    let mut w = World::new(Config::new(Mode::Ffa, vec![Map::empty("field", 800.0, 800.0)]));
    let mut crew = Crew::default();
    println!("minute  towers  areas  mean score  mean level  kills  deaths");
    for t in 1..=60 * 60 * 10 {
        crew.tick(&mut w, 8);
        w.step();
        if t % 3600 == 0 || t == 1200 {
            let n = w.players.len() as f64;
            let sum = |f: fn(&defly::room::Player) -> i32| w.players.values().map(f).sum::<i32>();
            println!("{:>6.1} {:>7} {:>6} {:>11.0} {:>11.1} {:>6} {:>7}", t as f64 / 3600.0, w.t.dots.len(), w.t.zones.len(),
                sum(|p| p.score) as f64 / n, sum(|p| p.level as i32) as f64 / n, sum(|p| p.kills), sum(|p| p.deaths));
        }
    }
}
