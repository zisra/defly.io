# Defly.io Dot & Line Mechanics: Comprehensive Specification & Architecture

> **Notice**: This document details the exact client-side (`src/scripts.js`) and server-side (`server/game/building.ts`, `server/game/combat.ts`, `server/game/geometry.ts`) implementation of towers (dots), walls (lines), and territory zones in Defly.io.

---

## Table of Contents

1. [Core Concepts & Roles](#1-core-concepts--roles)
2. [Network Protocol & Opcodes](#2-network-protocol--opcodes)
3. [Building Controls & Aiming Mechanics](#3-building-controls--aiming-mechanics)
4. [Dot (Tower) Mechanics & Stats](#4-dot-tower-mechanics--stats)
5. [Line (Wall) Mechanics & Snapping](#5-line-wall-mechanics--snapping)
6. [Spatial Validation & Building Errors](#6-spatial-validation--building-errors)
7. [Visual Rendering Pipeline (PIXI.js)](#7-visual-rendering-pipeline-pixijs)
8. [Collision Physics & Combat Interactions](#8-collision-physics--combat-interactions)
9. [Territory Formation, Cycles & Submergence](#9-territory-formation-cycles--submergence)
10. [Architecture & Lifecycle Sequence Diagram](#10-architecture--lifecycle-sequence-diagram)

---

## 1. Core Concepts & Roles

In Defly.io, **Dots** (towers) and **Lines** (walls) are the fundamental building blocks used by players to defend themselves, trap opponents, and claim territory:

- **Dots (Towers)**: Fixed circular nodes placed on the map. They serve as anchor points for connecting wall lines. Towers possess hitpoints (HP), optional energy shields, and can be upgraded or repaired.
- **Lines (Walls)**: Linear barriers connecting two towers belonging to the same player. Walls are completely impervious to bullets (bullets bounce off them) and instantly lethal to enemy helicopters on contact.
- **Zones (Territory)**: Enclosed planar polygons formed when a closed loop (cycle) of 3 or more wall lines is linked. Claiming territory awards points, increases level/XP, and provides passive regeneration to friendly towers within the perimeter.

```
            [Tower Dot 1]
               ● (hp: 1..5, shield: 0/1)
              / \
             /   \  <-- Wall Line (bullet-reflective, enemy-lethal)
            /     \
           /       \
[Tower Dot 2] ●─────● [Tower Dot 3]
              \     /
               \   /  <-- Territory Polygon (alpha: 0.5 fill)
                \ /
                 ●
            [Tower Dot 4]
```

---

## 2. Network Protocol & Opcodes

The game runs at **60 Hz (60 ticks/s)** with an authoritative server. Building actions are initiated by client requests and executed server-side.

### 2.1 Packet Opcodes Summary

| Opcode | Direction           | Name                  | Payload Size              | Purpose                                              |
| ------ | ------------------- | --------------------- | ------------------------- | ---------------------------------------------------- |
| **16** | Client $\to$ Server | `BuildRequest`        | 1 byte                    | Spacebar or left-click build trigger.                |
| **6**  | Server $\to$ Client | `DotCreated`          | 27 bytes                  | Broadcasts placement of a single tower.              |
| **49** | Server $\to$ Client | `BatchDotsCreated`    | $3 + 26 \times N$ bytes   | Bulk tower synchronization on join/respawn.          |
| **7**  | Server $\to$ Client | `LineCreated`         | 25 bytes                  | Broadcasts a new wall connecting two towers.         |
| **50** | Server $\to$ Client | `BatchLinesCreated`   | $3 + 24 \times N$ bytes   | Bulk wall synchronization on join/respawn.           |
| **9**  | Server $\to$ Client | `DotDestroyed`        | 21 bytes                  | Tower killed; cascades line destruction.             |
| **12** | Server $\to$ Client | `ActiveAnchorDot`     | 5 bytes                   | Selects or clears current anchor tower (`0` = none). |
| **22** | Server $\to$ Client | `DotDamaged`          | 9 bytes                   | Tower took bullet/grenade damage (-1 HP).            |
| **30** | Server $\to$ Client | `DotRepaired`         | 10 bytes                  | Restores tower HP & shield (territory regeneration). |
| **5**  | Server $\to$ Client | `BuildingError`       | 2 bytes                   | Triggers on-screen error banner (1 to 5).            |
| **8**  | Server $\to$ Client | `ZoneCreatedAnimated` | $15 + 5L + 4D + 16$ bytes | Territory closed; renders polygon with fade-in.      |
| **15** | Server $\to$ Client | `ZoneRemoveAnimated`  | 5 bytes                   | Territory broken; fades out polygon & deducts score. |
| **32** | Server $\to$ Client | `ZoneRemoveStatic`    | 5 bytes                   | Submerges inner territory without score deduction.   |
| **31** | Server $\to$ Client | `MinimapScanlines`    | $5 + 3 \times S$ bytes    | 96x96 horizontal scanline territory spans.           |

---

### 2.2 Detailed Binary Formats

#### Client $\to$ Server: Opcode 16 (Build)

Sent whenever the player presses `Spacebar` or clicks the mouse button in building mode (`src/scripts.js:7013`).

```
[0]: uint8 = 16
```

#### Server $\to$ Client: Opcode 6 (DotCreated)

Broadcast when a new tower is placed (`src/scripts.js:5194`).

```
[0]:      uint8   = 6           (Opcode)
[1..4]:   int32   = dotId       (Unique entity ID)
[5..8]:   int32   = ownerId     (Player ID)
[9..12]:  float32 = x           (Map X coordinate)
[13..16]: float32 = y           (Map Y coordinate)
[17]:     uint8   = hp          (Current hitpoints: 1..5)
[18]:     uint8   = maxHP       (Max hitpoints: 1..5)
[19..22]: float32 = shieldAppear(1.0 = active shield, 0.0 = none)
[23..26]: int32   = serverTick  (Tick of creation)
```

#### Server $\to$ Client: Opcode 7 (LineCreated)

Broadcast when two towers are linked by a wall (`src/scripts.js:1962`, `src/scripts.js:3730`).

```
[0]:      uint8   = 7           (Opcode)
[1..4]:   int32   = lineId      (Unique line ID)
[5..8]:   int32   = ownerId     (Player ID)
[9..12]:  int32   = dot1Id      (Start tower ID)
[13..16]: int32   = dot2Id      (End tower ID)
[17..20]: int32   = leftZoneId  (Zone ID on left, 0 if empty)
[21..24]: int32   = rightZoneId (Zone ID on right, 0 if empty)
```

#### Server $\to$ Client: Opcode 12 (ActiveAnchorDot)

Informs the client which tower is currently the active building anchor (`src/scripts.js:2109`).

```
[0]:      uint8   = 12          (Opcode)
[1..4]:   int32   = dotId       (Dot ID, or 0 if toggled off)
```

---

## 3. Building Controls & Aiming Mechanics

### 3.1 Target Position Calculation

When a player aims, the helicopter transmits its orientation and aiming distance every frame via Opcode 2:

- `aimDirection` ($\theta$): Angle in radians from helicopter center towards mouse cursor.
- `aimDistance` ($D_{\text{aim}}$): Distance in world units from helicopter center towards mouse cursor.

The target coordinate $(X_t, Y_t)$ is computed using **Skill 4 (Build Range)**:
$$\text{MaxBuildDistance} = \frac{\text{skills}[4]}{2}$$
$$\text{Offset} = \min(D_{\text{aim}}, \text{MaxBuildDistance})$$
$$X_t = \text{clamp}(X_{\text{player}} + \text{Offset} \cdot \cos(\theta), \, R_{\text{dot}}, \, W_{\text{map}} - R_{\text{dot}})$$
$$Y_t = \text{clamp}(Y_{\text{player}} + \text{Offset} \cdot \sin(\theta), \, R_{\text{dot}}, \, H_{\text{map}} - R_{\text{dot}})$$

Where $R_{\text{dot}} = 0.5$ (`DOT_RADIUS`).

```
                Helicopter (Xp, Yp)
                      ▲
                     / \
                    /   \
                     │ ───► aimDirection (θ)
                     │
                     │  Offset = min(aimDistance, skills[4] / 2)
                     ▼
             [Target Point (Xt, Yt)]
                  (Preview Dot)
```

### 3.2 Client-Side Visual Preview

The client renders two predictive guides in the animation loop (`src/scripts.js:8810`):

1. **Ghost Dot (`wz`)**: A semi-transparent sprite placed at $(X_t, Y_t)$ showing where the next tower will land.
2. **Ghost Line (`playerLine`)**: If the player has an active anchor tower (`ownPlayer != null`), a dashed guide line connects the anchor tower to $(X_t, Y_t)$.
   - If the distance exceeds $80\%$ of `lengthOfLine`, the line dynamically shrinks in height and fades out to warn the player that the link is nearing the maximum allowed length:
     $$\text{height} = \left(\frac{1 - \frac{Q}{\text{lengthOfLine}}}{0.2}\right) \cdot d_V$$

---

## 4. Dot (Tower) Mechanics & Stats

### 4.1 Tower Stats & Skill Formulas

| Attribute         | Base Value                    | Skill Affected         | Formula                                                                                  | Max Level               |
| ----------------- | ----------------------------- | ---------------------- | ---------------------------------------------------------------------------------------- | ----------------------- |
| **Radius**        | `0.5`                         | Fixed (`DOT_RADIUS`)   | Constant                                                                                 | -                       |
| **Max HP**        | `1`                           | Skill 6 (Tower Health) | $1 + \min\left(4, \left\lfloor \frac{\text{skills}[6] \times 4}{8} \right\rfloor\right)$ | 5 HP (at Level 8)       |
| **Shield**        | None (`0.0`)                  | Skill 5 (Tower Shield) | $\text{skills}[5] > 0 \,?\, 1.0 : 0.0$                                                   | Active at Level $\ge 1$ |
| **Shield Radius** | $1.709 \times R_{\text{dot}}$ | Fixed constant         | Multiplier `1.709089011247097`                                                           | -                       |

### 4.2 Tower Damage & Shield Mechanics

- **Shield Absorption**: If a tower has an active shield (`shieldAppear === 1.0`), the shield completely absorbs one full projectile hit or explosive blast without decreasing the tower's hitpoints. The shield is stripped (`shieldAppear = 0`), and the server broadcasts Opcode 30 (`DotRepaired`) with shield=0 (`src/scripts.js:2347`, `server/game/combat.ts:184`).
- **Health Depletion**: Once the shield is down, each bullet or explosion damage decreases the tower's HP by 1, broadcasting Opcode 22 (`DotDamaged`).
- **Destruction**: When HP reaches 0:
  1. The server broadcasts Opcode 9 (`DotDestroyed`).
  2. The attacking player is awarded **+10 points** and **+10 XP**.
  3. The client spawns an explosion debris burst (`Hv(...)` in `src/scripts.js:6067`).
  4. All connected lines are instantly severed.
  5. Any territory relying on those lines collapses.

### 4.3 Tower Regeneration in Friendly Territory

Towers positioned inside their owner's territory passively regenerate health and shields:

- Every 60 ticks (1 second), the server inspects all damaged player towers (`hp < maxHP`).
- If `isPointInPolygon(d.x, d.y, zoneVertices)` is true for a friendly active zone, the tower recovers +1 HP (and its shield if unlocked), broadcasting Opcode 30 (`server/game/world.ts:162`).

---

## 5. Line (Wall) Mechanics & Snapping

### 5.1 The Two-Phase Building State Machine

Building follows an anchor-and-link state machine (`server/game/building.ts:500`):

```mermaid
stateDiagram-v2
    [*] --> Idle: Spawn / Respawn

    Idle --> Idle: Click empty space (< DOT_MIN_DIST)\n[Error 2]
    Idle --> AnchorSelected: Click existing own tower\n[Snap to Anchor]
    Idle --> AnchorSelected: Click valid empty space\n[Place Dot 1 -> becomes Anchor]

    AnchorSelected --> Idle: Click on Anchor tower\n[Toggle Anchor Off]
    AnchorSelected --> AnchorSelected: Click existing own tower (within LENGTH_OF_LINE)\n[Link Line -> Destination becomes new Anchor]
    AnchorSelected --> AnchorSelected: Click valid empty space (within LENGTH_OF_LINE)\n[Place Dot 2 & Link Line -> Dot 2 becomes new Anchor]
    AnchorSelected --> AnchorSelected: Invalid distance / line crossing\n[Building Error 1, 3, or 5]
```

### 5.2 Chain Building & Snapping

1. **Snapping to Existing Towers**: If the target $(X_t, Y_t)$ is within `DOT_RADIUS` (0.5 units) of an existing tower owned by the player, the build action snaps directly to that tower instead of creating a new one.
2. **Anchor Advancement**: When a line is successfully linked between `Anchor` and `Destination`, the destination tower immediately becomes the **new active anchor**. This allows players to hold or tap `Spacebar` while flying to lay down continuous walls across the map ("chaining").
3. **Proximity Protection**: Attempting to build too close to any tower (distance $< \text{DOT\_MIN\_DIST} = 2.0$ units, including the currently anchored tower) produces **Building Error 2** (`"Can't build: too close from existing dot"`). The active anchor remains selected and is never cancelled or disconnected.

### 5.3 Intelligent Wall Routing & Sub-Wall Placement (`compute_wall_placement`)

In Defly.io, wall placement is not merely a single direct line segment from anchor to target. The engine features an intelligent routing algorithm (`compute_wall_placement` from `OLD-SENSE.js`) that detects intermediate friendly towers and walls along the ray and automatically sub-divides the wall into connected sub-walls:

```
Definitions:
  • alpha_tower: The existing starting anchor tower.
  • beta_tower:  The current intermediate sub-wall destination.
  • gamma_tower: The ultimate target tower (newly placed or snapped).
```

#### The 9 Rules for Wall Placement:

1. `beta_tower` becomes `gamma_tower`.
2. Starting from `alpha_tower`, check for physical interference (collision) with already existing walls and towers along the ray path towards `beta_tower` (ignoring grey map towers `ownerId === 1`).
3. If there is **no interference** between the current two destination towers, proceed to **Rule 8**.
4. Retrieve the **first interference** along the ray from the player's own team. If there is none (e.g. interference is from an enemy), skip to **Rule 7**.
5. **Intermediate Tower**: If the first interference is a friendly tower $T$:
   - Snap the sub-wall endpoint `beta_tower` to this tower $T$.
   - Place/confirm the sub-wall between `alpha_tower` and $T$.
   - $T$ becomes the new `alpha_tower`, and return to **Rule 1** to route the remainder towards `gamma_tower`.
6. **Intersecting Friendly Wall**: If the first interference is a friendly wall line $W_1 - W_2$:
   - Calculate the exact intersection point $I$.
   - Snap `beta_tower` to whichever endpoint tower of that wall ($W_1$ or $W_2$) is closest to $I$.
   - Return to **Rule 2** to re-evaluate the path towards this snapped tower.
7. **Enemy Obstruction**: If there is interference from an enemy team's towers or walls:
   - The path is blocked. The engine aborts the placement with **Error 1** (`"Can't cross enemy lines"`).
8. **Place Sub-Wall**: Validate that the distance between `alpha_tower` and `beta_tower` $\le \text{LENGTH\_OF\_LINE}$. If valid, place the sub-wall segment (if not already present).
9. **Advance Anchor**: `beta_tower` becomes the new `alpha_tower`. If $\text{alpha} = \text{gamma}$, the routing is complete; otherwise, return to **Rule 1**.

```
 Collinear Tower Routing Example (Anchor at A, placing C to the right of B):

   [Tower A] ══════════════════ [Tower B] ────────────────────► [Tower C]
    (Anchor)                     (Existing)                      (Target)
       │                             │                              │
       └───── Sub-wall 1: A to B ────┴───── Sub-wall 2: B to C ─────┘
              (Already exists)              (Newly placed!)
```

#### What Happens in the Collinear Scenario?

If you build Dot A and Dot B connected by a wall, reselect Dot A as your active anchor, and then build Dot C to the right of B:

1. Under naive geometry, a single direct segment from A to C would collide with Dot B or exceed `LENGTH_OF_LINE`, causing a failure.
2. Under Defly's **Rule 5**, the engine detects Dot B along the ray from A to C.
3. It resolves segment A $\to$ B (already exists, preserved), advances `alpha` to B, and cleanly creates segment B $\to$ C!
4. Dot C is successfully placed, the wall A ─── B ─── C is complete, and the player's anchor cleanly advances to C.

### 5.4 Dynamic Overfly Anchor Switching & Auto-Linking (`checkPlayerPassOverDots`)

When a player flies their helicopter over an existing friendly tower ($dist(P, \text{dot}) \le R_{\text{player}} + R_{\text{dot}} = 1.5$ units):

1. **Anchor Switching**: The player's active anchor immediately switches to this tower, and the server broadcasts Opcode 12 (`ActiveAnchorDot`) to the client.
2. **Auto-Linking Previous Anchor**: If the player was already anchored to another tower and flies over a new friendly tower:
   - The server inspects the distance: both the distance between the two towers and the player's distance to the previous anchor must be $\le \text{LENGTH\_OF\_LINE}$ (20.0 units).
   - If within range, the server runs `compute_wall_placement` to attempt linking them.
   - If the path is valid and not obstructed by enemy lines, the connecting wall(s) are built, broadcast with Opcode 7, and territory cycle detection is run.
   - Regardless of whether a new line could be placed, the active anchor successfully transfers to the tower the player flew over.

### 5.5 Lone Dot Fallback Mechanics

Rather than frustrating the player with hard build rejections when line connections cannot be made, Defly implements a graceful **Lone Dot Fallback**:

1. **Enemy Wall Obstruction**: If a player attempts to build a dot, but an enemy wall cuts across the path making line connection impossible, the server **places the dot anyway as an isolated lone dot** (Opcode 6) and anchors the player to it (Opcode 12), without creating the blocked line.
2. **Exceeding Line Distance**: Line creation is strictly constrained by the distance between the helicopter and the anchor ($dist(P, \text{anchor}) \le \text{LENGTH\_OF\_LINE}$) and target distance. If the player flies past this maximum distance, line creation does not occur. Pressing build places an **isolated lone dot** at the target location and transfers the anchor to it, allowing the player to start a fresh wall chain anywhere on the map.

---

## 6. Spatial Validation & Building Errors

Before committing a dot or line, the server enforces strict physical constraints. If any rule is violated, the action is rejected and an Opcode 5 (`BuildingError`) packet is returned to the client:

```
[0]: uint8 = 5 (Opcode)
[1]: uint8 = errorType (1..5)
```

| Error Code | Error Message (`fD` in `src/scripts.js:4889`) | Geometric Rule / Threshold                                                                                             |
| ---------- | --------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------- |
| **1**      | `"Can't cross enemy lines"`                   | New line segment $(A, B)$ intersects an existing line $(C, D)$ via `linesIntersect(A, B, C, D)`.                       |
| **2**      | `"Can't build: too close from existing dot"`  | Distance to any existing dot $< \text{DOT\_MIN\_DIST} = 2.0$ units.                                                    |
| **3**      | `"Can't build line so long"`                  | Distance between anchor and target $> \text{LENGTH\_OF\_LINE} = 20.0$ units.                                           |
| **4**      | `"Can't build line on existing dot"`          | Line endpoint attempts to place on an already linked dot.                                                              |
| **5**      | `"Can't build dot on existing line"`          | Perpendicular distance from target point to any line segment $\le \text{WALL\_THICKNESS} + 0.4 \times R_{\text{dot}}$. |

```
Invalid Placement Scenarios:

 (1) Crossing Lines         (2) Proximity Violation     (3) Distance Exceeded
    Enemy Line                     Dot 1     Target         Anchor              Target
      │                             ● - - - - ○                ●───────────────────────○
   ───┼─── New Line                 │< 2.0 >│                  │<────── > 20.0 ───────>│
      │                             [Error 2]                          [Error 3]
  [Error 1]
```

---

## 7. Visual Rendering Pipeline (PIXI.js)

### 7.1 Tower Rendering

Each tower is represented on the client as a `PIXI.Sprite` (`src/scripts.js:5207`):

- **Base Sprite**: `F.dot1` (or `F["dot1-enemy"]` if owned by an opponent in FFA).
- **Dimensions**: `width = DOT_RADIUS * 2`, `height = DOT_RADIUS * 2`.
- **Anchor**: `(0.5, 0.5)` (centered on position $x, y$).
- **Tint**: Set to player color (`generateColor(ownerId)`).
- **Shield Sprite**: Placed in `a` container behind/over tower with scale $1.709 \times$ dot size.

### 7.2 Line (Wall) Geometry

Each wall is rendered as a rectangular sprite `F["wall-line"]` positioned between the two dots (`src/scripts.js:3730`):
$$\text{Midpoint} = \left(\frac{x_1 + x_2}{2}, \, \frac{y_1 + y_2}{2}\right)$$
$$\text{Rotation} = \text{atan2}(y_2 - y_1, \, x_2 - x_1)$$
$$\text{Height} = d_V = 0.5 \quad (\text{WALL\_THICKNESS})$$
$$\text{Width} = \sqrt{(x_2 - x_1)^2 + (y_2 - y_1)^2} - (R_{\text{dot1}} + R_{\text{dot2}}) \times 0.9$$

> **Design Rationale**: Subtracting $(R_{\text{dot1}} + R_{\text{dot2}}) \times 0.9$ ensures that the sharp rectangular corners of the wall sprite are tucked cleanly beneath the circular dot sprites, preventing ugly seams or overlapping artifacts.

---

## 8. Collision Physics & Combat Interactions

### 8.1 Player vs Wall Collision

Player collision behavior depends entirely on wall ownership (`server/game/combat.ts:333`):

1. **Friendly Walls**: **Zero collision**. Friendly helicopters fly completely unobstructed over their own walls and territory.
2. **Enemy Walls**: **Lethal**. Touching an enemy wall segment ($dist(P, \text{segment}) \le R_{\text{player}} + \text{WALL\_THICKNESS}$) causes the helicopter to immediately explode:
   - Cause: `DeathCause.WallCrash` (2).
   - Killer credit: Awarded to the wall owner.
   - Bounty: Wall owner receives **+500 points** and **+500 XP**.
   - Client banner: `"You crashed into [Player]'s wall"`.
3. **Map / Admin Walls (`ownerId === 1`)**: **Non-lethal physical barrier**. Players slide along map walls without taking damage (`resolveMapWallCollision` in `server/game/building.ts:200`). Dots connected to map walls share the wall collision capsule; solitary unconnected dots do not collide.

### 8.2 Bullet vs Wall Collision

- **Lines are Invulnerable**: Bullets **cannot** damage or destroy wall lines.
- **Specular Reflection**: When a bullet intersects an enemy wall line segment, it bounces off using standard elastic specular reflection (`server/game/combat.ts:250`):
  $$\vec{v}' = \vec{v} - 2(\vec{v} \cdot \hat{n})\hat{n}$$
  Where $\hat{n}$ is the unit normal vector of the wall segment.
- **Tower Vulnerability**: Only the endpoint towers can be shot and destroyed. Destroying a tower collapses all walls attached to it.

```
                  Bullet Bounce off Wall:
                           \       ^
                   Incident \     / Reflected
                      Ray    \   /    Ray
                              \ /
        ───────────────────────┴─────────────────────── Wall Line
                               ▲ Normal (n)
```

---

## 9. Territory Formation, Cycles & Submergence

### 9.1 Cycle Detection (BFS)

When a line $(D_{\text{start}}, D_{\text{end}})$ is built, the server checks if it closes a cycle:

1. Constructs an adjacency graph from all lines owned by the player.
2. Runs Breadth-First Search (BFS) starting from $D_{\text{end}}$ to locate the shortest existing path back to $D_{\text{start}}$ without using the newly added line.
3. If a path is found, the combination of the path and the new line forms a closed planar polygon.

### 9.2 Area & Scoring

The polygon area is computed using the **Shoelace Formula** (`server/game/geometry.ts:88`):
$$\text{Area} = \frac{1}{2} \left| \sum_{i=0}^{n-1} (x_i y_{i+1} - x_{i+1} y_i) \right|$$

- **Score Awarded**: $\text{Points} = \lceil \text{Area} / 4 \rceil$
- **XP Awarded**: $\text{XP} = \text{Area}$

### 9.3 Non-Overlapping User Territory (Submergence)

In PIXI.js, zones are drawn with `beginFill(color, 0.5)`. If two zones overlap, standard alpha blending renders $0.5 + 0.5 \times (1 - 0.5) = 0.75$, causing the inner area to appear visibly darker.

To maintain visual parity and clean territory rules:

1. **Inner Inside Outer**: If a player builds a new loop entirely inside their own active territory, the new zone is stored in `this.submergedZones`. It is **not** broadcast with Opcode 8 and does not award extra points, preventing double-rendering and darker overlap.
2. **Outer Enclosing Inner**: If a player builds a large perimeter enclosing existing active territory:
   - The enclosed inner zones are submerged into `this.submergedZones`.
   - The server transmits Opcode 15 (`ZoneRemoveAnimated`) to cleanly remove the inner polygons from the client.
   - The outer zone is broadcast with Opcode 8.
   - Net points are awarded only for the newly conquered area ($\text{Area}_{\text{outer}} - \text{Area}_{\text{submerged}}$).
3. **Revival on Wall Breach**: If an enemy shoots and destroys an outer tower:
   - The outer zone collapses (Opcode 15).
   - Intact submerged inner zones that are no longer enclosed are revived to `this.zones` and broadcast with Opcode 8, restoring the player's core territory and score.
4. **Map Zones (`ownerId === 1`) vs User Territory**:
   - **Internal Overlaps**: Map designs intentionally use overlapping semi-transparent polygons with each other for dark shading effects. Map zones do not submerge each other.
   - **Surrounded by Players**: When a regular player's territory encloses a map zone (or its dots), the map zone is submerged (Opcode 15 sent to hide it) so that only the player's territory is displayed.
   - **Automatic Revival**: If the regular player's enclosing zone is destroyed (tower killed or player dies/disconnects), the submerged map zone is immediately revived (Opcode 8) and restored on the map and minimap.

```
       USER TERRITORY                           MAP ZONES (ownerId: 1)
   (Submergence Active)                         (Overlaps Preserved)

┌────────────────────────────┐              ┌────────────────────────────┐
│ Outer Zone (Alpha: 0.5)    │              │ Outer Zone (Alpha: 0.5)    │
│                            │              │                            │
│     ┌────────────────┐     │              │     ┌────────────────┐     │
│     │ Submerged Zone │     │              │     │ Darker Shaded  │     │
│     │ (Not drawn     │     │              │     │ Overlap Region │     │
│     │  on client)    │     │              │     │ (Alpha: 0.75)  │     │
│     └────────────────┘     │              │     └────────────────┘     │
│    (Uniform Brightness)    │              │    (Multi-layer Depth)     │
└────────────────────────────┘              └────────────────────────────┘
```

---

## 10. Architecture & Lifecycle Sequence Diagram

```mermaid
sequenceDiagram
    autonumber
    actor Player as Player Helicopter
    participant Client as PIXI Client (scripts.js)
    participant Server as WS Server (building.ts)
    participant Combat as Combat Manager (combat.ts)

    Note over Player,Client: 1. Aiming & Prediction
    Player->>Client: Move mouse & hold Space
    Client->>Client: Calculate target point & draw ghost preview (playerLine)
    Client->>Server: Opcode 16 (BuildRequest)

    Note over Server: 2. Server Validation & Creation
    Server->>Server: Validate DOT_MIN_DIST, lengthOfLine, & linesIntersect
    alt Valid First Tower
        Server->>Server: Create Dot 1 (hp: 1..5, shield: 0/1)
        Server-->>Client: Opcode 6 (DotCreated)
        Server-->>Player: Opcode 12 (ActiveAnchorDot = Dot 1)
    else Valid Line to Dot 2
        Server->>Server: Create Line (Dot 1 <-> Dot 2)
        Server-->>Client: Opcode 7 (LineCreated)
        Server-->>Player: Opcode 12 (ActiveAnchorDot = Dot 2)
        alt Closes Cycle / Polygon
            Server->>Server: BFS finds cycle; compute Shoelace Area
            alt Player Zone Enclosed / Enclosing
                Server->>Server: Submerge inner zone (no duplicate darkening)
            end
            Server-->>Client: Opcode 8 (ZoneCreatedAnimated)
            Server-->>Client: Opcode 31 (MinimapScanlines)
        end
    else Invalid (e.g. crossing enemy line)
        Server-->>Player: Opcode 5 (BuildingError = 1)
        Client->>Player: Show "Can't cross enemy lines" banner
    end

    Note over Combat,Server: 3. Combat & Destruction
    actor Enemy as Enemy Player
    Enemy->>Combat: Shoots bullet at Tower
    Combat->>Combat: Bullet hits Dot (dist <= DOT_RADIUS + BULLET_RADIUS)
    alt Shield Active
        Combat->>Combat: Shield absorbs hit; shield = 0
        Combat-->>Client: Opcode 30 (DotRepaired, shield: 0)
    else Shield Down
        Combat->>Combat: HP decreases; hp <= 0
        Combat-->>Client: Opcode 9 (DotDestroyed)
        Combat->>Server: destroyDot(dotId)
        Server->>Server: Delete connected lines & dissolve territory
        Server-->>Client: Opcode 15 (ZoneRemoveAnimated)
        opt Intact Submerged Zone Exists
            Server->>Server: Revive inner zone to active zones
            Server-->>Client: Opcode 8 (ZoneCreatedAnimated)
        end
    end
```
