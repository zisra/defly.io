import { isPolygonInsidePolygon, calculatePolygonArea, type Point } from "../server/game/geometry";

function test(name: string, polyA: Point[], polyB: Point[], expected: boolean) {
  const result = isPolygonInsidePolygon(polyA, polyB);
  console.log(`${name}: expected=${expected}, got=${result} => ${result === expected ? "PASS" : "FAIL"}`);
}

// 1. Completely inside
test("Inner triangle inside outer triangle",
  [{ x: 2, y: 2 }, { x: 4, y: 2 }, { x: 3, y: 4 }],
  [{ x: 0, y: 0 }, { x: 10, y: 0 }, { x: 5, y: 10 }],
  true
);

// 2. Shares an edge
test("Inner triangle sharing bottom edge",
  [{ x: 0, y: 0 }, { x: 10, y: 0 }, { x: 5, y: 3 }],
  [{ x: 0, y: 0 }, { x: 10, y: 0 }, { x: 5, y: 10 }],
  true
);

// 3. Completely outside
test("Triangle outside",
  [{ x: 20, y: 20 }, { x: 25, y: 20 }, { x: 22, y: 25 }],
  [{ x: 0, y: 0 }, { x: 10, y: 0 }, { x: 5, y: 10 }],
  false
);

// 4. Crossing boundary (partially overlapping)
test("Triangle crossing boundary",
  [{ x: 4, y: 4 }, { x: 8, y: 4 }, { x: 6, y: 12 }],
  [{ x: 0, y: 0 }, { x: 10, y: 0 }, { x: 5, y: 10 }],
  false
);

// 5. Adjacent sharing an edge but outside
test("Adjacent triangle sharing edge",
  [{ x: 0, y: 0 }, { x: 10, y: 0 }, { x: 5, y: -5 }],
  [{ x: 0, y: 0 }, { x: 10, y: 0 }, { x: 5, y: 10 }],
  false
);

// 6. Reverse check (outer inside inner should be false)
test("Outer inside inner",
  [{ x: 0, y: 0 }, { x: 10, y: 0 }, { x: 5, y: 10 }],
  [{ x: 2, y: 2 }, { x: 4, y: 2 }, { x: 3, y: 4 }],
  false
);

// 7. Inner triangle sharing two edges of a quad
test("Inner triangle sharing two edges of a quad",
  [{ x: 0, y: 0 }, { x: 10, y: 0 }, { x: 10, y: 10 }],
  [{ x: 0, y: 0 }, { x: 10, y: 0 }, { x: 10, y: 10 }, { x: 0, y: 10 }],
  true
);

