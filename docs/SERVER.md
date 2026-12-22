# Game server

`gameserver/` is the server, written in Rust. `server/` is the old TypeScript version, kept for reference only.

| File | Contents |
| --- | --- |
| `consts.rs` | Every constant; `live` marks values read from defly.io |
| `territory.rs` | Towers, walls and areas ([rules](DOT_LINE_LOGIC.md#9-territory-formation-splits--nesting)) |
| `room.rs` | One game: movement, bullets, superpowers, what each client sees |
| `modes.rs` | Team choice, defuse rounds and shop, duels |
| `hub.rs` | Rooms, matchmaking, tournaments |
| `main.rs` | HTTP, WebSockets, admin login |

## Rooms

Each room runs on its own thread at 60 ticks per second. New players go to the fullest room with space; if there is none, another room opens. Rooms close after 60 empty seconds. If a room crashes, only that room restarts. `GET /api/rooms` shows players and tick times.

| Path | Mode | Room size |
| --- | --- | --- |
| `/` or `/0` | FFA | 50 |
| `/1` | Team | 8 teams of 6 |
| `/2` | Defuse | 2 teams of 8 |
| `/4` | 1v1 | 50 arenas |

## Maps

FFA and Team use an empty 800x800 field. Defuse and 1v1 use `gameserver/maps/`. To replace them, upload a map whose name starts with `[ffa]`, `[team]`, `[defuse]` or `[1v1]`. `MAP_INDEX` (counting from 0) picks any stored map for FFA.

## Settings

| Variable | Default | |
| --- | --- | --- |
| `PORT` | 8000 | |
| `ADMIN_USER`, `ADMIN_PASS` | `admin`, none | Without a password the admin API is off |
| `PUBLIC_SERVER_URL` | request host | Address given to clients |
| `DATABASE` | `server/api/database/main.db` | Maps and tournaments |
| `DIST` | `dist` | Built client |

## Tournaments

Needs the admin login. `starts_at` is Unix time in seconds, `mode` 0 (FFA) or 1 (teams).

```bash
curl -u admin:PASSWORD -H "Content-Type: application/json" -d '{"name":"Friday Cup","mode":0,"starts_at":1798300800,"minutes":30,"start_level":16,"koth":false}' http://localhost:8000/api/tournaments
```

The reply holds the join `code` and an `organizer_code`. The next tournament is announced through `/servers/0.json`, and its private room opens at the start time (`/0?t=CODE`). The ranking is kills minus deaths, or seconds holding the centre with `koth`. `GET /api/tournaments` lists results; `DELETE /api/tournaments/CODE` cancels one.

## Measured on defly.io

| | |
| --- | --- |
| Map, view | 800x800, 70x40 |
| Speed, acceleration, friction | 7, 96, 48 |
| Player, tower, bullet radius; wall width | 0.6763, 0.6, 0.3; 0.6 |
| Bullet speed, lifetime, reload | 10, 100 ticks, 45 ticks |
| Tower distance, wall length | at least 2, at most 30 |
| Skill caps | 8 8 8 8 8 6 8 (1v1: 8 8 8 8 8 0 0) |
| Points | kill 500, tower 10, territory floor(area / 4) |
| Start level | FFA 0, Team 16 |
| Team limit | not joinable above 70 % of the map |
| Inactivity | 120 s |
| Defuse | $1000 start, $6000 cap, 10 s shop, 180 s round, 60 s bomb |

## Not confirmed

These follow the client or the old server, because the live game did not show them: shield strength per skill point, exact reload, speed and range gain per skill point, most vehicle stats, strength of defuse gear, plant and defuse time (5 s), pay after a lost round, XP for territory, and merging of areas.

## Tests

`pnpm test-server` runs everything. `cargo run --release --example bench` (in `gameserver/`) measures one room under load.
