# Skins and maps

Where skins and maps are stored, what is in the files, how they get into the game, and where to configure them.

- [Skins](#skins) belong to the client. They are built into it, so a change needs a new build.
- [Maps](#maps) belong to the server. Maps of your own can be added in the dashboard at any time.

# Skins

## Where everything is

| | |
| --- | --- |
| `skins/<category>/<number>.txt` | One file per skin, with its pictures inside. A name can follow the number: `Toxic/1038-Poison.txt` |
| `skins/categories.json` | Which skins exist, their order, and what the tab "All" shows |
| `skins/build.js` | Turns both into what the client loads. `pnpm dev`, `pnpm build` and `pnpm compare` run it first |
| `skins/unused/` | Kept, but not built: skin 80, `LunarYear`, `YinYang`, and `original-sets.json`, the sets and prices of the original |
| `src/skins/default-skins.js` | Skins 1 to 25, see [below](#skins-1-to-25) |
| `src/skins/skins.js`, `src/skins/skin-selector.js` | Loading and previews; the popup to choose a skin |

Made by the build, and not in git: `src/skins/skins.json`, `src/skins/skin-categories.json` and the pictures in `public/assets/skins/`. Do not edit these, the next build replaces them.

Numbers: 1 to 140 are the skins of the original, 1000 and up are your own. 999 is taken by the skin editor.

## A skin file

The files end in `.txt`, because the skin editor saves them that way, but they contain JSON:

```json
{
  "spec": {
    "base": "my-body",
    "notint": "my-body-details",
    "size": 1,
    "rotors": [
      {
        "img": "my-rotor",
        "x": 0,
        "y": 0,
        "speed": 12.566,
        "size": 0.63,
        "layer": 2,
        "visibility": "0",
        "fixedRotation": false,
        "noRotation": false,
        "tinted": false
      }
    ]
  },
  "images": {
    "my-body": "data:image/webp;base64,…",
    "my-body-details": "data:image/webp;base64,…",
    "my-rotor": "data:image/webp;base64,…"
  }
}
```

**`spec`** describes the helicopter. Pictures are mentioned by their name in `images`.

| Field | |
| --- | --- |
| `base` | The body. It is colored with the color of the player, so it should be light or gray. `""` for none |
| `notint` | Drawn over the body, and keeps its own colors. `""` for none |
| `size` | How large the whole helicopter is drawn; 1 is normal. This is only the look: all skins are equally easy to hit |
| `rotors` | Any number of moving or extra parts, not only rotors |

`base` and `notint` are stretched to a square. The front of the helicopter is on the right side of the picture.

**Each rotor:**

| Field | |
| --- | --- |
| `img` | Name of the picture. It keeps its proportions |
| `x`, `y` | Where its middle is. 0 is the middle of the body, 1 the right or lower edge, -1 the left or upper edge |
| `size` | Its width, compared with the body. A negative number mirrors it |
| `speed` | How fast it turns, in radians per second: one turn per second is 6.283. Positive is counterclockwise, 0 does not turn |
| `layer` | Where it is in the stack at the moment it is added: 0 is below the body, 1 between `base` and `notint`, 2 above both. Every rotor added before it counts, too. Without it, the rotor is on top |
| `visibility` | `0` or empty: always. `1`: only while moving. `2`: only while standing still. May be a number or a text |
| `fixedRotation` | `true`: turns along with the body, and spins on top of that. `false`: spins without caring where the body points. No effect if `speed` is 0; the part is then fixed to the body |
| `noRotation` | `true`: always points the same way on the screen |
| `tinted` | `true`: has the color of the player, like `base` |

Only `img`, `x`, `y`, `speed` and `size` are required.

**`images`** holds the pictures as data addresses, PNG or lossless WebP.

- Nearly all are 256×256.
- WebP is a third of the size of PNG (`cwebp -lossless -z 9 -exact`), and needs iOS 14 or later on iPhones. The build refuses other formats.
- **Names are shared by all skins.** Two skins can use the same picture under the same name. But if the same name stands for two different pictures, one of them silently replaces the other. So give pictures names nobody else has, such as `Poison_Bubble.png` instead of `rotor.png`.
- A picture with a name that is also in the sprite sheets (`public/img/spritesheet9.json` and `spritesheet92.json`) comes from there. To change it, change the sheet.

## `categories.json`

```json
{
  "all": [1, 1000, 1001],
  "categories": [
    { "name": "Harp", "skins": [1000, 1001] },
    { "name": "Paper", "hidden": true, "skins": [123, 124] }
  ]
}
```

| | |
| --- | --- |
| `all` | The skins in the tab "All", in this order. Despite its name, these are only a few: skin 1 and the Harp skins. Every one also has to be in a category |
| `categories` | The tabs, in this order |
| `name` | The text on the tab, and the name of the folder in `skins/` |
| `skins` | The skins of the tab, in this order |
| `hidden` | `true` leaves out the tab. The skins are still built and can be used, for example as random skins of a game |

Files and list have to match. The build stops and says what is wrong if a file is not in the list, a number has no file, a file name does not start with a number, or a number is used twice.

## Adding, changing and removing

**To add a skin:**

1. Draw it in the skin editor (`/?skin-editor`) and download it.
2. Put the file into the folder of a category, named with a number nobody else has: `Toxic/1049-Name.txt`.
3. Add the number to that category in `skins/categories.json`. For a new category, add an entry with the name of the folder.
4. Add the number to `skin_exists()` in `gameserver/src/settings.rs`, so that the dashboard accepts it. `pnpm test` fails if it is missing there.

**To change one,** edit its file, or load it in the skin editor, download it and replace the file. Changed pictures get a new address, so everybody sees them after the next reload.

**To remove one,** take the number out of `categories.json` (also out of `all`) and out of `skin_exists()`, and move the file to `skins/unused/` or delete it. It is then no longer part of the client. For a whole category, it is enough to remove the entry; its folder is ignored. Players who had chosen the skin get the standard helicopter.

Skins 1 to 25 can only be taken out of the list. They stay in the client.

### Skins 1 to 25

Their pictures are in the sprite sheets, and their `spec` is in `src/skins/default-skins.js`, as in the original. The `spec` in their files is not used: the sizes there are different.

## How they are loaded

**While building,** `skins/build.js` saves every picture as a file of its own, named after its contents, such as `a44d7742b395.webp`. It writes two lists, which become part of the client's script:

| | |
| --- | --- |
| `skins.json` | `specs`: the `spec` of every skin, by number. `images`: the file, width and height of every picture, by name |
| `skin-categories.json` | The tab "All" and the categories that are not hidden |

**In the browser:**

1. The two sprite sheets load with the page. Skins 1 to 25 are ready.
2. `addMoreSkins()` adds all others. Their pictures are only known by name and size at this point; nothing is loaded yet.
3. A picture loads when something asks for it the first time: its skin is scrolled into view in the skin list, a player with it appears, or you join a game with it.
4. Until all pictures of a skin are there, the player is shown as the standard helicopter in their color. If a picture cannot be loaded, it stays that way.

Browsers keep the pictures forever, because a changed one has another name.

## Which skin a player has

The chosen skin and color are stored in the browser (`playerSkin` and `playerSkinColor` in the local storage). Joining sends the number of the skin, and the server passes it on to everybody. The server does not check it: a number the client does not know is shown as the standard helicopter.

In a game, the first of these that applies counts:

| | |
| --- | --- |
| Defuse | The skin of the vehicle: `VEHICLE_SKIN` in `gameserver/src/modes.rs` |
| "Only these skins" in the dashboard (FFA, Team, 1v1) | A random one of them, also for hidden skins. Every browser picks by itself, so two people can see the same player with different skins |
| Otherwise | What the player has chosen |

# Maps

## Where they come from

| | Stored in | Known by | Changed by |
| --- | --- | --- | --- |
| **Library** | `gameserver/maps/library/`, one text file each | File name | Editing the files. They are built into the server, so restart it afterwards |
| **Generated** | `gameserver/maps/generated/` | File name | Scripts in `maps/src/` and `pnpm maps`, see [maps/README.md](../maps/README.md). Also built in |
| **Your own** | The database, `data/main.db` | Number | The dashboard, at any time. They get lost if the database does |
| **Open field** | Nowhere, made from the settings | – | Size, height and shape in the settings of FFA and Team |

File names have to be different in both folders, or the server does not build. The title comes from the file name: `map-defuse-castle.txt` is "Castle". If two would be called the same, the second gets a "(2)".

## A map file

One item per line, separated by spaces. The map editor saves and loads the same format. All numbers are in units: two units are one square of the grid, and a helicopter is 1.4 wide. (0, 0) is the upper left corner.

```
MAP_WIDTH 120
MAP_HEIGHT 80
MAP_SHAPE 0
t 0 60 20
t 1 60 60
s 1 10 35.5 0
s 2 101 35.5 0
d 1 50 36
d 2 70 36
d 3 70 44
d 4 50 44
l 1 2
l 2 3
l 3 4
l 4 1
z 1 2 3 4
```

This is a small Defuse map with a gray block in the middle.

| Line | |
| --- | --- |
| `MAP_WIDTH w`, `MAP_HEIGHT h` | Size, from 20 to 5000. 800 if it is missing |
| `MAP_SHAPE n` | 0 rectangle, 1 hexagon, 2 circle. Rectangle if it is missing |
| `d id x y [owner]` | A tower. Without an owner it is gray |
| `l from to [owner]` | A wall between two towers. Without an owner, it belongs to the one of the first tower |
| `z id id id …` | A filled area, as the towers around it |
| `t n x y` | A bomb spot with a radius of 6. The first two lines count, as A and B |
| `s team x y [direction]` | Where a team starts: the upper left corner of an area of 9×9. Team 1 is Blue, 2 is Red. The direction, 0 to 3, is the side with the first places |
| `KOTH x1 y1 x2 y2` | The hill of King of the Hill: a rectangle around the goal, from its upper left to its lower right corner. See [below](#the-hill) |
| `BOMB n x y [radius]`, `SPAWN owner x y` | The same as `t` and `s`, but with a radius, and with the middle of the area and the number of an owner |

Every other line is ignored, so `#` can start a comment.

**Owners:** 1 is gray, 2 is Blue, 3 is Red, and so on up to 13. Gray towers and walls belong to the map. Colored ones are the base of a team, and are left out if that team does not play. Other numbers become gray.

An area that covers 98% of the field or more is left out, because nobody could play there.

### The hill

The `KOTH` line does not make a goal by itself. It marks a rectangle, and the client turns **all gray towers inside of it gold**, with a crown, along with their walls and areas. These towers are the goal, and teams fight over who surrounds them. So:

- Put gray towers where the goal should be. Most maps of the original have a filled block of 4×4 with a fifth tower in the middle. An empty hill shows nothing.
- Draw the rectangle tightly around them. Any other gray tower inside turns gold, too.
- Leave room around the goal, so that teams can build there.
- Name the upper left corner first. The other way around, no tower is inside, as in the original map `Polaris_Final`.

In the map editor, draw the block first, and then click "Edit KOTH Bounds". A test checks that every map of the server with a hill has towers in it.

## Which map for which mode

| Mode | The map must have | Without a map in the settings |
| --- | --- | --- |
| FFA | No bomb spots and no bases | Open field, 800×800 by default |
| Team | No bomb spots. Without bases, teams start anywhere | Open field, 800×800 by default |
| Defuse | At least one bomb spot | `crossing`. By default, the 16 maps of the original are chosen |
| 1v1 | No bomb spots, no hill, no bases. Rectangle, at most 240×240 and 600 towers, both starting places free | `arena`, which is also the default. 50 copies lie side by side |

The dashboard refuses a map that does not fit.

## Configuring them

In the dashboard (`/admin`):

- **Maps:** shows all maps. "Upload files" adds your own. If the name starts with `[ffa]`, `[team]`, `[defuse]` or `[1v1]`, the map is added to that mode right away.
- **Settings → (mode) → Map:** which maps the mode plays, up to 40. Several take turns. For FFA and Team without a map, size and shape of the open field are here, too.
- **Settings → Defuse → Rounds:** map votes, how many maps to vote on, and after how many rounds the map changes.

A change counts from the next game on, in Defuse from the next round. [server.md](server.md#dashboard) has more.

## How they get to the player

The client never loads a map file. Only the map editor reads them.

1. The server reads the map and builds its towers, walls and areas into the game, like those of a player.
2. With every spawn, the client is told width, height and shape.
3. Towers, walls and areas are sent when they come near the screen, in the same messages as those of players. The client recognizes the map by its owner, 1, and draws it gray.
4. The minimap is sent separately, for the whole map.

So a new map never needs a change to the client.

## Making one

- **By hand:** open `/?map-editor`, draw, and download it. Then upload it in the dashboard, or put it into `gameserver/maps/library/` to make it part of the server.
- **With a script:** [maps/README.md](../maps/README.md). This also checks whether everything can be reached.
