# Game server

`gameserver/` is the server, written in Rust. `server/` is the old TypeScript version, kept for reference only.

| File | Contents |
| --- | --- |
| `consts.rs` | Every constant; `live` marks values seen on defly.io |
| `territory.rs` | Towers, walls and areas ([rules](DOT_LINE_LOGIC.md#9-territory-formation-splits--nesting)) |
| `room.rs` | One game: movement, bullets, superpowers, what each client sees |
| `modes.rs` | Team choice, defuse rounds and shop, duels |
| `hub.rs` | Rooms, matchmaking, tournaments |
| `bots.rs` | Computer players and their neural network |
| `main.rs`, `admin.html` | HTTP, WebSockets, admin login and dashboard |

## Rooms

Each room runs on its own thread at 60 ticks per second. New players go to the fullest room with space; if there is none, another room opens. Rooms close after 60 empty seconds. 30 seconds after somebody wins FFA or Team, the server sends packet 98; the client then reloads, as with the original servers, and the room starts a new game. If a room crashes, only that room restarts. `GET /api/rooms` shows players and tick times.

| Path | Mode | Room size |
| --- | --- | --- |
| `/` or `/0` | FFA | 50 |
| `/1` | Team | 8 teams of 6 |
| `/2` | Defuse | 2 teams of 8 |
| `/4` | 1v1 | 50 arenas |

## Maps

FFA and Team use an empty 800x800 field. Defuse and 1v1 use `gameserver/maps/`. To replace them, open the map editor (`/?map-editor`) while logged in at `/admin` and upload your map, then choose its mode in the dashboard. The mode is stored as a prefix of the name: `[ffa]`, `[team]`, `[defuse]` or `[1v1]`. A Defuse map needs at least one bomb spot. `MAP_INDEX` (counting from 0) picks any stored map for FFA.

## Settings

| Variable | Default | |
| --- | --- | --- |
| `PORT` | 8000 | |
| `ADMIN_USER`, `ADMIN_PASS` | `admin`, none | Without a password the admin API is off |
| `PUBLIC_SERVER_URL` | request host | Address given to clients |
| `DATABASE` | `server/api/database/main.db` | Maps and tournaments |
| `DIST` | `dist` | Built client |
| `BOTS` | 8 | FFA rooms are filled with bots up to this many players; 0 turns them off |

## Admin dashboard

`/admin` shows live rooms and players, removes players, closes rooms, sends a message to everybody, and manages bots, tournaments and maps. A login lasts 12 hours or until the server restarts. After 10 wrong passwords within a minute, logins are blocked for up to a minute.

## Bots

Bots play in FFA only, are named `bot ...`, and leave as people join. A small neural network receives what a person sees on the screen and minimap and answers with normal client packets ten times per second, so bots follow the same rules as everybody.

The network was trained by self-play and is stored in `gameserver/bots/policy.bin`. To continue training for 10 minutes on 8 threads (add `fresh` to start over), run this in `gameserver/`:

```bash
cargo run --release --example train -- 600 8
```

`cargo run --release --example watch` prints how the bots do in a full-size room.

## Deploying

Railway builds `main` with the `Dockerfile` and runs `pnpm start`. In the service settings, set the healthcheck path to `/health` so that a broken build never replaces a working one. Set `ADMIN_PASS` there. The database is a file, so maps and tournaments made on the server are lost with every deploy unless a volume is attached and `DATABASE` points into it.

## Tournaments

The dashboard does all of this; the commands are for scripts. Needs the admin login. `starts_at` is Unix time in seconds, `mode` 0 (FFA) or 1 (teams).

```bash
curl -u admin:PASSWORD -H "Content-Type: application/json" -d '{"name":"Friday Cup","mode":0,"starts_at":1798300800,"minutes":30,"start_level":16,"koth":false}' http://localhost:8000/api/tournaments
```

Optional fields: `teams` and `team_names`, `team_colors` (1-12), `skins` (1-25; the only ones allowed), `hide_positions` (no other players on the minimap) and `hide_names`.

The reply holds the join `code` and an `organizer_code`. The next tournament is announced through `/servers/0.json`, and its private room opens at the start time (`/0?t=CODE`). The ranking is kills minus deaths, or seconds holding the centre with `koth`. `GET /api/tournaments` lists results; `DELETE /api/tournaments/CODE` cancels one.

To run a tournament as its organizer, open the home page with `/?streamTourney`, press Join and enter the `organizer_code`. You join as an invisible observer: O follows the next player, R the leader, H shows the teams and N starts a new game.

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

## Best guesses

`src/scripts.js` does not contain these values, and the live game did not show them: XP per level and for territory, shield strength and tower health per skill point, bullet speed, range and reload gain per point, vehicle stats beyond the bars in the shop, plant and defuse time (5 s), pay after a lost round, length of a map vote (10 s), and merging of areas. The meaning of organizer commands 2, 5 and 6 is inferred from the client's key names.

## Tests

`pnpm test-server` runs everything. `cargo run --release --example bench` (in `gameserver/`) measures one room under load.

## The client is the reference

`src/scripts.js` is the only source of truth for the protocol. The other documents in this folder and the old server in `server/` contain mistakes; where they disagree with `scripts.js`, `scripts.js` is right.

The client's game logic, controls and packets stay as they are; the server adapts to them. Only the home page, skins and other cosmetics may change. `/servers/<mode>.json` therefore gives each mode its own address (`host/<mode>`), and the running or next tournament as `TR`.

## Protocol coverage

The server answers every packet the client can send: 1, 2, 4 to 16, 99 and 128 with commands 1, 2, 5, 6 and 8. The client never sends organizer commands 3, 4 and 7.

It sends every packet the client understands, except four. 6, 7, 8 and 20 describe a single tower, wall or area; the server uses the list versions 49, 50 and 51, which carry the same data. The short form of 51 is unused for the same reason.

`gameserver/tests/protocol.rs` checks packet layouts and the rarer flows: no free spawn place, minimap changes, map votes, tournament looks and organizer commands.
