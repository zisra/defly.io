//! Game constants. Values marked `live` were read from the init packet, or
//! measured from the packet stream, of the real game on 2026-12-22.

pub const TICK_RATE: i32 = 60;
pub const DT: f64 = 1.0 / 60.0;
/// Positions are sent every 4th tick (live), unless the settings say otherwise.
pub const POSITION_INTERVAL: i32 = 4;
/// Leaderboard is sent every 2 seconds (live).
pub const LEADERBOARD_INTERVAL: i32 = 120;

pub const PLAYER_SIZE: f64 = 1.0; // live
pub const PLAYER_RADIUS: f64 = 0.6763066483560869; // live
/// Radius used by the client when a helicopter slides along a map wall: kz / GV * QV.
pub const PLAYER_WALL_RADIUS: f64 = 0.5036440950091954;
pub const DOT_RADIUS: f64 = 0.6; // live
pub const BULLET_RADIUS: f64 = 0.3; // live
pub const WALL_WIDTH: f64 = 0.6; // live
pub const DOT_SELECT_RADIUS: f64 = 1.2;
pub const VIEW_WIDTH: f64 = 70.0; // live
pub const VIEW_HEIGHT: f64 = 40.0; // live
pub const BUILD_COOLDOWN: i32 = 5;

pub const BULLET_SPAWN_OFFSET: f64 = PLAYER_RADIUS - BULLET_RADIUS; // live

/// Skills, in the order of the upgrade box.
pub const SPEED: usize = 0;
pub const BULLET_SPD: usize = 1;
pub const RANGE: usize = 2;
pub const RELOAD: usize = 3;
pub const BUILD: usize = 4;
pub const SHIELD: usize = 5;
pub const HEALTH: usize = 6;

pub const MAX_LEVEL: u8 = 32;
pub const TEAM_START_LEVEL: u8 = 16; // live
pub const XP_THRESHOLDS: [i32; 33] = [
    0, 22, 80, 165, 279, 409, 561, 727, 912, 1106, 1315, 1538, 1765, 2014, 2264, 2536, 2806, 3097,
    3396, 3702, 4029, 4362, 4700, 5070, 5444, 5849, 6254, 6702, 7189, 7711, 8304, 9018, 10500,
];

pub const KILL_SCORE: i32 = 500; // live
/// The client shows "+1000" for a kill in defuse.
pub const DEFUSE_KILL_SCORE: i32 = 1000;
pub const DOT_SCORE: i32 = 10; // live
pub const WIN_PERCENT: f64 = 80.0;
pub const TEAM_JOIN_MAX_PERCENT: f64 = 70.0; // live

pub const SP_DUAL: i8 = 0;
pub const SP_SPEED: i8 = 1;
pub const SP_CLONE: i8 = 2;
pub const SP_SHIELD: i8 = 3;
pub const SP_FLASH: i8 = 4;
pub const SP_TELEPORT: i8 = 5;
pub const SP_GRENADE: i8 = 6;
pub const THROW_RANGE: f64 = 24.0;
pub const TELEPORT_RANGE: f64 = 31.2;
pub const BLAST_RADIUS: f64 = 6.0;
pub const GRENADE_FUSE: i32 = 174;
pub const EMP_FUSE: i32 = 90;

pub const MAP_OWNER: i32 = 1;
pub const SHIELD_CYCLE: i32 = 300;
/// Cells along the longer side of the minimap; organizers have a finer one.
pub const MINIMAP: f64 = 96.0;
pub const MINIMAP_ORGANIZER: f64 = 256.0;

pub fn speed_factor(level: i32) -> f64 {
    1.0 + level as f64 * 0.3 / 8.0
}
pub fn bullet_speed(base: f64, level: i32) -> f64 {
    base * (1.0 + level as f64 / 16.0)
}
pub fn bullet_lifetime(base: i32, level: i32) -> i32 {
    (base as f64 * (1.0 + level as f64 / 16.0)).round().max(1.0) as i32
}
/// Upgrades shorten the reload; the negative levels used by defuse vehicles lengthen it.
/// -48 (the slowest vehicle) gives exactly three seconds.
pub fn reload_ticks(base: i32, level: i32) -> i32 {
    let base = base as f64;
    let t = if level >= 0 {
        base / (1.0 + level as f64 / 8.0)
    } else {
        base * (1.0 - level as f64 / 16.0)
    };
    t.round().max(1.0) as i32
}
pub fn build_range(level: i32) -> f64 {
    level as f64 / 2.0
}
pub fn dot_health(level: i32) -> u8 {
    (1 + level / 2).clamp(1, 255) as u8
}
pub fn level_for_xp(xp: i32) -> (u8, f32) {
    let mut l = 0usize;
    while l < 32 && xp >= XP_THRESHOLDS[l + 1] {
        l += 1;
    }
    if l == 32 {
        return (32, 1.0);
    }
    let (a, b) = (XP_THRESHOLDS[l], XP_THRESHOLDS[l + 1]);
    (l as u8, ((xp - a) as f32 / (b - a) as f32).clamp(0.0, 1.0))
}
