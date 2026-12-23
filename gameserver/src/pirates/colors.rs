//! Which color everybody has in a formation.

use super::{formations::*, plan::Scene, *};

pub(super) const RED: i32 = 2;
pub(super) const ORANGE: i32 = 4;
pub(super) const PURPLE: i32 = 5;
pub(super) const SKY: i32 = 6;
pub(super) const GREEN: i32 = 7;
pub(super) const PINK: i32 = 8;
pub(super) const YELLOW: i32 = 9;
pub(super) const LIME: i32 = 11;
pub(super) const TURQUOISE: i32 = 12;
pub(super) const RAINBOW: [i32; 7] = [RED, ORANGE, YELLOW, GREEN, SKY, PURPLE, PINK];

/// The color of a place in a formation, as the number of the team that has it.
pub(super) fn color(s: &Scene, slot: usize) -> i32 {
    let p = s.slots[slot];
    let extra = slot >= s.figure;
    match s.kind {
        Kind::Wave => RAINBOW[(p.0 / 3.4) as usize % 7],
        Kind::Ahoy => if extra { SKY } else if p.1 < MIDDLE.1 { YELLOW } else { RED },
        Kind::Rum => if extra { YELLOW } else if p.1 < MIDDLE.1 { TURQUOISE } else { PINK },
        Kind::Rings if extra => SKY,
        Kind::Rings => [YELLOW, ORANGE, RED, PINK, PURPLE][((dist(p, MIDDLE) - 6.4) / 2.2).round() as usize % 5],
        Kind::Skull => if (p.0 - MIDDLE.0).abs() > 17.0 { RED } else { YELLOW },
        Kind::Ship if extra || p.1 > 29.5 => SKY,
        Kind::Ship => if p.1 < 8.0 { RED } else if p.1 < 19.0 { YELLOW } else { ORANGE },
        Kind::Dodge => if slot < GUNS { RED } else if s.order[0] == slot { YELLOW } else if slot < GUNS + DODGERS { TURQUOISE } else { PURPLE },
        // His color is also the color of the fort.
        Kind::Fort | Kind::Raid if slot == 0 => YELLOW,
        Kind::Fort => {
            let belt = (0..BELTS.len()).find(|&k| slot <= BELTS[..=k].iter().sum());
            belt.map_or(LIME, |k| [PURPLE, SKY][k % 2])
        }
        Kind::Raid => if slot <= ROWS { RED } else { PURPLE },
        Kind::Spiral if extra => PURPLE,
        Kind::Spiral => RAINBOW[slot * 5 / s.figure],
    }
}
