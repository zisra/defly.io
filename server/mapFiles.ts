import { maps } from "./api/lib/queries";
import type { Dot, Line, MapFile } from "./constants/types";
import type { Zone } from "./game/zone";

export function parseMapFile(mapText: string): MapFile {
  const textLines = mapText.split(/\r?\n/);
  const rawDots: { id: number; x: number; y: number; owner: number }[] = [];
  const rawLines: { from: number; to: number }[] = [];
  const rawZones: number[][] = [];

  let width: number | null = null;
  let height: number | null = null;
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
      case "d":
        rawDots.push({
          id: parseInt(tokens[1]),
          x: parseFloat(tokens[2]),
          y: parseFloat(tokens[3]),
          owner: tokens[4] ? parseInt(tokens[4]) : 1,
        });
        break;
      case "l":
        rawLines.push({
          from: parseInt(tokens[1]),
          to: parseInt(tokens[2]),
        });
        break;
      case "z":
        rawZones.push(tokens.slice(1).map(Number));
        break;
    }
  }

  const dots: Dot[] = rawDots.map((d) => ({
    id: d.id,
    owner: d.owner ?? 1,
    x: d.x,
    y: d.y,
    creationTick: 0,
  }));

  const lines: Line[] = rawLines.map((l, idx) => ({
    id: idx,
    owner: 1,
    a: l.from,
    b: l.to,
    leftZoneId: -1,
    rightZoneId: -1,
  }));

  const zones: Zone[] = rawZones.map((zoneDotIds, idx) => {
    const zoneDots = zoneDotIds.map((id) => {
      const dot = rawDots.find((d) => d.id === id);
      if (!dot) throw new Error(`Dot with ID ${id} not found in zone ${idx}`);
      return dot;
    });

    const minX = Math.min(...zoneDots.map((d) => d.x));
    const maxX = Math.max(...zoneDots.map((d) => d.x));
    const minY = Math.min(...zoneDots.map((d) => d.y));
    const maxY = Math.max(...zoneDots.map((d) => d.y));

    return {
      id: idx,
      owner: 1,
      areaScore: 0,
      lines: rawLines
        .map((l, lineIdx) => ({ id: lineIdx, from: l.from, to: l.to }))
        .filter(
          (line) =>
            zoneDotIds.includes(line.from) && zoneDotIds.includes(line.to),
        )
        .map((line) => ({
          lineId: line.id,
          isLeft: true,
        })),
      dots: zoneDotIds,
      boundingBox: { minX, maxX, minY, maxY },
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

const mapText = /*  maps.getAll.all()[2]?.data ||*/ "";

export const mapFile = parseMapFile(mapText);
