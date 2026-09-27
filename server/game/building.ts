import {
  BUILD_COOLDOWN_TICKS,
  calculateBuildRange,
  calculateTowerMaxHP,
  calculateTowerShieldRatio,
  DOT_MIN_DIST,
  DOT_RADIUS,
  DOT_TO_LINE_MIN_DIST,
  DOT_TO_MAP_WALL_MIN_DIST,
  LENGTH_OF_LINE,
  MAP_HEIGHT,
  MAP_SHAPE,
  MAP_WIDTH,
  MAX_ROUTED_WALL_DISTANCE,
  PLAYER_SIZE,
  TOWER_SELECTION_RADIUS,
  WALL_THICKNESS,
} from "../constants/game";
import {
  MapShape,
  type Dot,
  type Line,
  type Player,
  type Zone,
} from "../constants/types";
import {
  calculatePolygonArea,
  clampToMapShape,
  consolidateMinimapSpans,
  distPointToSegment,
  isPointInPolygon,
  isPointInsideMapShape,
  isPolygonInsidePolygon,
  linesIntersect,
  rasterizePolygonToMinimapSpans,
  type Point,
} from "./geometry";
import {
  createActiveAnchorDotPacket,
  createBuildingErrorPacket,
  createDotPacket,
  createDotRepairedPacket,
  createLinePacket,
  createMinimapScanlinesPacket,
  createZonePacket,
  createZoneRemovePacket,
} from "../network/packets";

export interface MapWallSegment {
  lineId: number;
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
}

export class BuildingManager {
  public dots = new Map<number, Dot>();
  public lines = new Map<number, Line>();
  public zones = new Map<number, Zone>();
  public submergedZones = new Map<number, Zone>();

  public mapWidth: number = MAP_WIDTH;
  public mapHeight: number = MAP_HEIGHT;
  public mapShape: MapShape = MAP_SHAPE;

  public mapMinimapSpans: { y: number; x1: number; x2: number }[] = [];

  private nextDotId = 100;
  private nextLineId = 100;
  private nextZoneId = 100;

  private mapWallGrid = new Map<string, MapWallSegment[]>();
  private readonly wallCellSize = 10;

  constructor() {}

  public setMapDimensions(
    width: number,
    height: number,
    shape: MapShape = MAP_SHAPE,
  ): void {
    this.mapWidth = width;
    this.mapHeight = height;
    this.mapShape = shape;
  }

  /**
   * Loads map geometry and sets entity ID counters above map IDs to prevent conflicts.
   */
  public loadMapGeometry(
    dots: Dot[],
    lines: Line[],
    zones: Zone[],
    mapWidth?: number,
    mapHeight?: number,
    mapShape?: MapShape,
  ): void {
    if (mapWidth !== undefined) this.mapWidth = mapWidth;
    if (mapHeight !== undefined) this.mapHeight = mapHeight;
    if (mapShape !== undefined) this.mapShape = mapShape;

    this.dots.clear();
    this.lines.clear();
    this.zones.clear();
    this.submergedZones.clear();

    const zoneDotIdsWithZone = new Set<number>();
    for (const z of zones) {
      if (z.ownerId === 1 && z.dotIds) {
        for (const id of z.dotIds) {
          zoneDotIdsWithZone.add(id);
        }
      }
    }

    let maxDotId = 0;
    for (const d of dots) {
      if (d.ownerId === 1 && zoneDotIdsWithZone.has(d.dotId)) {
        d.shieldAppear = 1.0;
        d.baseShieldAppear = 1.0;
      }
      this.dots.set(d.dotId, d);
      if (d.dotId > maxDotId) maxDotId = d.dotId;
    }

    let maxLineId = 0;
    for (const l of lines) {
      this.lines.set(l.lineId, l);
      if (l.lineId > maxLineId) maxLineId = l.lineId;
    }

    let maxZoneId = 0;
    for (const z of zones) {
      this.zones.set(z.zoneId, z);
      if (z.zoneId > maxZoneId) maxZoneId = z.zoneId;
    }

    // If any non-map zone is enclosed by a gray map zone, submerge it so it doesn't show
    for (const z of [...this.zones.values()]) {
      if (z.ownerId !== 1 && this.isZoneEnclosed(z)) {
        this.zones.delete(z.zoneId);
        this.submergedZones.set(z.zoneId, z);
      }
    }

    this.nextDotId = Math.max(10000, maxDotId + 1);
    this.nextLineId = Math.max(10000, maxLineId + 1);
    this.nextZoneId = Math.max(10000, maxZoneId + 1);

    this.buildMapWallIndex();

    // Precompute consolidated minimap spans for admin/map zones (ownerId === 1)
    const rawMapSpans: { y: number; x1: number; x2: number }[] = [];
    for (const z of this.zones.values()) {
      if (z.ownerId === 1 && z.dotIds) {
        const vertices = z.dotIds
          .map((id) => this.dots.get(id))
          .filter(Boolean)
          .map((d) => ({ x: d!.x, y: d!.y }));
        rawMapSpans.push(
          ...rasterizePolygonToMinimapSpans(
            vertices,
            this.mapWidth,
            this.mapHeight,
          ),
        );
      }
    }
    this.mapMinimapSpans = consolidateMinimapSpans(rawMapSpans);

    console.log(
      `[BuildingManager] Loaded map: ${dots.length} dots, ${lines.length} lines, ${zones.length} zones. Consolidated map minimap spans: ${this.mapMinimapSpans.length}. Next IDs: dot=${this.nextDotId}, line=${this.nextLineId}, zone=${this.nextZoneId}`,
    );
  }

  public getMinimapSpansForOwner(
    ownerId: number,
  ): { y: number; x1: number; x2: number }[] {
    if (ownerId === 1 && this.mapMinimapSpans.length > 0) {
      return this.mapMinimapSpans;
    }
    const allSpans: { y: number; x1: number; x2: number }[] = [];
    for (const z of this.zones.values()) {
      if (z.ownerId === ownerId && z.dotIds) {
        const vertices = z.dotIds
          .map((id) => this.dots.get(id))
          .filter(Boolean)
          .map((d) => ({ x: d!.x, y: d!.y }));
        allSpans.push(
          ...rasterizePolygonToMinimapSpans(
            vertices,
            this.mapWidth,
            this.mapHeight,
          ),
        );
      }
    }
    return consolidateMinimapSpans(allSpans);
  }

  /**
   * Returns a complete snapshot of all minimap spans across map walls and all player territories.
   * Suitable for sending Opcode 37 to newly joined / respawned players.
   */
  public getFullMinimapSpans(): {
    ownerId: number;
    y: number;
    x1: number;
    x2: number;
  }[] {
    const allSpans: {
      ownerId: number;
      y: number;
      x1: number;
      x2: number;
    }[] = [];

    // 1. Map walls (ownerId === 1)
    for (const s of this.mapMinimapSpans) {
      allSpans.push({
        ownerId: 1,
        y: s.y,
        x1: s.x1,
        x2: s.x2,
      });
    }

    // 2. All distinct player zone owners
    const playerOwners = new Set<number>();
    for (const z of this.zones.values()) {
      if (z.ownerId !== 1) {
        playerOwners.add(z.ownerId);
      }
    }

    for (const ownerId of playerOwners) {
      const ownerSpans = this.getMinimapSpansForOwner(ownerId);
      for (const s of ownerSpans) {
        allSpans.push({
          ownerId,
          y: s.y,
          x1: s.x1,
          x2: s.x2,
        });
      }
    }

    return allSpans;
  }

  private addMapWallSegment(
    lineId: number,
    x1: number,
    y1: number,
    x2: number,
    y2: number,
  ): void {
    const minX = Math.min(x1, x2);
    const maxX = Math.max(x1, x2);
    const minY = Math.min(y1, y2);
    const maxY = Math.max(y1, y2);
    const seg: MapWallSegment = {
      lineId,
      x1,
      y1,
      x2,
      y2,
      minX,
      maxX,
      minY,
      maxY,
    };

    const startX = Math.floor((minX - 1) / this.wallCellSize);
    const endX = Math.floor((maxX + 1) / this.wallCellSize);
    const startY = Math.floor((minY - 1) / this.wallCellSize);
    const endY = Math.floor((maxY + 1) / this.wallCellSize);

    for (let x = startX; x <= endX; x++) {
      for (let y = startY; y <= endY; y++) {
        const key = `${x},${y}`;
        let cell = this.mapWallGrid.get(key);
        if (!cell) {
          cell = [];
          this.mapWallGrid.set(key, cell);
        }
        cell.push(seg);
      }
    }
  }

  public buildMapWallIndex(): void {
    this.mapWallGrid.clear();
    for (const l of this.lines.values()) {
      if (l.ownerId === 1) {
        const d1 = this.dots.get(l.dot1Id);
        const d2 = this.dots.get(l.dot2Id);
        if (d1 && d2) {
          this.addMapWallSegment(l.lineId, d1.x, d1.y, d2.x, d2.y);
        }
      }
    }
  }

  public queryMapWalls(px: number, py: number): MapWallSegment[] {
    if (this.mapWallGrid.size === 0) return [];
    const cx = Math.floor(px / this.wallCellSize);
    const cy = Math.floor(py / this.wallCellSize);
    const seen = new Set<number>();
    const result: MapWallSegment[] = [];

    for (let x = cx - 1; x <= cx + 1; x++) {
      for (let y = cy - 1; y <= cy + 1; y++) {
        const cell = this.mapWallGrid.get(`${x},${y}`);
        if (cell) {
          for (const s of cell) {
            if (!seen.has(s.lineId)) {
              seen.add(s.lineId);
              result.push(s);
            }
          }
        }
      }
    }
    return result;
  }

  /**
   * Returns the ordered polygon vertices for a given zone.
   */
  public getZoneVertices(zone: Zone): Point[] {
    if (!zone.dotIds || zone.dotIds.length < 3) return [];
    const vertices: Point[] = [];
    for (const id of zone.dotIds) {
      const d = this.dots.get(id);
      if (d) {
        vertices.push({ x: d.x, y: d.y });
      }
    }
    return vertices;
  }

  /**
   * Checks whether a point (x, y) is inside the given zone's polygon,
   * optionally checking clearance from its perimeter edges by `margin`.
   */
  public isPointInsideZone(
    x: number,
    y: number,
    zone: Zone,
    margin = 0,
  ): boolean {
    if (zone.bounds) {
      if (
        x < zone.bounds.minX - margin ||
        x > zone.bounds.maxX + margin ||
        y < zone.bounds.minY - margin ||
        y > zone.bounds.maxY + margin
      ) {
        return false;
      }
    }
    const vertices = this.getZoneVertices(zone);
    if (vertices.length < 3) return false;

    if (isPointInPolygon(x, y, vertices)) {
      return true;
    }

    if (margin > 0) {
      for (let i = 0; i < vertices.length; i++) {
        const p1 = vertices[i];
        const p2 = vertices[(i + 1) % vertices.length];
        if (distPointToSegment(x, y, p1.x, p1.y, p2.x, p2.y) < margin) {
          return true;
        }
      }
    }
    return false;
  }

  /**
   * Checks whether a point (x, y) is inside any grayed-out territory (ownerId === 1),
   * optionally checking clearance by `margin`.
   */
  public isPointInsideGrayedOutTerritory(
    x: number,
    y: number,
    margin = 0,
  ): boolean {
    for (const z of this.zones.values()) {
      if (z.ownerId === 1) {
        if (this.isPointInsideZone(x, y, z, margin)) {
          return true;
        }
      }
    }
    return false;
  }

  /**
   * Resolves sliding collision against admin/map walls (ownerId === 1) and dots connected to them.
   * Individual unconnected dots have no wall lines and do not collide.
   */
  public resolveMapWallCollision(
    player: Player,
    oldX: number,
    oldY: number,
    radius = 0.503644095, // Matches client (kz / GV) * QV
    iterations = 3,
  ): void {
    const candidateWalls = this.queryMapWalls(player.x, player.y);
    if (candidateWalls.length === 0) return;

    const pOld = { x: oldX, y: oldY };

    for (let iter = 0; iter < iterations; iter++) {
      let collided = false;

      for (const w of candidateWalls) {
        // 1. Swept collision check: did player cross wall segment?
        if (
          linesIntersect(
            pOld,
            { x: player.x, y: player.y },
            { x: w.x1, y: w.y1 },
            { x: w.x2, y: w.y2 },
          )
        ) {
          player.x = oldX;
          player.y = oldY;
        }

        // 2. Distance check to capsule (covers segment and connected endpoint dots)
        const vx = w.x2 - w.x1;
        const vy = w.y2 - w.y1;
        const len2 = vx * vx + vy * vy;
        let t = 0;
        if (len2 > 1e-8) {
          t = ((player.x - w.x1) * vx + (player.y - w.y1) * vy) / len2;
          t = Math.max(0, Math.min(1, t));
        }
        const lx = w.x1 + t * vx;
        const ly = w.y1 + t * vy;

        const dx = player.x - lx;
        const dy = player.y - ly;
        const dist = Math.hypot(dx, dy);

        if (dist < radius) {
          collided = true;
          let nx = 0;
          let ny = 0;
          if (dist > 1e-6) {
            nx = dx / dist;
            ny = dy / dist;
          } else {
            const segLen = Math.sqrt(len2);
            nx = -vy / (segLen || 1);
            ny = vx / (segLen || 1);
            if ((oldX - lx) * nx + (oldY - ly) * ny < 0) {
              nx = -nx;
              ny = -ny;
            }
          }

          const penetration = radius - dist;
          player.x += nx * penetration;
          player.y += ny * penetration;

          // Slide velocity: cancel velocity component directed into the wall
          const vDot = player.sx * nx + player.sy * ny;
          if (vDot < 0) {
            player.sx -= vDot * nx;
            player.sy -= vDot * ny;
          }
        }
      }

      if (!collided) break;
    }
  }

  /**
   * Resets or clears all entities.
   */
  public clear(): void {
    this.dots.clear();
    this.lines.clear();
    this.zones.clear();
    this.submergedZones.clear();
    this.mapWallGrid.clear();
    this.mapMinimapSpans = [];
  }

  /**
   * Remove all dots, lines, and zones belonging to a player (e.g. on death/disconnect).
   */
  public removePlayerGeometry(
    playerId: number,
    broadcast?: (buf: ArrayBuffer) => void,
  ): {
    dotIds: number[];
    lineIds: number[];
    zoneIds: number[];
  } {
    const dotIds: number[] = [];
    const lineIds: number[] = [];
    const zoneIds: number[] = [];

    // Collect zones
    for (const [id, z] of this.zones) {
      if (z.ownerId === playerId) {
        zoneIds.push(id);
        if (broadcast && z.dotIds && z.dotIds.length >= 3) {
          const vertices = z.dotIds
            .map((did) => this.dots.get(did))
            .filter(Boolean)
            .map((d) => ({ x: d!.x, y: d!.y }));
          if (vertices.length >= 3) {
            const spans = rasterizePolygonToMinimapSpans(
              vertices,
              this.mapWidth,
              this.mapHeight,
              96,
            );
            if (spans.length > 0) {
              broadcast(createMinimapScanlinesPacket(-playerId, spans));
            }
          }
        }
        this.zones.delete(id);
      }
    }

    // Collect submerged zones belonging to this player
    for (const [id, z] of this.submergedZones) {
      if (z.ownerId === playerId) {
        this.submergedZones.delete(id);
      }
    }

    // Collect lines
    for (const [id, l] of this.lines) {
      if (l.ownerId === playerId) {
        lineIds.push(id);
        this.lines.delete(id);
      }
    }

    // Collect dots
    for (const [id, d] of this.dots) {
      if (d.ownerId === playerId) {
        dotIds.push(id);
        this.dots.delete(id);
      }
    }

    if (broadcast) {
      this.reviveSubmergedZones(broadcast);
      this.updateSurroundedDots(broadcast);
    }

    return { dotIds, lineIds, zoneIds };
  }

  /**
   * Checks whether a zone is enclosed by any currently active zone.
   * - Map zones and player zones are enclosed if inside ANY active player's zone.
   */
  public isZoneEnclosed(subZone: Zone): boolean {
    if (!subZone.dotIds) return false;
    const subVertices = subZone.dotIds
      .map((id) => this.dots.get(id))
      .filter(Boolean)
      .map((d) => ({ x: d!.x, y: d!.y }));
    if (subVertices.length < 3) return false;

    for (const activeZone of this.zones.values()) {
      if (!activeZone.dotIds) continue;
      if (activeZone.zoneId === subZone.zoneId) continue;
      // Map zones don't enclose each other, but map zones DO enclose player zones
      if (activeZone.ownerId === 1 && subZone.ownerId === 1) continue;

      const activeVertices = activeZone.dotIds
        .map((id) => this.dots.get(id))
        .filter(Boolean)
        .map((d) => ({ x: d!.x, y: d!.y }));
      if (activeVertices.length < 3) continue;

      if (
        isPolygonInsidePolygon(subVertices, activeVertices) ||
        subVertices.every((p) => isPointInPolygon(p.x, p.y, activeVertices))
      ) {
        return true;
      }
    }

    return false;
  }

  /**
   * Updates surrounded status for all dots.
   * If an enemy dot is inside an active player zone, its shield and tower health are removed (1 HP, 0 shield).
   * When no longer surrounded, its original tower health and shield rotation are restored.
   */
  public updateSurroundedDots(broadcast: (buf: ArrayBuffer) => void): void {
    for (const d of this.dots.values()) {
      let isSurroundedNow = false;

      for (const z of this.zones.values()) {
        if (!z.dotIds) continue;
        if (z.ownerId === d.ownerId) continue; // Friendly territory does not remove tower stats
        if (z.ownerId === 1) continue; // Map zones don't surround dots

        const vertices = z.dotIds
          .map((id) => this.dots.get(id))
          .filter(Boolean)
          .map((pt) => ({ x: pt!.x, y: pt!.y }));
        if (vertices.length < 3) continue;

        if (isPointInPolygon(d.x, d.y, vertices)) {
          isSurroundedNow = true;
          break;
        }
      }

      if (isSurroundedNow && !d.isSurrounded) {
        d.isSurrounded = true;
        if (d.baseMaxHP === undefined) d.baseMaxHP = d.maxHP;
        if (d.baseShieldAppear === undefined)
          d.baseShieldAppear = d.shieldAppear;

        d.maxHP = 1;
        d.hp = Math.min(d.hp, 1);
        d.shieldAppear = 0.0;
        broadcast(createDotRepairedPacket(d.dotId, 1, 0.0));
      } else if (!isSurroundedNow && d.isSurrounded) {
        d.isSurrounded = false;
        const restoredMaxHP = d.baseMaxHP !== undefined ? d.baseMaxHP : d.maxHP;
        const restoredShield =
          d.baseShieldAppear !== undefined
            ? d.baseShieldAppear
            : d.shieldAppear;

        d.maxHP = restoredMaxHP;
        d.hp = restoredMaxHP;
        d.shieldAppear = restoredShield;
        broadcast(
          createDotRepairedPacket(d.dotId, restoredMaxHP, restoredShield),
        );
      }
    }
  }

  /**
   * Revives eligible submerged zones whose enclosing active zone was destroyed.
   */
  public reviveSubmergedZones(broadcast: (buf: ArrayBuffer) => void): void {
    const candidateRevivals: Zone[] = [];
    for (const [subZoneId, subZone] of this.submergedZones) {
      const allDotsExist = subZone.dotIds?.every((id) => this.dots.has(id));
      const allLinesExist = subZone.lines.every((l) =>
        this.lines.has(l.lineId),
      );
      if (!allDotsExist || !allLinesExist) {
        this.submergedZones.delete(subZoneId);
        continue;
      }

      if (!this.isZoneEnclosed(subZone)) {
        candidateRevivals.push(subZone);
      }
    }

    // Sort candidate revivals by area descending (revive outermost first)
    candidateRevivals.sort((a, b) => b.areaScore - a.areaScore);

    for (const cand of candidateRevivals) {
      if (!this.isZoneEnclosed(cand)) {
        this.submergedZones.delete(cand.zoneId);
        this.zones.set(cand.zoneId, cand);
        broadcast(createZonePacket(cand, true));

        const candVertices = cand
          .dotIds!.map((id) => this.dots.get(id))
          .filter(Boolean)
          .map((d) => ({ x: d!.x, y: d!.y }));

        const spans = rasterizePolygonToMinimapSpans(
          candVertices,
          this.mapWidth,
          this.mapHeight,
          96,
        );
        if (spans.length > 0) {
          broadcast(createMinimapScanlinesPacket(cand.ownerId, spans));
        }
      }
    }
  }

  /**
   * Destroy a single dot and its attached lines/zones.
   */
  public destroyDot(
    dotId: number,
    broadcast: (buf: ArrayBuffer) => void,
  ): { affectedPlayerIds: Set<number> } {
    const affectedPlayerIds = new Set<number>();
    const dot = this.dots.get(dotId);
    if (!dot || dot.ownerId === 1) return { affectedPlayerIds };

    affectedPlayerIds.add(dot.ownerId);
    const dotCoord = { x: dot.x, y: dot.y };
    this.dots.delete(dotId);

    // Find and remove all attached lines
    const removedLineIds: number[] = [];
    for (const [lineId, line] of this.lines) {
      if (line.dot1Id === dotId || line.dot2Id === dotId) {
        removedLineIds.push(lineId);
        affectedPlayerIds.add(line.ownerId);
        this.lines.delete(lineId);
      }
    }

    // Find and remove any zones that depended on the removed lines or dot
    const removedZoneIds: number[] = [];
    for (const [zoneId, zone] of this.zones) {
      const usesDot = zone.dotIds?.includes(dotId);
      const usesLine = zone.lines.some((l) =>
        removedLineIds.includes(l.lineId),
      );
      if (usesDot || usesLine) {
        removedZoneIds.push(zoneId);
        affectedPlayerIds.add(zone.ownerId);

        // Clear broken territory on minimap: rasterize polygon to minimap scanlines and broadcast Opcode 31 with ownerId = 0
        if (zone.dotIds && zone.dotIds.length >= 3) {
          const vertices = zone.dotIds
            .map((id) => (id === dotId ? dotCoord : this.dots.get(id)))
            .filter(Boolean)
            .map((d) => ({ x: d!.x, y: d!.y }));
          if (vertices.length >= 3) {
            const spans = rasterizePolygonToMinimapSpans(
              vertices,
              this.mapWidth,
              this.mapHeight,
              96,
            );
            if (spans.length > 0) {
              broadcast(createMinimapScanlinesPacket(-zone.ownerId, spans));
            }
          }
        }

        this.zones.delete(zoneId);
        broadcast(createZoneRemovePacket(zoneId, false));
      }
    }

    // Clean up submerged zones that depended on the removed lines or dot
    for (const [subZoneId, subZone] of this.submergedZones) {
      const usesDot = subZone.dotIds?.includes(dotId);
      const usesLine = subZone.lines.some((l) =>
        removedLineIds.includes(l.lineId),
      );
      if (usesDot || usesLine) {
        this.submergedZones.delete(subZoneId);
      }
    }

    // Revive eligible submerged zones whose enclosing active zone was destroyed
    this.reviveSubmergedZones(broadcast);
    this.updateSurroundedDots(broadcast);

    return { affectedPlayerIds };
  }

  /**
   * Checks if a player's helicopter passes over any friendly dot.
   * If so, switches active anchor to that dot, and attempts to link
   * a line to the previous anchor if one existed and connection is valid.
   */
  public checkPlayerPassOverDots(
    player: Player,
    broadcast: (buf: ArrayBuffer) => void,
    sendToPlayer: (buf: ArrayBuffer) => void,
    onScoreEarned: (playerId: number, points: number, xp: number) => void,
  ): void {
    if (!player.alive) return;

    // Calculate build range reticle position according to Skill 4 (Build range)
    const buildDistance = calculateBuildRange(player.skills[4]);
    const offset =
      player.aimDistance > 0
        ? Math.min(player.aimDistance, buildDistance)
        : buildDistance;
    const rawCursorX = player.x + offset * Math.cos(player.aimDirection);
    const rawCursorY = player.y + offset * Math.sin(player.aimDirection);
    const cursor = clampToMapShape(
      rawCursorX,
      rawCursorY,
      this.mapShape,
      this.mapWidth,
      this.mapHeight,
    );
    const cursorX = cursor.x;
    const cursorY = cursor.y;

    for (const d of this.dots.values()) {
      if (d.ownerId !== player.playerId) continue;
      if (d.dotId === player.activeAnchorDotId) continue;

      const distCursor = Math.hypot(cursorX - d.x, cursorY - d.y);

      // Touching is evaluated ONLY at the build range position (whether fully extended or not)
      if (distCursor <= 1.5) {
        // Build range touched friendly dot d
        if (player.activeAnchorDotId !== null) {
          const oldAnchor = this.dots.get(player.activeAnchorDotId);
          if (oldAnchor && oldAnchor.ownerId === player.playerId) {
            const distBetween = Math.hypot(
              oldAnchor.x - d.x,
              oldAnchor.y - d.y,
            );

            // Only attempt line if not past LENGTH_OF_LINE
            if (distBetween <= LENGTH_OF_LINE) {
              const routing = this.computeWallPlacement(
                oldAnchor,
                d,
                player.playerId,
              );
              if (routing.success && routing.subWalls.length > 0) {
                for (const sw of routing.subWalls) {
                  const newLine: Line = {
                    lineId: this.nextLineId++,
                    ownerId: player.playerId,
                    dot1Id: sw.from.dotId,
                    dot2Id: sw.to.dotId,
                    leftZoneId: 0,
                    rightZoneId: 0,
                  };
                  this.lines.set(newLine.lineId, newLine);
                  broadcast(createLinePacket(newLine));
                  this.checkForCycles(
                    player,
                    sw.from.dotId,
                    sw.to.dotId,
                    newLine,
                    broadcast,
                    onScoreEarned,
                  );
                }
              }
            }
          }
        }

        // Switch anchor to d
        player.activeAnchorDotId = d.dotId;
        sendToPlayer(createActiveAnchorDotPacket(d.dotId));
        break;
      }
    }
  }

  /**
   * Handles building a dot or linking a line when player triggers Opcode 16.
   */
  public handleBuild(
    player: Player,
    serverTick: number,
    broadcast: (buf: ArrayBuffer) => void,
    sendToPlayer: (buf: ArrayBuffer) => void,
    onScoreEarned: (playerId: number, points: number, xp: number) => void,
  ): void {
    if (!player.alive) return;

    // Build or repair cooldown: 5 ticks (~0.0833s)
    if (
      player.lastBuildTick !== undefined &&
      serverTick - player.lastBuildTick < BUILD_COOLDOWN_TICKS
    ) {
      return;
    }
    player.lastBuildTick = serverTick;

    // Calculate placement offset according to Skill 4 (Build range: n / 2)
    const buildDistance = calculateBuildRange(player.skills[4]);
    const offset =
      player.aimDistance > 0
        ? Math.min(player.aimDistance, buildDistance)
        : buildDistance;

    const rawTargetX = player.x + offset * Math.cos(player.aimDirection);
    const rawTargetY = player.y + offset * Math.sin(player.aimDirection);

    // Clamp to map boundary so building on the edge of the circle and square works seamlessly
    // and never creates dots outside the map (matching client aD(l) clamping behavior)
    const targetPos: Point = clampToMapShape(
      rawTargetX,
      rawTargetY,
      this.mapShape,
      this.mapWidth,
      this.mapHeight,
    );

    // Check if player clicked near their currently active anchor to repair / upgrade it
    const currentAnchor =
      player.activeAnchorDotId !== null
        ? this.dots.get(player.activeAnchorDotId)
        : null;
    if (currentAnchor && currentAnchor.ownerId === player.playerId) {
      const distTarget = Math.hypot(
        currentAnchor.x - targetPos.x,
        currentAnchor.y - targetPos.y,
      );
      if (distTarget <= TOWER_SELECTION_RADIUS) {
        const calcMaxHP = calculateTowerMaxHP(player.skills[6]);
        const calcShield = calculateTowerShieldRatio(player.skills[5]);
        currentAnchor.baseMaxHP = Math.max(
          currentAnchor.baseMaxHP || 1,
          calcMaxHP,
        );
        currentAnchor.baseShieldAppear = Math.max(
          currentAnchor.baseShieldAppear || 0,
          calcShield,
        );

        if (!currentAnchor.isSurrounded) {
          currentAnchor.maxHP = currentAnchor.baseMaxHP;
          currentAnchor.hp = currentAnchor.maxHP;
          currentAnchor.shieldAppear = currentAnchor.baseShieldAppear;
          broadcast(
            createDotRepairedPacket(
              currentAnchor.dotId,
              currentAnchor.maxHP,
              currentAnchor.shieldAppear,
            ),
          );
        }
        return;
      }
    }

    // Check if player clicked near an existing dot of theirs (via reticle) to snap/connect/repair
    let snappedExistingDot: Dot | null = null;
    for (const d of this.dots.values()) {
      if (
        d.ownerId === player.playerId &&
        d.dotId !== player.activeAnchorDotId
      ) {
        const distTarget = Math.hypot(d.x - targetPos.x, d.y - targetPos.y);
        if (distTarget <= TOWER_SELECTION_RADIUS) {
          snappedExistingDot = d;
          break;
        }
      }
    }

    if (snappedExistingDot) {
      const calcMaxHP = calculateTowerMaxHP(player.skills[6]);
      const calcShield = calculateTowerShieldRatio(player.skills[5]);
      snappedExistingDot.baseMaxHP = Math.max(
        snappedExistingDot.baseMaxHP || 1,
        calcMaxHP,
      );
      snappedExistingDot.baseShieldAppear = Math.max(
        snappedExistingDot.baseShieldAppear || 0,
        calcShield,
      );

      if (!snappedExistingDot.isSurrounded) {
        snappedExistingDot.maxHP = snappedExistingDot.baseMaxHP;
        snappedExistingDot.hp = snappedExistingDot.maxHP;
        snappedExistingDot.shieldAppear = snappedExistingDot.baseShieldAppear;
        broadcast(
          createDotRepairedPacket(
            snappedExistingDot.dotId,
            snappedExistingDot.maxHP,
            snappedExistingDot.shieldAppear,
          ),
        );
      }
    }

    // CASE 1: Player does not have an active anchor tower
    if (player.activeAnchorDotId === null) {
      if (snappedExistingDot) {
        player.activeAnchorDotId = snappedExistingDot.dotId;
        sendToPlayer(createActiveAnchorDotPacket(snappedExistingDot.dotId));
        return;
      }

      // Check proximity to ANY dot in world
      for (const d of this.dots.values()) {
        const dist = Math.hypot(d.x - targetPos.x, d.y - targetPos.y);
        if (d.ownerId === 1) {
          // Admin/map dot: can build right next to it, only prevent exact overlap
          if (dist < 0.05) {
            sendToPlayer(createBuildingErrorPacket(2));
            return;
          }
        } else {
          if (dist < DOT_MIN_DIST) {
            sendToPlayer(createBuildingErrorPacket(2));
            return;
          }
        }
      }

      // Check if target point lies directly on any existing line
      for (const l of this.lines.values()) {
        const d1 = this.dots.get(l.dot1Id);
        const d2 = this.dots.get(l.dot2Id);
        if (!d1 || !d2) continue;

        const dist = distPointToSegment(
          targetPos.x,
          targetPos.y,
          d1.x,
          d1.y,
          d2.x,
          d2.y,
        );
        if (l.ownerId === 1) {
          // Admin/map wall: block if closer than DOT_TO_MAP_WALL_MIN_DIST
          if (dist < DOT_TO_MAP_WALL_MIN_DIST) {
            sendToPlayer(createBuildingErrorPacket(5));
            return;
          }
        } else {
          if (dist <= DOT_TO_LINE_MIN_DIST) {
            sendToPlayer(createBuildingErrorPacket(5));
            return;
          }
        }
      }

      // Place new first dot
      const newDot = this.createNewDot(
        player.playerId,
        targetPos.x,
        targetPos.y,
        player.skills[6],
        player.skills[5],
        serverTick,
      );
      this.dots.set(newDot.dotId, newDot);
      broadcast(createDotPacket(newDot));

      player.activeAnchorDotId = newDot.dotId;
      sendToPlayer(createActiveAnchorDotPacket(newDot.dotId));
      return;
    }

    // CASE 2: Player HAS an active anchor tower
    const anchor = this.dots.get(player.activeAnchorDotId);
    if (!anchor || anchor.ownerId !== player.playerId) {
      player.activeAnchorDotId = null;
      sendToPlayer(createActiveAnchorDotPacket(0));
      return;
    }

    // If not snapping, check overlap constraints with ANY dot in world
    if (!snappedExistingDot) {
      for (const d of this.dots.values()) {
        const dist = Math.hypot(d.x - targetPos.x, d.y - targetPos.y);
        if (d.ownerId === 1) {
          // Admin/map dot: can build right next to it, only prevent exact overlap
          if (dist < 0.05) {
            sendToPlayer(createBuildingErrorPacket(2));
            return;
          }
        } else {
          if (dist < DOT_MIN_DIST) {
            sendToPlayer(createBuildingErrorPacket(2));
            return;
          }
        }
      }

      for (const l of this.lines.values()) {
        const d1 = this.dots.get(l.dot1Id);
        const d2 = this.dots.get(l.dot2Id);
        if (!d1 || !d2) continue;

        const dist = distPointToSegment(
          targetPos.x,
          targetPos.y,
          d1.x,
          d1.y,
          d2.x,
          d2.y,
        );
        if (l.ownerId === 1) {
          // Admin/map wall: block if closer than DOT_TO_MAP_WALL_MIN_DIST
          if (dist < DOT_TO_MAP_WALL_MIN_DIST) {
            sendToPlayer(createBuildingErrorPacket(5));
            return;
          }
        } else {
          if (dist <= DOT_TO_LINE_MIN_DIST) {
            sendToPlayer(createBuildingErrorPacket(5));
            return;
          }
        }
      }
    }

    const destinationPos: Point = snappedExistingDot
      ? { x: snappedExistingDot.x, y: snappedExistingDot.y }
      : targetPos;

    // Distance from target destination to anchor: line can only be created if wall length <= LENGTH_OF_LINE
    const distTargetToAnchor = Math.hypot(
      destinationPos.x - anchor.x,
      destinationPos.y - anchor.y,
    );

    const canAttemptLine = distTargetToAnchor <= LENGTH_OF_LINE;

    // Destination is valid!
    let destinationDot: Dot;
    let newlyCreatedDot = false;
    if (snappedExistingDot) {
      destinationDot = snappedExistingDot;
    } else {
      destinationDot = this.createNewDot(
        player.playerId,
        destinationPos.x,
        destinationPos.y,
        player.skills[6],
        player.skills[5],
        serverTick,
      );
      newlyCreatedDot = true;
    }

    if (snappedExistingDot) {
      if (!canAttemptLine) {
        sendToPlayer(createBuildingErrorPacket(3)); // "Can't build line so long"
        return;
      }

      const routingResult = this.computeWallPlacement(
        anchor,
        destinationDot,
        player.playerId,
      );

      if (routingResult.success) {
        for (const sw of routingResult.subWalls) {
          const newLine: Line = {
            lineId: this.nextLineId++,
            ownerId: player.playerId,
            dot1Id: sw.from.dotId,
            dot2Id: sw.to.dotId,
            leftZoneId: 0,
            rightZoneId: 0,
          };
          this.lines.set(newLine.lineId, newLine);
          broadcast(createLinePacket(newLine));

          this.checkForCycles(
            player,
            sw.from.dotId,
            sw.to.dotId,
            newLine,
            broadcast,
            onScoreEarned,
          );
        }

        player.activeAnchorDotId = routingResult.finalAnchor.dotId;
        sendToPlayer(
          createActiveAnchorDotPacket(routingResult.finalAnchor.dotId),
        );
        return;
      } else {
        // Line connection blocked (e.g. crossing enemy lines)
        sendToPlayer(
          createBuildingErrorPacket(routingResult.errorCode || 1),
        );
        return;
      }
    }

    // Newly created dot in open space
    if (canAttemptLine) {
      const routingResult = this.computeWallPlacement(
        anchor,
        destinationDot,
        player.playerId,
      );

      if (routingResult.success) {
        this.dots.set(destinationDot.dotId, destinationDot);
        broadcast(createDotPacket(destinationDot));

        for (const sw of routingResult.subWalls) {
          const newLine: Line = {
            lineId: this.nextLineId++,
            ownerId: player.playerId,
            dot1Id: sw.from.dotId,
            dot2Id: sw.to.dotId,
            leftZoneId: 0,
            rightZoneId: 0,
          };
          this.lines.set(newLine.lineId, newLine);
          broadcast(createLinePacket(newLine));

          this.checkForCycles(
            player,
            sw.from.dotId,
            sw.to.dotId,
            newLine,
            broadcast,
            onScoreEarned,
          );
        }

        player.activeAnchorDotId = routingResult.finalAnchor.dotId;
        sendToPlayer(
          createActiveAnchorDotPacket(routingResult.finalAnchor.dotId),
        );
        return;
      } else {
        // Notify player why the wall line wasn't drawn
        sendToPlayer(
          createBuildingErrorPacket(routingResult.errorCode || 1),
        );
      }
    } else {
      // Distance to anchor exceeds LENGTH_OF_LINE
      sendToPlayer(createBuildingErrorPacket(3));
    }

    // Fallback per Requirements 2, 4, and 5:
    // When line cannot be connected, build the individual lone dot and anchor to it.
    this.dots.set(destinationDot.dotId, destinationDot);
    broadcast(createDotPacket(destinationDot));

    player.activeAnchorDotId = destinationDot.dotId;
    sendToPlayer(createActiveAnchorDotPacket(destinationDot.dotId));
  }

  /**
   * Computes wall placement from alpha (anchor) to gamma (target),
   * routing and sub-dividing through intermediate friendly towers and walls
   * according to the rules in OLD-SENSE.js.
   */
  public computeWallPlacement(
    alphaStart: Dot,
    gammaTarget: Dot,
    playerId: number,
  ): {
    success: boolean;
    subWalls: { from: Dot; to: Dot }[];
    finalAnchor: Dot;
    errorCode?: number;
  } {
    let alpha = alphaStart;
    const gamma = gammaTarget;
    const subWalls: { from: Dot; to: Dot }[] = [];
    const maxIterations = 8;
    let iter = 0;

    while (alpha.dotId !== gamma.dotId && iter++ < maxIterations) {
      // 1. beta becomes gamma
      let beta = gamma;

      let subIter = 0;
      while (subIter++ < maxIterations) {
        // 2. Check for interference along segment alpha -> beta
        const alphaPos: Point = { x: alpha.x, y: alpha.y };
        const betaPos: Point = { x: beta.x, y: beta.y };
        const segVec = { x: beta.x - alpha.x, y: beta.y - alpha.y };
        const segLenSq = segVec.x * segVec.x + segVec.y * segVec.y;

        if (segLenSq < 1e-6) {
          alpha = beta;
          break;
        }

        type Interference =
          | { type: "tower"; dot: Dot; t: number; isOwn: boolean }
          | {
              type: "wall";
              line: Line;
              t: number;
              isOwn: boolean;
              closestDot: Dot;
            };

        const interferences: Interference[] = [];

        // Check towers along alpha -> beta (ignoring map owner 1 towers)
        for (const d of this.dots.values()) {
          if (d.dotId === alpha.dotId || d.dotId === beta.dotId) continue;
          if (d.ownerId === 1) continue; // ignoring grey towers

          const dist = distPointToSegment(
            d.x,
            d.y,
            alphaPos.x,
            alphaPos.y,
            betaPos.x,
            betaPos.y,
          );
          if (dist <= DOT_RADIUS + WALL_THICKNESS * 0.4) {
            const t =
              ((d.x - alphaPos.x) * segVec.x + (d.y - alphaPos.y) * segVec.y) /
              segLenSq;
            if (t > 1e-4 && t < 1 - 1e-4) {
              interferences.push({
                type: "tower",
                dot: d,
                t,
                isOwn: d.ownerId === playerId,
              });
            }
          }
        }

        // Check walls along alpha -> beta
        for (const l of this.lines.values()) {
          if (
            (l.dot1Id === alpha.dotId && l.dot2Id === beta.dotId) ||
            (l.dot2Id === alpha.dotId && l.dot1Id === beta.dotId)
          ) {
            continue;
          }

          const d1 = this.dots.get(l.dot1Id);
          const d2 = this.dots.get(l.dot2Id);
          if (!d1 || !d2) continue;

          if (
            linesIntersect(
              alphaPos,
              betaPos,
              { x: d1.x, y: d1.y },
              { x: d2.x, y: d2.y },
            )
          ) {
            const d1x = betaPos.x - alphaPos.x;
            const d1y = betaPos.y - alphaPos.y;
            const d2x = d2.x - d1.x;
            const d2y = d2.y - d1.y;
            const det = d1x * d2y - d1y * d2x;
            if (Math.abs(det) > 1e-8) {
              const dx = d1.x - alphaPos.x;
              const dy = d1.y - alphaPos.y;
              const t = (dx * d2y - dy * d2x) / det;
              const u = (dx * d1y - dy * d1x) / det;
              if (t > 1e-4 && t < 1 - 1e-4 && u >= 0 && u <= 1) {
                const hitX = alphaPos.x + t * d1x;
                const hitY = alphaPos.y + t * d1y;
                const distToD1 = Math.hypot(hitX - d1.x, hitY - d1.y);
                const distToD2 = Math.hypot(hitX - d2.x, hitY - d2.y);
                const closestDot = distToD1 <= distToD2 ? d1 : d2;

                interferences.push({
                  type: "wall",
                  line: l,
                  t,
                  isOwn: l.ownerId === playerId,
                  closestDot,
                });
              }
            }
          }
        }

        // 3. If there is no interference between the current two destination towers go to 8
        if (interferences.length === 0) {
          const dist = Math.hypot(beta.x - alpha.x, beta.y - alpha.y);
          if (dist > LENGTH_OF_LINE) {
            return {
              success: false,
              subWalls,
              finalAnchor: alpha,
              errorCode: 3,
            };
          }

          let alreadyExists = false;
          for (const l of this.lines.values()) {
            if (
              (l.dot1Id === alpha.dotId && l.dot2Id === beta.dotId) ||
              (l.dot2Id === alpha.dotId && l.dot1Id === beta.dotId)
            ) {
              alreadyExists = true;
              break;
            }
          }

          if (!alreadyExists) {
            subWalls.push({ from: alpha, to: beta });
          }

          alpha = beta;
          break;
        }

        // Sort interferences by distance from alpha (t ascending)
        interferences.sort((a, b) => a.t - b.t);
        const first = interferences[0];

        // 4. Get first interference; if not own team, skip to 7
        if (!first.isOwn) {
          // 7. Interference from another team's towers (Code 4) or walls (Code 1)
          const errorCode = first.type === "tower" ? 4 : 1;
          return { success: false, subWalls, finalAnchor: alpha, errorCode };
        }

        // 5. If it is a tower, snap the wall to this tower and go to 1
        if (first.type === "tower") {
          beta = first.dot;
          const dist = Math.hypot(beta.x - alpha.x, beta.y - alpha.y);
          if (dist > LENGTH_OF_LINE) {
            return {
              success: false,
              subWalls,
              finalAnchor: alpha,
              errorCode: 3,
            };
          }

          let alreadyExists = false;
          for (const l of this.lines.values()) {
            if (
              (l.dot1Id === alpha.dotId && l.dot2Id === beta.dotId) ||
              (l.dot2Id === alpha.dotId && l.dot1Id === beta.dotId)
            ) {
              alreadyExists = true;
              break;
            }
          }

          if (!alreadyExists) {
            subWalls.push({ from: alpha, to: beta });
          }

          alpha = beta;
          break;
        }

        // 6. If it is a wall, snap to closest tower of that wall and re-check (go to 2)
        if (first.type === "wall") {
          if (first.closestDot.dotId === alpha.dotId) {
            return {
              success: false,
              subWalls,
              finalAnchor: alpha,
              errorCode: 1,
            };
          }
          beta = first.closestDot;
        }
      }
    }

    const totalRoutedDist = subWalls.reduce(
      (sum, sw) => sum + Math.hypot(sw.to.x - sw.from.x, sw.to.y - sw.from.y),
      0,
    );
    if (totalRoutedDist > MAX_ROUTED_WALL_DISTANCE) {
      return {
        success: false,
        subWalls,
        finalAnchor: alphaStart,
        errorCode: 6,
      };
    }

    return { success: true, subWalls, finalAnchor: alpha };
  }

  private createNewDot(
    ownerId: number,
    x: number,
    y: number,
    healthSkill: number,
    shieldSkill: number,
    serverTick: number,
  ): Dot {
    const maxHP = calculateTowerMaxHP(healthSkill);
    const shieldAppear = calculateTowerShieldRatio(shieldSkill);

    return {
      dotId: this.nextDotId++,
      ownerId,
      x,
      y,
      hp: maxHP,
      maxHP,
      shieldAppear,
      creationTick: serverTick,
      baseMaxHP: maxHP,
      baseShieldAppear: shieldAppear,
    };
  }

  /**
   * Detects simple cycles formed by adding the edge (startDotId, endDotId).
   */
  private checkForCycles(
    player: Player,
    startDotId: number,
    endDotId: number,
    newLine: Line,
    broadcast: (buf: ArrayBuffer) => void,
    onScoreEarned: (playerId: number, points: number, xp: number) => void,
  ): void {
    // Build adjacency list for this player's lines
    const adj = new Map<number, { neighbor: number; line: Line }[]>();

    for (const l of this.lines.values()) {
      if (l.ownerId !== player.playerId) continue;

      if (!adj.has(l.dot1Id)) adj.set(l.dot1Id, []);
      if (!adj.has(l.dot2Id)) adj.set(l.dot2Id, []);

      adj.get(l.dot1Id)!.push({ neighbor: l.dot2Id, line: l });
      adj.get(l.dot2Id)!.push({ neighbor: l.dot1Id, line: l });
    }

    // Find paths from endDotId to startDotId NOT using newLine
    const queue: { current: number; path: number[]; linePath: Line[] }[] = [
      { current: endDotId, path: [endDotId], linePath: [] },
    ];
    const visited = new Set<number>([endDotId]);

    let foundCycleDots: number[] | null = null;
    let foundCycleLines: Line[] | null = null;

    while (queue.length > 0) {
      const { current, path, linePath } = queue.shift()!;

      const neighbors = adj.get(current) || [];
      for (const { neighbor, line } of neighbors) {
        if (line.lineId === newLine.lineId) continue; // Don't use the new edge

        if (neighbor === startDotId) {
          // Cycle found!
          foundCycleDots = [...path, startDotId];
          foundCycleLines = [...linePath, line, newLine];
          break;
        }

        if (!visited.has(neighbor)) {
          visited.add(neighbor);
          queue.push({
            current: neighbor,
            path: [...path, neighbor],
            linePath: [...linePath, line],
          });
        }
      }

      if (foundCycleDots) break;
    }

    if (!foundCycleDots || !foundCycleLines || foundCycleDots.length < 3) {
      return;
    }

    // Verify polygon vertices
    const vertices: Point[] = [];
    for (const id of foundCycleDots) {
      const d = this.dots.get(id);
      if (d) vertices.push({ x: d.x, y: d.y });
    }

    const area = calculatePolygonArea(vertices);
    if (area < 1.0) return;

    // Compute bounding box
    let minX = Infinity,
      maxX = -Infinity,
      minY = Infinity,
      maxY = -Infinity;
    for (const v of vertices) {
      if (v.x < minX) minX = v.x;
      if (v.x > maxX) maxX = v.x;
      if (v.y < minY) minY = v.y;
      if (v.y > maxY) maxY = v.y;
    }

    const zoneId = this.nextZoneId++;
    const zoneLines = foundCycleLines.map((l, i) => ({
      lineId: l.lineId,
      side: (i % 2) as 0 | 1,
    }));

    const newZone: Zone = {
      zoneId,
      ownerId: player.playerId,
      areaScore: area,
      lines: zoneLines,
      dotIds: foundCycleDots,
      bounds: { minX, maxX, minY, maxY },
    };

    // Update lines with leftZoneId / rightZoneId
    for (const l of foundCycleLines) {
      if (l.leftZoneId === 0) l.leftZoneId = zoneId;
      else if (l.rightZoneId === 0) l.rightZoneId = zoneId;
    }

    // 1. Is this newZone completely inside an existing active zone?
    // For map/admin zones (ownerId === 1), do not submerge inside other map zones (allows overlapping map obstacles)
    let isInsideExisting = false;
    for (const existingZone of this.zones.values()) {
      if (existingZone.dotIds) {
        if (existingZone.ownerId === 1 && player.playerId === 1) continue;

        const existingVertices = existingZone.dotIds
          .map((id) => this.dots.get(id))
          .filter(Boolean)
          .map((d) => ({ x: d!.x, y: d!.y }));

        if (existingVertices.length < 3) continue;

        if (
          isPolygonInsidePolygon(vertices, existingVertices) ||
          vertices.every((p) => isPointInPolygon(p.x, p.y, existingVertices))
        ) {
          isInsideExisting = true;
          break;
        }
      }
    }

    if (isInsideExisting) {
      // Enclosed inside existing active territory (including gray map zones): keep submerged so it does not darken, overlap, or show
      this.submergedZones.set(zoneId, newZone);
      return;
    }

    // 2. Does this newZone enclose any existing active zones (own player zones, enemy zones, or map zones)?
    let submergedArea = 0;
    const zonesToSubmerge: number[] = [];

    for (const [existingZoneId, existingZone] of this.zones) {
      if (existingZone.dotIds) {
        // Map zones don't enclose other map zones
        if (existingZone.ownerId === 1 && player.playerId === 1) continue;

        const existingVertices = existingZone.dotIds
          .map((id) => this.dots.get(id))
          .filter(Boolean)
          .map((d) => ({ x: d!.x, y: d!.y }));

        if (existingVertices.length < 3) continue;

        const isEnclosed =
          isPolygonInsidePolygon(existingVertices, vertices) ||
          existingVertices.every((p) => isPointInPolygon(p.x, p.y, vertices));

        if (isEnclosed) {
          zonesToSubmerge.push(existingZoneId);
          // Only deduct submerged area for player's own previous zones, NOT enemy or map zones
          if (existingZone.ownerId === player.playerId) {
            submergedArea += existingZone.areaScore;
          }
        }
      }
    }

    for (const encZoneId of zonesToSubmerge) {
      const encZone = this.zones.get(encZoneId)!;
      this.zones.delete(encZoneId);
      this.submergedZones.set(encZoneId, encZone);
      // Opcode 15 removes the inner zone from the client with alpha animation
      broadcast(createZoneRemovePacket(encZoneId, false));
    }

    this.zones.set(zoneId, newZone);
    broadcast(createZonePacket(newZone, true));

    // Update surrounded dots (remove shield & tower health for any enemy/map dots inside this territory)
    this.updateSurroundedDots(broadcast);

    const spans = rasterizePolygonToMinimapSpans(
      vertices,
      this.mapWidth,
      this.mapHeight,
      96,
    );
    if (spans.length > 0) {
      broadcast(createMinimapScanlinesPacket(player.playerId, spans));
    }

    const netArea = Math.max(0, area - submergedArea);
    const pointsEarned = Math.ceil(netArea / 4);
    if (player.playerId !== 1) {
      onScoreEarned(player.playerId, pointsEarned, netArea);
    }
  }
}
