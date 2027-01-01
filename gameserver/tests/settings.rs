//! Settings an admin can change: checks, and their effect on a game.
use bytes::Bytes;
use defly::geom::{dist, Shape};
use defly::maps::Map;
use defly::room::{Config, Mode, World};
use defly::hub::Hub;
use defly::maps::Store;
use defly::settings::{Common, Settings, Values, COMMON, EVERYWHERE, FIELDS};
use std::sync::Arc;
use serde_json::{json, Value};
use tokio::sync::mpsc::{channel, Receiver};

fn values(v: Value) -> Values {
    v.as_object().unwrap().clone()
}
fn world(mode: Mode, v: Value) -> World {
    let mut v = values(v);
    let rules = Common::with(&Common::split(&mut v)).unwrap().rules;
    let s = Settings::with(mode, &v).unwrap();
    let mut map = Map::open_field(s.map_size, s.map_height, s.map_shape);
    if mode == Mode::Defuse {
        map = Map::parse("d", "MAP_WIDTH 120\nMAP_HEIGHT 80\nBOMB 0 60 20 6\nBOMB 1 60 60 6").unwrap();
    }
    let mut cfg = Config::new(mode, vec![map]);
    (cfg.s, cfg.rules) = (s, rules);
    World::new(cfg)
}
fn join(w: &mut World) -> (i32, Receiver<Bytes>) {
    let (tx, rx) = channel(100_000);
    let id = w.connect(Some(tx));
    w.message(id, &defly::proto::hello("p", 1));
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

fn common(v: Value) -> Arc<Common> {
    Arc::new(Common::with(&values(v)).unwrap())
}

#[test]
fn defuse_map_vote_sizes() {
    let maps = (0..15).map(|i| Map::empty(&format!("Map {i}"), 200.0, 200.0)).collect();
    let mut w = World::new(Config::new(Mode::Defuse, maps));
    w.set_seed(42);
    w.map_index = 7;
    assert_eq!(w.cfg.s.defuse_map_vote_choices, 5);
    let mut samples = std::collections::HashSet::new();
    for _ in 0..10 {
        assert!(w.open_vote());
        assert_eq!(w.ballot.len(), 5);
        samples.insert(w.ballot.clone());
    }
    assert!(samples.len() > 1, "the alternatives vary between votes");
    let size = |n| values(json!({"DEFUSE_MAP_VOTE_CHOICES": n}));
    for n in 0..=10 {
        w.cfg.s = Settings::with(Mode::Defuse, &size(n)).unwrap();
        assert!(w.open_vote());
        let unique: std::collections::HashSet<_> = w.ballot.iter().copied().collect();
        assert_eq!(unique.len(), w.ballot.len());
        assert!(!unique.contains(&7));
        assert_eq!(unique.len(), if n == 0 { 14 } else { n });
    }
    assert!(Settings::with(Mode::Defuse, &size(11)).is_err());
    assert!(Settings::with(Mode::Team, &size(5)).is_err());
    w.next_map();
    assert_eq!(w.map_index, 8, "no votes follows rotation even with a random ballot");
    w.cfg.maps.truncate(3);
    w.map_index = 0;
    assert!(w.open_vote());
    assert_eq!(w.ballot, [1, 2]);
    w.next_map();
    w.cfg.maps.truncate(1);
    w.map_index = 0;
    assert!(!w.open_vote());
}

#[test]
fn settings_for_all_games_are_not_part_of_a_mode() {
    let usual = Common::default();
    assert_eq!(usual.values().len(), COMMON.len());
    assert_eq!(Common::with(&usual.values()).unwrap(), usual);
    assert!(usual.changes().is_empty(), "defaults are not stored");
    assert_eq!(usual.movement_hz, 60);
    assert_eq!((usual.position_interval, usual.interval(true)), (4, 4), "the rate of the original for everybody");
    for (v, why) in [
        (json!({"MOVEMENT_HZ": 90}), "not one of the choices"),
        (json!({"POSITION_INTERVAL": 5}), "not one of the choices"),
        (json!({"LOW_LAG_PING": 0}), "from 1 to 500"),
        (json!({"BOTS": 1}), "not a setting for all games"),
    ] {
        let e = Common::with(&values(v)).unwrap_err();
        assert!(e.contains(why), "{e}");
    }
    for f in COMMON {
        assert!(!FIELDS.iter().any(|g| g.key == f.key));
        let v = Values::from_iter([(f.key.to_string(), usual.values()[f.key].clone())]);
        assert!(Settings::with(Mode::Team, &v).unwrap_err().contains("same in all games"));
    }
    // What differs between the modes stays there.
    let shield = |m| Settings::defaults(m).max_shield_percent;
    assert_ne!(shield(Mode::Team), shield(Mode::Ffa));
    assert!(Common::with(&values(json!({"MAX_SHIELD_PERCENT": 0.5}))).is_err());
}

#[test]
fn players_with_little_lag_get_more_position_updates() {
    let ping = |w: &mut World, id: i32, ms: i16| {
        let mut m = vec![2u8, 0];
        m.extend([0u8; 8]);
        m.extend(ms.to_be_bytes());
        m.extend(1f32.to_be_bytes());
        w.message(id, &m);
    };
    let count = |w: &mut World, rx: &mut Receiver<Bytes>| {
        read(rx);
        run(w, 1.0);
        let turns: Vec<i32> = read(rx).iter().filter(|p| p[0] == 4).map(|p| i32::from_be_bytes(p[1..5].try_into().unwrap())).collect();
        assert!(turns.windows(2).all(|t| t[1] - t[0] == turns[1] - turns[0]), "evenly spread: {turns:?}");
        turns.len()
    };
    let mut w = world(Mode::Ffa, json!({}));
    let (near, mut a) = join(&mut w);
    let (far, mut b) = join(&mut w);
    ping(&mut w, near, 12);
    ping(&mut w, far, 120);
    assert_eq!((count(&mut w, &mut a), count(&mut w, &mut b)), (15, 15), "as in the original");
    w.common = common(json!({"LOW_LAG_INTERVAL": 1, "LOW_LAG_PING": 40}));
    ping(&mut w, near, 12);
    ping(&mut w, far, 120);
    assert_eq!((count(&mut w, &mut a), count(&mut w, &mut b)), (60, 15));
    ping(&mut w, near, 48);
    assert_eq!(count(&mut w, &mut a), 60, "a ping around the limit does not switch back and forth");
    ping(&mut w, near, 51);
    assert_eq!(count(&mut w, &mut a), 15);
    ping(&mut w, near, 48);
    assert_eq!(count(&mut w, &mut a), 15);
    ping(&mut w, near, 0);
    assert_eq!(count(&mut w, &mut a), 15, "not measured yet");
    // Little lag never means fewer updates.
    w.common = common(json!({"POSITION_INTERVAL": 2, "LOW_LAG_INTERVAL": 10}));
    ping(&mut w, near, 12);
    assert_eq!((count(&mut w, &mut a), count(&mut w, &mut b)), (30, 30));
}

#[test]
fn values_of_older_versions_move_to_all_games() {
    let dir = std::env::temp_dir().join(format!("defly-common-{}", std::process::id()));
    std::fs::create_dir_all(&dir).unwrap();
    let path = dir.join("old.db");
    let open = || Store::open(path.to_str().unwrap()).unwrap();
    let store = open();
    for mode in [0, 1, 2, 4] {
        let mut v = values(json!({"WELCOME_MESSAGE": "Hi", "PLAYER_SPEED": 9.0, "MAX_SHIELD_PERCENT": 0.4}));
        if mode < 2 {
            v.insert("DEATH_BLAST".into(), json!(50.0));
        }
        if mode == 0 {
            v.insert("RELOAD_TIME".into(), json!(90));
        }
        if mode == 4 {
            v.remove("MAX_SHIELD_PERCENT");
        }
        if mode == 2 {
            v.insert("DISABLE_CHAT".into(), json!(true));
        }
        store.save_settings(mode, &v).unwrap();
    }
    let hub = Hub::new(store);
    assert_eq!((hub.common().welcome_message.as_str(), hub.common().disable_chat), ("Hi", false), "chat was only off in Defuse");
    let rules = hub.common().rules.clone();
    assert_eq!((rules.player_speed, rules.death_blast), (9.0, 50.0), "the blast only existed in FFA and Team");
    assert_eq!(rules.reload_time, 45, "was only different in FFA");
    assert_eq!(hub.changes(Mode::Defuse), values(json!({"MAX_SHIELD_PERCENT": 0.4})), "the rest stays");
    hub.configure_all(&values(json!({"LOW_LAG_INTERVAL": 1})), false).unwrap();
    assert!(hub.configure_all(&values(json!({"LOW_LAG_INTERVAL": 7})), false).is_err());
    drop(hub);
    let hub = Hub::new(open());
    assert_eq!(hub.common().changes(), values(json!({"LOW_LAG_INTERVAL": 1})), "the old message does not come back");
    assert!(open().settings().iter().any(|s| s.0 == EVERYWHERE));
    drop(hub);

    let t = json!({"code": "ABCD", "name": "Cup", "mode": 1, "minutes": 5, "reset_on_win": true, "starts_at": 1, "win": "hill", "winner": "Blue", "settings": {"KOTH_MODE": true, "DISABLE_CHAT": true, "MAX_DEATH_BLAST_RADIUS": 25, "BULLET_SPEED": 12, "TEAM_COUNT": 3}});
    let mut store = open();
    store.save_tournaments(&[serde_json::from_value(t.clone()).unwrap()]).unwrap();
    store.save_preset(&serde_json::from_value(t).unwrap()).unwrap();
    let kept = values(json!({"TEAM_COUNT": 3}));
    assert_eq!((&store.tournaments()[0].settings, &store.presets().unwrap()[0].settings), (&kept, &kept));
    std::fs::remove_dir_all(dir).unwrap();
}

#[test]
fn a_team_that_is_too_large_is_unavailable() {
    let mut w = world(Mode::Team, json!({"TEAM_COUNT": 2, "PLAYERS_PER_TEAM": 100}));
    let _keep: Vec<_> = [2, 2, 3].into_iter().map(|team| {
        let (id, rx) = join(&mut w);
        pick(&mut w, id, team);
        assert_eq!(w.players[&id].team, team);
        rx
    }).collect();
    // Two against one: the third for Blue would be fine, the fourth not.
    let (third, _rx) = join(&mut w);
    pick(&mut w, third, 2);
    let (fourth, _rx) = join(&mut w);
    pick(&mut w, fourth, 2);
    assert!(w.players[&third].joined && !w.players[&fourth].joined, "three against one is the limit");
    pick(&mut w, fourth, 3);
    assert!(w.players[&fourth].joined);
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
        "SUPERPOWER_LEVEL": 16, "SUPERPOWER_LIST": [6, 1],
    }));
    assert_eq!(w.map.bounds.shape, Shape::Circle);
    let (id, mut rx) = join(&mut w);
    let got = read(&mut rx);
    let init = got.iter().find(|p| p[0] == 2).unwrap();
    assert_eq!(f32::from_be_bytes(init[9..13].try_into().unwrap()), 300.0);
    assert_eq!((init[80], init[82]), (2, 0), "circle, no flags");
    assert_eq!(init[83..93], [1, 0, 0, 0, 0, 0, 0, 2, 6, 1]);
    assert!(!got.iter().any(|p| p[0] == 56), "the open field has no hill to mark");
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

/// What the client sends every 0.5 s, even if nobody touches it.
fn repeat(w: &mut World, id: i32, aim: f32, seconds: i32) {
    let mut m = vec![2, 0];
    m.extend(0f32.to_be_bytes());
    m.extend(aim.to_be_bytes());
    m.extend(50i16.to_be_bytes());
    m.extend(f32::NAN.to_be_bytes());
    for _ in 0..seconds * 2 {
        if w.players.contains_key(&id) {
            w.message(id, &m);
        }
        run(w, 0.5);
    }
}

#[test]
fn repeating_the_same_input_is_no_activity() {
    let mut w = world(Mode::Ffa, json!({"AFK_TIMEOUT": 1}));
    let (a, b) = (join(&mut w), join(&mut w));
    // One aims somewhere else now and then, the other does nothing.
    for aim in [0.1, 0.2] {
        w.message(b.0, &[2, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 50, 0x7f, 0xc0, 0, 0]);
        repeat(&mut w, a.0, aim, 28);
    }
    assert!(w.players.contains_key(&a.0) && w.players.contains_key(&b.0));
    for aim in [0.3, 0.4] {
        if w.players.contains_key(&b.0) {
            w.message(b.0, &[2, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 50, 0x7f, 0xc0, 0, 0]);
        }
        repeat(&mut w, a.0, aim, 5);
    }
    assert!(w.players.contains_key(&a.0) && !w.players.contains_key(&b.0));
    repeat(&mut w, a.0, 0.4, 65);
    assert!(!w.players.contains_key(&a.0), "now the first one stopped as well");
}

/// New rounds and waiting for them are neither activity nor idleness.
#[test]
fn doing_nothing_in_defuse_adds_up_over_the_rounds() {
    let mut w = world(Mode::Defuse, json!({"AFK_TIMEOUT": 1, "DEFUSE_TIMER_STARTING": 5, "DEFUSE_TIMER_PLAYING": 20, "DEFUSE_TIMER_ENDING": 5}));
    let (a, b) = (join(&mut w), join(&mut w));
    pick(&mut w, a.0, 2);
    pick(&mut w, b.0, 3);
    let first = w.round.number;
    let mut waited = 0;
    while w.players.contains_key(&a.0) && waited < 200 {
        repeat(&mut w, a.0, 0.0, 1);
        if w.players.contains_key(&b.0) {
            w.players.get_mut(&b.0).unwrap().last_active = w.tick;
        }
        waited += 1;
    }
    assert!((58..70).contains(&waited), "{waited}");
    assert!(w.round.number > first && w.players.contains_key(&b.0));
}

#[test]
fn new_settings_start_with_the_next_game() {
    let mut w = world(Mode::Ffa, json!({}));
    let bot = w.connect(None);
    w.message(bot, &defly::proto::hello("p", 1));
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
        "MAX_WALL_LENGTH": 12, "MIN_TOWER_DISTANCE": 5, "SUPERPOWER_DURATION": [3, 3, 3, 3, 3, 2, 3],
    }));
    w.common = common(json!({"WELCOME_MESSAGE": "Hi <3", "DISABLE_CHAT": true}));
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
    w.award(id, 100, 100.0);
    assert_eq!((w.players[&id].score, w.players[&id].xp), (100, 300.0));
    w.kill(id, 3, 0, 0);
    assert_eq!(w.players[&id].xp, 240.0);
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
        w.message(id, &defly::proto::hello("p", 1));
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

#[test]
fn settings_of_older_versions_still_work() {
    let store = defly::maps::Store::open(":memory:").unwrap();
    let old = json!({"CREEPER_SKINS": true, "MAX_DEATH_BLAST_RADIUS": 25, "PLAYER_COUNT": 9});
    store.save_settings(0, old.as_object().unwrap()).unwrap();
    let now = &store.settings()[0].1;
    assert_eq!(json!(now), json!({"DEATH_BLAST": 50.0, "PLAYER_COUNT": 9}));
}

#[test]
fn the_death_blast_is_a_percentage() {
    for (percent, left) in [(0, 2), (100, 1), (300, 0)] {
        let mut w = world(Mode::Team, json!({"MAP_SIZE": 300, "RESPAWN_XP": 10500, "DEATH_BLAST": percent}));
        let (id, _rx) = join(&mut w);
        pick(&mut w, id, 2);
        w.players.get_mut(&id).unwrap().p = (100.0, 100.0);
        for x in [110.0, 190.0] {
            w.t.add_dot(2, id, (x, 100.0), 1, 0.0, 0);
        }
        let before = w.t.dots.len();
        assert_eq!(before, 2);
        w.kill(id, defly::room::CAUSE_BULLET, 0, 0);
        assert_eq!(w.t.dots.len(), left, "{percent}%");
    }
}

/// Grenades always destroy towers; helicopters and clones only if the setting says so.
#[test]
fn grenades_can_spare_helicopters() {
    for (rules, deadly) in [(json!({}), true), (json!({"DEADLY_GRENADES": true}), true), (json!({"DEADLY_GRENADES": false}), false)] {
        let mut w = world(Mode::Ffa, rules);
        let (thrower, _a) = join(&mut w);
        let (victim, _b) = join(&mut w);
        w.players.get_mut(&thrower).unwrap().p = (100.0, 100.0);
        w.players.get_mut(&victim).unwrap().p = (120.0, 100.0);
        w.t.add_dot(victim, victim, (122.0, 100.0), 1, 0.0, 0);
        w.throw(thrower, false, 0.0, 20.0);
        run(&mut w, 3.0);
        assert!(w.t.dots.is_empty(), "towers go either way");
        assert_eq!(w.players[&victim].alive, !deadly);
        assert!(w.players[&thrower].alive);
    }
}

#[test]
fn the_open_field_can_be_a_rectangle_and_tiny() {
    let size = |v: Value| { let b = world(Mode::Ffa, v).t.bounds; (b.w, b.h.round()) };
    assert_eq!(size(json!({})), (800.0, 800.0));
    assert_eq!(size(json!({"MAP_SIZE": 300})), (300.0, 300.0), "saved before there was a height");
    assert_eq!(size(json!({"MAP_SIZE": 200, "MAP_HEIGHT": 20})), (200.0, 20.0));
    assert_eq!(size(json!({"MAP_SIZE": 200, "MAP_HEIGHT": 0})), (200.0, 200.0));
    // The others have the only height that fits, like in the map editor.
    assert_eq!(size(json!({"MAP_SIZE": 200, "MAP_HEIGHT": 20, "MAP_SHAPE": 1})), (200.0, 173.0));
    assert_eq!(size(json!({"MAP_SIZE": 200, "MAP_HEIGHT": 20, "MAP_SHAPE": 2})), (200.0, 200.0));
    for bad in [json!({"MAP_SIZE": 19}), json!({"MAP_SIZE": 0}), json!({"MAP_HEIGHT": 19}), json!({"MAP_HEIGHT": 5001})] {
        assert!(Settings::with(Mode::Ffa, &values(bad.clone())).is_err(), "{bad}");
    }
    // Two people find room at once, however small or flat it is.
    for (w, h, shape) in [(20, 0, 0), (20, 0, 1), (20, 0, 2), (200, 20, 0), (20, 200, 0), (5000, 20, 0), (61, 35, 0)] {
        for seed in 1..=20 {
            let mut g = world(Mode::Ffa, json!({"MAP_SIZE": w, "MAP_HEIGHT": h, "MAP_SHAPE": shape}));
            g.set_seed(seed);
            let (a, b) = (join(&mut g), join(&mut g));
            run(&mut g, 1.0);
            assert!(g.players[&a.0].alive && g.players[&b.0].alive, "{w}x{h} shape {shape}, seed {seed}");
        }
    }
}

#[test]
fn latecomers_learn_which_helicopter_is_a_clone() {
    let mut w = world(Mode::Ffa, json!({"MAP_SIZE": 40, "RESPAWN_XP": 10500, "SUPERPOWER_LIST": [2]}));
    let (a, mut ra) = join(&mut w);
    w.message(a, &[6, 2]);
    w.message(a, &[&[7u8][..], &0f32.to_be_bytes(), &5f32.to_be_bytes()].concat());
    let id = w.players[&a].clone.as_ref().expect("a clone").id;
    let told = |r: &mut Receiver<Bytes>| {
        let all = read(r);
        let is = |op: u8| all.iter().any(|b| b[0] == op && b[1..5] == id.to_be_bytes());
        (is(25), is(29))
    };
    assert_eq!(told(&mut ra), (true, true));
    let (_, mut rb) = join(&mut w);
    assert_eq!(told(&mut rb), (true, true), "joined while it was flying");
}

/// All of these were measured in the live game on 2026-12-23.
#[test]
fn distances_of_the_live_game() {
    let mut w = world(Mode::Ffa, json!({"MAP_SIZE": 300}));
    let (id, _rx) = join(&mut w);
    let (a, b) = (w.t.add_dot(-9, 0, (100.0, 100.0), 1, 0.0, 0), w.t.add_dot(-9, 0, (110.0, 100.0), 1, 0.0, 0));
    w.t.add_line(-9, 0, a, b);
    // Towers: 1.2 from any wall, 2 from any tower.
    assert!(w.t.can_place((105.0, 101.196)).is_err() && w.t.can_place((105.0, 101.236)).is_ok());
    assert!(w.t.can_place((111.967, 100.0)).is_err() && w.t.can_place((112.007, 100.0)).is_ok());
    // Helicopters touch a wall with their radius, up to the middle of the wall.
    for (d, alive) in [(0.701, true), (0.66, false)] {
        let p = w.players.get_mut(&id).unwrap();
        (p.p, p.v) = ((105.0, 100.0 + d), (0.0, 0.0));
        w.step();
        assert_eq!(w.players[&id].alive, alive, "{d} from the wall");
    }
}

#[test]
fn the_explosion_grows_from_the_starting_level() {
    for (mode, level, xp, want) in [(Mode::Team, 16, 2806.0, 0.0), (Mode::Team, 21, 4362.0, 15.625), (Mode::Ffa, 4, 279.0, 6.25)] {
        let mut w = world(mode, json!({}));
        let (id, mut rx) = join(&mut w);
        if mode == Mode::Team {
            pick(&mut w, id, 2);
        }
        w.reset_progress(id, xp);
        assert_eq!(w.players[&id].level, level);
        while rx.try_recv().is_ok() {}
        w.kill(id, defly::room::CAUSE_BULLET, 0, 0);
        w.step();
        let mut got = Vec::new();
        while let Ok(b) = rx.try_recv() { got.push(b); }
        let death = got.iter().find(|b| b[0] == 10).expect("a death");
        assert_eq!(f32::from_be_bytes(death[10..14].try_into().unwrap()), want, "level {level}");
    }
}

fn bullets(r: &mut Receiver<Bytes>) -> Vec<[f32; 4]> {
    let f = |b: &Bytes, i: usize| f32::from_be_bytes(b[i..i + 4].try_into().unwrap());
    read(r).iter().filter(|b| b[0] == 13).map(|b| [f(b, 17), f(b, 21), f(b, 25), f(b, 29)]).collect()
}
/// Holds these controls: 1 shoots, 2 moves right.
fn hold(w: &mut defly::room::World, id: i32, flags: u8, dist: f32) {
    let m = [&[2, flags][..], &0f32.to_be_bytes(), &0f32.to_be_bytes(), &[0, 1], &dist.to_be_bytes()].concat();
    w.message(id, &m);
}

#[test]
fn movement_rate_is_independent_of_the_protocol_clock() {
    for hz in [30, 60, 120, 240] {
        let mut w = world(Mode::Ffa, json!({"MAP_SIZE": 300, "RESPAWN_XP": 10500}));
        let (id, mut rx) = join(&mut w);
        w.players.get_mut(&id).unwrap().p = (150.0, 150.0);
        w.message(id, &[6, 2]);
        w.message(id, &[&[7u8][..], &0f32.to_be_bytes(), &5f32.to_be_bytes()].concat());
        w.common = common(json!({"MOVEMENT_HZ": hz, "POSITION_INTERVAL": 3}));
        read(&mut rx);
        hold(&mut w, id, 2, 20.0);
        // After two protocol ticks the helicopter is still accelerating.
        w.step();
        if hz == 30 {
            assert_eq!(w.players[&id].p.0, 150.0);
        }
        w.step();
        let distance: f64 = (1..=hz / 30).map(|i| 96.0 * i as f64 / (hz * hz) as f64).sum();
        let p = &w.players[&id];
        assert!((p.p.0 - 150.0 - distance).abs() < 1e-8, "{hz} Hz");
        assert!((p.clone.as_ref().unwrap().p.0 - 150.0 + distance).abs() < 1e-8);
        for _ in 2..60 { w.step(); }
        let p = &w.players[&id];
        assert_eq!(p.sp_left, 540);
        assert_eq!(p.v.0, 7.0);
        let x = p.p.0;
        let cx = p.clone.as_ref().unwrap().p.0;
        hold(&mut w, id, 3, 20.0);
        run(&mut w, 1.0);
        let p = &w.players[&id];
        assert!((p.p.0 - x - 7.0).abs() < 1e-8);
        assert!((p.clone.as_ref().unwrap().p.0 - cx - 7.0).abs() < 1e-8);
        assert_eq!(p.sp_left, 480);
        let packets = read(&mut rx);
        assert_eq!(packets.iter().filter(|b| b[0] == 4).count(), 40);
        let ticks: Vec<_> = packets.iter().filter(|b| b[0] == 13)
            .map(|b| i32::from_be_bytes(b[1..5].try_into().unwrap())).collect();
        assert_eq!(ticks.len(), 4);
        assert_eq!(ticks[2] - ticks[0], 45);
    }
}

#[test]
fn clone_shots_show_the_clone_but_credit_the_player_after_expiry() {
    for mode in [Mode::Ffa, Mode::Team] {
        let mut w = world(mode, json!({"MAP_SIZE": 300, "RESPAWN_XP": 4100}));
        let (a, mut rx) = join(&mut w);
        let (b, _other) = join(&mut w);
        if mode == Mode::Team {
            pick(&mut w, a, 2);
            pick(&mut w, b, 3);
        }
        w.players.get_mut(&a).unwrap().p = (150.0, 150.0);
        // Only the clone's diagonal shot can hit this target.
        w.players.get_mut(&b).unwrap().p = (156.0, 157.0);
        run(&mut w, 1.0);
        w.message(a, &[6, 2]);
        w.players.get_mut(&a).unwrap().sp_charge = 100.0;
        w.message(a, &[&[7u8][..], &0f32.to_be_bytes(), &5f32.to_be_bytes()].concat());
        let p = w.players.get_mut(&a).unwrap();
        p.sp_left = 2;
        let xp = p.xp;
        let clone = p.clone.as_mut().unwrap();
        clone.p = (150.0, 160.0);
        let cid = clone.id;
        read(&mut rx);
        hold(&mut w, a, 1, 20.0);
        w.step();
        hold(&mut w, a, 0, 20.0);
        run(&mut w, 0.7);
        let packets = read(&mut rx);
        let field = |m: &Bytes, i: usize| i32::from_be_bytes(m[i..i+4].try_into().unwrap());
        let shots: Vec<_> = packets.iter().filter(|m| m[0] == 13).map(|m| (field(m, 9), field(m, 13))).collect();
        let owner = if mode == Mode::Team { 2 } else { a };
        assert_eq!(shots, [(owner, a), (owner, cid)]);
        let death = packets.iter().find(|m| m[0] == 10 && field(m, 1) == b).unwrap();
        assert_eq!(field(death, 6), a);
        let p = &w.players[&a];
        assert!(p.clone.is_none());
        assert_eq!((p.kills, p.score, w.players[&b].deaths), (1, 500, 1));
        assert_eq!(p.xp - xp, if mode == Mode::Team { 500.0 } else { 0.0 });
    }
}

/// Measured in the live game on 2026-12-23.
#[test]
fn a_clone_mirrors_its_owner_and_aims_at_the_same_point() {
    let mut w = world(Mode::Ffa, json!({"MAP_SIZE": 300, "RESPAWN_XP": 10500, "SUPERPOWER_LIST": [2]}));
    let (id, mut rx) = join(&mut w);
    w.players.get_mut(&id).unwrap().p = (150.0, 150.0);
    w.message(id, &[6, 2]);
    w.message(id, &[&[7u8][..], &0f32.to_be_bytes(), &5f32.to_be_bytes()].concat());
    hold(&mut w, id, 2, 20.0);
    (0..60).for_each(|_| w.step());
    let p = &w.players[&id];
    let c = p.clone.as_ref().unwrap();
    assert!((p.v.0 - 7.0).abs() < 1e-6 && c.v.0 == -p.v.0, "{:?} {:?}", p.v, c.v);
    assert!((p.p.0 + c.p.0 - 300.0).abs() < 1e-6);
    let y = 160.0;
    w.players.get_mut(&id).unwrap().clone.as_mut().unwrap().p.1 = y;
    read(&mut rx);
    hold(&mut w, id, 1, 20.0);
    w.step();
    let (x, cx) = (w.players[&id].p.0, w.players[&id].clone.as_ref().unwrap().p.0);
    let b = bullets(&mut rx);
    assert_eq!(b.len(), 2);
    let aim = (150.0 - y).atan2(x + 20.0 - cx);
    assert!((b[1][3].atan2(b[1][2]) as f64 - aim).abs() < 0.02, "{b:?} {aim}");
}

/// Measured in the live game on 2026-12-23: (0.6307, -0.3037) and (0.6307, 0.3037).
#[test]
fn dual_fire_starts_beside_the_helicopter() {
    let mut w = world(Mode::Ffa, json!({"MAP_SIZE": 300, "RESPAWN_XP": 10500, "SUPERPOWER_LIST": [0]}));
    let (id, mut rx) = join(&mut w);
    w.players.get_mut(&id).unwrap().p = (150.0, 150.0);
    w.message(id, &[6, 0]);
    w.message(id, &[&[7u8][..], &0f32.to_be_bytes(), &5f32.to_be_bytes()].concat());
    (0..60).for_each(|_| w.step()); // reload
    read(&mut rx);
    hold(&mut w, id, 1, 20.0);
    w.step();
    let b = bullets(&mut rx);
    let near = |a: f32, b: f32| (a - b).abs() < 1e-3;
    assert_eq!(b.len(), 2);
    assert!(b.iter().all(|b| near(b[0], 150.6307)) && near(b[0][1], 149.6963) && near(b[1][1], 150.3037), "{b:?}");
}

#[test]
fn xp_for_hits_and_kills() {
    // Every hit on a tower counts, and only Team gives XP for a kill.
    for (mode, kill_xp) in [(Mode::Ffa, 0.0), (Mode::Team, 25.0 * 20.0)] {
        let mut w = world(mode, json!({}));
        let (a, _ra) = join(&mut w);
        let (b, _rb) = join(&mut w);
        if mode == Mode::Team {
            pick(&mut w, a, 2);
            pick(&mut w, b, 3);
        }
        w.add_xp(b, 4100.0 - w.players[&b].xp); // level 20
        let before = w.players[&a].xp;
        w.kill(b, 1, a, a);
        assert_eq!(w.players[&a].xp - before, kill_xp, "{mode:?}");
    }
}

#[test]
fn others_are_seen_by_cells() {
    // Recorded in the live game: from (229.6, 387.4) others were seen from x 188 and y 360 to 412.
    let mut w = world(Mode::Ffa, json!({}));
    let (a, mut ra) = join(&mut w);
    let (b, _rb) = join(&mut w);
    for (at, seen) in [((188.1, 388.8), true), ((187.9, 388.8), false), ((206.8, 360.2), true), ((206.8, 359.9), false), ((193.6, 411.9), true), ((193.6, 412.1), false)] {
        for (id, p) in [(a, (229.6, 387.4)), (b, at)] {
            let q = w.players.get_mut(&id).unwrap();
            (q.p, q.v) = (p, (0.0, 0.0));
        }
        run(&mut w, 0.2);
        let last = read(&mut ra).into_iter().rfind(|m| m[0] == 4).expect("positions");
        assert_eq!(last[6], if seen { 2 } else { 1 }, "{at:?}");
    }
}

#[test]
fn everybody_sees_the_clone_code_of_the_original() {
    let mut w = world(Mode::Ffa, json!({"RESPAWN_XP": 5444}));
    let (a, mut ra) = join(&mut w);
    let (b, mut rb) = join(&mut w);
    for (id, p) in [(a, (200.0, 200.0)), (b, (210.0, 200.0))] {
        w.players.get_mut(&id).unwrap().p = p;
    }
    w.message(a, &[6, 2]);
    w.players.get_mut(&a).unwrap().sp_charge = 100.0;
    w.message(a, &[&[7u8][..], &0f32.to_be_bytes(), &5f32.to_be_bytes()].concat());
    assert!(w.players[&a].clone.is_some());
    run(&mut w, 0.2);
    let clone = w.players[&a].clone.as_ref().unwrap().id;
    let code = |rx: &mut Receiver<Bytes>, id: i32| {
        let m = read(rx).into_iter().rfind(|m| m[0] == 4).unwrap();
        (0..m[6] as usize).map(|i| &m[7 + i * 25..][..25]).find(|r| r[..4] == id.to_be_bytes()).unwrap()[24]
    };
    assert_eq!((code(&mut ra, a), code(&mut rb, a)), (2, 2));
    run(&mut w, 0.2);
    assert_eq!(code(&mut rb, clone), 255);
    // When its time is over, everybody is told.
    run(&mut w, 11.0);
    let gone: Vec<_> = read(&mut rb).into_iter().filter(|m| m[0] == 10).collect();
    assert_eq!(gone.len(), 1);
    assert!(gone[0][1..5] == clone.to_be_bytes() && gone[0][5..10] == [0; 5]);
}

/// Live: 10.94% when a bullet broke the shield 196 ticks after it was switched on.
#[test]
fn a_broken_shield_keeps_its_recharge() {
    let mut w = world(Mode::Ffa, json!({"RESPAWN_XP": 5444}));
    let (a, mut ra) = join(&mut w);
    w.message(a, &[6, 3]);
    w.players.get_mut(&a).unwrap().sp_charge = 100.0;
    w.message(a, &[&[7u8][..], &0f32.to_be_bytes(), &5f32.to_be_bytes()].concat());
    (0..197).for_each(|_| w.step());
    read(&mut ra);
    w.hit_player(a, 1, 0);
    assert!(w.players[&a].alive);
    let m = read(&mut ra).into_iter().find(|m| m[0] == 24).unwrap();
    assert!((f32::from_be_bytes(m[1..5].try_into().unwrap()) - 10.94).abs() < 0.1 && m[5] == 0);
}

/// The dashboard offers every skin of the client, and no others.
#[test]
fn knows_the_skins_of_the_client() {
    let list = std::fs::read_to_string(concat!(env!("CARGO_MANIFEST_DIR"), "/../skins/categories.json")).unwrap();
    let list: Value = serde_json::from_str(&list).unwrap();
    let skins: Vec<i64> = list["categories"].as_array().unwrap().iter()
        .flat_map(|c| c["skins"].as_array().unwrap())
        .map(|id| id.as_i64().unwrap())
        .collect();
    for id in 0..=skins.iter().max().unwrap() + 1 {
        assert_eq!(defly::settings::skin_exists(id), skins.contains(&id), "skin {id}: update skin_exists() in src/settings.rs");
    }
}
