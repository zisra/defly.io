import { MAP_HEIGHT, MAP_WIDTH } from "../constants/game";
import type { Zone as ZoneType, Line, Dot } from "../constants/types";
import { mapFile } from "../mapFiles";
import { dots, lines } from "./geometry";

export interface Zone extends ZoneType {}

// Store zones by ID
export const zones: Zone[] = [...mapFile.zones];
let nextZoneId = mapFile.zones.length + 1;

export function generateTerritorySpans(
  polygon: { x: number; y: number }[],
): { y: number; x1: number; x2: number }[] {
  if (polygon.length < 3) return [];
  // determine y‐bounds in integer pixel rows
  const ys = polygon.map((v) => v.y);
  const yMin = Math.max(0, Math.floor(Math.min(...ys)));
  const yMax = Math.min(MAP_HEIGHT - 1, Math.ceil(Math.max(...ys)));
  const spans: { y: number; x1: number; x2: number }[] = [];

  for (let y = yMin; y <= yMax; y++) {
    const inter: number[] = [];
    // scan each edge of polygon
    for (let i = 0; i < polygon.length; i++) {
      const a = polygon[i];
      const b = polygon[(i + 1) % polygon.length];
      // check if scanline y intersects edge [a,b]
      if ((a.y <= y && b.y > y) || (b.y <= y && a.y > y)) {
        // linear interpolate x at this y
        const t = (y - a.y) / (b.y - a.y);
        inter.push(a.x + (b.x - a.x) * t);
      }
    }
    if (inter.length < 2) continue;
    // sort intersections and pair them up
    inter.sort((u, v) => u - v);
    for (let i = 0; i + 1 < inter.length; i += 2) {
      const x1 = Math.max(0, Math.floor(inter[i]));
      const x2 = Math.min(MAP_WIDTH - 1, Math.ceil(inter[i + 1]));
      if (x1 <= x2) spans.push({ y, x1, x2 });
    }
  }
  return spans;
}

export function getNextZoneId(): number {
  return nextZoneId++;
}

// Helper function to determine if a dot is inside a polygon
export function isPointInPolygon(
  x: number,
  y: number,
  polygon: { x: number; y: number }[],
): boolean {
  let inside = false;
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    const xi = polygon[i].x;
    const yi = polygon[i].y;
    const xj = polygon[j].x;
    const yj = polygon[j].y;

    const intersect =
      yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi;

    if (intersect) inside = !inside;
  }
  return inside;
}

// Calculate area of a polygon
export function calculatePolygonArea(
  vertices: { x: number; y: number }[],
): number {
  let area = 0;
  const n = vertices.length;

  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    area += vertices[i].x * vertices[j].y;
    area -= vertices[j].x * vertices[i].y;
  }

  return Math.abs(area / 2);
}

// Build polygon vertices from lines
export function buildPolygonFromLines(
  lineIds: number[],
): { x: number; y: number }[] {
  if (lineIds.length === 0) return [];

  // Create a map of dots connected by each line
  const connections: Map<number, Set<number>> = new Map();

  // Build connections
  for (const lineId of lineIds) {
    const line = lines.find((l) => l.id === lineId);
    if (!line) continue;

    if (!connections.has(line.a)) {
      connections.set(line.a, new Set<number>());
    }
    if (!connections.has(line.b)) {
      connections.set(line.b, new Set<number>());
    }

    connections.get(line.a)!.add(line.b);
    connections.get(line.b)!.add(line.a);
  }

  // Find a starting dot (any dot will do)
  const startDotId = connections.keys().next().value;
  if (!startDotId) return [];

  // Build the polygon by walking the connections
  const polygon: { x: number; y: number }[] = [];
  let currentId = startDotId;
  let prevId: number | null = null;
  let visited = new Set<number>();

  while (true) {
    const dot = dots.find((d) => d.id === currentId);
    if (!dot) break;

    polygon.push({ x: dot.x, y: dot.y });
    visited.add(currentId);

    // Find next unvisited neighbor
    const neighbors = connections.get(currentId) || new Set<number>();
    let nextId: number | null = null;

    for (const neighborId of neighbors) {
      if (neighborId !== prevId && !visited.has(neighborId)) {
        nextId = neighborId;
        break;
      }
    }

    // If we've visited all neighbors, we're done
    if (nextId === null) {
      if (visited.size === connections.size) {
        break; // We've visited all dots
      } else {
        // This shouldn't happen in a complete polygon
        console.warn("Incomplete polygon detected");
        break;
      }
    }

    prevId = currentId;
    currentId = nextId;

    // Safety check to prevent infinite loops
    if (visited.size > lineIds.length) {
      console.warn("Possible cycle detected in polygon creation");
      break;
    }
  }

  return polygon;
}

// Create a zone update packet (opcode 20)
export function buildZoneUpdate(zone: Zone, simplified = false): ArrayBuffer {
  const opcode = simplified ? 8 : 20;

  // Calculate basic size
  let size = 1 + 4 + 4 + 4 + 2; // opcode + zoneId + ownerId + areaScore + lineCount
  size += zone.lines.length * 5; // lineId (4) + left/right flag (1) for each line

  // Add size for simplified version if needed
  if (simplified && zone.dots && zone.boundingBox) {
    size += 2; // dotCount
    size += zone.dots.length * 4; // dotIds
    size += 4 * 4; // boundingBox (4 float32 values)
  }

  const buf = new ArrayBuffer(size);
  const dv = new DataView(buf);
  let offset = 0;

  // Write header
  dv.setUint8(offset++, opcode);
  dv.setInt32(offset, zone.id);
  offset += 4;
  dv.setInt32(offset, zone.owner);
  offset += 4;
  dv.setFloat32(offset, zone.areaScore);
  offset += 4;
  dv.setInt16(offset, zone.lines.length);
  offset += 2;

  // Write lines
  for (const lineInfo of zone.lines) {
    dv.setInt32(offset, lineInfo.lineId);
    offset += 4;
    dv.setUint8(offset++, lineInfo.isLeft ? 0 : 1); // 0 = left, 1 = right
  }

  // Write simplified data if needed
  if (simplified && zone.dots && zone.boundingBox) {
    dv.setInt16(offset, zone.dots.length);
    offset += 2;

    // Write dot IDs
    for (const dotId of zone.dots) {
      dv.setInt32(offset, dotId);
      offset += 4;
    }

    // Write bounding box
    dv.setFloat32(offset, zone.boundingBox.minX);
    offset += 4;
    dv.setFloat32(offset, zone.boundingBox.maxX);
    offset += 4;
    dv.setFloat32(offset, zone.boundingBox.minY);
    offset += 4;
    dv.setFloat32(offset, zone.boundingBox.maxY);
    offset += 4;
  }

  return buf;
}

// Create bulk zone update packet (opcode 51)
export function buildBulkZoneUpdate(
  regularZones: Zone[] = [],
  newZones: Zone[] = [],
  simplifiedZones: Zone[] = [],
): ArrayBuffer {
  // Calculate size
  let size = 1 + 2; // opcode + regularZones count

  // Regular zones
  for (const zone of regularZones) {
    size += 4 + 4 + 4 + 2; // zoneId + ownerId + areaScore + lineCount

    if (zone?.lines) size += zone.lines.length * 5; // lineId (4) + left/right flag (1) for each line
  }

  size += 2; // newZones count

  // New zones
  for (const zone of newZones) {
    size += 4 + 4 + 4 + 2; // zoneId + ownerId + areaScore + lineCount
    size += zone.lines.length * 5; // lineId (4) + left/right flag (1) for each line
  }

  size += 2; // simplifiedZones count

  // Simplified zones
  for (const zone of simplifiedZones) {
    size += 1; // flag byte
    size += 4 + 4 + 4 + 2; // zoneId + ownerId + areaScore + lineCount
    size += zone.lines.length * 5; // lineId (4) + left/right flag (1) for each line

    if (zone.dots && zone.boundingBox) {
      size += 2; // dotCount
      size += zone.dots.length * 4; // dotIds
      size += 4 * 4; // boundingBox (4 float32 values)
    }
  }

  const buf = new ArrayBuffer(size);
  const dv = new DataView(buf);
  let offset = 0;

  // Write opcode and counts
  dv.setUint8(offset++, 51);
  dv.setInt16(offset, regularZones.length);
  offset += 2;

  // Write regular zones
  for (const zone of regularZones) {
    console.log(regularZones);
    if (!zone) continue;
    dv.setInt32(offset, zone.id);
    offset += 4;
    dv.setInt32(offset, zone.owner);
    offset += 4;
    dv.setFloat32(offset, zone.areaScore);
    offset += 4;
    dv.setInt16(offset, zone.lines.length);
    offset += 2;

    for (const lineInfo of zone.lines) {
      dv.setInt32(offset, lineInfo.lineId);
      offset += 4;
      dv.setUint8(offset++, lineInfo.isLeft ? 0 : 1);
    }
  }

  // Write new zones count
  dv.setInt16(offset, newZones.length);
  offset += 2;

  // Write new zones
  for (const zone of newZones) {
    dv.setInt32(offset, zone.id);
    offset += 4;
    dv.setInt32(offset, zone.owner);
    offset += 4;
    dv.setFloat32(offset, zone.areaScore);
    offset += 4;
    dv.setInt16(offset, zone.lines.length);
    offset += 2;

    for (const lineInfo of zone.lines) {
      dv.setInt32(offset, lineInfo.lineId);
      offset += 4;
      dv.setUint8(offset++, lineInfo.isLeft ? 0 : 1);
    }
  }

  // Write simplified zones count
  dv.setInt16(offset, simplifiedZones.length);
  offset += 2;

  // Write simplified zones
  for (const zone of simplifiedZones) {
    dv.setUint8(offset++, 0); // Animation flag (0 = animated)

    dv.setInt32(offset, zone.id);
    offset += 4;
    dv.setInt32(offset, zone.owner);
    offset += 4;
    dv.setFloat32(offset, zone.areaScore);
    offset += 4;
    dv.setInt16(offset, zone.lines.length);
    offset += 2;

    for (const lineInfo of zone.lines) {
      dv.setInt32(offset, lineInfo.lineId);
      offset += 4;
      dv.setUint8(offset++, lineInfo.isLeft ? 0 : 1);
    }

    if (zone.dots && zone.boundingBox) {
      dv.setInt16(offset, zone.dots.length);
      offset += 2;

      for (const dotId of zone.dots) {
        dv.setInt32(offset, dotId);
        offset += 4;
      }

      dv.setFloat32(offset, zone.boundingBox.minX);
      offset += 4;
      dv.setFloat32(offset, zone.boundingBox.maxX);
      offset += 4;
      dv.setFloat32(offset, zone.boundingBox.minY);
      offset += 4;
      dv.setFloat32(offset, zone.boundingBox.maxY);
      offset += 4;
    }
  }

  return buf;
}

// Remove zones owned by a player
export function removePlayerZones(playerId: number): number[] {
  const removedZoneIds: number[] = [];

  zones.forEach((zone, index) => {
    if (zone.owner === playerId) {
      // Remove the zone from the original zones collection
      zones.splice(index, 1); // Assuming zones is an array
      removedZoneIds.push(zone.id);

      // Update line zone associations
      for (const lineInfo of zone.lines) {
        const line = lines.find((l) => l.id === lineInfo.lineId);
        if (line) {
          if (lineInfo.isLeft) {
            line.leftZoneId = 0;
          } else {
            line.rightZoneId = 0;
          }
        }
      }
    }
  });

  return removedZoneIds;
}

// Build a zone removal packet (opcode 15)
export function buildZoneRemovePacket(zoneIds: number[]): ArrayBuffer {
  const buf = new ArrayBuffer(1 + 2 + zoneIds.length * 4);
  const dv = new DataView(buf);
  dv.setUint8(0, 15); // Zone remove opcode
  dv.setInt16(1, zoneIds.length);

  let offset = 3;
  for (const id of zoneIds) {
    dv.setInt32(offset, id);
    offset += 4;
  }

  return buf;
}

// Check if a set of lines forms a closed loop
export function isClosedLoop(newLine: Line, playerDots: Dot[]): boolean {
  if (playerDots.length < 3) return false;

  // Find connecting dots for the new line
  const dotA = dots.find((d) => d.id === newLine.a);
  const dotB = dots.find((d) => d.id === newLine.b);
  if (!dotA || !dotB) return false;

  // Map of dot connections
  const connections: Map<number, Set<number>> = new Map();

  // Get all lines owned by the player
  const playerLines = lines.filter((l) => l.owner === newLine.owner);

  // Add the new line
  playerLines.push(newLine);

  // Build connections
  for (const line of playerLines) {
    if (!connections.has(line.a)) {
      connections.set(line.a, new Set<number>());
    }
    if (!connections.has(line.b)) {
      connections.set(line.b, new Set<number>());
    }

    connections.get(line.a)!.add(line.b);
    connections.get(line.b)!.add(line.a);
  }

  // Check if there are any vertices with odd number of connections
  let oddVertices = 0;
  for (const [_, connected] of connections) {
    if (connected.size % 2 !== 0) {
      oddVertices++;
    }
  }

  // In a closed loop, all vertices must have an even number of connections
  return oddVertices === 0;
}

// Create a zone from a closed loop of lines or extend an existing zone if one exists for an endpoint
export function createZoneFromLoop(newLine: Line, owner: number): Zone | null {
  // Get player's dots and lines
  const playerDots = dots.filter((d) => d.owner === owner);
  const playerLines = lines.filter((l) => l.owner === owner);

  // First, check if either endpoint already belongs to an existing zone.
  // (We assume that if a dot id appears in zone.dots, then that zone is connected.)
  const existingZones = zones.filter(
    (z) =>
      z.owner === owner &&
      z.dots &&
      (z.dots.includes(newLine.a) || z.dots.includes(newLine.b)),
  );

  // Helper to recalc a zone based on a set of line IDs.
  function updateZone(zone: Zone, lineIdSet: Set<number>) {
    const mergedLineIds = Array.from(lineIdSet);
    // Rebuild the polygon vertices from these lines
    const polygon = buildPolygonFromLines(mergedLineIds);
    if (polygon.length < 3) return false;
    // Update dots by matching vertices (using a simple equality check)
    const zoneDotIds = polygon
      .map((pt) => {
        const found = dots.find((d) => d.x === pt.x && d.y === pt.y);
        return found ? found.id : null;
      })
      .filter((id): id is number => id !== null);
    zone.dots = zoneDotIds;

    // Recalculate bounding box
    const minX = Math.min(...polygon.map((v) => v.x));
    const maxX = Math.max(...polygon.map((v) => v.x));
    const minY = Math.min(...polygon.map((v) => v.y));
    const maxY = Math.max(...polygon.map((v) => v.y));
    zone.boundingBox = { minX, maxX, minY, maxY };

    // Calculate area score
    const area = calculatePolygonArea(polygon);
    zone.areaScore = Math.floor(area * 10);

    // Update zone.lines and set the line's zone association
    zone.lines = mergedLineIds.map((lineId) => ({
      lineId,
      isLeft: true,
    }));
    for (const lineId of mergedLineIds) {
      const line = lines.find((l) => l.id === lineId);
      if (line) {
        line.leftZoneId = zone.id;
      }
    }
    return true;
  }

  // If an existing zone is found at one (or both) endpoints...
  if (existingZones.length > 0) {
    // For simplicity, merge into the first found zone
    const zone = existingZones[0];
    // Start with the current zone's line IDs
    const mergedLineIdSet = new Set<number>(zone.lines.map((li) => li.lineId));
    // Also add the new line
    mergedLineIdSet.add(newLine.id);
    // For cycle detection we run a DFS on the player's dot graph

    // Build dot connections (based on player's lines)
    const dotConnections: Map<number, number[]> = new Map();
    for (const d of playerDots) {
      dotConnections.set(d.id, []);
    }
    for (const l of playerLines) {
      if (dotConnections.has(l.a)) {
        dotConnections.get(l.a)!.push(l.b);
      }
      if (dotConnections.has(l.b)) {
        dotConnections.get(l.b)!.push(l.a);
      }
    }
    // Also include the new line (if not already present)
    if (dotConnections.has(newLine.a)) {
      dotConnections.get(newLine.a)!.push(newLine.b);
    }
    if (dotConnections.has(newLine.b)) {
      dotConnections.get(newLine.b)!.push(newLine.a);
    }

    // DFS to try to detect a cycle and capture its lines
    const visited = new Set<number>();
    const pathDots: number[] = [];
    const pathLines: number[] = [];

    function findCycle(
      currentDot: number,
      parentDot: number | null,
      depth: number,
    ): boolean {
      visited.add(currentDot);
      pathDots.push(currentDot);

      const neighbors = dotConnections.get(currentDot) || [];

      for (const neighbor of neighbors) {
        if (neighbor === parentDot) continue;

        // Find the line connecting currentDot and neighbor
        const line =
          playerLines.find(
            (l) =>
              (l.a === currentDot && l.b === neighbor) ||
              (l.a === neighbor && l.b === currentDot),
          ) ||
          ((newLine.a === currentDot && newLine.b === neighbor) ||
          (newLine.a === neighbor && newLine.b === currentDot)
            ? newLine
            : null);

        if (!line) continue;

        if (visited.has(neighbor)) {
          const cycleStart = pathDots.indexOf(neighbor);
          // Change condition to count cycle length as (depth - cycleStart + 1)
          if (cycleStart !== -1 && depth - cycleStart + 1 >= 3) {
            pathLines.push(line.id); // include current edge
            return true;
          }
        } else {
          pathLines.push(line.id);
          if (findCycle(neighbor, currentDot, depth + 1)) {
            return true;
          }
          pathLines.pop();
        }
      }

      visited.delete(currentDot);
      pathDots.pop();
      return false;
    }

    // Try cycle detection starting from one of the endpoints
    if (findCycle(newLine.a, null, 0) || findCycle(newLine.b, null, 0)) {
      // Add any detected lines into our merge set
      for (const id of pathLines) {
        mergedLineIdSet.add(id);
      }
      // Update the zone based on merged lines
      if (!updateZone(zone, mergedLineIdSet)) {
        return null;
      }
      return zone;
    }

    // If no cycle was detected, just add the new line (extension)
    mergedLineIdSet.add(newLine.id);
    if (!updateZone(zone, mergedLineIdSet)) {
      return null;
    }
    return zone;
  } else {
    // No matching existing zone; require that the new line completes a closed loop.
    if (playerDots.length < 3 || !isClosedLoop(newLine, playerDots)) {
      return null;
    }

    // Build dot connections for DFS (only with player's lines + newLine)
    const dotConnections: Map<number, number[]> = new Map();
    for (const d of playerDots) {
      dotConnections.set(d.id, []);
    }
    // Add all player's lines
    for (const l of playerLines) {
      if (dotConnections.has(l.a)) dotConnections.get(l.a)!.push(l.b);
      if (dotConnections.has(l.b)) dotConnections.get(l.b)!.push(l.a);
    }
    // Add the new line
    if (dotConnections.has(newLine.a))
      dotConnections.get(newLine.a)!.push(newLine.b);
    if (dotConnections.has(newLine.b))
      dotConnections.get(newLine.b)!.push(newLine.a);

    // DFS variables
    const visited = new Set<number>();
    const pathDots: number[] = [];
    const pathLines: number[] = [];

    function findCycle(
      currentDot: number,
      parentDot: number | null,
      depth: number,
    ): boolean {
      visited.add(currentDot);
      pathDots.push(currentDot);

      const neighbors = dotConnections.get(currentDot) || [];
      for (const neighbor of neighbors) {
        if (neighbor === parentDot) continue;
        // Find connecting line
        const line =
          playerLines.find(
            (l) =>
              (l.a === currentDot && l.b === neighbor) ||
              (l.a === neighbor && l.b === currentDot),
          ) ||
          ((newLine.a === currentDot && newLine.b === neighbor) ||
          (newLine.a === neighbor && newLine.b === currentDot)
            ? newLine
            : null);

        if (!line) continue;

        if (visited.has(neighbor)) {
          const cycleStart = pathDots.indexOf(neighbor);
          if (cycleStart !== -1 && depth - cycleStart + 1 >= 3) {
            pathLines.push(line.id); // include the current edge
            return true;
          }
        } else {
          pathLines.push(line.id);
          if (findCycle(neighbor, currentDot, depth + 1)) {
            return true;
          }
          pathLines.pop();
        }
      }
      visited.delete(currentDot);
      pathDots.pop();
      return false;
    }

    if (!findCycle(newLine.a, null, 0) && !findCycle(newLine.b, null, 0)) {
      return null;
    }
    if (pathLines.length < 3) {
      return null;
    }

    // Create a new zone
    const zoneId = getNextZoneId();
    const zoneLines = pathLines.map((id) => ({ lineId: id, isLeft: true }));
    // Build vertices from cycle dots
    const vertices: { x: number; y: number }[] = [];
    const zoneDotIds: number[] = [];
    for (const dotId of new Set(pathDots)) {
      const dot = dots.find((d) => d.id === dotId);
      if (dot) {
        vertices.push({ x: dot.x, y: dot.y });
        zoneDotIds.push(dotId);
      }
    }
    const area = calculatePolygonArea(vertices);
    const areaScore = Math.floor(area * 10);

    // Calculate bounding box
    const minX = Math.min(...vertices.map((v) => v.x));
    const maxX = Math.max(...vertices.map((v) => v.x));
    const minY = Math.min(...vertices.map((v) => v.y));
    const maxY = Math.max(...vertices.map((v) => v.y));
    const boundingBox = { minX, maxX, minY, maxY };

    const newZone: Zone = {
      id: zoneId,
      owner,
      areaScore,
      lines: zoneLines,
      dots: zoneDotIds,
      boundingBox,
    };

    zones[zoneId] = newZone;

    // Update zone association for each line in the new cycle
    for (const lineInfo of zoneLines) {
      const line = lines.find((l) => l.id === lineInfo.lineId);
      if (line) {
        line.leftZoneId = zoneId;
      }
    }

    return newZone;
  }
}

// Function to send all zones to a player when they join
export function sendAllZones(ws: any): void {
  if (zones.length === 0) return;

  // Convert to arrays for the packet builder
  const allZones = zones;

  // Send a bulk update with all zones
  const buf = buildBulkZoneUpdate(allZones, [], []);
  ws.send(buf);
}
