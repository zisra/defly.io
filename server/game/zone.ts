import {
  Opcode,
  type Zone as ZoneType,
  type Dot,
  type Line,
} from "../constants/types";
import { dots, lines } from "./geometry";
import type { WebSocket } from "ws";

export interface Zone extends ZoneType {}

// Store zones by ID
export const zones: Map<number, Zone> = new Map();
let nextZoneId = 1;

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
    size += zone.lines.length * 5; // lineId (4) + left/right flag (1) for each line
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

  for (const [id, zone] of zones) {
    if (zone.owner === playerId) {
      zones.delete(id);
      removedZoneIds.push(id);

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
  }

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

// Create a zone from a closed loop of lines
export function createZoneFromLoop(newLine: Line, owner: number): Zone | null {
  // Get player's dots and lines
  const playerDots = dots.filter((d) => d.owner === owner);
  const playerLines = lines.filter((l) => l.owner === owner);

  if (playerDots.length < 3 || !isClosedLoop(newLine, playerDots)) {
    return null;
  }

  // Find all potential loops by traversing the graph
  const dotConnections: Map<number, number[]> = new Map();

  // Initialize connections map
  for (const dot of playerDots) {
    dotConnections.set(dot.id, []);
  }

  // Add all connections
  for (const line of playerLines) {
    if (dotConnections.has(line.a)) {
      dotConnections.get(line.a)!.push(line.b);
    }
    if (dotConnections.has(line.b)) {
      dotConnections.get(line.b)!.push(line.a);
    }
  }

  // Add the new line connections
  if (dotConnections.has(newLine.a)) {
    dotConnections.get(newLine.a)!.push(newLine.b);
  }
  if (dotConnections.has(newLine.b)) {
    dotConnections.get(newLine.b)!.push(newLine.a);
  }

  // Find a cycle (closed loop)
  const visited = new Set<number>();
  const pathDots: number[] = [];
  const pathLines: number[] = [];

  // Helper function to find a cycle using DFS
  function findCycle(
    currentDot: number,
    parentDot: number | null,
    depth: number,
  ): boolean {
    visited.add(currentDot);
    pathDots.push(currentDot);

    const neighbors = dotConnections.get(currentDot) || [];

    for (const neighbor of neighbors) {
      // Skip the parent we just came from
      if (neighbor === parentDot) continue;

      // Find the line connecting current dot and neighbor
      const line = playerLines.find(
        (l) =>
          (l.a === currentDot && l.b === neighbor) ||
          (l.a === neighbor && l.b === currentDot),
      );

      if (!line) continue;

      if (visited.has(neighbor)) {
        // Found a cycle
        const cycleStart = pathDots.indexOf(neighbor);
        if (cycleStart !== -1 && depth - cycleStart >= 3) {
          // Get cycle dots and lines
          const cycleDots = pathDots.slice(cycleStart);
          cycleDots.push(neighbor); // Close the loop

          // Add the current line to complete the cycle
          pathLines.push(line.id);

          // Convert to a set of unique line IDs
          const uniqueLineIds = [...new Set(pathLines)];

          // We found a valid cycle with at least 3 vertices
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

  // Try to find a cycle starting from the new line's endpoints
  findCycle(newLine.a, null, 0) || findCycle(newLine.b, null, 0);

  if (pathLines.length < 3) {
    return null; // No valid cycle found
  }

  // Create a new zone
  const zoneId = getNextZoneId();

  // Get vertices from the found cycle
  const vertices: { x: number; y: number }[] = [];
  const zoneDots: number[] = [];

  for (const dotId of new Set(pathDots)) {
    const dot = dots.find((d) => d.id === dotId);
    if (dot) {
      vertices.push({ x: dot.x, y: dot.y });
      zoneDots.push(dotId);
    }
  }

  // Calculate area score (scale it appropriately)
  const area = calculatePolygonArea(vertices);
  const areaScore = Math.floor(area * 10); // Scale as needed

  // Determine left/right for each line
  const zoneLines: { lineId: number; isLeft: boolean }[] = [];

  for (const lineId of pathLines) {
    const line = lines.find((l) => l.id === lineId);
    if (!line) continue;

    // For simplicity, we'll set all as left for now
    // In a real implementation, you'd need to calculate the correct orientation
    zoneLines.push({ lineId, isLeft: true });

    // Update the line's zone association
    line.leftZoneId = zoneId;
  }

  // Calculate bounding box
  const minX = Math.min(...vertices.map((v) => v.x));
  const maxX = Math.max(...vertices.map((v) => v.x));
  const minY = Math.min(...vertices.map((v) => v.y));
  const maxY = Math.max(...vertices.map((v) => v.y));

  const boundingBox = { minX, maxX, minY, maxY };

  // Create the zone
  const zone: Zone = {
    id: zoneId,
    owner,
    areaScore,
    lines: zoneLines,
    dots: zoneDots,
    boundingBox,
  };

  // Store the zone
  zones.set(zoneId, zone);

  return zone;
}

// Function to send all zones to a player when they join
export function sendAllZones(ws: any): void {
  if (zones.size === 0) return;

  // Convert to arrays for the packet builder
  const allZones = Array.from(zones.values());

  // Send a bulk update with all zones
  const buf = buildBulkZoneUpdate(allZones, [], []);
  ws.send(buf);
}
