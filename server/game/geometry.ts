export interface Point {
  x: number;
  y: number;
}

/**
 * Checks if two line segments (p1-p2) and (p3-p4) intersect.
 * Returns false if they only share a common endpoint.
 */
export function linesIntersect(
  p1: Point,
  p2: Point,
  p3: Point,
  p4: Point,
  tolerance = 1e-5,
): boolean {
  // Check if endpoints are shared
  if (
    Math.hypot(p1.x - p3.x, p1.y - p3.y) < tolerance ||
    Math.hypot(p1.x - p4.x, p1.y - p4.y) < tolerance ||
    Math.hypot(p2.x - p3.x, p2.y - p3.y) < tolerance ||
    Math.hypot(p2.x - p4.x, p2.y - p4.y) < tolerance
  ) {
    return false;
  }

  const ccw = (a: Point, b: Point, c: Point): number => {
    return (c.y - a.y) * (b.x - a.x) - (b.y - a.y) * (c.x - a.x);
  };

  const cp1 = ccw(p1, p2, p3);
  const cp2 = ccw(p1, p2, p4);
  const cp3 = ccw(p3, p4, p1);
  const cp4 = ccw(p3, p4, p2);

  return (
    ((cp1 > 0 && cp2 < 0) || (cp1 < 0 && cp2 > 0)) &&
    ((cp3 > 0 && cp4 < 0) || (cp3 < 0 && cp4 > 0))
  );
}

/**
 * Calculates perpendicular distance from point p to segment a-b.
 */
export function distPointToSegment(
  px: number,
  py: number,
  ax: number,
  ay: number,
  bx: number,
  by: number,
): number {
  const vx = bx - ax;
  const vy = by - ay;
  const wx = px - ax;
  const wy = py - ay;

  const c1 = vx * wx + vy * wy;
  if (c1 <= 0) return Math.hypot(px - ax, py - ay);

  const c2 = vx * vx + vy * vy;
  if (c2 <= c1) return Math.hypot(px - bx, py - by);

  const t = c1 / c2;
  const ix = ax + t * vx;
  const iy = ay + t * vy;
  return Math.hypot(px - ix, py - iy);
}

/**
 * Checks if a circle (cx, cy, r) intersects a line segment (x1, y1)-(x2, y2).
 */
export function segmentCircleIntersect(
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  cx: number,
  cy: number,
  r: number,
): boolean {
  return distPointToSegment(cx, cy, x1, y1, x2, y2) <= r;
}

/**
 * Computes polygon area using the Shoelace formula.
 */
export function calculatePolygonArea(vertices: Point[]): number {
  const n = vertices.length;
  if (n < 3) return 0;

  let area = 0;
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    area += vertices[i].x * vertices[j].y;
    area -= vertices[j].x * vertices[i].y;
  }
  return Math.abs(area) / 2;
}

/**
 * Checks if point (px, py) is strictly inside polygon using ray-casting.
 */
export function isPointInPolygon(
  px: number,
  py: number,
  vertices: Point[],
): boolean {
  let inside = false;
  for (let i = 0, j = vertices.length - 1; i < vertices.length; j = i++) {
    const xi = vertices[i].x;
    const yi = vertices[i].y;
    const xj = vertices[j].x;
    const yj = vertices[j].y;

    const intersect =
      yi > py !== yj > py && px < ((xj - xi) * (py - yi)) / (yj - yi) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}

/**
 * Rasterizes polygon to 96x96 minimap horizontal scanline spans [y, x1, x2].
 * This generates the exact format expected by Opcode 31.
 */
export function rasterizePolygonToMinimapSpans(
  vertices: Point[],
  mapWidth: number,
  mapHeight: number,
  minimapSize = 96,
): { y: number; x1: number; x2: number }[] {
  if (vertices.length < 3) return [];

  // Map world vertices to 96x96 minimap grid coordinates
  const poly = vertices.map((v) => ({
    x: Math.max(0, Math.min(minimapSize - 1, (v.x / mapWidth) * minimapSize)),
    y: Math.max(0, Math.min(minimapSize - 1, (v.y / mapHeight) * minimapSize)),
  }));

  let minY = minimapSize;
  let maxY = 0;
  for (const p of poly) {
    if (p.y < minY) minY = p.y;
    if (p.y > maxY) maxY = p.y;
  }

  const startY = Math.max(0, Math.floor(minY));
  const endY = Math.min(minimapSize - 1, Math.ceil(maxY));
  const spans: { y: number; x1: number; x2: number }[] = [];

  for (let y = startY; y <= endY; y++) {
    const scanY = y + 0.5;
    const intersections: number[] = [];

    for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
      const p1 = poly[j];
      const p2 = poly[i];

      if ((p1.y <= scanY && p2.y > scanY) || (p2.y <= scanY && p1.y > scanY)) {
        const t = (scanY - p1.y) / (p2.y - p1.y);
        const x = p1.x + t * (p2.x - p1.x);
        intersections.push(x);
      }
    }

    if (intersections.length < 2) continue;
    intersections.sort((a, b) => a - b);

    for (let i = 0; i < intersections.length - 1; i += 2) {
      const x1 = Math.max(
        0,
        Math.min(minimapSize - 1, Math.floor(intersections[i])),
      );
      const x2 = Math.max(
        0,
        Math.min(minimapSize - 1, Math.ceil(intersections[i + 1])),
      );
      if (x2 >= x1) {
        spans.push({ y, x1, x2 });
      }
    }
  }

  return spans;
}

/**
 * Merges overlapping and adjacent horizontal scanline spans [y, x1, x2].
 * Returns an optimal non-overlapping array of spans sorted by row y and x1.
 */
export function consolidateMinimapSpans(
  spans: { y: number; x1: number; x2: number }[],
  minimapSize = 96,
): { y: number; x1: number; x2: number }[] {
  if (spans.length <= 1) return spans;

  const rowMap = new Map<number, { x1: number; x2: number }[]>();
  for (const s of spans) {
    let row = rowMap.get(s.y);
    if (!row) {
      row = [];
      rowMap.set(s.y, row);
    }
    row.push({ x1: s.x1, x2: s.x2 });
  }

  const result: { y: number; x1: number; x2: number }[] = [];
  const rows = Array.from(rowMap.keys()).sort((a, b) => a - b);

  for (const y of rows) {
    const intervals = rowMap.get(y)!;
    intervals.sort((a, b) => a.x1 - b.x1);

    let cur = { x1: intervals[0].x1, x2: intervals[0].x2 };
    for (let i = 1; i < intervals.length; i++) {
      const next = intervals[i];
      if (next.x1 <= cur.x2 + 1) {
        cur.x2 = Math.max(cur.x2, next.x2);
      } else {
        result.push({ y, x1: cur.x1, x2: cur.x2 });
        cur = { x1: next.x1, x2: next.x2 };
      }
    }
    result.push({ y, x1: cur.x1, x2: cur.x2 });
  }

  return result;
}

/**
 * Determines whether polygon A is completely contained inside polygon B.
 */
export function isPolygonInsidePolygon(
  polyA: Point[],
  polyB: Point[],
): boolean {
  if (polyA.length < 3 || polyB.length < 3) return false;

  const areaA = calculatePolygonArea(polyA);
  const areaB = calculatePolygonArea(polyB);
  if (areaA >= areaB * 0.999) return false;

  // Check bounding boxes
  let minBx = Infinity,
    maxBx = -Infinity,
    minBy = Infinity,
    maxBy = -Infinity;
  for (const p of polyB) {
    if (p.x < minBx) minBx = p.x;
    if (p.x > maxBx) maxBx = p.x;
    if (p.y < minBy) minBy = p.y;
    if (p.y > maxBy) maxBy = p.y;
  }

  for (const p of polyA) {
    if (
      p.x < minBx - 0.01 ||
      p.x > maxBx + 0.01 ||
      p.y < minBy - 0.01 ||
      p.y > maxBy + 0.01
    ) {
      return false;
    }
  }

  // Check centroid of polyA
  const cx = polyA.reduce((sum, p) => sum + p.x, 0) / polyA.length;
  const cy = polyA.reduce((sum, p) => sum + p.y, 0) / polyA.length;
  if (!isPointInPolygon(cx, cy, polyB)) {
    return false;
  }

  // Ensure no boundary edges cross (other than at shared endpoints)
  for (let i = 0; i < polyA.length; i++) {
    const a1 = polyA[i];
    const a2 = polyA[(i + 1) % polyA.length];
    for (let j = 0; j < polyB.length; j++) {
      const b1 = polyB[j];
      const b2 = polyB[(j + 1) % polyB.length];
      if (linesIntersect(a1, a2, b1, b2)) {
        const isSharedEndpoint =
          Math.hypot(a1.x - b1.x, a1.y - b1.y) < 1e-4 ||
          Math.hypot(a1.x - b2.x, a1.y - b2.y) < 1e-4 ||
          Math.hypot(a2.x - b1.x, a2.y - b1.y) < 1e-4 ||
          Math.hypot(a2.x - b2.x, a2.y - b2.y) < 1e-4;
        if (!isSharedEndpoint) {
          return false;
        }
      }
    }
  }

  return true;
}
