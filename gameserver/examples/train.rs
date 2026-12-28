//! Trains the bots by self-play: `cargo run --release --example train -- [seconds] [threads] [fresh]`.
//!
//! Evolution strategies: every generation tries random changes to the network.
//! In each game four bots with a change play four bots with the opposite
//! change, and the network moves towards the changes that won. Now and then it
//! plays a hand-written bot; the best network is kept in `bots/policy.bin`.
use defly::ffa_bots::*;
use defly::maps::Map;
use defly::room::{Config, Mode, World};
use std::sync::atomic::{AtomicUsize, Ordering::Relaxed};
use std::sync::Mutex;
use std::time::Instant;

struct Rng(u64);
impl Rng {
    fn new(s: u64) -> Self {
        Rng(s.wrapping_mul(0x9E37_79B9_7F4A_7C15) | 1)
    }
    fn unit(&mut self) -> f64 {
        self.0 ^= self.0 << 13;
        self.0 ^= self.0 >> 7;
        self.0 ^= self.0 << 17;
        (self.0 >> 11) as f64 / (1u64 << 53) as f64
    }
    fn normal(&mut self) -> f32 {
        ((-2.0 * self.unit().max(1e-300).ln()).sqrt() * (std::f64::consts::TAU * self.unit()).cos()) as f32
    }
}

/// The hand-written opponent: circles while building and shoots what is close.
fn scripted(o: &Obs) -> Act {
    let mut a = [0f32; OUTPUTS];
    let turn = 0.28;
    let (x, y) = if o[0].hypot(o[1]) < 0.1 { (1.0, 0.0) } else { (o[0], o[1]) };
    (a[0], a[1]) = (x - y * turn, y + x * turn);
    // Away from walls, edges and close enemies.
    a[0] += -o[16] * o[18] * 8.0 + o[19] * 2.0 - o[7] * o[4];
    a[1] += -o[17] * o[18] * 8.0 + o[20] * 2.0 - o[8] * o[4];
    (a[4], a[5], a[6], a[7], a[8]) = (2.0, 1.0, 1.0, 1.0, 1.0);
    a
}
const SCRIPT_LIKES: [f32; 7] = [0.5, 0.6, 0.4, 0.9, 0.0, 0.2, 0.3];

#[derive(Clone, Copy, Default, Debug)]
struct Result {
    fitness: f64,
    kills: f64,
    deaths: f64,
    area: f64,
}

/// One game of 4 against 4 (everybody on their own). Returns both sides' averages.
fn game(seed: u64, sides: [Option<&Policy>; 2], seconds: i32) -> [Result; 2] {
    let mut r = Rng::new(seed ^ 0xABCD);
    // Small maps teach fighting, large ones expanding.
    let size = 90.0 * 4f64.powf(r.unit());
    let mut cfg = Config::new(Mode::Ffa, vec![Map::empty("train", size, size)]);
    cfg.s.respawn_xp = [0, 0, 912, 5444][(r.unit() * 4.0) as usize];
    let mut w = World::new(cfg);
    w.set_seed(seed);
    let mut bots: Vec<(Brain, usize)> = (0..8).map(|i| {
        let id = w.connect(None);
        w.message(id, &hello("bot", 1));
        (Brain::new(id), i % 2)
    }).collect();
    let mut area = [0f64; 2];
    for t in 0..seconds * 60 {
        for (b, side) in &mut bots {
            match sides[*side] {
                Some(p) => b.play(&mut w, p.likes(), |o| p.run(o)),
                None => b.play(&mut w, &SCRIPT_LIKES, scripted),
            }
        }
        w.step();
        if t % 60 == 0 {
            for (b, side) in &bots {
                area[*side] += w.t.area_of(b.id);
            }
        }
    }
    [0, 1].map(|s| {
        let (mut kills, mut deaths) = (0.0, 0.0);
        for (b, _) in bots.iter().filter(|b| b.1 == s) {
            kills += w.players[&b.id].kills as f64 / 4.0;
            deaths += w.players[&b.id].deaths as f64 / 4.0;
        }
        let area = area[s] / seconds as f64 / 4.0;
        Result { fitness: area.sqrt() + 10.0 * kills - 5.0 * deaths, kills, deaths, area }
    })
}

fn parallel<T: Send>(n: usize, threads: usize, f: impl Fn(usize) -> T + Sync) -> Vec<T> {
    let next = AtomicUsize::new(0);
    let out = Mutex::new((0..n).map(|_| None).collect::<Vec<Option<T>>>());
    std::thread::scope(|s| {
        for _ in 0..threads {
            s.spawn(|| loop {
                let i = next.fetch_add(1, Relaxed);
                if i >= n {
                    break;
                }
                let r = f(i);
                out.lock().unwrap()[i] = Some(r);
            });
        }
    });
    out.into_inner().unwrap().into_iter().flatten().collect()
}

fn average(rs: &[[Result; 2]], s: usize) -> Result {
    let n = rs.len() as f64;
    let sum = |f: fn(&Result) -> f64| rs.iter().map(|r| f(&r[s])).sum::<f64>() / n;
    Result { fitness: sum(|r| r.fitness), kills: sum(|r| r.kills), deaths: sum(|r| r.deaths), area: sum(|r| r.area) }
}

fn main() {
    let arg = |i: usize| std::env::args().nth(i);
    let seconds: f64 = arg(1).and_then(|s| s.parse().ok()).unwrap_or(300.0);
    let threads: usize = arg(2).and_then(|s| s.parse().ok()).unwrap_or(4);
    let path = concat!(env!("CARGO_MANIFEST_DIR"), "/bots/policy.bin");
    let mut rng = Rng::new(7);
    let mut policy = Policy::trained();
    if arg(3).as_deref() == Some("fresh") {
        policy.0.iter_mut().for_each(|w| *w = rng.normal() * 0.1);
    }
    const PAIRS: usize = 96;
    const SIGMA: f32 = 0.08;
    let versus = |p: &Policy, base: u64| parallel(96, threads, |i| game(base + i as u64, [Some(p), None], 120));
    let (mut m, mut v) = (vec![0f32; PARAMS], vec![0f32; PARAMS]);
    let mut best = f64::MIN;
    let start = Instant::now();
    let mut generation = 0u64;
    loop {
        let over = start.elapsed().as_secs_f64() > seconds;
        if generation % 40 == 0 || over {
            let rs = versus(&policy, 1_000_000);
            let (a, b) = (average(&rs, 0), average(&rs, 1));
            let lead = a.fitness - b.fitness;
            println!("{:>5} {:>4.0}s  bot: fitness {:>6.2} kills {:.2} deaths {:.2} area {:>5.0} | script: {:>6.2} {:.2} {:.2} {:>5.0} | lead {lead:>6.2}",
                generation, start.elapsed().as_secs_f64(), a.fitness, a.kills, a.deaths, a.area, b.fitness, b.kills, b.deaths, b.area);
            if lead > best {
                best = lead;
                let raw: Vec<u8> = policy.0.iter().flat_map(|w| w.to_le_bytes()).collect();
                std::fs::write(path, raw).expect("cannot save the network");
            }
        }
        if over {
            break;
        }
        generation += 1;
        let noise = |i: usize| -> Vec<f32> {
            let mut r = Rng::new(generation * 1000 + i as u64 + 1);
            (0..PARAMS).map(|_| r.normal()).collect()
        };
        let results = parallel(PAIRS, threads, |i| {
            let e = noise(i);
            let with = |s: f32| Policy(policy.0.iter().zip(&e).map(|(w, e)| w + s * SIGMA * e).collect());
            let (plus, minus) = (with(1.0), with(-1.0));
            let seed = generation * 1000 + i as u64;
            let time = [30, 60, 150][i / 3 % 3];
            // Every third game is against the script, so that basics are not forgotten.
            if i % 3 == 0 {
                game(seed, [Some(&plus), None], time)[0].fitness - game(seed, [Some(&minus), None], time)[0].fitness
            } else {
                let r = game(seed, [Some(&plus), Some(&minus)], time);
                r[0].fitness - r[1].fitness
            }
        });
        // Only the ranking counts, so that one lucky game cannot dominate.
        let mut order: Vec<usize> = (0..PAIRS).collect();
        order.sort_by(|a, b| results[*a].total_cmp(&results[*b]));
        let mut g = vec![0f32; PARAMS];
        for (rank, i) in order.iter().enumerate() {
            let weight = rank as f32 / (PAIRS - 1) as f32 - 0.5;
            for (g, e) in g.iter_mut().zip(noise(*i)) {
                *g += weight * e / PAIRS as f32;
            }
        }
        let lr = 0.03f32;
        let t = generation as i32;
        for i in 0..PARAMS {
            m[i] = 0.9 * m[i] + 0.1 * g[i];
            v[i] = 0.999 * v[i] + 0.001 * g[i] * g[i];
            let step = m[i] / (1.0 - 0.9f32.powi(t)) / ((v[i] / (1.0 - 0.999f32.powi(t))).sqrt() + 1e-8);
            policy.0[i] = (policy.0[i] + lr * step) * 0.9998;
        }
    }
}
