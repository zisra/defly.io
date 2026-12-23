//! A pirate show for one person, in FFA: `PIRATES=1 pnpm serve`. A larger number skips
//! that many seconds of it. Without `PIRATES` nothing in this folder runs.
//!
//! A crew of pirates joins on a 60x35 field, brings the only person there to the middle
//! and flies formations around them. The pirates are ordinary players: they steer, shoot
//! and build with the packets of the client, are as fast as anybody with all points in
//! speed, and crash when they touch. The routes between the formations are worked out
//! before the show so that this does not happen.
//!
//! `formations` has the figures, `plan` the order and the routes, `show` the flying,
//! `colors` who has which color. `hub.rs` and `room.rs` only ask `plays`.

mod colors;
mod formations;
mod plan;
mod show;
#[cfg(test)]
mod tests;

pub use show::Show;

use crate::consts::*;
use crate::geom::*;
use crate::maps::Map;
use crate::room::{Config, Mode, World};
use std::f64::consts::{PI, TAU};
use std::sync::LazyLock;

static SKIP: LazyLock<Option<i32>> = LazyLock::new(|| std::env::var("PIRATES").ok()?.parse().ok().filter(|n| *n > 0));

/// Whether a room shows the pirates. Tournaments and the other modes never do.
pub fn plays(cfg: &Config) -> bool {
    cfg.mode == Mode::Ffa && !cfg.tournament && SKIP.is_some()
}

/// The settings of the show's room.
pub fn stage(mut cfg: Config) -> Config {
    cfg.maps = vec![Map::open_field(SIZE.0, SIZE.1, 0)];
    cfg.s = crate::settings::Settings::defaults(cfg.mode);
    cfg.rules = Default::default();
    cfg.s.player_count = 1; // Everybody gets a show of their own.
    cfg.s.afk_timeout = 600.0;
    cfg
}

const CREW: usize = 170;
const SIZE: P = (60.0, 35.0);
const MIDDLE: P = (30.0, 17.5);
/// The person is brought back when they get farther away than this from the middle.
const LEASH: f64 = 1.5;
/// Pirates stay this far away from the middle.
const HOLE: f64 = 3.3;
/// Helicopters touch at 1.35.
const GAP: f64 = 1.9;
/// The fastest planned speed. With all points in speed, everybody can fly 9.1.
const PACE: f64 = 8.4;
const KNOTS: usize = 40;
/// The fort covers the left half: rows of towers as close together as the rules allow,
/// every second one moved by half a step, so that all walls form equal triangles.
const ROWS: usize = 20;
const COLS: usize = 12;
const TIGHT: f64 = 2.02;
/// Nobody but the captain gets closer to the standing fort than this.
const SHORE: f64 = 25.3;
/// When the first layer breaks, and how long the others take to follow.
const FIRST: f64 = 1.6;
const LAYER: f64 = 0.4;
/// The row of towers at whose end the captain waits for his fate.
const LAST_STAND: usize = 10;
/// Crossfire: in every column two guns above and two below fire in turns, left and
/// right of the dodgers, who have to change sides for every bullet. The rows are where
/// the bullets from above and from below pass on the same side at the same time.
const VOLLEY: f64 = 0.25;
const COLUMNS: usize = 14;
const GUNS: usize = 4 * COLUMNS;
const DODGERS: usize = 7 * COLUMNS;
const GUNS_Y: f64 = 3.2;
const START: f64 = 1.4;
/// How far the bullets fly beside the middle of a column, and how far a dodger moves.
const LANE: f64 = 0.6;
const SIDESTEP: f64 = 0.6;
const SKINS: [i32; 7] = [1029, 1031, 1028, 1033, 1030, 1032, 1034];
