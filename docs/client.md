# The client

Page addresses, skins, the files of the client, and how it differs from https://defly.io/scripts.js. Compared on 2026-12-23 with the live version last changed on 2026-11-03. Both use the same packet types, and everything not listed here should match. The live file is minified, so small differences may be missing.

## Page addresses

Add these to the address of the page, for example `https://defly.io/?map-editor`. Those with a `?` cannot be combined, except `&t=`.

| Address | What it does | Yours | Live |
| --- | --- | --- | --- |
| `?map-editor` | Opens the map editor | Yes | Yes |
| `?skin-editor` | Opens the skin editor | Yes | Yes |
| `?streamTourney` | Joins a tournament as an invisible organizer. "Play" and "Join the tournament" ask for the organizer code. In yours, `&t=code` picks a certain tournament, also one that is over; the dashboard links to it. | Yes | Yes |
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

## Skins

[skins.md](skins.md) explains the files, how to add a skin, and how skins are loaded. Other images belong in `public/img/` and are used as `img/<name>`.

## Files of the client

`src/main.js` starts the client and holds `window.defly`, the functions that the HTML calls. Everything else is in folders by topic:

| Folder in `src/` | Files |
| --- | --- |
| `core/` | `constants` (also the numbers of the protocol), `state`, `device`, `helpers`, `geometry`, `colors`, `main-loop` |
| `game/` | Each turn and frame: `turns`, `drawing`, `minimap`, `teammate-markers`<br>On the map: `helicopters`, `territory` (dots, lines and zones), `bullets`, `building`, `effects`<br>A player's life: `spawn`, `levels`, `superpowers`, `scores`, `deaths`, `spectating` |
| `modes/` | `teams`, `defuse`, `duels` (1v1) |
| `network/` | `connection`, `messages` |
| `input/` | `input`, `key-bindings`, `keyboard`, `mouse`, `touch` |
| `page/` | `home-page`, `popups`, `chat`, `settings` |
| `skins/` | `skins`, `skin-selector`, `default-skins` (the first 25, as data) |
| `editors/` | `skin-editor`, `map-editor` |

- **`state`:** variables that several files change are in this one object, for example `state.dots`. A file can read the variables of another file, but not change them. A variable that only one file changes stays in that file.
- **Loading:** files may import each other in both directions. That works as long as they use each other's functions only after loading. What is needed while loading must come from `core/`.
- **Players:** they still get a single file, because Vite puts everything together. It is 5 kB larger than before the split (192 instead of 187 kB, compressed), because names like `state.dots` cannot be shortened. The game is as fast as before.

## Only in your client

| What | Details |
| --- | --- |
| Badges | Chosen on the home page. The join packet has one more byte at its end for the badge; without a badge it is a random number above 61. |
| Colors | The interface is purple and gold instead of blue and orange: logo, buttons, bars and lists. The helicopter in the browser tab is purple, with a gray window as in the original. Your own line in the leaderboard is light gold. In the Defuse shop, the vehicles and gear are purple and the bars gold. The pictures for choosing a superpower (`public/img/sp0.png` to `sp6.png`) are purple like the shop. Everything on the map keeps its colors. The icon of the page is the original helicopter in purple and gold. |
| Dark mode | Popups, the skin list, the Defuse shop and the settings are dark, too, and the page has no white edge behind them. Lines in the chat change their color right away when the theme is switched; live keeps the color they were written in. |
| Escape | Closes the popup on top: skins, badges, tournament, settings, messages and questions, and the question about previous upgrades. While you assign a key, Escape still clears it. |
| Ping | The number changes every 2 seconds instead of constantly, and is `-` until the first answer. It is measured as often as before. |
| Previous upgrades | The overlay with the question has round corners, like the rows below it. In live, they are square. |
| Creeper skins | An ordinary category of the skin list. In live, they are a special mode. |
| Name | Changed right in the skin preview, with the badge next to it. Both turn purple when the mouse is over them. |
| Home page | The grid shows behind the skin preview; live has a solid background there. A tournament is shown in a box as wide as the Play button. |
| 1v1 screen | The result and the text of the lobby are in the middle, above the list of players. In live they are further left, next to an ad. |
| Phones | The skin list and the question about previous upgrades are laid out for narrow screens. |
| Minimap dots | Also shows players within 68 units, and everybody if you are the leader past 80%, but no clones. Live only shows teammates. |
| Minimap flash | Only flashes when you or your team lose area. For this, the server sends the victim's id as a negative number in packet 31. Live does not know that. |
| Second grid | The game starts with it (`gridVersion` in `src/core/state.js`), and key P switches between the two. Live starts with the first one. On a map smaller than the screen, it stops at the edge of the map, like the first grid. In live, it is as large as the screen and draws the left and top edge too far out (checked on 2026-12-29). Only the drawing differs; the code is in `drawSecondGrid()` in `src/game/drawing.js`. |
| Minimap shape | Follows the map. In live, it stays a hexagon or circle when the next map is a rectangle, which can happen in Defuse. |
| End screen after losing the connection | Keeps "Back to homepage" and only hides the other buttons. Spectators go to the homepage after "OK". Live hides all buttons, so the page has to be reloaded. |
| Keys | The game ignores keys pressed together with Cmd. |
| Cursor | A crosshair while playing, the normal arrow while spectating. |
| Skins | 49 more, with the ids 1000 to 1048: Harp, Science, Titan, Jurassic, Pirates, Toxic and Cosmic. |
| Loading skins | Pictures load when they are needed. Until then, a plain helicopter is shown. |
| Skin picker | The chosen skin and color are highlighted. |
| Tournaments | The home page also links to the player stats when a tournament is over. For organizers (`?streamTourney`), Play joins the tournament, or says that none is open. They are asked for their "Organizer code", in capital or small letters; live shows only "?". When the tournament is over, the button is called "Look around". |
| Map editor | Map files keep the shape of the map (`MAP_SHAPE`), and loading checks more. |
| Server address | If the server list names `localhost` but the page comes from elsewhere, the client connects to the address of the page. |
| Messages | The welcome message appears once per team, and the 1v1 lobby has its own greeting. |

## Only in the live client

| What | Why it is missing |
| --- | --- |
| Blocking browser shortcuts | Kept out on purpose. Live stops the browser from reacting to game keys such as Space and Tab. |
| Beginner tips | Kept out on purpose. Live shows them in FFA during the first 3 games, for example "Upgrade your copter!". |
| Christmas and Halloween effects, and the Star Wars and paper looks | Removed on purpose. |
| Creeper mode | Removed on purpose. In live, a server can turn it on: everybody gets a random Creeper skin, and the names and badges of others only show while they move. The skins are still in the list. |
| E-FFA | Removed on purpose. |
| Server selection | Removed: there is one server. |
| Accounts, premium, coins, reserved names and player statistics | Removed: sign-in with Google and Facebook, the saved session, the consents for e-mail and privacy, the team manager of tournaments, and "You earned … coins". Nothing contacts `s.defly.io`. Joining still sends the word `local-session` where the account's session was, and packet 34 still carries the coins, which the client skips. |
| Ads, tracking, videos and other promotions | Removed: the ad network (`aiptag`), the banners, the ad before the game, the promo boxes, the analytics, the YouTube live box, and the feedback and social buttons. |
| Tutorial video, chat rules popup and bad-word list | Not in your copy. |
| Some messages | "Session not found", "same account connected twice" and "sign in to use the chat". Everybody can chat. |
| jQuery, jQuery UI, the offline app and the Node polyfills | Not needed. `src/node-shims.js` has the two functions PixiJS needs from Node. |

## The same as live since 2026-12

The original copy of the script differed from live here:

| What | Details |
| --- | --- |
| Network frame shift | Min and Max in the settings, and `net-shift` in the FPS line after changing them. The game stays 1 frame ahead of the server; before, it only corrected itself from 4 frames on. The Max field starts at 2, the value live uses, although its own field shows 4. |
| Special characters | The filters for names and chat, and three key names, were garbled. |
| Connection error | "Connection to the server failed" if you never got into a game. |
| Full teams | "Unavailable" instead of "Select". |
| Skin 140 | In the Elite tab. |
| Visuals | Explosion debris starts slightly further out. |
| Interpolation | Only O switches it. Before, almost any unused key did. |
| Spectating | In FFA and Team, a click no longer jumps to the next player. It only does when the watched player is gone. |
| Alerts | The bar at the top for messages such as "One minute left" had lost its style. |
| Chat on phones | The "Tap to chat" button in Team and Defuse was missing. |
| Lost connection | Your helicopter explodes, then the message appears. After that, 1v1 reloads the page. |

## Changed inside, without a visible difference

- `src/skins/skins.json` and `src/skins/skin-categories.json` are made from `skins/` by `skins/build.js` and are not part of the repository.
- The server list is loaded again for every mode, and an answer for a mode you have left is ignored. Play waits until the list is there.
- `LOAD_COOLDOWN`, a wait of 10 ms before the skins were shown, is gone.
- Somebody whose browser remembers E-FFA gets FFA.
- Pictures that do not exist no longer stop the game: a player is then shown as the plain helicopter.
- The client is readable code instead of the minified original: names, `let` and `const`, small functions, and [files by topic](#files-of-the-client). [Old and new names](client-names.md) leads from the old names to the new ones. Packets, drawing and controls are the same, and so are the oddities of live; comments point out some of them.
- With `?server=`, joining sends an empty text where the account's session was. Before, the number of the last packet was left there after a game, so joining again failed.
- If the badge of a player changes while its picture is loading, there is no error anymore. Before, the new badge could stay missing.
- The map editor has no upload button for the old server. Download the map and add it in the dashboard.

## Less work for the browser

In January 2027, three places that did unnecessary work were fixed. What is drawn, shown and sent is the same as before: all games of the [comparison](#comparing-two-versions) with `9e71eb2` are identical in every step.

| What | Before | Now | Why nothing looks different |
| --- | --- | --- | --- |
| Texts that are set on every frame: the line with FPS and ping, the time in Defuse, the name of the superpower (`setText()` in `core/helpers`) | The FPS line and the time were written again on every frame, and the browser had to lay them out again | Only written if the text is different | The same text is on the page at every moment |
| Grids to find dots and lines near a position (`SpatialGrid` in `core/geometry`) | Every spawn created a `Set` for each cell of the map, twice | A cell gets its `Set` when something is put there | An empty cell and a missing one give the same answer: nothing is there |
| Searching a single cell, for every bullet in every turn (`getAllInRange()` with range 0) | The cell was copied into a second `Set` first | The cell is read directly | The same dots and lines in the same order |

Measured:

| | Before | Now |
| --- | --- | --- |
| Changes of the page without any effect, FFA | 4,753 of 6,080 | 187 of 1,514 |
| The same in Defuse | 7,156 of 8,079 | 200 of 1,123 |
| The same in 1v1 | 4,548 of 5,074 | 302 of 828 |
| The same on a phone, simulated | 3,830 of 4,844 | 182 of 1,196 |
| Both grids on a map of 600×600, with 1,500 dots and lines | 4.6 ms and 29 MB per spawn | 0.02 ms and 1.7 MB |
| The same on 210×210 | 0.7 ms and 3.7 MB | 0.01 ms and 0.6 MB |

The first four rows are from one game of the comparison each, the grids were measured in Node. The third fix was not measured on its own.

Looked at, and left as it is:

- **Coloring skins:** the largest single part of the time outside of drawing, but only when previews are shown. Nearly all of it is the browser reading the picture and turning it into a PNG, not the loop in `tintCanvas()`.
- **Drawing everything on every frame:** normal for a game, and changing it could be visible.
- **Checking the shields of all dots on every frame:** 0.01 ms with 3,000 dots.
- **Searching all dots in the map editor:** only when something is built or connected.

## Comparing two versions

After a change to the client, this shows whether anything else changed with it:

```bash
pnpm compare
```

Then open http://localhost:5199 in any browser. The result appears there and in the terminal, after a minute or two. `compare/run.js` takes the last commit and your working folder, and plays the same 16 games in both: all modes, a phone, tournaments, and both editors. There is no real server, and clock and random numbers are replaced, so every run is the same. After each step, it compares all sprites, the page, the saved settings and what was sent.

| | |
| --- | --- |
| `pnpm compare 9e71eb2` | Compares with another version, here the last one before the cleanup |
| `pnpm compare --games=duel,mobile` | Only some games. `compare/page.js` has the list. |
| `pnpm compare --seeds=0,1,2` | The same games with other random events |

If a change is meant to be visible, the games differ from that step on. The result shows the first lines that are not the same.

It does not notice how fast something is, what the real server does, or how a real phone behaves. Some places of the code never run in these games, about 9% in January 2027. Each player keeps one badge, because a badge that changes while it loads is a known difference (see above).

## Keeping this up to date

A change in `src/` that makes the client more or less like the live one belongs in this file.
