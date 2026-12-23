# Game server

The server in `gameserver/` is written in Rust. It runs the games, the API and the admin dashboard, and serves the built client.

## Rules for changes

- `src/scripts.js` is the only source of truth for the protocol and the game. Where this file disagrees with it, `scripts.js` is right.
- The client's game logic, controls and packets stay as they are. The server adapts to the client. Only the home page, skins and other cosmetics may change.
- Experimental FFA is left out on purpose.

## Commands

| | |
| --- | --- |
| `pnpm dev` | Client with live reload on port 5173, and the server on 8000 |
| `pnpm serve` | Build everything and start it on port 8000 |
| `pnpm start` | Start what is already built |
| `pnpm test` | Run the server's tests |

In `gameserver/`, `cargo run --release --example bench` measures one room under load, and `cargo run --release --example train -- 600 8` trains the FFA bots for 10 minutes on 8 threads. `--example duel -- 2400 8` trains the 1v1 bot, `-- skills 8` chooses its upgrades, and `-- test 8` measures it.

## Code

| `gameserver/` | |
| --- | --- |
| `src/main.rs` | HTTP, WebSockets, admin login |
| `src/hub.rs` | Rooms, matchmaking, tournaments |
| `src/room.rs` | One game: movement, combat, score, what each client sees |
| `src/modes.rs` | Rules of Team, Defuse and 1v1 |
| `src/territory.rs` | Towers, walls and areas |
| `src/spawn.rs` | Where players appear |
| `src/proto.rs` | Reading and writing packets |
| `src/settings.rs` | Every setting: default, limits, description |
| `src/consts.rs` | Fixed values; `live` marks those seen on defly.io |
| `src/maps.rs`, `src/library.rs` | Map files, and the maps in `maps/library/` |
| `src/bots.rs` | Computer players of FFA; their network is `bots/policy.bin` |
| `src/duelist.rs` | Computer player of 1v1; its network is `bots/duelist.bin` |
| `admin/` | The dashboard: plain HTML, CSS and JavaScript, built into the server |

Every room has its own thread and runs at 60 ticks per second. New players join the fullest room with space; when all are full, another one opens. Packets are listed nowhere else: read `room.rs` for them, and `tests/protocol.rs` for their layouts.

## Modes

| Path | Mode | |
| --- | --- | --- |
| `/0` | FFA | Everybody for themselves, with bots that leave as people join |
| `/1` | Team | 8 teams of 6 |
| `/2` | Defuse | Red plants bombs, Blue defuses them; rounds and a shop |
| `/4` | 1v1 | Duels in separate arenas. A player called "bot" accepts every request while not playing (`DUEL_BOT`) |

In FFA and Team, whoever holds 80 % of the map stops their enemies from respawning, and wins once none of them is alive.

## Territory

- Towers are joined by walls. A closed loop of walls becomes an area, worth a quarter of its size in points.
- A wall across an own area splits it in two without changing the score. A loop inside an own area adds nothing until the outer area is gone.
- A new wall goes through own towers in its way. Towers and walls of others block it.
- An area closed around a smaller enemy area covers it until the outer one is gone. Enemy towers inside drop to one hit and lose their shield meanwhile.
- Destroying a tower removes its walls. Areas it opens are lost; areas that were only divided by those walls merge.
- In FFA and 1v1, dying removes everything the player built. In Team and Defuse, it destroys the team's towers near the player.
- A tower's shield only works while the tower is part of a complete area.

## Spawning

Players appear in their own (or their team's) area if they have one that is not covered. Otherwise the server compares random places. It never picks foreign or gray areas, closed pockets, or places near enemies and bullets. It prefers places near other players and towers, and avoids the edge.

## Dashboard

`/admin` needs `ADMIN_PASS`. It has four pages:

- **Rooms:** watch a room live from above, kick players or ban them for 24 hours, close rooms, message everybody. Bans go by internet address, which needs a proxy that sets `X-Real-IP` (Railway does). A restart lifts all bans.
- **Settings:** each mode has its own. Point at a setting to see its original name. Changes count from the next game on (Defuse: the next round). "Save and restart rooms" closes the running rooms after 10 seconds.
- **Tournaments:** FFA or Team, with settings of their own. "Save as config" keeps a setup for the next time. A tournament is announced on the home page and opens at its start time. To run it as an invisible organizer, open `/?streamTourney`, press Join and enter the organizer code.
- **Maps:** the library and your own maps. Draw one in the map editor, download it, and add it with "Upload files". Choose which maps a mode plays under Settings.

## Environment

| Variable | Default | |
| --- | --- | --- |
| `ADMIN_PASS` | none | Without it, the dashboard is off |
| `ADMIN_USER` | `admin` | |
| `PORT` | 8000 | |
| `DATABASE` | `server/api/database/main.db` | Settings, tournaments and uploaded maps |
| `PUBLIC_SERVER_URL` | the address used | Address given to clients |
| `DIST` | `dist` | The built client |
| `BOTS` | 30 | Bots in FFA, unless the dashboard says otherwise |

## Deploying

Railway builds every push to `main` with the `Dockerfile` and runs `pnpm start`. Set `ADMIN_PASS` in the service's variables, and `/health` as the healthcheck path.

**Every deploy deletes the database**, with all settings, tournaments and uploaded maps. To keep it, attach a volume and point `DATABASE` to a file on it.

## Still guesses

The client does not contain these values, and the live game did not show them:

- XP for territory
- What each skill point adds to bullet speed, bullet range and reload. Tower health and shield are confirmed
- Defuse: spread, the machine gun's burst (10 bullets, 6 ticks apart), and the stats of the $4000 sniper, which follow the shop's bars. The other vehicles were read from the live game. Time to plant (5 s) and to defuse (10 s), and the shotgun's five bullets, come from the players' wiki
- Length of a map vote (10 s), range of grenades (24) and teleport (31.2)
- Some rare cases of merging areas
