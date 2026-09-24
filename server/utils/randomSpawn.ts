import {
  MAP_HEIGHT,
  MAP_SHAPE,
  MAP_WIDTH,
  SAFE_MARGIN_X,
  SAFE_MARGIN_Y,
} from "../constants/game";
import { MapShape } from "../constants/types";

export function randomSpawn(
  mapWidth = MAP_WIDTH,
  mapHeight = MAP_HEIGHT,
): { x: number; y: number } {
  if (MAP_SHAPE === MapShape.Circle) {
    const radius = Math.min(mapWidth, mapHeight) / 2 - SAFE_MARGIN_X;
    const angle = Math.random() * Math.PI * 2;
    const r = Math.sqrt(Math.random()) * radius;
    return {
      x: mapWidth / 2 + r * Math.cos(angle),
      y: mapHeight / 2 + r * Math.sin(angle),
    };
  } else if (MAP_SHAPE === MapShape.Hexagon) {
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
