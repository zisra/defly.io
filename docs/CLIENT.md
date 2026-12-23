# Your client and the live client

How `src/scripts.js` differs from https://defly.io/scripts.js. Compared on 2026-12-23 with the live version last changed on 2026-11-03. Both use the same packet types, and everything not listed here should match. The live file is minified, so small differences may be missing.

## Page addresses

Add these to the address of the page, for example `https://defly.io/?map-editor`. Those with a `?` cannot be combined.

| Address | What it does | Yours | Live |
| --- | --- | --- | --- |
| `?map-editor` | Opens the map editor | Yes | Yes |
| `?skin-editor` | Opens the skin editor | Yes | Yes |
| `?streamTourney` | Joins a tournament as an invisible organizer. "Join the tournament" asks for the organizer code. | Yes | Yes |
| `?playEpicTourney` | Only offers Team. "Play" joins the tournament, or a normal Team game if none is open. | Yes | Yes |
| `?streamEpicTourney` | Both of the above: only Team, as an organizer | Yes | Yes |
| `?server=address/mode` | "Play" connects to this server, for example `?server=localhost:8000/1`. The page itself has to come from an address that may connect there: from `https`, only to `wss`. | Yes | No |
| `#mode-server` | A shared game. The game puts this into the address by itself. Modes: 0 FFA, 1 Team, 2 Defuse, 4 1v1. In yours only the mode counts, as there is one server. | Yes | Yes |
| `?starwars`, `?paper` | Other pictures for towers, bullets and explosions | Removed | Yes |
| `?winter`, `?halloween` | The seasonal effects at any time of the year | Removed | Yes |
| `?my-account` | Opens the account | No accounts | Yes |
| `?tourney-mgr`, `?tourney-join&c=code` | Manages a tournament team, or joins one by invitation | No accounts | Yes |
| `?nossl` | Stays on `http` instead of switching to `https` | No | Yes |

Your server also has pages of its own: `/admin` for the dashboard and `/results/code` for the player stats of a tournament.

## Only in your client

| What | Details |
| --- | --- |
| Badges | Chosen on the home page. The join packet has one more byte at its end for the badge; without a badge it is a random number above 61. |
| Colors | The interface is purple and gold instead of blue and orange: logo, buttons, bars and lists. Everything in the game keeps its colors, also the pictures of superpowers and in the Defuse shop. |
| Name | Changed right in the skin preview. |
| Minimap dots | Also shows players within 68 units, and everybody if you are the leader past 80%. Live only shows teammates. |
| Minimap flash | Only flashes when you or your team lose area. For this, the server sends the victim's id as a negative number in packet 31. Live does not know that. |
| Keys | The game ignores keys pressed together with Cmd. |
| Cursor | A crosshair while playing, the normal arrow while spectating. |
| Skins | 49 more, with the ids 1000 to 1048: Harp, Science, Titan, Jurassic, Pirates, Toxic and Cosmic. |
| Loading skins | Pictures load when they are needed. Until then, a plain helicopter is shown. |
| Skin picker | The chosen skin and color are highlighted. |
| Tournaments | The home page also shows the winner and a link to the player stats. |
| Map editor | Map files keep the shape of the map (`MAP_SHAPE`), and loading checks more. |
| Messages | The welcome message appears once per team, and the 1v1 lobby has its own greeting. |

## Only in the live client

| What | Why it is missing |
| --- | --- |
| Blocking browser shortcuts | Kept out on purpose. Live stops the browser from reacting to game keys such as Space and Tab. |
| Beginner tips | Kept out on purpose. Live shows them in FFA during the first 3 games, for example "Upgrade your copter!". |
| Christmas and Halloween effects, and the Star Wars and paper looks | Removed on purpose. |
| E-FFA | Removed on purpose. |
| Server selection | Removed: there is one server. |
| Accounts, premium, coins, reserved names and player statistics | Not in your copy. |
| Ads, tracking, videos and other promotions | Not in your copy. |
| Tutorial video, chat rules popup and bad-word list | Not in your copy. |

## Taken over from the live client

These were missing or broken in your copy and now work like live:

| What | Details |
| --- | --- |
| Network frame shift | Min and Max in the settings, and `net-shift` in the FPS line after changing them. The game stays 1 frame ahead of the server; before, it only corrected itself from 4 frames on. The Max field starts at 2, the value live uses, although its own field shows 4. |
| Special characters | The filters for names and chat, and three key names, were garbled. |
| Connection error | "Connection to the server failed" if you never got into a game. |
| Full teams | "Unavailable" instead of "Select". |
| Skin 140 | In the Elite tab. |
| Visuals | Explosion debris starts slightly further out. |
| Interpolation | Only O switches it. Before, almost any unused key did. |

## Keeping this up to date

A change to `src/scripts.js` that makes it more or less like the live client belongs in this file.
