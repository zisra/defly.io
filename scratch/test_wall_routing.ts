import { linesIntersect, distPointToSegment, type Point } from "../server/game/geometry";
import type { Dot, Line } from "../server/constants/types";

interface SubWall {
  from: Dot;
  to: Dot;
}

export function computeWallPlacement(
  alphaStart: Dot,
  gammaTarget: Dot,
  playerId: number,
  allDots: Map<number, Dot>,
  allLines: Map<number, Line>,
  maxLineLength = 20.0,
  dotRadius = 0.5,
  wallThickness = 0.5,
): { success: boolean; subWalls: SubWall[]; finalAnchor: Dot; errorCode?: number } {
  let alpha = alphaStart;
  const gamma = gammaTarget;
  const subWalls: SubWall[] = [];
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
        // alpha and beta are same point
        alpha = beta;
        break;
      }

      type Interference =
        | { type: "tower"; dot: Dot; t: number; isOwn: boolean }
        | { type: "wall"; line: Line; t: number; hitPoint: Point; isOwn: boolean; closestDot: Dot };

      const interferences: Interference[] = [];

      // Check towers along alpha -> beta (ignoring map owner 1 towers)
      for (const d of allDots.values()) {
        if (d.dotId === alpha.dotId || d.dotId === beta.dotId) continue;
        if (d.ownerId === 1) continue; // ignoring grey towers

        const dist = distPointToSegment(d.x, d.y, alphaPos.x, alphaPos.y, betaPos.x, betaPos.y);
        if (dist <= dotRadius + wallThickness * 0.4) {
          // Check projection parameter t
          const t = ((d.x - alphaPos.x) * segVec.x + (d.y - alphaPos.y) * segVec.y) / segLenSq;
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
      for (const l of allLines.values()) {
        if (
          (l.dot1Id === alpha.dotId && l.dot2Id === beta.dotId) ||
          (l.dot2Id === alpha.dotId && l.dot1Id === beta.dotId)
        ) {
          // Exactly the segment we are connecting
          continue;
        }

        const d1 = allDots.get(l.dot1Id);
        const d2 = allDots.get(l.dot2Id);
        if (!d1 || !d2) continue;

        if (linesIntersect(alphaPos, betaPos, { x: d1.x, y: d1.y }, { x: d2.x, y: d2.y })) {
          // Compute intersection point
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
                hitPoint: { x: hitX, y: hitY },
                isOwn: l.ownerId === playerId,
                closestDot,
              });
            }
          }
        }
      }

      // 3. If there is no interference between the current two destination towers go to 8
      if (interferences.length === 0) {
        // Step 8: Place a wall between alpha and beta
        const dist = Math.hypot(beta.x - alpha.x, beta.y - alpha.y);
        if (dist > maxLineLength) {
          return { success: false, subWalls, finalAnchor: alpha, errorCode: 3 }; // line so long
        }

        // Check if line already exists between alpha and beta
        let alreadyExists = false;
        for (const l of allLines.values()) {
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

        // Step 9: Beta becomes the new alpha; if alpha = gamma finished
        alpha = beta;
        break; // break inner resolution loop, continue outer while
      }

      // Sort interferences by distance from alpha (t ascending)
      interferences.sort((a, b) => a.t - b.t);
      const first = interferences[0];

      // 4. Get first interference; if not own team, skip to 7
      if (!first.isOwn) {
        // 7. Interference from another team's towers/walls: cannot cross!
        return { success: false, subWalls, finalAnchor: alpha, errorCode: 1 }; // Can't cross enemy lines
      }

      // 5. If it is a tower, snap the wall to this tower and go to 1
      if (first.type === "tower") {
        beta = first.dot;
        // Check if segment alpha -> beta is clear (since first was closest, it should be clear)
        // Go to step 8 for this segment
        const dist = Math.hypot(beta.x - alpha.x, beta.y - alpha.y);
        if (dist > maxLineLength) {
          return { success: false, subWalls, finalAnchor: alpha, errorCode: 3 };
        }

        let alreadyExists = false;
        for (const l of allLines.values()) {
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

        // 9. Beta becomes the new alpha
        alpha = beta;
        break; // break inner loop, back to 1
      }

      // 6. If it is a wall, snap to closest tower of that wall and re-check (go to 2)
      if (first.type === "wall") {
        if (first.closestDot.dotId === alpha.dotId) {
          // Already at this tower, cannot snap to self
          return { success: false, subWalls, finalAnchor: alpha, errorCode: 1 };
        }
        beta = first.closestDot;
        // re-run inner loop from step 2 with new beta
      }
    }
  }

  return { success: true, subWalls, finalAnchor: alpha };
}

// TEST CASES
console.log("=== Testing computeWallPlacement ===");

const dots = new Map<number, Dot>();
const lines = new Map<number, Line>();

const dotA: Dot = { dotId: 1, ownerId: 2, x: 10, y: 10, hp: 1, maxHP: 1, shieldAppear: 0, creationTick: 0 };
const dotB: Dot = { dotId: 2, ownerId: 2, x: 20, y: 10, hp: 1, maxHP: 1, shieldAppear: 0, creationTick: 0 };
const dotC: Dot = { dotId: 3, ownerId: 2, x: 30, y: 10, hp: 1, maxHP: 1, shieldAppear: 0, creationTick: 0 };

dots.set(1, dotA);
dots.set(2, dotB);
dots.set(3, dotC);

// Existing line between A and B
lines.set(100, { lineId: 100, ownerId: 2, dot1Id: 1, dot2Id: 2, leftZoneId: 0, rightZoneId: 0 });

// User scenario: anchor is A (1), building C (3) to the right of B (2)
const result = computeWallPlacement(dotA, dotC, 2, dots, lines);
console.log("Result for A -> C through B:", result);

console.log(`Success: ${result.success}`);
console.log(`Subwalls count: ${result.subWalls.length}`);
for (const sw of result.subWalls) {
  console.log(`  Subwall from Dot ${sw.from.dotId} (${sw.from.x}, ${sw.from.y}) -> Dot ${sw.to.dotId} (${sw.to.x}, ${sw.to.y})`);
}
console.log(`Final anchor: Dot ${result.finalAnchor.dotId}`);

if (!result.success || result.subWalls.length !== 1 || result.subWalls[0].from.dotId !== 2 || result.subWalls[0].to.dotId !== 3 || result.finalAnchor.dotId !== 3) {
  console.error("FAIL: Expected 1 subwall (B -> C) and final anchor C!");
  process.exit(1);
} else {
  console.log("PASS: Successfully routed through B to C!");
}

// Case 2: A and B exist with NO line between them. Anchor is A, building C.
console.log("\n--- Case 2: A and B not yet connected ---");
const lines2 = new Map<number, Line>();
const result2 = computeWallPlacement(dotA, dotC, 2, dots, lines2);
console.log(`Success: ${result2.success}`);
console.log(`Subwalls count: ${result2.subWalls.length}`);
for (const sw of result2.subWalls) {
  console.log(`  Subwall from Dot ${sw.from.dotId} (${sw.from.x}, ${sw.from.y}) -> Dot ${sw.to.dotId} (${sw.to.x}, ${sw.to.y})`);
}
console.log(`Final anchor: Dot ${result2.finalAnchor.dotId}`);

if (!result2.success || result2.subWalls.length !== 2 || result2.subWalls[0].to.dotId !== 2 || result2.subWalls[1].to.dotId !== 3) {
  console.error("FAIL: Expected 2 subwalls (A -> B, B -> C)!");
  process.exit(1);
} else {
  console.log("PASS: Successfully created both A -> B and B -> C subwalls!");
}

// Case 3: Enemy wall crosses path A -> C
console.log("\n--- Case 3: Enemy wall crosses path ---");
const lines3 = new Map<number, Line>();
const enemyD1: Dot = { dotId: 91, ownerId: 3, x: 25, y: 0, hp: 1, maxHP: 1, shieldAppear: 0, creationTick: 0 };
const enemyD2: Dot = { dotId: 92, ownerId: 3, x: 25, y: 20, hp: 1, maxHP: 1, shieldAppear: 0, creationTick: 0 };
dots.set(91, enemyD1);
dots.set(92, enemyD2);
lines3.set(901, { lineId: 901, ownerId: 3, dot1Id: 91, dot2Id: 92, leftZoneId: 0, rightZoneId: 0 });

const result3 = computeWallPlacement(dotA, dotC, 2, dots, lines3);
console.log("Result with enemy wall:", result3);
if (result3.success) {
  console.error("FAIL: Expected failure when crossing enemy wall!");
  process.exit(1);
} else {
  console.log(`PASS: Blocked by enemy wall with errorCode=${result3.errorCode}!`);
}

