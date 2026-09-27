import { maps } from "./api/lib/queries";
import { MAP_HEIGHT, MAP_WIDTH } from "./constants/game";
import type { Dot, Line, Zone } from "./constants/types";
import { calculatePolygonArea } from "./game/geometry";

export interface ParsedMap {
  width: number;
  height: number;
  koth: { x1: number; y1: number; x2: number; y2: number } | null;
  dots: Dot[];
  lines: Line[];
  zones: Zone[];
}

/**
 * Parses map file text format into game entities:
 * - MAP_WIDTH <w>
 * - MAP_HEIGHT <h>
 * - KOTH <x1> <y1> <x2> <y2>
 * - d <id> <x> <y> [owner]
 * - l <fromDotId> <toDotId>
 * - z <dotId1> <dotId2> ...
 */
export function parseMapFile(mapText: string): ParsedMap {
  const textLines = mapText.split(/\r?\n/);
  const rawDots = new Map<
    number,
    { id: number; x: number; y: number; owner: number }
  >();
  const rawLines: { from: number; to: number; owner?: number }[] = [];
  const rawZones: number[][] = [];

  let width = MAP_WIDTH;
  let height = MAP_HEIGHT;
  let koth: { x1: number; y1: number; x2: number; y2: number } | null = null;

  for (const rawLine of textLines) {
    const line = rawLine.trim();
    if (!line) continue;
    const tokens = line.split(/\s+/);

    switch (tokens[0]) {
      case "MAP_WIDTH":
        width = parseFloat(tokens[1]);
        break;
      case "MAP_HEIGHT":
        height = parseFloat(tokens[1]);
        break;
      case "KOTH":
        koth = {
          x1: parseFloat(tokens[1]),
          y1: parseFloat(tokens[2]),
          x2: parseFloat(tokens[3]),
          y2: parseFloat(tokens[4]),
        };
        break;
      case "d": {
        const id = parseInt(tokens[1], 10);
        const x = parseFloat(tokens[2]);
        const y = parseFloat(tokens[3]);
        const owner =
          tokens[4] !== undefined &&
          tokens[4] !== "" &&
          !isNaN(parseInt(tokens[4], 10))
            ? parseInt(tokens[4], 10)
            : 1;
        rawDots.set(id, { id, x, y, owner });
        break;
      }
      case "l": {
        const from = parseInt(tokens[1], 10);
        const to = parseInt(tokens[2], 10);
        const owner =
          tokens[3] !== undefined &&
          tokens[3] !== "" &&
          !isNaN(parseInt(tokens[3], 10))
            ? parseInt(tokens[3], 10)
            : undefined;
        rawLines.push({ from, to, owner });
        break;
      }
      case "z":
        rawZones.push(tokens.slice(1).map((t) => parseInt(t, 10)));
        break;
    }
  }

  // Collect dots that belong to a zone (creating a shaded territory)
  const zoneDotIdsSet = new Set<number>();
  for (const z of rawZones) {
    for (const dId of z) {
      zoneDotIdsSet.add(dId);
    }
  }

  // Convert rawDots to Dot[]
  const dots: Dot[] = Array.from(rawDots.values()).map((d) => {
    const ownerId = d.owner ?? 1;
    const isConnectedZoneDot = ownerId === 1 && zoneDotIdsSet.has(d.id);
    return {
      dotId: d.id,
      ownerId,
      x: d.x,
      y: d.y,
      hp: 100,
      maxHP: 100,
      shieldAppear: isConnectedZoneDot ? 1.0 : 0,
      baseShieldAppear: isConnectedZoneDot ? 1.0 : 0,
      creationTick: 0,
    };
  });

  // Map to find line index from dot pair (unordered)
  const lineLookup = new Map<string, Line>();
  const lines: Line[] = rawLines.map((l, idx) => {
    const key = `${Math.min(l.from, l.to)}-${Math.max(l.from, l.to)}`;
    const dot1 = rawDots.get(l.from);
    const dot2 = rawDots.get(l.to);
    const ownerId =
      l.owner !== undefined
        ? l.owner
        : dot1?.owner !== undefined && dot1.owner !== 1
          ? dot1.owner
          : dot2?.owner !== undefined && dot2.owner !== 1
            ? dot2.owner
            : (dot1?.owner ?? dot2?.owner ?? 1);
    const lineObj: Line = {
      lineId: idx + 1,
      ownerId,
      dot1Id: l.from,
      dot2Id: l.to,
      leftZoneId: 0,
      rightZoneId: 0,
    };
    lineLookup.set(key, lineObj);
    return lineObj;
  });

  // Convert rawZones to Zone[]
  const zones: Zone[] = rawZones.map((zoneDotIds, idx) => {
    const zoneId = idx + 1;
    const zoneDots: { x: number; y: number }[] = [];
    let zoneOwner: number | undefined;

    for (const id of zoneDotIds) {
      const d = rawDots.get(id);
      if (d) {
        zoneDots.push({ x: d.x, y: d.y });
        if (zoneOwner === undefined || zoneOwner === 1) {
          if (d.owner !== undefined) {
            zoneOwner = d.owner;
          }
        }
      }
    }

    let minX = Infinity,
      maxX = -Infinity,
      minY = Infinity,
      maxY = -Infinity;
    for (const d of zoneDots) {
      if (d.x < minX) minX = d.x;
      if (d.x > maxX) maxX = d.x;
      if (d.y < minY) minY = d.y;
      if (d.y > maxY) maxY = d.y;
    }

    const areaScore = zoneDots.length >= 3 ? calculatePolygonArea(zoneDots) : 0;

    // Find the lines for each consecutive edge of the polygon
    const zoneLines: { lineId: number; side: number }[] = [];
    for (let i = 0; i < zoneDotIds.length; i++) {
      const a = zoneDotIds[i];
      const b = zoneDotIds[(i + 1) % zoneDotIds.length];
      const key = `${Math.min(a, b)}-${Math.max(a, b)}`;
      const line = lineLookup.get(key);
      if (line) {
        // side 0: left (a === line.dot1Id), side 1: right (a !== line.dot1Id)
        const side = a === line.dot1Id ? 0 : 1;
        zoneLines.push({ lineId: line.lineId, side });
        if (side === 0) {
          line.leftZoneId = zoneId;
        } else {
          line.rightZoneId = zoneId;
        }
      }
    }

    const ownerId =
      zoneOwner !== undefined && zoneOwner !== 1
        ? zoneOwner
        : (zoneLines
            .map((zl) => lines.find((l) => l.lineId === zl.lineId)?.ownerId)
            .find((o) => o !== undefined && o !== 1) ??
          zoneOwner ??
          1);

    return {
      zoneId,
      ownerId,
      areaScore,
      lines: zoneLines,
      dotIds: zoneDotIds,
      bounds: { minX, maxX, minY, maxY },
    };
  });

  return {
    width,
    height,
    koth,
    dots,
    lines,
    zones,
  };
}

/**
 * Loads and parses a map from the SQLite database by index.
 * Returns null if index < 0 or map does not exist.
 */
export function loadMapByIndex(index: number): ParsedMap | null {
  if (index < 0) return null;
  try {
    const allMaps = maps.getAll.all() as {
      id: number;
      name: string;
      data: string;
    }[];
    if (!allMaps || index >= allMaps.length || !allMaps[index]) {
      console.warn(
        `[MapLoader] Map at index ${index} not found (total in database: ${allMaps?.length || 0})`,
      );
      return null;
    }
    console.log(
      `[MapLoader] Loading map index ${index}: "${allMaps[index].name}"`,
    );
    return parseMapFile(allMaps[index].data);
  } catch (err) {
    console.error(`[MapLoader] Error loading map at index ${index}:`, err);
    return null;
  }
}
