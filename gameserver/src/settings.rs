//! Everything an admin can change: per mode or per tournament in `Settings`, and
//! for all games in `Common`, where only settings belong that have the same default
//! in every mode that uses them. Keys and defaults are those of the original
//! servers, plus some more. Values that the client has built in, like the 80%
//! needed to win, are not here. Only changed values are stored, as a JSON object,
//! so that better defaults reach everybody who did not touch them.

use crate::consts::*;
use crate::proto::clean;
use crate::room::Mode;
use serde::{Deserialize, Serialize};
use serde_json::{json, Value};

pub type Values = serde_json::Map<String, Value>;

#[derive(Clone, Debug, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "SCREAMING_SNAKE_CASE")]
pub struct Settings {
    /// Ids of the maps that take turns; none means the open field.
    pub map_file: Vec<String>,
    pub player_count: usize,
    pub bots: usize,
    pub duel_bot: bool,
    pub map_size: f64,
    pub map_height: f64,
    pub map_shape: u8,
    pub send_walls_minimap: bool,
    pub team_count: usize,
    pub players_per_team: usize,
    pub max_team_player_difference: usize,
    pub max_team_player_percentage: Vec<f64>,
    pub team_names: Vec<String>,
    pub team_colors: Vec<u8>,
    pub disable_teammates_positions: bool,
    pub disable_join_log: bool,
    pub tournament_mode: bool,
    pub respawn_xp: i32,
    pub min_spawn_distance_to_player: f64,
    pub min_spawn_distance_to_line: f64,
    /// Order: speed, bullet speed, range, reload, build range, tower shield, tower health.
    pub max_skill_upgrade: [u8; 7],
    pub superpower_level: u8,
    pub superpower_list: Vec<u8>,
    pub max_shield_percent: f64,
    pub random_skins: Vec<i32>,
    pub afk_timeout: f64,
    pub afk_timeout_team_full: f64,
    pub afk_timeout_team_winning: f64,
    pub defuse_disable_team_balancing: bool,
    pub defuse_disable_map_vote: bool,
    /// Zero includes every other map in the rotation.
    pub defuse_map_vote_choices: usize,
    pub defuse_late_spectate: bool,
    pub defuse_timer_starting: i32,
    pub defuse_timer_playing: i32,
    pub defuse_timer_captured: i32,
    pub defuse_timer_ending: i32,
    pub defuse_switch_teams_every: i32,
    pub defuse_switch_map_every: i32,
    pub restart_delay: i32,
    pub xp_multiplier: f64,
    pub xp_kept_percent: f64,
    pub defuse_plant_time: i32,
    pub defuse_defuse_time: i32,
    pub defuse_start_money: i32,
    pub defuse_max_money: i32,
    pub defuse_kill_money: i32,
    pub defuse_plant_money: i32,
    pub defuse_explosion_money: i32,
    pub defuse_defused_money: i32,
    pub defuse_loss_money: i32,
}

/// How flying, shooting and building work in all games, tournaments included.
/// Clients only learn this when they join, so changes count from the next game on.
#[derive(Clone, Debug, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "SCREAMING_SNAKE_CASE")]
pub struct Rules {
    pub player_speed: f64,
    pub player_acceleration: f64,
    pub player_friction: f64,
    pub bullet_speed: f64,
    pub bullet_lifetime: i32,
    pub reload_time: i32,
    pub max_wall_length: f64,
    pub min_tower_distance: f64,
    /// In percent of the usual size.
    pub death_blast: f64,
    pub upgrade_on_repair: bool,
    pub repair_cooldown: i32,
    /// Seconds, by superpower id.
    pub superpower_duration: [f64; 7],
    pub superpower_cooldown: [f64; 7],
    /// Off: grenades only destroy towers. EMPs, the grenades of Defuse, are something else.
    pub deadly_grenades: bool,
}

impl Default for Rules {
    fn default() -> Self {
        Rules {
            player_speed: 7.0,         // live
            player_acceleration: 96.0, // live
            player_friction: 48.0,     // live
            bullet_speed: 10.0,        // live
            bullet_lifetime: 100,      // live
            reload_time: 45,           // live
            max_wall_length: 30.0,     // live
            min_tower_distance: 2.0,   // live
            death_blast: 100.0,
            upgrade_on_repair: false,
            repair_cooldown: 0,
            superpower_duration: [10.0, 10.0, 10.0, 10.0, 10.0, 1.0, 10.0], // live
            superpower_cooldown: [30.0; 7],                                 // live
            deadly_grenades: true,
        }
    }
}

/// What is the same in all games, tournaments included. Except for the rules,
/// changes work at once.
#[derive(Clone, Debug, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "SCREAMING_SNAKE_CASE")]
pub struct Common {
    #[serde(flatten)]
    pub rules: Rules,
    /// Movement integrates separately from the fixed 60 Hz protocol clock.
    pub movement_hz: i32,
    /// Ticks between two position packets.
    pub position_interval: i32,
    /// The same for players with little lag; never slower than the others.
    pub low_lag_interval: i32,
    /// Highest ping that counts as little lag, in ms.
    pub low_lag_ping: i32,
    pub welcome_message: String,
    pub disable_chat: bool,
}

/// How a value is checked, and which control the dashboard shows for it.
#[derive(Clone, Copy, Debug, Serialize)]
#[serde(tag = "type", rename_all = "lowercase")]
pub enum Kind {
    Int { min: i64, max: i64, unit: &'static str },
    Number { min: f64, max: f64, step: f64, unit: &'static str },
    /// Like a number, or 0 for the same as the width.
    Height { min: f64, max: f64, step: f64 },
    Bool,
    /// A `DISABLE…` switch of the original servers. The dashboard shows the opposite, so on means on.
    Off,
    /// Ticks of 1/60 s, shown in seconds.
    Frames { min: i64, max: i64 },
    Hertz { rates: &'static [i64] },
    /// Ticks between two updates, shown as updates per second.
    Rate { ticks: &'static [i64] },
    /// A share from 0 to 1, shown in percent.
    Share,
    Text { max: usize },
    /// Ids of maps, in the order they are played.
    Maps { max: usize },
    Choice { options: &'static [&'static str] },
    /// Experience points; the dashboard also shows the level they buy.
    Xp,
    /// One number from 0 to 8 for every skill.
    Skills,
    /// Any of the superpowers 0 to 6.
    Powers,
    /// Seconds for every superpower.
    Times { min: f64, max: f64 },
    /// One percentage per team, 0 for no limit.
    Percents,
    /// One name per team.
    Names,
    /// One number from 1 to 12 per team.
    Colors,
    Skins,
}

#[derive(Serialize)]
pub struct Field {
    pub key: &'static str,
    group: &'static str,
    label: &'static str,
    help: &'static str,
    kind: Kind,
    /// Rarely needed: the dashboard folds these away.
    advanced: bool,
    /// Mode numbers this setting has an effect in.
    pub modes: &'static [i32],
}

/// Stands for all games where a mode number is expected.
pub const EVERYWHERE: i32 = -1;
const FFA: &[i32] = &[0];
const TEAM: &[i32] = &[1];
const OPEN: &[i32] = &[0, 1];
const DEFUSE: &[i32] = &[2];
const TEAMS: &[i32] = &[1, 2];
const SOLO: &[i32] = &[0, 4];
const DUEL: &[i32] = &[4];
const LEVELS: &[i32] = &[0, 1, 4];
const WORLD: &[i32] = &[0, 1, 2];
const ALL: &[i32] = &[0, 1, 2, 4];

const fn field(group: &'static str, key: &'static str, label: &'static str, help: &'static str, kind: Kind, modes: &'static [i32]) -> Field {
    Field { key, group, label, help, kind, advanced: false, modes }
}
const fn advanced(f: Field) -> Field {
    Field { advanced: true, ..f }
}
const fn int(min: i64, max: i64, unit: &'static str) -> Kind {
    Kind::Int { min, max, unit }
}
const fn num(min: f64, max: f64, step: f64, unit: &'static str) -> Kind {
    Kind::Number { min, max, step, unit }
}

/// Players start at least 4 units away from the edge, so less would leave no room for two.
const SMALLEST_FIELD: f64 = 20.0;

/// In the order the dashboard shows them.
pub const FIELDS: &[Field] = &[
    field("Players", "PLAYER_COUNT", "Players per room", "Another room opens when all are full.", int(2, 300, ""), SOLO),
    field("Players", "BOTS", "Fill up with bots", "Bots join until a field of 800×800 has this many players. Larger maps get more, smaller ones fewer. 0 turns them off.", int(0, 100, "players"), FFA),
    field("Players", "DUEL_BOT", "Computer opponent", "A player called Bot waits in the lobby and accepts every request while not playing.", Kind::Bool, DUEL),
    field("Players", "RESPAWN_XP", "Starting XP", "The least XP a player has after joining or respawning.", Kind::Xp, LEVELS),
    advanced(field("Players", "MIN_SPAWN_DISTANCE_TO_PLAYER", "Spawn distance to enemies", "Shrinks by itself when the map is too crowded.", num(0.0, 200.0, 1.0, "units"), OPEN)),
    advanced(field("Players", "MIN_SPAWN_DISTANCE_TO_LINE", "Spawn distance to enemy walls", "Shrinks by itself when the map is too crowded.", num(0.0, 200.0, 1.0, "units"), OPEN)),

    field("Players", "XP_MULTIPLIER", "XP gain", "2 means levels come twice as fast. The score does not change.", num(0.0, 100.0, 0.5, "times"), OPEN),
    advanced(field("Players", "XP_KEPT_PERCENT", "XP kept after dying", "", num(0.0, 100.0, 5.0, "percent"), OPEN)),
    advanced(field("Players", "RESTART_DELAY", "New game after a win", "", int(5, 600, "seconds"), OPEN)),

    field("Teams", "TEAM_COUNT", "Number of teams", "", int(2, 12, ""), TEAM),
    field("Teams", "PLAYERS_PER_TEAM", "Players per team", "", int(1, 150, ""), TEAMS),
    advanced(field("Teams", "MAX_TEAM_PLAYER_DIFFERENCE", "Keep teams even", "A team closes while it has this many players more than the smallest one. To limit a single team instead, set its share under Teams.", int(1, 150, "players"), TEAMS)),
    field("Teams", "MAX_TEAM_PLAYER_PERCENTAGE", "Largest share of players", "A team is closed when one more player would push it over this share. 0 means no limit.", Kind::Percents, TEAMS),
    field("Teams", "TEAM_NAMES", "Team names", "Empty ones keep the name of their color.", Kind::Names, TEAM),
    field("Teams", "TEAM_COLORS", "Team colors", "", Kind::Colors, TEAM),
    advanced(field("Teams", "DISABLE_JOIN_LOG", "Join and leave messages", "", Kind::Off, TEAMS)),
    field("Teams", "DEFUSE_DISABLE_TEAM_BALANCING", "Balance teams", "Players move to the smaller team between rounds.", Kind::Off, DEFUSE),

    field("Map", "MAP_FILE", "Maps", "Several maps take turns.", Kind::Maps { max: 40 }, ALL),
    field("Map", "MAP_SIZE", "Size of the open field", "Without maps. Two units are one square of the grid.", num(SMALLEST_FIELD, 5000.0, 1.0, "units"), OPEN),
    field("Map", "MAP_HEIGHT", "Height of the open field", "Only for the square shape. 0 makes it as high as it is wide.", Kind::Height { min: SMALLEST_FIELD, max: 5000.0, step: 1.0 }, OPEN),
    field("Map", "MAP_SHAPE", "Shape of the open field", "", Kind::Choice { options: &["Rectangle", "Hexagon", "Circle"] }, OPEN),
    advanced(field("Map", "SEND_WALLS_MINIMAP", "Show map walls on the minimap", "", Kind::Bool, WORLD)),
    advanced(field("Map", "DISABLE_TEAMMATES_POSITIONS", "Show teammates on the minimap", "Turning this off saves bandwidth in large teams.", Kind::Off, WORLD)),

    field("Skills", "MAX_SKILL_UPGRADE", "Highest upgrades", "Normally 8, and 6 for the shield. Players get 32 points in total, so up to 32 is possible.", Kind::Skills, LEVELS),
    advanced(field("Skills", "SUPERPOWER_LEVEL", "Superpower from level", "", int(1, 32, ""), LEVELS)),
    field("Skills", "SUPERPOWER_LIST", "Superpowers", "None selected turns superpowers off.", Kind::Powers, LEVELS),

    field("Towers", "MAX_SHIELD_PERCENT", "Shield at 8 upgrades", "How much of the time the shield of a tower is on.", Kind::Share, WORLD),

    field("Skins", "RANDOM_SKINS", "Only these skins", "Everybody gets a random one. Leave empty to let players choose.", Kind::Skins, LEVELS),

    advanced(field("Rounds", "DEFUSE_TIMER_STARTING", "Before a round", "", int(1, 120, "seconds"), DEFUSE)),
    field("Rounds", "DEFUSE_TIMER_PLAYING", "Longest round", "", int(10, 3600, "seconds"), DEFUSE),
    field("Rounds", "DEFUSE_TIMER_CAPTURED", "Bomb timer", "", int(5, 600, "seconds"), DEFUSE),
    advanced(field("Rounds", "DEFUSE_TIMER_ENDING", "After a round", "At least 10 seconds when there is a map vote.", int(1, 120, "seconds"), DEFUSE)),
    field("Rounds", "DEFUSE_SWITCH_TEAMS_EVERY", "Switch sides every", "", int(1, 1000, "rounds"), DEFUSE),
    field("Rounds", "DEFUSE_SWITCH_MAP_EVERY", "Switch map every", "Applies when both teams are playing. In practice, voting opens after every round.", int(1, 1000, "rounds"), DEFUSE),
    field("Rounds", "DEFUSE_LATE_SPECTATE", "Latecomers watch", "Whoever joins after the bomb was planted watches until the next round. When off, they play at once.", Kind::Bool, DEFUSE),
    field("Rounds", "DEFUSE_DISABLE_MAP_VOTE", "Map votes", "Players vote for the next map. When off, the maps take turns.", Kind::Off, DEFUSE),
    field("Rounds", "DEFUSE_MAP_VOTE_CHOICES", "Maps per vote", "Pick this many other maps at random. Any amount includes every other map in the rotation.",
        Kind::Choice { options: &["Any amount", "1", "2", "3", "4", "5", "6", "7", "8", "9", "10"] }, DEFUSE),

    field("Bomb and money", "DEFUSE_PLANT_TIME", "Time to plant", "", int(1, 60, "seconds"), DEFUSE),
    field("Bomb and money", "DEFUSE_DEFUSE_TIME", "Time to defuse", "", int(1, 60, "seconds"), DEFUSE),
    field("Bomb and money", "DEFUSE_START_MONEY", "Money at the start", "Also after switching sides.", int(0, 100000, "$"), DEFUSE),
    advanced(field("Bomb and money", "DEFUSE_MAX_MONEY", "Most money", "Counts what the current gear is worth.", int(0, 100000, "$"), DEFUSE)),
    advanced(field("Bomb and money", "DEFUSE_KILL_MONEY", "For a kill", "", int(0, 100000, "$"), DEFUSE)),
    advanced(field("Bomb and money", "DEFUSE_PLANT_MONEY", "For planting", "", int(0, 100000, "$"), DEFUSE)),
    advanced(field("Bomb and money", "DEFUSE_DEFUSED_MONEY", "For defusing", "", int(0, 100000, "$"), DEFUSE)),
    advanced(field("Bomb and money", "DEFUSE_EXPLOSION_MONEY", "For an explosion", "Goes to the player who planted.", int(0, 100000, "$"), DEFUSE)),
    advanced(field("Bomb and money", "DEFUSE_LOSS_MONEY", "Team, for a lost round", "", int(0, 100000, "$"), DEFUSE)),

    field("Inactive players", "AFK_TIMEOUT", "Remove after", "", num(0.5, 600.0, 0.5, "minutes"), ALL),
    advanced(field("Inactive players", "AFK_TIMEOUT_TEAM_FULL", "Dead, and the team is full", "", num(0.5, 600.0, 0.5, "minutes"), TEAM)),
    advanced(field("Inactive players", "AFK_TIMEOUT_TEAM_WINNING", "A team holds 80%", "", num(0.5, 600.0, 0.5, "minutes"), TEAM)),

    advanced(field("Events", "TOURNAMENT_MODE", "Tournament rules", "Teams stay open above 70% of the map, and their shares are logged every 10 seconds.", Kind::Bool, TEAM)),
];

const RATES: Kind = Kind::Rate { ticks: &[1, 2, 3, 4, 6, 10] };
/// The settings in `Common`.
pub const COMMON: &[Field] = &[
    field("Flying and shooting", "PLAYER_SPEED", "Top speed", "Before upgrades.", num(1.0, 15.0, 0.5, "units/s"), &[EVERYWHERE]),
    advanced(field("Flying and shooting", "PLAYER_ACCELERATION", "Acceleration", "", num(5.0, 500.0, 1.0, "units/s²"), &[EVERYWHERE])),
    advanced(field("Flying and shooting", "PLAYER_FRICTION", "Braking", "Low values make helicopters drift.", num(0.0, 500.0, 1.0, "units/s²"), &[EVERYWHERE])),
    field("Flying and shooting", "BULLET_SPEED", "Bullet speed", "Before upgrades.", num(1.0, 20.0, 0.5, "units/s"), &[EVERYWHERE]),
    advanced(field("Flying and shooting", "BULLET_LIFETIME", "Bullet lifetime", "With the speed, this sets the range.", Kind::Frames { min: 10, max: 600 }, &[EVERYWHERE])),
    field("Flying and shooting", "RELOAD_TIME", "Time between shots", "Before upgrades.", Kind::Frames { min: 5, max: 600 }, &[EVERYWHERE]),

    field("Towers", "DEATH_BLAST", "Death blast", "In Team, a player who dies blows up the team's towers nearby: up to 50 units away at level 32, less at lower levels. 0 turns it off, 200 doubles the distance. In FFA and 1v1 all towers of the player go anyway, so there it is only for show.", num(0.0, 400.0, 5.0, "percent"), &[EVERYWHERE]),
    field("Towers", "MAX_WALL_LENGTH", "Longest wall", "", num(4.0, 100.0, 1.0, "units"), &[EVERYWHERE]),
    advanced(field("Towers", "MIN_TOWER_DISTANCE", "Least distance between towers", "", num(1.2, 20.0, 0.1, "units"), &[EVERYWHERE])),
    advanced(field("Towers", "UPGRADE_ON_REPAIR", "Repairing also upgrades", "Repaired towers get the builder's current shield and health.", Kind::Bool, &[EVERYWHERE])),
    advanced(field("Towers", "REPAIR_COOLDOWN", "Wait between repairs", "", Kind::Frames { min: 0, max: 36000 }, &[EVERYWHERE])),

    advanced(field("Superpowers", "SUPERPOWER_DURATION", "How long superpowers last", "In seconds. For Teleport, half of this passes before the jump.", Kind::Times { min: 0.5, max: 120.0 }, &[EVERYWHERE])),
    advanced(field("Superpowers", "SUPERPOWER_COOLDOWN", "Time to recharge", "In seconds.", Kind::Times { min: 1.0, max: 600.0 }, &[EVERYWHERE])),
    field("Superpowers", "DEADLY_GRENADES", "Deadly grenades", "When off, grenades only destroy towers and leave helicopters alone. This does not change the EMPs of Defuse.", Kind::Bool, &[EVERYWHERE]),

    field("Smoothing", "MOVEMENT_HZ", "Movement simulation", "How often the server moves helicopters and clones. Higher rates use more CPU. Shooting and game timers stay at 60 Hz.", Kind::Hertz { rates: &[30, 60, 120, 240] }, &[EVERYWHERE]),
    field("Smoothing", "POSITION_INTERVAL", "Position updates", "How often players are told where the others are; the game smooths what is in between. The original sends 15 per second. More is snappier, but takes more traffic and can jitter on bad connections.", RATES, &[EVERYWHERE]),
    field("Smoothing", "LOW_LAG_INTERVAL", "Position updates with little lag", "For players with a low ping, for example on the same computer or network. They never get fewer than the others.", RATES, &[EVERYWHERE]),
    field("Smoothing", "LOW_LAG_PING", "Highest ping for little lag", "The Rooms page shows the ping of every player.", int(1, 500, "ms"), &[EVERYWHERE]),
    field("Chat", "WELCOME_MESSAGE", "Welcome message", "Shown in the chat of everybody who joins.", Kind::Text { max: 120 }, &[EVERYWHERE]),
    field("Chat", "DISABLE_CHAT", "Chat", "When off, messages from admins and the game still show.", Kind::Off, &[EVERYWHERE]),
];

/// Skins the client knows.
pub fn skin_exists(id: i64) -> bool {
    matches!(id, 1..=79 | 81..=140 | 1000..=1048)
}

impl Field {
    /// Brings a value into its stored form.
    fn check(&self, v: &Value) -> Result<Value, String> {
        let bad = |what: &str| format!("{}: {what}", self.label);
        let list = |max: usize| match v.as_array() {
            Some(a) if a.len() <= max => Ok(a),
            Some(_) => Err(bad(&format!("at most {max} entries"))),
            None => Err(bad("a list is needed")),
        };
        let ints = |max: usize, ok: &dyn Fn(i64) -> bool, what: &str| -> Result<Vec<i64>, String> {
            list(max)?.iter().map(|x| x.as_i64().filter(|n| ok(*n)).ok_or_else(|| bad(what))).collect()
        };
        Ok(match self.kind {
            Kind::Frames { min, max } => {
                let what = format!("{:.2} to {:.2} seconds", min as f64 / 60.0, max as f64 / 60.0);
                json!(v.as_i64().filter(|n| (min..=max).contains(n)).ok_or_else(|| bad(&what))?)
            }
            Kind::Rate { ticks } | Kind::Hertz { rates: ticks } => json!(v.as_i64().filter(|n| ticks.contains(n)).ok_or_else(|| bad("not one of the choices"))?),
            Kind::Share => json!(v.as_f64().filter(|n| (0.0..=1.0).contains(n)).ok_or_else(|| bad("0 to 100 percent"))?),
            Kind::Int { min, max, .. } => {
                json!(v.as_i64().filter(|n| (min..=max).contains(n)).ok_or_else(|| bad(&format!("a whole number from {min} to {max}")))?)
            }
            Kind::Number { min, max, .. } => {
                json!(v.as_f64().filter(|n| (min..=max).contains(n)).ok_or_else(|| bad(&format!("a number from {min} to {max}")))?)
            }
            Kind::Height { min, max, .. } => {
                json!(v.as_f64().filter(|n| *n == 0.0 || (min..=max).contains(n)).ok_or_else(|| bad(&format!("0 or a number from {min} to {max}")))?)
            }
            Kind::Text { max } => json!(clean(v.as_str().ok_or_else(|| bad("a text is needed"))?, max)),
            Kind::Maps { max } => {
                let mut ids: Vec<&str> = Vec::new();
                for x in list(max)? {
                    let id = x.as_str().ok_or_else(|| bad("names are needed"))?;
                    if !ids.contains(&id) {
                        ids.push(id);
                    }
                }
                json!(ids)
            }
            Kind::Times { min, max } => {
                let n = list(7)?.iter()
                    .map(|x| x.as_f64().filter(|n| (min..=max).contains(n)).ok_or_else(|| bad(&format!("numbers from {min} to {max}"))))
                    .collect::<Result<Vec<_>, _>>()?;
                if n.len() != 7 {
                    return Err(bad("seven numbers are needed"));
                }
                json!(n)
            }
            Kind::Bool | Kind::Off => json!(v.as_bool().ok_or_else(|| bad("on or off"))?),
            Kind::Choice { options } => {
                json!(v.as_u64().filter(|n| (*n as usize) < options.len()).ok_or_else(|| bad("not one of the choices"))?)
            }
            Kind::Xp => {
                let max = XP_THRESHOLDS[MAX_LEVEL as usize] as i64;
                json!(v.as_i64().filter(|n| (0..=max).contains(n)).ok_or_else(|| bad(&format!("a whole number from 0 to {max}")))?)
            }
            Kind::Skills => {
                let n = ints(7, &|n| (0..=MAX_LEVEL as i64).contains(&n), "numbers from 0 to 32")?;
                if n.len() != 7 {
                    return Err(bad("seven numbers are needed"));
                }
                json!(n)
            }
            Kind::Powers => {
                let mut seen = Vec::new();
                for n in ints(7, &|n| (0..=6).contains(&n), "numbers from 0 to 6")? {
                    if !seen.contains(&n) {
                        seen.push(n);
                    }
                }
                json!(seen)
            }
            Kind::Percents => {
                let mut n = list(12)?.iter()
                    .map(|x| x.as_f64().filter(|n| (0.0..=100.0).contains(n)).ok_or_else(|| bad("percentages from 0 to 100")))
                    .collect::<Result<Vec<_>, _>>()?;
                while n.last() == Some(&0.0) {
                    n.pop();
                }
                json!(n)
            }
            Kind::Names => {
                // The client puts them into its page as they are and splits at `;`.
                let mut n = list(12)?.iter()
                    .map(|x| x.as_str().map(|s| clean(&s.replace(['<', '>', '&', '"', ';'], ""), 20)).ok_or_else(|| bad("names are needed")))
                    .collect::<Result<Vec<_>, _>>()?;
                while n.last().is_some_and(|s| s.is_empty()) {
                    n.pop();
                }
                json!(n)
            }
            Kind::Colors => json!(ints(12, &|n| (1..=12).contains(&n), "numbers from 1 to 12")?),
            Kind::Skins => json!(ints(60, &skin_exists, "one of these skins does not exist")?),
        })
    }
}

impl Default for Common {
    fn default() -> Self {
        Common {
            rules: Rules::default(),
            movement_hz: TICK_RATE,
            position_interval: POSITION_INTERVAL,
            low_lag_interval: POSITION_INTERVAL,
            low_lag_ping: 40,
            welcome_message: String::new(),
            disable_chat: false,
        }
    }
}

impl Common {
    pub fn values(&self) -> Values {
        match serde_json::to_value(self) {
            Ok(Value::Object(m)) => m,
            _ => Values::new(),
        }
    }
    /// The defaults with some values changed; says what is wrong otherwise.
    pub fn with(changes: &Values) -> Result<Self, String> {
        let mut all = Self::default().values();
        for (key, v) in changes {
            let f = COMMON.iter().find(|f| f.key == key).ok_or_else(|| format!("{key}: is not a setting for all games"))?;
            all.insert(key.clone(), f.check(v)?);
        }
        serde_json::from_value(Value::Object(all)).map_err(|e| e.to_string())
    }
    /// What differs from the defaults.
    pub fn changes(&self) -> Values {
        let usual = Self::default().values();
        self.values().into_iter().filter(|(k, v)| usual[k] != *v).collect()
    }
    /// Takes values for all games out of those of one mode, where older versions kept them.
    pub fn split(v: &mut Values) -> Values {
        let keys: Vec<String> = v.keys().filter(|k| COMMON.iter().any(|f| f.key == *k)).cloned().collect();
        keys.into_iter().filter_map(|k| v.remove(&k).map(|x| (k, x))).collect()
    }
    /// The modes that had a setting while it was still kept per mode.
    pub fn modes_before(key: &str) -> &'static [i32] {
        match key {
            "DEATH_BLAST" => OPEN,
            "SUPERPOWER_DURATION" | "SUPERPOWER_COOLDOWN" => LEVELS,
            _ => ALL,
        }
    }
    /// Whether a player has little lag. Leaving that state takes a bit more, so that
    /// a ping around the limit does not switch back and forth.
    pub fn little_lag(&self, ping: i32, before: bool) -> bool {
        ping > 0 && ping <= if before { self.low_lag_ping * 5 / 4 } else { self.low_lag_ping }
    }
    /// Time slices per protocol tick. At 30 Hz movement skips alternate ticks.
    pub fn movement_steps(&self) -> i32 {
        (self.movement_hz / TICK_RATE).max(1)
    }
    /// Ticks between two position packets for a player.
    pub fn interval(&self, little_lag: bool) -> i32 {
        if little_lag { self.position_interval.min(self.low_lag_interval) } else { self.position_interval }
    }
}

/// Brings settings that an older version stored up to date, so that they are not
/// rejected as unknown.
pub fn modernize(v: &mut Values) {
    v.remove("CREEPER_SKINS");
    v.remove("KOTH_MODE"); // A hill on the map is always shown.
    if let Some(units) = v.remove("MAX_DEATH_BLAST_RADIUS").and_then(|r| r.as_f64()) {
        v.insert("DEATH_BLAST".into(), json!(units * 2.0)); // 50 units were 100 percent.
    }
}

impl Settings {
    pub fn defaults(mode: Mode) -> Self {
        let (duel, defuse) = (mode == Mode::Duel, mode == Mode::Defuse);
        Settings {
            map_file: match mode {
                Mode::Defuse => crate::library::DEFUSE_MAPS.iter().map(|m| m.to_string()).collect(),
                Mode::Duel => vec!["arena".into()],
                _ => vec![],
            },
            player_count: 100,
            bots: if mode == Mode::Ffa { 60 } else { 0 },
            duel_bot: duel,
            map_size: 800.0,
            map_height: 0.0,
            map_shape: 0,
            send_walls_minimap: true,
            team_count: if defuse { 2 } else { 8 },
            players_per_team: if defuse { 8 } else { 6 },
            max_team_player_difference: 2,
            max_team_player_percentage: vec![],
            team_names: vec![],
            team_colors: vec![],
            disable_teammates_positions: false,
            disable_join_log: false,
            tournament_mode: false,
            respawn_xp: match mode {
                Mode::Team => XP_THRESHOLDS[TEAM_START_LEVEL as usize],
                Mode::Duel => XP_THRESHOLDS[MAX_LEVEL as usize],
                _ => 0,
            },
            min_spawn_distance_to_player: 20.0,
            min_spawn_distance_to_line: 20.0,
            // Duels have no tower shields or extra tower health (live).
            max_skill_upgrade: if duel { [8, 8, 8, 8, 8, 0, 0] } else { [8, 8, 8, 8, 8, 6, 8] },
            superpower_level: 20,
            superpower_list: vec![0, 1, 2, 3, 4, 5],
            max_shield_percent: if mode == Mode::Team { 0.5 } else { 0.6 },
            random_skins: vec![],
            afk_timeout: if defuse { 2.0 } else { 10.0 },
            afk_timeout_team_full: 5.0,
            afk_timeout_team_winning: 1.0,
            defuse_disable_team_balancing: false,
            defuse_disable_map_vote: false,
            defuse_map_vote_choices: 5,
            defuse_late_spectate: true,
            defuse_timer_starting: 10,
            defuse_timer_playing: 180,
            defuse_timer_captured: 60,
            defuse_timer_ending: 5,
            defuse_switch_teams_every: 5,
            defuse_switch_map_every: 5,
            restart_delay: 30,
            xp_multiplier: 1.0,
            xp_kept_percent: 50.0,
            defuse_plant_time: 5,
            defuse_defuse_time: 10,
            defuse_start_money: 1000,
            defuse_max_money: 6000,
            defuse_kill_money: 500,
            defuse_plant_money: 1000,
            defuse_explosion_money: 2000,
            defuse_defused_money: 4000,
            defuse_loss_money: 1000,
        }
    }

    pub fn values(&self) -> Values {
        match serde_json::to_value(self) {
            Ok(Value::Object(m)) => m,
            _ => Values::new(),
        }
    }

    /// The defaults of a mode with some values changed; says what is wrong otherwise.
    pub fn with(mode: Mode, changes: &Values) -> Result<Self, String> {
        let mut all = Self::defaults(mode).values();
        for (key, v) in changes {
            let f = FIELDS.iter().find(|f| f.key == key).ok_or_else(|| match COMMON.iter().find(|f| f.key == key) {
                Some(f) => format!("{}: is the same in all games", f.label),
                None => format!("{key}: there is no such setting"),
            })?;
            if !f.modes.contains(&mode.id()) {
                return Err(format!("{}: has no effect in this mode", f.label));
            }
            all.insert(key.clone(), f.check(v)?);
        }
        let s: Settings = serde_json::from_value(Value::Object(all)).map_err(|e| e.to_string())?;
        if mode.teams() && s.team_count * s.players_per_team > 300 {
            return Err("Teams: at most 300 players fit into a room".into());
        }
        Ok(s)
    }

    /// Checks changes and keeps only what differs from the defaults.
    pub fn changes(mode: Mode, changes: &Values) -> Result<Values, String> {
        let (now, usual) = (Self::with(mode, changes)?.values(), Self::defaults(mode).values());
        Ok(now.into_iter().filter(|(k, v)| changes.contains_key(k) && usual[k] != *v).collect())
    }

    /// The names of all teams; those without one are called like their color.
    pub fn names(&self) -> Vec<String> {
        const COLORS: [&str; 12] = [
            "Blue", "Red", "Dark Green", "Orange", "Purple", "Sky Blue", "Green", "Pink", "Yellow", "Rose", "Lime", "Turquoise",
        ];
        (0..self.team_count.min(12)).map(|t| {
            let color = self.team_colors.get(t).map_or(t, |c| *c as usize - 1);
            self.team_names.get(t).filter(|n| !n.is_empty()).cloned().unwrap_or_else(|| COLORS[color].into())
        }).collect()
    }

    /// Tower shield: share of the cycle that it is on.
    pub fn shield(&self, level: i32) -> f64 {
        (self.max_shield_percent * level as f64 / 8.0).clamp(0.0, 1.0)
    }
    /// XP left after dying.
    pub fn kept(&self, xp: f64) -> f64 {
        xp * self.xp_kept_percent / 100.0
    }
    pub fn start_level(&self) -> u8 {
        level_for_xp(self.respawn_xp as f64).0
    }
}
