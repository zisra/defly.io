//! Settings an admin can change: checks, and their effect on a game.
use bytes::Bytes;
use defly::geom::{dist, Shape};
use defly::maps::Map;
use defly::room::{Config, Mode, World};
use defly::settings::{Settings, Values, FIELDS};
use serde_json::{json, Value};
use tokio::sync::mpsc::{channel, Receiver};

fn values(v: Value) -> Values {
    v.as_object().unwrap().clone()
}
fn world(mode: Mode, v: Value) -> World {
    let s = Settings::with(mode, &values(v)).unwrap();
    let mut map = Map::open_field(s.map_size, s.map_shape);
    if mode == Mode::Defuse {
        map = Map::parse("d", "MAP_WIDTH 120\nMAP_HEIGHT 80\nBOMB 0 60 20 6\nBOMB 1 60 60 6").unwrap();
    }
    let mut cfg = Config::new(mode, vec![map]);
    cfg.s = s;
    World::new(cfg)
}
fn join(w: &mut World) -> (i32, Receiver<Bytes>) {
    let (tx, rx) = channel(100_000);
    let id = w.connect(Some(tx));
    w.message(id, &defly::bots::hello("p", 1));
    (id, rx)
}
fn pick(w: &mut World, id: i32, team: i32) {
    w.message(id, &[&[8u8][..], &team.to_be_bytes()].concat());
}
fn read(rx: &mut Receiver<Bytes>) -> Vec<Bytes> {
    std::iter::from_fn(|| rx.try_recv().ok()).collect()
}
fn run(w: &mut World, seconds: f64) {
    for _ in 0..(seconds * 60.0) as i32 {
        w.step();
    }
}

#[test]
fn every_setting_is_described_and_accepts_its_default() {
    for mode in [Mode::Ffa, Mode::Team, Mode::Defuse, Mode::Duel] {
        let all = Settings::defaults(mode).values();
        assert_eq!(all.len(), FIELDS.len());
        let mine: Values = all.into_iter().filter(|(k, _)| {
            FIELDS.iter().find(|f| f.key == k).unwrap_or_else(|| panic!("{k} is not described")).modes.contains(&mode.id())
        }).collect();
        assert_eq!(Settings::with(mode, &mine).unwrap(), Settings::defaults(mode));
        assert!(Settings::changes(mode, &mine).unwrap().is_empty(), "defaults are not stored");
    }
}

#[test]
fn wrong_values_are_refused() {
    for (mode, v, why) in [
        (Mode::Ffa, json!({"NOPE": 1}), "no such setting"),
        (Mode::Ffa, json!({"TEAM_COUNT": 4}), "no effect"),
        (Mode::Team, json!({"TEAM_COUNT": 13}), "from 2 to 12"),
        (Mode::Team, json!({"TEAM_COUNT": 12, "PLAYERS_PER_TEAM": 30}), "at most 300"),
        (Mode::Ffa, json!({"MAX_SKILL_UPGRADE": [8, 8]}), "seven"),
        (Mode::Ffa, json!({"MAX_SKILL_UPGRADE": [33, 8, 8, 8, 8, 8, 8]}), "32"),
        (Mode::Ffa, json!({"RANDOM_SKINS": [129, 80]}), "does not exist"),
        (Mode::Ffa, json!({"MAP_SIZE": "800"}), "a number"),
        (Mode::Ffa, json!({"MAP_SIZE": 6000}), "a number"),
    ] {
        let e = Settings::with(mode, &values(v)).unwrap_err();
        assert!(e.contains(why), "{e}");
    }
    let s = Settings::with(Mode::Team, &values(json!({"TEAM_COUNT": 3, "TEAM_COLORS": [5], "TEAM_NAMES": ["", "<b>Fox;es", ""]}))).unwrap();
    assert_eq!(s.names(), ["Purple", "bFoxes", "Dark Green"]);
}

#[test]
fn field_skills_and_superpowers_reach_the_client() {
    let mut w = world(Mode::Ffa, json!({
        "MAP_SIZE": 300, "MAP_SHAPE": 2, "RESPAWN_XP": 2806, "MAX_SKILL_UPGRADE": [1, 0, 0, 0, 0, 0, 0],
        "SUPERPOWER_LEVEL": 16, "SUPERPOWER_LIST": [6, 1], "CREEPER_SKINS": true, "KOTH_MODE": true,
    }));
    assert_eq!(w.map.bounds.shape, Shape::Circle);
    let (id, mut rx) = join(&mut w);
    let got = read(&mut rx);
    let init = got.iter().find(|p| p[0] == 2).unwrap();
    assert_eq!(f32::from_be_bytes(init[9..13].try_into().unwrap()), 300.0);
    assert_eq!((init[80], init[82]), (2, 4), "circle, creeper skins");
    assert_eq!(init[83..93], [1, 0, 0, 0, 0, 0, 0, 2, 6, 1]);
    assert!(got.iter().any(|p| p[0] == 56), "the hill is marked");
    assert!(got.iter().any(|p| p[0] == 23), "level 16 is enough for a superpower");
    for _ in 0..3 {
        w.message(id, &[5, 0]);
    }
    assert_eq!((w.players[&id].skills[0], w.players[&id].points), (1, 15));
    w.message(id, &[6, 0]);
    assert_eq!(w.players[&id].sp, -1, "dual fire is not on the list");
    w.message(id, &[6, 6]);
    assert_eq!(w.players[&id].sp, 6);
}

#[test]
fn repairs_upgrade_only_when_allowed_and_wait() {
    for upgrade in [false, true] {
        let mut w = world(Mode::Ffa, json!({"RESPAWN_XP": 10500, "UPGRADE_ON_REPAIR": upgrade, "REPAIR_COOLDOWN": 600}));
        let (id, mut rx) = join(&mut w);
        run(&mut w, 0.2);
        let at = w.players[&id].p;
        let dot = w.t.add_dot(id, id, at, 3, 0.0, 0);
        w.t.dots.get_mut(&dot).unwrap().hp = 1;
        for _ in 0..8 {
            w.message(id, &[5, 6]);
        }
        read(&mut rx);
        w.message(id, &[16]);
        w.flush_events(0);
        let hp = |w: &World| (w.t.dots[&dot].hp, w.t.dots[&dot].max_hp);
        assert_eq!(hp(&w), if upgrade { (5, 5) } else { (3, 3) });
        let sent = read(&mut rx).into_iter().find(|p| p[0] == 30).unwrap();
        assert_eq!(sent.len(), if upgrade { 10 } else { 5 }, "the short form keeps the tower's stats");
        w.t.dots.get_mut(&dot).unwrap().hp = 1;
        run(&mut w, 5.0);
        w.message(id, &[16]);
        assert_eq!(hp(&w).0, 1, "too early");
        run(&mut w, 6.0);
        w.message(id, &[16]);
        assert_eq!(hp(&w).0, hp(&w).1);
    }
}

#[test]
fn players_spawn_away_from_each_other() {
    let mut w = world(Mode::Ffa, json!({"MIN_SPAWN_DISTANCE_TO_PLAYER": 100}));
    let ids: Vec<i32> = (0..12).map(|_| join(&mut w).0).collect();
    for (i, a) in ids.iter().enumerate() {
        for b in &ids[i + 1..] {
            assert!(dist(w.players[a].p, w.players[b].p) >= 100.0);
        }
    }
}

#[test]
fn team_limits() {
    let mut w = world(Mode::Team, json!({"TEAM_COUNT": 2, "PLAYERS_PER_TEAM": 20, "MAX_TEAM_PLAYER_DIFFERENCE": 20, "MAX_TEAM_PLAYER_PERCENTAGE": [60], "DISABLE_JOIN_LOG": true}));
    let mut all: Vec<_> = (0..6).map(|_| join(&mut w)).collect();
    let mut put = |w: &mut World, i: usize, team: i32| {
        pick(w, all[i].0, team);
        let got = read(&mut all[i].1);
        assert!(!got.iter().any(|p| p[0] == 39));
        w.players[&all[i].0].team
    };
    assert_eq!(put(&mut w, 0, 2), 2, "the first one may always join");
    assert_eq!(put(&mut w, 1, 2), 0, "two of two are more than 60%");
    assert_eq!(put(&mut w, 1, 3), 3);
    assert_eq!(put(&mut w, 2, 3), 3, "no limit for the second team");
    assert_eq!(put(&mut w, 3, 2), 2);
}

#[test]
fn defuse_balances_teams_and_uses_its_timers() {
    for off in [false, true] {
        let mut w = world(Mode::Defuse, json!({
            "MAX_TEAM_PLAYER_DIFFERENCE": 8, "DEFUSE_DISABLE_TEAM_BALANCING": off,
            "DEFUSE_TIMER_STARTING": 2, "DEFUSE_TIMER_PLAYING": 10, "DEFUSE_TIMER_ENDING": 1, "DEFUSE_SWITCH_TEAMS_EVERY": 1,
        }));
        let mut all: Vec<_> = (0..5).map(|_| join(&mut w)).collect();
        for (i, p) in all.iter().enumerate() {
            pick(&mut w, p.0, if i == 0 { 3 } else { 2 });
        }
        run(&mut w, 0.1);
        assert_eq!((w.members(2).len(), w.members(3).len()), if off { (4, 1) } else { (3, 2) });
        let first = w.players[&all[0].0].team;
        read(&mut all[0].1);
        run(&mut w, 2.0);
        let phase = read(&mut all[0].1).into_iter().find(|p| p[0] == 44).unwrap();
        assert_eq!((phase[1], f32::from_be_bytes(phase[2..6].try_into().unwrap())), (2, 10.0));
        run(&mut w, 11.5);
        assert_ne!(w.players[&all[0].0].team, first, "sides switch after every round");
    }
}

#[test]
fn idle_players_are_removed_later_when_they_are_dead_in_a_full_team() {
    let mut w = world(Mode::Team, json!({"PLAYERS_PER_TEAM": 1, "AFK_TIMEOUT": 2, "AFK_TIMEOUT_TEAM_FULL": 1}));
    let (a, b) = (join(&mut w), join(&mut w));
    pick(&mut w, a.0, 2);
    pick(&mut w, b.0, 3);
    w.kill(a.0, 3, 0, 0);
    run(&mut w, 59.0);
    assert!(w.players.contains_key(&a.0));
    run(&mut w, 3.0);
    assert!(!w.players.contains_key(&a.0) && w.players.contains_key(&b.0));
    run(&mut w, 61.0);
    assert!(!w.players.contains_key(&b.0));
}

#[test]
fn new_settings_start_with_the_next_game() {
    let mut w = world(Mode::Ffa, json!({}));
    let bot = w.connect(None);
    w.message(bot, &defly::bots::hello("p", 1));
    w.next = Some(world(Mode::Ffa, json!({"MAP_SIZE": 200, "RESPAWN_XP": 912})).cfg);
    run(&mut w, 3.0);
    assert_eq!((w.t.bounds.w, w.players[&bot].level), (800.0, 0));
    w.finished = Some(w.tick);
    run(&mut w, 3.0);
    assert_eq!((w.t.bounds.w, w.players[&bot].level), (200.0, 8));
}

#[test]
fn flying_shooting_and_walls_follow_the_settings() {
    let mut w = world(Mode::Ffa, json!({
        "PLAYER_SPEED": 14, "PLAYER_FRICTION": 5, "BULLET_SPEED": 20, "BULLET_LIFETIME": 30, "RELOAD_TIME": 90,
        "MAX_WALL_LENGTH": 12, "MIN_TOWER_DISTANCE": 5, "WELCOME_MESSAGE": "Hi <3", "SUPERPOWER_DURATION": [3, 3, 3, 3, 3, 2, 3],
        "DISABLE_CHAT": true,
    }));
    let (id, mut rx) = join(&mut w);
    let got = read(&mut rx);
    let init = got.iter().find(|p| p[0] == 2).unwrap();
    let at = |i: usize| f32::from_be_bytes(init[i..i + 4].try_into().unwrap());
    assert_eq!([at(37), at(41), at(45), at(49), at(53)], [14.0, 96.0, 5.0, 5.0, 12.0]);
    // Skills, superpower list, then (duration, cooldown) for each superpower.
    let times = 83 + 7 + 1 + 6 + 1;
    assert_eq!((at(times), at(times + 4), at(times + 5 * 8)), (3.0, 30.0, 2.0));
    let hello: Vec<_> = got.iter().filter(|p| p[0] == 41).cloned().collect();
    assert_eq!(hello, [World::chat_line(0, "Hi &lt;3")], "the client shows this as HTML");
    w.message(id, &[10, 2, 0, 65, 0, 66]);
    assert!(!read(&mut rx).iter().any(|p| p[0] == 41), "chat is off");

    w.players.get_mut(&id).unwrap().p = (400.0, 400.0);
    let mut input = vec![2u8, 3]; // Shoots and moves to the right.
    input.extend([0u8; 8]);
    input.extend(0i16.to_be_bytes());
    input.extend(1f32.to_be_bytes());
    w.message(id, &input);
    run(&mut w, 1.0);
    assert!((w.players[&id].v.0 - 14.0).abs() < 1e-6);
    let shots: Vec<Bytes> = read(&mut rx).into_iter().filter(|p| p[0] == 13).collect();
    assert_eq!(shots.len(), 1, "one shot every 90 ticks");
    assert_eq!(f32::from_be_bytes(shots[0][25..29].try_into().unwrap()), 20.0);
    assert!(w.bullets.is_empty(), "gone after 30 ticks");

    let a = w.t.add_dot(id, id, (100.0, 100.0), 1, 0.0, 0);
    assert!(w.t.can_place((104.0, 100.0)).is_err() && w.t.can_place((106.0, 100.0)).is_ok());
    assert!(w.t.route(a, None, (112.0, 100.0), id).is_ok() && w.t.route(a, None, (113.0, 100.0), id).is_err());
}

#[test]
fn xp_gain_and_loss() {
    let mut w = world(Mode::Ffa, json!({"XP_MULTIPLIER": 3, "XP_KEPT_PERCENT": 80}));
    let (id, _rx) = join(&mut w);
    w.award(id, 100);
    assert_eq!((w.players[&id].score, w.players[&id].xp), (100, 300));
    w.kill(id, 3, 0, 0);
    assert_eq!(w.players[&id].xp, 240);
}

#[test]
fn defuse_money() {
    let mut w = world(Mode::Defuse, json!({"DEFUSE_START_MONEY": 2500, "DEFUSE_MAX_MONEY": 3000, "DEFUSE_KILL_MONEY": 900}));
    let (a, b) = (join(&mut w), join(&mut w));
    pick(&mut w, a.0, 2);
    pick(&mut w, b.0, 3);
    assert_eq!(w.players[&a.0].gear.money, 2500);
    run(&mut w, 11.0);
    w.kill(b.0, 1, a.0, a.0);
    assert_eq!(w.players[&a.0].gear.money, 3000, "never above the limit");
}

#[test]
fn upgrades_can_go_beyond_eight() {
    let s = Settings::with(Mode::Ffa, json!({"MAX_SKILL_UPGRADE": [32, 32, 32, 32, 32, 32, 32], "RESPAWN_XP": 10500}).as_object().unwrap()).unwrap();
    for skill in 0..7u8 {
        let mut cfg = Config::new(Mode::Ffa, vec![Map::empty("m", 300.0, 300.0)]);
        cfg.s = s.clone();
        let mut w = World::new(cfg);
        let id = w.connect(None);
        w.message(id, &defly::bots::hello("p", 1));
        w.step();
        for _ in 0..40 {
            w.message(id, &[5, skill]);
        }
        let p = &w.players[&id];
        assert_eq!((p.skills[skill as usize], p.points), (32, 0), "skill {skill}");
        for _ in 0..120 {
            w.step();
        }
    }
}
