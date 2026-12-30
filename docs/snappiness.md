# What makes the game feel snappy

The game clock runs at 60 ticks per second. By default the server moves helicopters every tick and sends positions every fourth tick. Everything you see has travelled from there to you, so there is always some delay. This page explains where it comes from, what hides it, and what you can change.

## Where the delay comes from

1. **Your ping.** Your controls travel to the server and the result travels back. The server also needs time to process movement and send the next update.
2. **Position updates.** The server tells players several times per second where the others are, 15 times by default. In between, the client moves everybody on by itself. If somebody turns right after an update, you see it with the next one, up to 67 ms later.
3. **The frame shift.** The client's game runs a tiny bit ahead of the last news from the server.
4. **Your screen.** At 60 frames per second, a picture is up to 17 ms old.

## For everybody: the dashboard

In `/admin`, open **Settings → All games → Smoothing**. Save applies these settings immediately to running rooms and tournaments.

| Setting | Default | What it does |
| --- | --- | --- |
| Movement simulation | 60 Hz | Choose 30, 60, 120 or 240 Hz. Higher rates check for new inputs and move helicopters and clones more often, at a higher CPU cost. |
| Position updates | 15 Hz | Choose 6, 10, 15, 20, 30 or 60 Hz. Higher rates send more packets and show turns sooner. |
| Position updates with little lag | 15 Hz | For players with a low ping. They never get fewer than the others. |
| Highest ping for little lag | 40 ms | Up to which ping the setting above counts. The Rooms page shows the ping of every player. |

For a local network, try **60 Hz movement** and **60 Hz position updates with little lag**. Keeping the regular position rate at 15 Hz saves bandwidth for players with higher ping.

Movement and position rates are independent. At 30 Hz movement, two consecutive 60 Hz updates can carry the same position. At 120 or 240 Hz movement, the server takes two or four movement steps per game tick. The client still predicts at 60 Hz, so changing the movement rate can cause small corrections during turns and braking. Bullets, reloads, power durations and round timers keep their usual timing.

## For yourself: the game's settings

**Network frame shift** (gear on the home page, Controls) says how many frames your game may run ahead of the server. One frame is 17 ms.

- **Max** (2 by default): as soon as your game is this far ahead, it is set back. A higher value allows more variation before that happens, so an uneven connection looks calmer. But the others are then moved further on by guesswork, and jump more when the guess was wrong.
- **Min** (0 by default): your game never runs less ahead than this. A higher value shows the others further in the future, which makes up for some of your ping, again with more guesswork.

With the default your game stays 1 frame ahead. On a good connection, keep it. If others stutter, try Max 4. After changing the values, `net-shift` appears next to the ping (key I) and shows the current shift.

**Interpolation** (key O) mixes each picture with the one before. Movement looks softer on screens with more than 60 Hz, but everything is up to one frame later. It is off at first, which is the snappier choice.

**Quality** (gear, Graphics): if the FPS line (key I) shows less than your screen can do, choose Medium or Low. A steady frame rate matters more than sharp edges.

## What helps most

1. A server close to the players. On Railway, that is the region of the service.
2. A cable, or a good Wi-Fi signal.
3. "Position updates with little lag" at 60 per second.
4. A steady frame rate.

The frame shift comes last: it only decides how the rest of the delay is hidden.
