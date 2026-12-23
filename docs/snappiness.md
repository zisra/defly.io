# What makes the game feel snappy

The server runs the game 60 times per second. Everything you see has travelled from there to you, so there is always some delay. This page explains where it comes from, what hides it, and what you can change.

## Where the delay comes from

1. **Your ping.** The way to the server and back. Your own helicopter moves after one ping: the client sends the key, and the server answers with the movement. No setting changes this, only a shorter way to the server does.
2. **Position updates.** The server tells players several times per second where the others are, 15 times by default. In between, the client moves everybody on by itself. If somebody turns right after an update, you see it with the next one, up to 67 ms later.
3. **The frame shift.** The client's game runs a tiny bit ahead of the last news from the server.
4. **Your screen.** At 60 frames per second, a picture is up to 17 ms old.

## For everybody: the dashboard

These are at `/admin` under **Settings → All games**. They count at once, in every mode and tournament.

| Setting | Default | What it does |
| --- | --- | --- |
| Position updates | 15 per second | For all players. More shows the others' moves sooner, but causes more traffic, and more small corrections if a connection is slow or uneven. |
| Position updates with little lag | 15 per second | For players with a low ping. They never get fewer than the others. |
| Highest ping for little lag | 40 ms | Up to which ping the setting above counts. The Rooms page shows the ping of every player. |

**Recommended:** leave the first one at 15, as in the original, and set the second one to 60. Then people close to the server get the snappiest game, and it stays smooth for everybody else.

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
