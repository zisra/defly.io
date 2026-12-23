# Game server

The server in `gameserver/` is written in Rust. It runs the games, the API and the admin dashboard, and serves the built client.

## Rules for changes

- `src/scripts.js` is the only source of truth for the protocol and the game. Where this file disagrees with it, `scripts.js` is right.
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
| `src/bots.rs` | Computer players of FFA; their network is `bots/policy.bin` |
| `src/duelist.rs` | Computer player of 1v1; its network is `bots/duelist.bin` |
| `src/pirates/` | The pirate show. Runs only with `PIRATES=1`, in FFA, never in tournaments. It uses its own field and the default settings, so the FFA settings of the dashboard have no effect then |
| `admin/` | The dashboard: plain HTML, CSS and JavaScript, built into the server |

Every room has its own thread and runs at 60 ticks per second. New players join the fullest room with space; when all are full, another one opens. Packets are listed nowhere else: read `room.rs` for them, and `tests/protocol.rs` for their layouts.

## Modes

| Path | Mode | |
| --- | --- | --- |
| `/0` | FFA | Everybody for themselves, with bots that leave as people join |
| `/1` | Team | 8 teams of 6 |
| `/2` | Defuse | Red plants bombs, Blue defuses them; rounds and a shop. Everybody looks like the vehicle they bought, never like their skin |
| `/4` | 1v1 | Duels in separate arenas. Besides the default, Arena, there is Whirlpool: walls turn around a solid core, and there is cover in every corner. A player called "Bot" accepts every request while not playing (`DUEL_BOT`). It maxes player speed, bullet speed, range and reload, never takes flashbang or teleport, and only shoots past people who have not shot for 3 seconds |

In FFA and Team, whoever holds 80 % of the map stops their enemies from respawning, and wins once none of them is alive.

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
| Large banner | What nobody may miss: the start, the last minutes and the winner of a tournament, and messages you send as "Banner". It disappears after a few seconds, so the text also stays in the chat. |
| Red line in the chat | Messages you send as "Chat" |
| Gray line in the chat | What the game says by itself: greeting, joins, kills, tips for organizers |

"Home" writes to all games, "Rooms" and "Tournaments" only to one.

## Tournaments

FFA or Team, with settings of their own. Team starts with six teams: Blue, Red, Dark Green, Orange, Purple and Sky Blue. "Save as config" keeps a setup for the next time.

- **Before:** the home page announces the tournament with your description. It opens at its start time or with "Start now".
- **Win by:** kills minus deaths (the default), kills, time on the hill, land at the end, or score. The hill can only be chosen if every chosen map has one.
- **Start over after a win:** whoever takes 80% of the map while everybody else is dead ends the game, and a fresh one begins on the next map. Time and stats go on. When it is off, large areas have no effect, and killed players can come back even if one side owns the whole map.
- **The end:** after the given minutes, or with "End now". The game freezes, a banner names the winner, and after 12 seconds the players are back on the home page. The room stays as it was, so organizers can look around in it with "Look around". "Close room" removes it; otherwise that happens after a day.
- **Results:** `/results/<code>` shows the ranking and a sortable table of all players, with a CSV to download. It is public when the tournament is over, and admins can watch it live. The home page links to it for a day. Somebody who comes back with the same name continues their line, so names are not proof of who played.

**Organizers** are invisible, fly through everything and see all players. Click "Watch" at the tournament, press Join and enter the organizer code. O follows the next player and moving lets go, H lists the players of each team, J shows the teams' land, and N restarts the game for everybody, stats included. Badges are not shown for organizers, as nobody can see them.

## Files

- **`data/main.db`:** settings, maps, tournaments and results. It is not part of the repository. If it does not exist, a database at the former place, `server/api/database/main.db`, is used.
- **`gameserver/maps/library/`:** the maps that come with the server, one text file each. The format is described at the top of `src/maps.rs` and is the one of the map editor.
- **`gameserver/maps/generated/`:** maps made from short scripts with `pnpm maps`. [maps/README.md](../maps/README.md) explains how to write them.
- **`skins/`, `public/img/`:** see [client.md](client.md#skins).

## Loading and updates

Browsers keep everything under `/assets/` forever: scripts, styles, skins and images. Each of these addresses contains a hash of the contents, so a changed file has a new address. The page itself is checked on every visit, so everybody gets a new version with their next visit or reload.

`public/sw.js` removes the old offline app from browsers that still have it.

## Deploying

Railway builds every push to `main` with the `Dockerfile` and runs `pnpm start`. Set `ADMIN_PASS` in the service's variables, and `/health` as the healthcheck path. All variables are in the [README](../README.md#settings-in-env).

**Every deploy deletes the database**, with all settings, tournaments and uploaded maps. To keep it, attach a volume to the service with the mount path `/app/data`.

## Compared with defly.io

Measured in the live game on 2026-12-23:

- **Collision:** a helicopter crashes when the middle of a wall is within its radius, 0.676. A bullet hits a tower within 0.9
- **Building:** 1.2 from the middle of any player's wall, 2 from any tower
- **Bounces:** the client's formula, but with 0.3 where the client has 0.6. Packet 13 corrects the client
- **XP:** a quarter of the area, and 5 for a tower. The score for a tower is 10, for a kill 500
- **Explosion of a dying player:** nothing at the starting level, 50 at level 32, in between in proportion
- **XP kept after dying:** exactly half
- **Flying:** speed at all nine levels, acceleration and braking
- **Areas:** splitting, islands, bridges, bumps, merging, opening, enclosing an enemy's area and freeing it again. `tests/live_areas.rs` replays most of a live session
- **Superpowers:** teleport, flashbang and EMP reach 35, with no shortest distance for EMPs. The recharge of 30 s starts with the use. Boost is 1.5 times as fast for 10 s. Dual fire starts 0.7 from the middle, 1/7 of a half turn to each side. A clone has its owner's speed, mirrored unless the owner shoots, aims at the owner's cursor and dies at enemy walls. A shield does not help against walls
- **Skills:** reload and range at all levels, bullet speed at all, tower health and shield at level 4
- **Defuse:** all six vehicles (reload, bullet speed, range, spread, five bullets of the shotgun), shooting and throwing EMPs during the countdown, 5 s to plant, 60 s until the explosion

Also measured on 2026-12-23: every hit on a tower gives 5 XP, not only the last one. Tower shields
are on for the first `percent * 300` ticks after the tower was built, repeated every 300 ticks, and
only in closed areas. Bullet speed and lifetime match at all nine levels, and so do bullets shot from
right next to a wall. Planting starts as soon as the move key is released inside the spot, even while
still gliding; it takes 300 ticks, moving cancels it, shooting does not. Defusing starts
the same way and takes 600 ticks.

Kills give no XP in FFA: players died at level 0, so with less than 22 XP, seconds after shooting
somebody. The official rules list it only for Team.

A bullet kills within 0.976 of a helicopter's middle: one hovering player was hit at 0.97, others were
missed at 1.02 and 1.08. The radius of a helicopter (0.6763) comes from the live server, and the
client's skin editor calls it the collision circle. Others are seen by cells of 4 units, 10 to the
side and 6 up or down. About 890 sightings fit, none was outside. Grenades (E-FFA) reach 35, have no
shortest distance, recharge in 30 s from the throw and do not harm their owner or the owner's towers.
Bots still look 68 units far, because the 1v1 bot was trained that way.

Gray map towers keep the same distance as others: 1.98 was refused, 2.03 was fine. Next to a gray wall
there is no limit: 0.02 was fine. Gray walls push helicopters back instead of destroying them.

With a second player in Team:

- **Kills:** 25 XP for each level of the victim: 650 for level 26, 500 for level 20
- **Shield:** the recharge goes on when a bullet breaks it: 10.9% after 197 ticks
- **Explosion:** 25 for somebody who dies at level 24, as calculated
- **Clones:** destroying one gives no points and no XP. Everybody gets superpower code 2 for the original and 255 for the clone, and packet 10 with cause 0 when its time is over

With a second player in Defuse:

- **Crashes:** two helicopters were fine at 1.3603 and died one small nudge later, which fits their two radii (1.3526). The radius is the same for every skin: both had skin 3, which is drawn 2% larger. When the last two players crash, Red wins (three out of three)
- **Shields:** a bullet at 0.98 missed a shielded player, one at 0.97 broke the shield and did not hurt them
- **Points:** 500 for winning a round, on top of the 1000 for a kill, so the last kill gives 1500. Seen with one player per team; here everybody in the team gets them
- **EMPs:** 3 seconds after the throw they destroy enemy towers within 5.8 (hit at 5.79, not at 6.21) and pay nothing. A direct hit did not hurt a helicopter, and a shield was still on at 5.85

With a second player in 1v1 (four matches):

- **Start:** the default arena is the live one. Players start 28 to the left and right of its center, the challenger on the left. They can move after 5 seconds and shoot right away; those shots reach 37.5 at most
- **End:** the winner is taken out with packet 10, cause 4, then come packets 40, 60 and the result in the chat
- **Draw:** when both crash, each gets a death and nobody a kill
- **Leaving:** the match is cancelled. The one who left gets a death, the other one no kill

The official changelog (2019-01-31) confirms that a merged area counts for whoever built its largest part, and that splitting an area takes no points away in Team.

Still estimates:

- How far grenades take effect (6, as the client draws it)
- Defuse: 10 s for a map vote.

From an experienced player, not measured: an EMP also destroys towers with more health or an active shield and breaks helicopter shields. Shots during the countdown do no harm. Whoever closes an area gets its points, also for what a teammate had built inside.
