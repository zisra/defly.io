# Generated maps

Each file in `src/` describes one map in a few lines of JavaScript. A script turns them into map files:

```bash
pnpm maps
```

- The results go to `gameserver/maps/generated/`. The maps in `gameserver/maps/library/` are never touched.
- `pnpm maps split-ring` builds a single map.
- `maps/preview.html` shows the maps that were just built. Open it in a browser.
- Maps with a problem are not written. The script says what is wrong and where.
- Deleting a file in `src/` removes its map on the next run.
- [docs/skins.md](../docs/skins.md#a-map-file) describes the map files, and how maps get into a game.

The maps are built into the server, so restart it afterwards (`pnpm dev`, or `pnpm serve`). The dashboard shows them under Maps → Generated. Commit `gameserver/maps/generated/` too: the live server is built from it.

## Two layers

| | Primitives | Abstractions |
| --- | --- | --- |
| Where | Everything under `m.raw` | Everything else |
| What | Single towers, lines and areas | Shapes and the calls that draw them |
| Result | Written to the map file exactly as you say | Towers are shared, blocks merge, symmetry applies |
| Use it for | What the abstractions cannot do | Nearly everything |

Both can be mixed in one map.

## Abstractions

```js
import { map, rect, ring } from '../toolkit.js';

export default map({ mode: 'duel', width: 120, symmetry: 2 }, (m) => {
  m.spawn(-52, 0);
  m.block(ring(0, 0, 30, 3, { gaps: 4, gap: 12 }));
  m.block(rect(-40, -40, 10, 10, { cut: 3 }));
});
```

(0, 0) is the middle, x grows to the right and y down. Angles are in degrees, clockwise. The file name, such as `split-ring.js`, becomes the title "Split Ring".

**Options:** `mode` is `ffa`, `team`, `duel` (1v1) or `defuse`. `width`, `height` (as wide as high if left out) and `shape` (`square`, `hexagon`, `circle`) set the field.

**Symmetry** repeats everything you draw: `mirror` (left and right), `flip` (top and bottom), `both`, or a number of turns around the middle. Copies of a base or spawn belong to the next team, so draw only the first.

| On the map | |
| --- | --- |
| `m.block(shape)` | Solid gray. Blocks that meet become one |
| `m.cut(shape)` | Takes a shape out of the blocks drawn before: doors, rooms, holes |
| `m.wall(points, { closed, team })` | A thin wall |
| `m.base(shape, { team })` | Where a team starts in Team. A team can have several |
| `m.spawn(x, y, { team })` | Where a team starts in 1v1 and Defuse, 9×9 |
| `m.bomb(x, y)` | A bomb spot; Defuse needs two. Red (team 2) plants, Blue (team 1) defends and should start closer |
| `m.hill(shape)` | The goal of King of the Hill: a gray block with a tower in the middle, which turns gold in the game. 4×4 in the middle of the map if you name no shape; `m.at` puts it elsewhere. Only one |
| `m.scatter({ count, gap, seed }, (x, y, next) => shape)` | Blocks at random places, away from everything drawn before |
| `m.once((m) => …)` | Draws without the symmetry |
| `m.at({ x, y, angle, scale, flip }, (m) => …)` | Draws a piece somewhere else, so that you can design it once and use it often |

| Shapes | |
| --- | --- |
| `rect(x, y, w, h, { angle, cut })` | Rectangle around (x, y); `cut` takes off the corners |
| `ngon(x, y, r, sides, { angle })` | Triangle, hexagon, near-circle |
| `star(x, y, r, inner, tips, { angle })` | Star |
| `rock(x, y, r, { seed, corners, rough })` | Uneven rock |
| `ring(x, y, r, thick, { gaps, gap, angle })` | Broken ring |
| `bar(points, thick, { taper })` | Makes a line thick; `taper` narrows both ends, for leaves and crescents |
| `around(count, shape, { angle })` | Copies of a shape, turned around the middle: petals, columns, gears |
| `arc(x, y, r, from, to, { steps })`, `curve(points, { steps })` | Lines for `bar` and `m.wall` |
| `maze(x, y, w, h, { cell, seed, loops })` | Inner walls of a maze, for `m.wall` |
| `cave(x, y, w, h, { cell, seed, fill })` | `{ space, pillars }` of a cave. `m.block` the rock, `m.cut(space)`, then `m.block(pillars)` |
| `place(shape, { x, y, angle, scale, flip })` | Moves, turns or resizes a shape |

A shape is a list of `[x, y]` points, so you can write your own. `random(seed)` gives random numbers that stay the same.

## Primitives

| | |
| --- | --- |
| `m.raw.dot(x, y, { team })` | One tower. Returns it for the calls below |
| `m.raw.line(a, b, { team })` | One line between two towers |
| `m.raw.area([a, b, c])` | Fills the area between towers, and adds missing lines |

`team` 0, or none, is gray. Symmetry, `m.once` and `m.at` do not apply. Lines are not split where they cross something; the build warns about that.

```js
const [a, b] = [m.raw.dot(0, 0), m.raw.dot(12, 5)];
m.raw.line(a, b);
```

## What is checked

- Everything is inside of the field, no area is closed off, and there are at most 3000 towers. These three can be allowed for a map: `allow: ["outside", "closed", "towers"]` in its options turns them into warnings.
- Every spawn, bomb and base can be reached, and the hill has 6 free units on every side.
- The map has what its mode needs. 1v1 maps are square-cornered, at most 240×240, with up to 600 towers.
- Warnings, which do not stop the build: ways narrower than 4 units, 1v1 players who see each other from the start, and Defuse maps where Red starts closer to the bombs than Blue.

The checks do not tell whether a map is fun or fair. Look at the preview, and play it.

## Asking an AI for maps

> Read maps/README.md and the examples in maps/src. Write three new Defuse maps with different ideas, run `pnpm maps`, fix every problem and warning, and look at maps/preview.html before you finish.

Useful sizes: a helicopter is 1.4 units wide. The included maps are 120–150 wide for 1v1, about 200×140 for Defuse and 400–500 for FFA and Team.
