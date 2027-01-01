# Game server

The server in `gameserver/` is written in Rust. It runs the games, the API and the admin dashboard, and serves the built client.

## Rules for changes

- The client (`src/`) is the only source of truth for the protocol and the game. Where this file disagrees with it, the client is right.
- The client's game logic, controls and packets stay as they are. The server adapts to the client. Only the home page, skins and other cosmetics may change.
- Experimental FFA is left out on purpose.

## Tools

The commands to start, build and test are in the [README](../README.md).

In `gameserver/`, `cargo run --release --example bench` measures one room under load, and `cargo run --release --example train -- 600 8` trains the FFA bots for 10 minutes on 8 threads. `--example duel -- 4200 8` trains the 1v1 bot for 70 minutes, `-- test 8` measures it, and `-- compare 8 <network> <other>` compares two versions. [1v1-bot.md](1v1-bot.md) introduces the paper that explains how it works.

## Code

| `gameserver/` | |
| --- | --- |
| `src/main.rs` | HTTP, WebSockets, admin login |
| `src/hub.rs` | Rooms, matchmaking, tournaments |
| `src/stats.rs` | Player stats, ranking and CSV of tournaments |
| `src/room.rs` | One game: movement, combat, score, what each client sees |
| `src/modes.rs` | Rules of Team, Defuse and 1v1 |
| `src/territory.rs` | Towers, walls and areas |
| `src/spawn.rs` | Where players appear |
| `src/proto.rs` | Reading and writing packets |
| `src/settings.rs` | Every setting: default, limits, description |
| `src/consts.rs` | Fixed values; `live` marks those seen on defly.io |
| `src/maps.rs`, `src/library.rs` | Map files, and the maps in `maps/library/` and `maps/generated/` |
| `src/ffa_bots.rs` | Computer players of FFA; their network is `bots/policy.bin` |
| `src/duel_bot.rs` | Computer player of 1v1; its network is `bots/duelist.bin` |
| `src/pirates/` | The pirate show. Runs only with `PIRATES=1`, in FFA, never in tournaments. It uses its own field and the default settings, so the FFA settings of the dashboard have no effect then |
| `admin/` | The dashboard: plain HTML, CSS and JavaScript, built into the server |

Every room has its own thread and a fixed 60 Hz game clock. The [movement and position rates](snappiness.md) can be changed independently. New players join the fullest room with space; when all are full, or somebody finds no place to spawn, another one opens. Packets are listed nowhere else: read `room.rs` for them, and `tests/protocol.rs` for their layouts.

## Modes

| Path | Mode | |
| --- | --- | --- |
| `/0` | FFA | Everybody for themselves, with bots that leave as people join |
| `/1` | Team | 8 teams of 6 |
| `/2` | Defuse | Red plants bombs, Blue defuses them; rounds and a shop. Everybody looks like the vehicle they bought, never like their skin |
| `/4` | 1v1 | Duels in separate arenas. Besides the default, Arena, there is Whirlpool: walls turn around a solid core, and there is cover in every corner. A player called "Bot" accepts every request while not playing (`DUEL_BOT`). It maxes player speed, bullet speed, range and reload, never takes flashbang or teleport, and only shoots past people who have not shot for 3 seconds |

In FFA and Team, whoever holds 80 % of the map stops their enemies from respawning, and wins once none of them is alive.

In Defuse, voting opens after every practice round, even when playing alone. Once both teams have players, round one starts and voting opens after every fifth round by default. A vote already cast during the practice break counts toward the map for round one.

Players have at least 10 seconds to choose from five randomly selected maps by default. Under **Settings → Defuse → Rounds**, set **Maps per vote** to 1 through 10, or **Any amount** for all available maps. The current map is always excluded. Ties go to the first tied map in rotation. Without votes, the next map in rotation wins.

## Territory

- Towers are joined by walls. A closed loop of walls becomes an area, worth a quarter of its size in points.
- A wall across an own area splits it in two without changing the score. A loop inside an own area adds nothing until the outer area is gone.
- A new wall goes through own towers in its way. Towers and walls of others block it.
- An area closed around a smaller enemy area covers it until the outer one is gone. Enemy towers inside drop to one hit and lose their shield meanwhile. Gray map towers inside lose their shield, too, but cannot be destroyed.
- Gray areas are covered in the same way: only their walls remain, and towers can be built inside. Teleporting and appearing there stays impossible, and the gray comes back when the area around it is gone.
- Of the gray areas on maps, only the outer edge is shielded: towers with gray all around them have no shield.
- In Team, a dying player's blast destroys the team's own towers nearby. `DEATH_BLAST` scales it in percent; 0 turns it off.
- The build point is where the build range ends, or the cursor if it is closer. When it passes over another own tower, that tower is connected to the last one without a click and becomes the start of the next wall.
- Destroying a tower removes its walls. Areas it opens are lost; areas that were only divided by those walls merge.
- In FFA and 1v1, dying removes everything the player built. In Team and Defuse, it destroys the team's towers near the player.
- A tower's shield only works while the tower is part of a complete area.

## Spawning

Players appear in their own (or their team's) area if they have one that is not covered. Otherwise the server compares random places. It never picks foreign or gray areas, closed pockets, or places near enemies and bullets. It prefers places near other players and towers, and avoids the edge. Teleporting into gray areas or onto map walls is refused; closed places without gray are allowed.

## What a client is told

The server does not send everything to everybody. A client gets what is on its screen plus a buffer of 15 units (7 squares of the grid) on each side: towers, walls, areas and bullets. Things that leave this area are only dropped a bit further out, so nothing flickers at the edge. Other helicopters are sent when they are within 10 cells of 4 units to the side and 6 up or down, as measured in the live game.

These go to everybody, however far away they are: names and skins, the leaderboard, the minimap, the positions of teammates, and events such as deaths. Tournament organizers see all players, and so does a leader past 80% of the map.

After a death, the place of the death keeps being sent until the camera has moved on to the next player.

## Dashboard

`/admin` needs `ADMIN_PASS`.

- **Home:** how many people play what right now, a message to everybody, the next tournaments, and a link to the game.
- **Rooms:** watch a room live from above, write to it, kick players or ban them for 24 hours, close it. Bans go by internet address, which needs a proxy that sets `X-Real-IP` (Railway does). A restart lifts all bans.
- **Settings:** each mode has its own. Point at a setting to see its original name. Changes count from the next game on (Defuse: the next round). "Save and restart rooms" closes the running rooms after 10 seconds.
- **Settings, All games:** flying, shooting, towers, how long superpowers last and recharge, smoothing and chat. They are the same in every mode and tournament. Smoothing and chat change at once, the rest with the next game, because the client only learns it when it joins. [snappiness.md](snappiness.md) explains the smoothing. A setting belongs here if every mode that uses it has the same default; the tower shield does not, as it is 50% in Team and 60% elsewhere.
- **Tournaments:** see below.
- **Maps:** the library and your own maps. Draw one in the map editor (`/?map-editor`), download it, and add it with "Upload files". Choose which maps a mode plays under Settings. Several maps take turns; votes only exist in Defuse. Without a map, FFA and Team play on an open field from 20×20 to 5000×5000 units: a rectangle, a regular hexagon or a circle. Fields below 60×60 get fewer than four bots, so that people find room to appear. Hints show which teams have a base on the chosen maps, and whether a map has a hill for king of the hill.

### Messages

| | Used for |
| --- | --- |
| Large banner | What nobody may miss: the start, the last minutes and the end of a tournament, and messages you send as "Banner". It disappears after a few seconds, so the text also stays in the chat. |
| Red line in the chat | Messages you send as "Chat" |
| Gray line in the chat | What the game says by itself: greeting, joins, kills, tips for organizers |

"Home" writes to all games, "Rooms" and "Tournaments" only to one.

## Tournaments

FFA or Team, with settings of their own. Team starts with six teams: Blue, Red, Dark Green, Orange, Purple and Sky Blue. "Save as config" keeps a setup for the next time.

- **Before:** the home page announces the tournament with your description. It opens at its start time or with "Start now".
- **Winner:** nobody is declared the winner. The ranking goes by kills minus deaths, and you announce the result yourself, for example on Discord.
- **King of the hill:** if a map has a hill, the gray towers in it are gold, in every mode and without a setting. They are the goal: look at who surrounds them after the end. [skins.md](skins.md#the-hill) explains how to draw one.
- **Start over after a win:** whoever takes 80% of the map while everybody else is dead ends the game, and a fresh one begins on the next map. Time and stats go on. When it is off, large areas have no effect, and killed players can come back even if one side owns the whole map.
- **The end:** after the given minutes, or with "End now". A banner says that it is over, all players are sent home immediately, and nobody else gets in. The room stays as it was, so organizers can look around in it with "Look around". "Close room" removes it; otherwise that happens after a day.
- **Results:** `/results/<code>` shows the ranking and a sortable table of all players, with a CSV to download. It is public when the tournament is over, and admins can watch it live. The home page links to it for a day. Somebody who comes back with the same name continues their line, so names are not proof of who played.

**Organizers** are invisible, fly through everything and see all players. They fly 3 times as fast as a player without upgrades (`ORGANIZER_SPEED` in `src/room.rs`). That is our own choice since 2026-12-29, as their speed on defly.io is unknown. Click "Watch" at the tournament, press Join and enter the organizer code. What they write in the chat goes to everybody, in red, as "Admin: ...". Badges are not shown for organizers, as nobody can see them.

| Key | What it does for organizers |
| --- | --- |
| O | Follows the next player. Moving lets go |
| R | Follows the player with the highest score, or the next best if you already follow them. Also happens by itself every minute |
| T | Stops that automatic change |
| H | Lists the players of each team (Team only). Also opens by itself every minute |
| Y | Stops that automatic list |
| J | Shows the territory of the teams |
| M | Switches the minimap between small and full size |
| F | Makes the minimap fill the screen |
| I | Shows the frames per second |
| N | **Restarts the game for everybody at once, stats included. There is no question first** |

The keys are the client's own and the same as on defly.io. What the live server answers to O, R and N is not known.

## Files

- **`data/main.db`:** settings, maps, tournaments and results. It is not part of the repository. If it does not exist, a database at the former place, `server/api/database/main.db`, is used.
- **`gameserver/maps/library/`:** the maps that come with the server, one text file each. [skins.md](skins.md#a-map-file) describes the format, which is the one of the map editor.
- **`gameserver/maps/generated/`:** maps made from short scripts with `pnpm maps`. [maps/README.md](../maps/README.md) explains how to write them.
- **`skins/`, `public/img/`:** see [skins.md](skins.md) and [client.md](client.md#skins).

## Loading and updates

Browsers keep everything under `/assets/` forever: scripts, styles, skins and images. Each of these addresses contains a hash of the contents, so a changed file has a new address. The page itself is checked on every visit, so everybody gets a new version with their next visit or reload.

## Deploying

Railway builds every push to `main` with the `Dockerfile` and runs `pnpm start`. Set `ADMIN_PASS` in the service's variables, and `/health` as the healthcheck path. All variables are in the [README](../README.md#settings-in-env).

**Every deploy deletes the database**, with all settings, tournaments and uploaded maps. To keep it, attach a volume to the service with the mount path `/app/data`.

## Compared with defly.io

[accuracy.md](accuracy.md) lists what was measured in the live game, what is not confirmed yet and what differs on purpose.
