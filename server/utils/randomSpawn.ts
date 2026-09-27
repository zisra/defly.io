import {
  MAP_HEIGHT,
  MAP_SHAPE,
  MAP_WIDTH,
  SAFE_MARGIN_X,
  SAFE_MARGIN_Y,
  SAFE_SPAWN_DOT_DISTANCE,
  SAFE_SPAWN_PLAYER_DISTANCE,
  SAFE_SPAWN_WALL_DISTANCE,
} from "../constants/game";
import { MapShape, type Player } from "../constants/types";
import {
  distPointToSegment,
  isPointInPolygon,
  isPointInsideMapShape,
  type Point,
} from "../game/geometry";
import type { BuildingManager } from "../game/building";

export function randomSpawn(
  mapWidth = MAP_WIDTH,
  mapHeight = MAP_HEIGHT,
  mapShape = MAP_SHAPE,
): { x: number; y: number } {
  if (mapShape === MapShape.Circle) {
    const radius = Math.min(mapWidth, mapHeight) / 2 - SAFE_MARGIN_X;
    const angle = Math.random() * Math.PI * 2;
    const r = Math.sqrt(Math.random()) * radius;
    return {
      x: mapWidth / 2 + r * Math.cos(angle),
      y: mapHeight / 2 + r * Math.sin(angle),
    };
  } else if (mapShape === MapShape.Hexagon) {
    // Define the hexagon vertices (exactly as supplied in the drawing)
    const hexagonVertices = [
      { x: 0, y: mapHeight / 2 },
      { x: mapWidth / 4, y: 0 },
      { x: (3 * mapWidth) / 4, y: 0 },
      { x: mapWidth, y: mapHeight / 2 },
      { x: (3 * mapWidth) / 4, y: mapHeight },
      { x: mapWidth / 4, y: mapHeight },
    ];
    // The center is used to split the hexagon into 6 triangles.
    const center = { x: mapWidth / 2, y: mapHeight / 2 };

    // Pick one triangle at random.
    const i = Math.floor(Math.random() * 6);
    const A = center;
    const B = hexagonVertices[i];
    const C = hexagonVertices[(i + 1) % 6];

    // Generate a uniformly random point in a triangle using barycentric coordinates.
    let r1 = Math.random();
    let r2 = Math.random();
    if (r1 + r2 > 1) {
      r1 = 1 - r1;
      r2 = 1 - r2;
    }
    return {
      x: A.x + r1 * (B.x - A.x) + r2 * (C.x - A.x),
      y: A.y + r1 * (B.y - A.y) + r2 * (C.y - A.y),
    };
  }

  return {
    x: SAFE_MARGIN_X + Math.random() * (mapWidth - 2 * SAFE_MARGIN_X),
    y: SAFE_MARGIN_Y + Math.random() * (mapHeight - 2 * SAFE_MARGIN_Y),
  };
}

/**
 * Checks whether a candidate spawn position is completely safe:
 * - Inside map boundaries with safe margin
 * - Not on or near any wall (both map/admin walls AND player walls)
 * - Not on or near any tower / dot
 * - Not inside or near any closed territory (zone) to avoid being surrounded
 * - Not on or near another alive player
 */
export function isSpawnLocationSafe(
  pos: Point,
  building?: BuildingManager,
  players?: Map<number, Player> | Player[],
  mapWidth = building?.mapWidth ?? MAP_WIDTH,
  mapHeight = building?.mapHeight ?? MAP_HEIGHT,
  mapShape = building?.mapShape ?? MAP_SHAPE,
): boolean {
  // 1. Map boundary clearance
  if (mapShape === MapShape.Circle) {
    const cx = mapWidth / 2;
    const cy = mapHeight / 2;
    const radius = Math.min(mapWidth, mapHeight) / 2;
    if (Math.hypot(pos.x - cx, pos.y - cy) > radius - SAFE_SPAWN_WALL_DISTANCE) {
      return false;
    }
  } else if (mapShape === MapShape.Hexagon) {
    const hexagonVertices: Point[] = [
      { x: 0, y: mapHeight / 2 },
      { x: mapWidth / 4, y: 0 },
      { x: (3 * mapWidth) / 4, y: 0 },
      { x: mapWidth, y: mapHeight / 2 },
      { x: (3 * mapWidth) / 4, y: mapHeight },
      { x: mapWidth / 4, y: mapHeight },
    ];
    if (!isPointInPolygon(pos.x, pos.y, hexagonVertices)) return false;
    for (let i = 0; i < hexagonVertices.length; i++) {
      const v1 = hexagonVertices[i];
      const v2 = hexagonVertices[(i + 1) % hexagonVertices.length];
      if (distPointToSegment(pos.x, pos.y, v1.x, v1.y, v2.x, v2.y) < SAFE_SPAWN_WALL_DISTANCE) {
        return false;
      }
    }
  } else {
    // Square
    if (
      pos.x < SAFE_SPAWN_WALL_DISTANCE ||
      pos.x > mapWidth - SAFE_SPAWN_WALL_DISTANCE ||
      pos.y < SAFE_SPAWN_WALL_DISTANCE ||
      pos.y > mapHeight - SAFE_SPAWN_WALL_DISTANCE
    ) {
      return false;
    }
  }

  // 2. Building geometry checks (dots, lines, zones)
  if (building) {
    // Dot / Tower clearance
    for (const d of building.dots.values()) {
      if (Math.hypot(d.x - pos.x, d.y - pos.y) < SAFE_SPAWN_DOT_DISTANCE) {
        return false;
      }
    }

    // Line / Wall clearance (both map/admin walls AND player walls)
    for (const l of building.lines.values()) {
      const d1 = building.dots.get(l.dot1Id);
      const d2 = building.dots.get(l.dot2Id);
      if (!d1 || !d2) continue;
      if (
        distPointToSegment(pos.x, pos.y, d1.x, d1.y, d2.x, d2.y) <
        SAFE_SPAWN_WALL_DISTANCE
      ) {
        return false;
      }
    }

    // Territory / Zone clearance (avoid spawning inside grayedout territories or any closed zone)
    for (const z of building.zones.values()) {
      const vertices = building.getZoneVertices(z);
      if (vertices.length >= 3) {
        // Must NEVER spawn inside a closed zone
        if (isPointInPolygon(pos.x, pos.y, vertices)) {
          return false;
        }
        // Clearance from zone perimeter edges
        for (let i = 0; i < vertices.length; i++) {
          const p1 = vertices[i];
          const p2 = vertices[(i + 1) % vertices.length];
          if (
            distPointToSegment(pos.x, pos.y, p1.x, p1.y, p2.x, p2.y) <
            SAFE_SPAWN_WALL_DISTANCE
          ) {
            return false;
          }
        }
      }
    }
  }

  // 3. Alive player clearance
  if (players) {
    const playerList = Array.isArray(players) ? players : [...players.values()];
    for (const p of playerList) {
      if (p.alive) {
        if (Math.hypot(p.x - pos.x, p.y - pos.y) < SAFE_SPAWN_PLAYER_DISTANCE) {
          return false;
        }
      }
    }
  }

  return true;
}

/**
 * Finds a safe, random spawn position across the map.
 * - Samples random locations across the map to be as random as possible.
 * - Enforces zero collision with any wall or dot, and zero possibility of being surrounded in a zone.
 * - Falls back to systematic search if map is heavily crowded.
 * - Returns null if the map is completely congested and no safe location is possible.
 */
export function findSafeRandomSpawn(
  building?: BuildingManager,
  players?: Map<number, Player> | Player[],
  mapWidth = building?.mapWidth ?? MAP_WIDTH,
  mapHeight = building?.mapHeight ?? MAP_HEIGHT,
  mapShape = building?.mapShape ?? MAP_SHAPE,
  maxAttempts = 200,
): Point | null {
  const safeCandidates: Point[] = [];

  // Phase 1: Uniform random sampling across map
  for (let i = 0; i < maxAttempts; i++) {
    const candidate = randomSpawn(mapWidth, mapHeight, mapShape);
    if (
      isSpawnLocationSafe(
        candidate,
        building,
        players,
        mapWidth,
        mapHeight,
        mapShape,
      )
    ) {
      safeCandidates.push(candidate);
      // Once we collect 15 diverse safe random candidates, pick one uniformly at random
      if (safeCandidates.length >= 15) {
        return safeCandidates[Math.floor(Math.random() * safeCandidates.length)];
      }
    }
  }

  if (safeCandidates.length > 0) {
    return safeCandidates[Math.floor(Math.random() * safeCandidates.length)];
  }

  // Phase 2: If random sampling didn't find a spot, systematically scan grid to find any safe pocket
  const step = 3.0;
  for (let x = SAFE_SPAWN_WALL_DISTANCE; x <= mapWidth - SAFE_SPAWN_WALL_DISTANCE; x += step) {
    for (let y = SAFE_SPAWN_WALL_DISTANCE; y <= mapHeight - SAFE_SPAWN_WALL_DISTANCE; y += step) {
      const pt: Point = { x, y };
      if (
        isSpawnLocationSafe(
          pt,
          building,
          players,
          mapWidth,
          mapHeight,
          mapShape,
        )
      ) {
        safeCandidates.push(pt);
      }
    }
  }

  if (safeCandidates.length > 0) {
    return safeCandidates[Math.floor(Math.random() * safeCandidates.length)];
  }

  // Phase 3: Truly impossible to spawn safely
  return null;
}

