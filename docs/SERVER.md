# Game server

`gameserver/` is the server, written in Rust. `server/api/database/main.db` is its default database.

| File | Contents |
| --- | --- |
| `consts.rs` | Fixed constants; `live` marks values seen on defly.io |
| `settings.rs` | Everything the dashboard can change: defaults, checks and descriptions |
| `territory.rs` | Towers, walls and areas ([rules](DOT_LINE_LOGIC.md#9-territory-formation-splits--nesting)) |
| `room.rs` | One game: movement, bullets, superpowers, what each client sees |
| `modes.rs` | Team choice, defuse rounds and shop, duels |
| `hub.rs` | Rooms, matchmaking, tournaments |
| `bots.rs` | Computer players and their neural network |
| `main.rs` | HTTP, WebSockets, admin login |
| `../admin/` | The dashboard: plain HTML, CSS and JavaScript, built into the server and independent of the game client |

## Rooms

Each room runs on its own thread at 60 ticks per second. New players go to the fullest room with space; if there is none, another room opens. Rooms close after 60 empty seconds. 30 seconds (by default) after somebody wins FFA or Team, the server sends packet 98; the client then reloads, as with the original servers, and the room starts a new game. If a room crashes, only that room restarts. `GET /api/rooms` shows players and tick times.

| Path | Mode | Room size |
| --- | --- | --- |
| `/` or `/0` | FFA | 100 |
| `/1` | Team | 8 teams of 6 |
| `/2` | Defuse | 2 teams of 8 |
| `/4` | 1v1 | 100, in 50 arenas |

These sizes are defaults; see [Game settings](#game-settings).

## Maps

FFA and Team use an empty field, 800x800 by default. Defuse and 1v1 use `gameserver/maps/`. To replace them, open the map editor (`/?map-editor`) while logged in at `/admin` and upload your map, then choose its mode in the dashboard. The mode is stored as a prefix of the name: `[ffa]`, `[team]`, `[defuse]` or `[1v1]`. A Defuse map needs at least one bomb spot. `MAP_INDEX` (counting from 0) picks any stored map for FFA.

## Environment

| Variable | Default | |
| --- | --- | --- |
| `PORT` | 8000 | |
| `ADMIN_USER`, `ADMIN_PASS` | `admin`, none | Without a password the admin API is off |
| `PUBLIC_SERVER_URL` | request host | Address given to clients |
| `DATABASE` | `server/api/database/main.db` | Maps, tournaments and game settings |
| `DIST` | `dist` | Built client |
| `BOTS` | 8 | Default for the bot setting of FFA |

## Admin dashboard

`/admin` has four pages: Rooms (live players, remove players, close rooms, message everybody), Settings, Tournaments and Maps. A login lasts 12 hours or until the server restarts. After 10 wrong passwords within a minute, logins are blocked for up to a minute.

## Game settings

Every mode has its own settings with the names and defaults of the original servers, such as `RESPAWN_XP` or `MAX_SHIELD_PERCENT`; point at a setting in the dashboard to see its name. Only values that differ from the default are stored. A saved change is used from the next game on, in Defuse from the next round; "Save and restart rooms" closes the running rooms after a 10 second warning. Tournaments start from the defaults and have settings of their own.

For scripts: `GET /api/admin/settings` lists all settings with their descriptions, defaults and changes. `PUT` replaces the changes of a mode (0 FFA, 1 Team, 2 Defuse, 4 1v1):

```bash
curl -u admin:PASSWORD -X PUT -H "Content-Type: application/json" -d '{"changes":{"TEAM_COUNT":4,"TEAM_NAMES":["Foxes","Owls"]},"restart":true}' http://localhost:8000/api/admin/settings/1
```

More settings than the originals had: XP gain and loss, chat and welcome message, flying, bullets, superpower times, wall length, tower distance, bomb times and Defuse money. The client takes these from the server or only shows their results, so it needs no change. Values the client has built in are left out, such as the 80 % needed to win and the shop prices. Its floating "+500" and "+1000" texts also stay the same whatever the settings say.

Original settings that work differently:

| Setting | Here |
| --- | --- |
| `GAME_MODE` | Every mode always runs; experimental FFA does not exist |
| `MAP_FILE` | Assign a map to a mode on the Maps page |
| `TOURNAMENT_MODE` | Lifts the 70 % limit and logs the shares. The client always draws a 256-wide minimap for organizers, so that part needs no setting |
| `KOTH_MODE` | In tournaments it also ranks by the time holding the centre |
| `MAX_TEAM_PLAYER_PERCENTAGE` | The first player of a team is always let in, otherwise nobody could start |
| `TEAM_WHITELIST_ENABLED`, `TEAM_WHITELIST_IDENTIFIERS`, `FORCE_WHITELIST_NICKNAMES` | Missing: they need the accounts and whitelists of the original site |

## Bots

Bots play in FFA only, are named `bot ...`, and leave as people join. A small neural network receives what a person sees on the screen and minimap and answers with normal client packets ten times per second, so bots follow the same rules as everybody.

The network was trained by self-play and is stored in `gameserver/bots/policy.bin`. To continue training for 10 minutes on 8 threads (add `fresh` to start over), run this in `gameserver/`:

```bash
cargo run --release --example train -- 600 8
```

`cargo run --release --example watch` prints how the bots do in a full-size room.

## Deploying

Railway builds `main` with the `Dockerfile` and runs `pnpm start`. In the service settings, set the healthcheck path to `/health` so that a broken build never replaces a working one. Set `ADMIN_PASS` there. The database is a file, so maps, tournaments and settings made on the server are lost with every deploy unless a volume is attached and `DATABASE` points into it.

## Tournaments

The dashboard does all of this; the commands are for scripts. Needs the admin login. `starts_at` is Unix time in seconds, `mode` 0 (FFA) or 1 (teams).

```bash
curl -u admin:PASSWORD -H "Content-Type: application/json" -d '{"name":"Friday Cup","mode":0,"starts_at":1798300800,"minutes":30,"settings":{"RESPAWN_XP":2806}}' http://localhost:8000/api/tournaments
```

`settings` takes any [game setting](#game-settings) of the mode except `BOTS`. Team tournaments have 2 teams of 50 unless you change that.

The reply holds the join `code` and an `organizer_code`. The next tournament is announced through `/servers/0.json`, and its private room opens at the start time (`/0?t=CODE`). The ranking is kills minus deaths, or seconds holding the centre with `KOTH_MODE`. `GET /api/tournaments` lists results; `DELETE /api/tournaments/CODE` cancels one.

To run a tournament as its organizer, open the home page with `/?streamTourney`, press Join and enter the `organizer_code`. You join as an invisible observer: O follows the next player, R the leader, H shows the teams and N starts a new game.

## Measured on defly.io

| | |
| --- | --- |
| Map, view | 800x800, 70x40 |
| Speed, acceleration, friction | 7, 96, 48 |
| Player, tower, bullet radius; wall width | 0.6763, 0.6, 0.3; 0.6 |
| Bullet speed, lifetime, reload | 10, 100 ticks, 45 ticks |
| Tower distance, wall length | at least 2, at most 30 |
| Skill caps | 8 8 8 8 8 6 8 (1v1: 8 8 8 8 8 0 0); the default here is 8 for all, as in the original settings |
| Points | kill 500, tower 10, territory floor(area / 4) |
| Start level | FFA 0, Team 16 |
| Team limit | not joinable above 70 % of the map |
| Inactivity | 120 s; the default here is 10 minutes (Defuse: 2), as in the original settings |
| Defuse | $1000 start, $6000 cap, 10 s shop, 180 s round, 60 s bomb |

## Best guesses

`src/scripts.js` does not contain these values, and the live game did not show them: XP for territory, tower health per skill point, bullet speed, range and reload gain per point, vehicle stats beyond the bars in the shop, plant and defuse time (5 s), pay after a lost round, length of a map vote (10 s), and merging of areas. The meaning of organizer commands 2, 5 and 6 is inferred from the client's key names.

## Tests

`pnpm test-server` runs everything. `cargo run --release --example bench` (in `gameserver/`) measures one room under load.

## The client is the reference

`src/scripts.js` is the only source of truth for the protocol. The other documents in this folder may contain mistakes; where they disagree with `scripts.js`, `scripts.js` is right.

The client's game logic, controls and packets stay as they are; the server adapts to them. Only the home page, skins and other cosmetics may change. `/servers/<mode>.json` therefore gives each mode its own address (`host/<mode>`), and the running or next tournament as `TR`.

## Protocol coverage

The server answers every packet the client can send: 1, 2, 4 to 16, 99 and 128 with commands 1, 2, 5, 6 and 8. The client never sends organizer commands 3, 4 and 7.

It sends every packet the client understands, except four. 6, 7, 8 and 20 describe a single tower, wall or area; the server uses the list versions 49, 50 and 51, which carry the same data. The short form of 51 is unused for the same reason.

`gameserver/tests/protocol.rs` checks packet layouts and the rarer flows: no free spawn place, minimap changes, map votes, tournament looks and organizer commands. `tests/settings.rs` checks what the settings do in a game.
