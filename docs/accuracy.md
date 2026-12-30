# How close the server is to defly.io

What is confirmed, what is not, and what differs on purpose. "Measured" means seen in the live game on 2026-12-22 or 2026-12-23 unless a later date is given. Distances are in units; a square of the grid is 2 units wide.

## Not confirmed

| What | This server | Where the value comes from | How to check it |
| --- | --- | --- | --- |
| EMPs on towers with more health or an active shield | Destroyed | An experienced player | Defuse, 2 players |
| Exact reach of EMPs | 5.8 | Between two measurements: a tower at 5.79 was hit, one at 6.21 was not | Defuse, 2 players |
| Shots during the countdown of Defuse | Harmless | An experienced player | Defuse, 2 players |
| Points for a kill in Defuse | 1000 | The "+1000" that the client shows | Defuse, 2 players |
| Who gets the 500 points for winning a round | Everybody in the team | Seen with one player per team | Defuse, 3 players |
| Money in Defuse for a kill, a tower, planting, an explosion, defusing | $500, $10 per health, $1000, $2000, $4000 | The official rules | Defuse, 2 players |
| Joining Defuse in the middle of a round | Plays at once. Watches until the next round from the moment the bomb is planted, so not while somebody is still planting it (setting "Latecomers watch"), or if the round is over | The official changelog, which only names the planted bomb | Defuse, 3 players |
| Losing the connection | The helicopter brakes after 1 s without a packet | The official changelog, without a time. The client repeats its input every 0.5 s and shows its warning after 1 s | Alone, by cutting the connection |
| No room to spawn in FFA | Newcomers go to another room for 10 s | The official changelog, without details | A very full map |
| Switching sides and maps in Defuse | Both after 5 rounds | The official rules for sides. This server aligns the map vote with the side switch. The original settings used 10 rounds for maps. | A long Defuse game |
| Map vote in Defuse | 10 s | A guess | A long Defuse game |
| Balancing the teams between rounds | Automatic | The original settings | Defuse, several players |
| Longest shield of towers in FFA and Defuse | 60% of the time at level 8 (45% at level 6) | The original settings. Team has 50%, which is measured | FFA, look at a tower with level 6 |
| How far away towers, walls and areas are sent | 15 beyond the edge of the screen | This server's own choice. It only matters if something appears too late | Alone |
| Pause between two towers | 5 ticks | The former Node server | Alone |
| Reach for connecting to a tower or repairing it | 1.2 | The former Node server | Alone |
| Inactive players | Removed after 10 minutes. On the respawn screen of a full team after 5, and after 1 once a team holds 80% | The original settings. The 2 minutes in Defuse are measured. Only a changed input or another action counts as activity, because the client repeats its input every 0.5 s by itself. Time spent waiting for a round or a match does not count. How the live game sees both is not known | Alone, by waiting |
| Winning by taking the map | At 80%, once no enemy is alive. A new map after 30 s | The official rules. The 30 s are from the former Node server | A full game |
| Grenades: reach, time, shielded towers | 6, 2.9 s, shielded towers survive | The client's animation for the first two, a guess for the last | E-FFA only |
| Very full rooms and bad connections | | Only simulated | A busy evening |

Grenades matter least: no mode offers them unless you switch them on.

## Different on purpose

- **No E-FFA.**
- **Spawning:** in your own area if you have one, otherwise at a safe place near other players, never in enemy or gray areas. The official rules only say "at a reasonable distance". How the live game chooses was not measured.
- **Bots:** 60 in FFA on the default field, and one in the 1v1 lobby. The 1v1 bot was trained before some rules were corrected and looks 68 units far, more than a player.
- **Gray areas:** no spawning or teleporting into them, and a gray area inside a player's area takes that player's color.
- **Organizers** (`?streamTourney`) fly 3 times as fast as a player without upgrades, since 2026-12-29. Their speed in the live game is not known.
- **Aim of a followed player:** the client can draw dots and brighten the helicopter (packet 58). It is not sent, because streams of live tournaments do not show it, as an experienced player reports.
- **Extras:** dashboard, tournaments, settings and the pirate show.

Differences of the client are in [client.md](client.md).

## Where the sources disagree

The live game counts.

| What | Official rules | Live game, and this server |
| --- | --- | --- |
| A team cannot be joined | Above 50% of the map | Above 70% |
| Length of a round of Defuse | 5 minutes | 3 minutes |

## Measured

- **Collision:** a helicopter crashes when the middle of a wall is within its radius, 0.676. A bullet hits a tower within 0.9
- **Building:** 1.2 from the middle of any player's wall, 2 from any tower
- **Bounces:** the client's formula, but with 0.3 where the client has 0.6. Packet 13 corrects the client
- **XP:** a quarter of the area, and 5 for a tower. The score for a tower is 10, for a kill 500
- **Explosion of a dying player:** nothing at the starting level, 50 at level 32, in between in proportion
- **XP kept after dying:** exactly half
- **Flying:** speed at all nine levels, acceleration and braking
- **Areas:** splitting, islands, bridges, bumps, merging, opening, enclosing an enemy's area and freeing it again. `tests/live_areas.rs` replays most of a live session
- **Superpowers:** teleport, flashbang and EMP reach 35, with no shortest distance for EMPs. The recharge of 30 s starts with the use. Boost is 1.5 times as fast for 10 s. Dual fire starts 0.7 from the middle, 1/7 of a half turn to each side. A clone has its owner's speed, mirrored unless the owner shoots, aims at the owner's cursor and dies at enemy walls. A shield does not help against walls
- **Skills:** reload, range and bullet speed at all levels
- **Tower health:** 3 at level 4, 5 at level 8. The game's wiki confirms that only every other level adds one
- **Tower shield in Team:** 25% of the time at level 4, 37.5% at level 6, the highest level there. That fits 50% at level 8
- **Teams:** 8 with up to 6 players, starting at level 16
- **Defuse, money:** $1000 at the start, at most $6000 with the gear, $1000 for a lost round
- **Defuse, times:** 10 s to buy, 3 minutes per round, the shop stays open during the round, inactive players are removed after 2 minutes
- **Defuse:** all six vehicles (reload, bullet speed, range, spread, five bullets of the shotgun), shooting and throwing EMPs during the countdown, 5 s to plant, 60 s until the explosion

Every hit on a tower gives 5 XP, not only the last one. Tower shields
are on for the first `percent * 300` ticks after the tower was built, repeated every 300 ticks, and
only in closed areas. Bullets shot from right next to a wall bounce the same way. Planting starts as
soon as the move key is released inside the spot, even while still gliding; it takes 300 ticks, moving cancels it, shooting does not. Defusing starts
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

In a level 20 Team session on 2026-12-29, packet 13 identified the firing helicopter as the bullet creator, including the clone. All 31 pairs of shots shared a tick. The player and clone changed velocity in the same position update on all 25 turns. Position updates were four ticks apart, so the exact movement timing between updates remains uncertain.

With a second player in Team:

- **Kills:** 25 XP for each level of the victim: 650 for level 26, 500 for level 20
- **Shield:** the recharge goes on when a bullet breaks it: 10.9% after 197 ticks
- **Explosion:** 25 for somebody who dies at level 24, as calculated
- **Clones:** destroying one gives no points and no XP. Everybody gets superpower code 2 for the original and 255 for the clone, and packet 10 with cause 0 when its time is over

With a second player in Defuse:

- **Crashes:** two helicopters were fine at 1.3603 and died one small nudge later, which fits their two radii (1.3526). The radius is the same for every skin: both had skin 3, which is drawn 2% larger. When the last two players crash, Red wins (three out of three)
- **Shields:** a bullet at 0.98 missed a shielded player, one at 0.97 broke the shield and did not hurt them
- **Points:** 500 for winning a round, on top of the 1000 for a kill, so the last kill gives 1500. Seen with one player per team; here everybody in the team gets them
- **EMPs:** 3 seconds after the throw they destroy enemy towers within 5.8 (hit at 5.79, not at 6.21) and pay nothing. A direct hit did not hurt a helicopter. Helicopter shields stay on: seen at 5.85, and confirmed by a player for closer hits

With a second player in 1v1 (four matches):

- **Start:** the default arena is the live one. Players start 28 to the left and right of its center, the challenger on the left. They can move after 5 seconds and shoot right away; those shots reach 37.5 at most
- **End:** the winner is taken out with packet 10, cause 4, then come packets 40, 60 and the result in the chat
- **Draw:** when both crash, each gets a death and nobody a kill
- **Leaving:** the match is cancelled. The one who left gets a death, the other one no kill

The official changelog (2019-01-31) confirms that a merged area counts for whoever built its largest part, and that splitting an area takes no points away in Team.

Clones have no dot on the minimap, not even those of teammates (confirmed by an experienced player).

Build range (half a unit per level) and the level for a superpower (20) come from the client and the official rules.
