import type { Dot, Line, MapFile } from "./constants/types";
import type { Zone } from "./game/zone";

export function parseMapFile(mapText: string) {
  const lines = mapText.split(/\r?\n/);
  const map: MapFile = {
    width: null,
    height: null,
    koth: null,
    dots: [],
    lines: [],
    zones: [],
  };

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line) continue; // skip empty lines
    const tokens = line.split(/\s+/);

    switch (tokens[0]) {
      case "MAP_WIDTH":
        map.width = parseFloat(tokens[1]);
        break;
      case "MAP_HEIGHT":
        map.height = parseFloat(tokens[1]);
        break;
      case "KOTH":
        map.koth = {
          x1: parseFloat(tokens[1]),
          y1: parseFloat(tokens[2]),
          x2: parseFloat(tokens[3]),
          y2: parseFloat(tokens[4]),
        };
        break;
      case "d":
        map.dots.push({
          id: parseInt(tokens[1]),
          x: parseFloat(tokens[2]),
          y: parseFloat(tokens[3]),
          owner: tokens[4] ? parseInt(tokens[4]) : 1,
        });
        break;
      case "l":
        map.lines.push({
          from: parseInt(tokens[1]),
          to: parseInt(tokens[2]),
        });
        break;
      case "z":
        map.zones.push(tokens.slice(1).map(Number));
        break;
      // ignore other lines
    }
  }
  return map;
}

export function geometryFromMap(file: MapFile): {
  dots: Dot[];
  lines: Line[];
  zones: Zone[];
} {
  // Convert dots
  const dots: Dot[] = file.dots.map((d) => ({
    id: d.id,
    owner: 1,
    x: d.x,
    y: d.y,
    creationTick: 0, // Placeholder; modify if tick data is available elsewhere
  }));

  // Convert lines
  const lines: Line[] = file.lines.map((l, idx) => ({
    id: idx,
    owner: 1, // Default owner; adjust if line ownership is known
    a: l.from,
    b: l.to,
    leftZoneId: -1, // Placeholder; will be updated later if zone adjacency is known
    rightZoneId: -1,
  }));

  // Convert zones
  const zones: Zone[] = file.zones.map((zoneDotIds, idx) => {
    const zoneDots = zoneDotIds.map((id) => {
      const dot = file.dots.find((d) => d.id === id);
      if (!dot) throw new Error(`Dot with ID ${id} not found in zone ${idx}`);
      return dot;
    });

    const minX = Math.min(...zoneDots.map((d) => d.x));
    const maxX = Math.max(...zoneDots.map((d) => d.x));
    const minY = Math.min(...zoneDots.map((d) => d.y));
    const maxY = Math.max(...zoneDots.map((d) => d.y));

    return {
      id: idx,
      owner: 1, // Placeholder; ownership logic can be added later
      areaScore: 0, // Optional: compute actual polygon area if needed
      lines: file.lines
        .map((l, idx) => ({ id: idx, from: l.from, to: l.to }))
        .filter(
          (line) =>
            zoneDotIds.includes(line.from) && zoneDotIds.includes(line.to),
        )
        .map((line) => ({
          lineId: line.id,
          isLeft: true, // TODO: logic for left/right can be added if needed
        })),
      dots: zoneDotIds,
      boundingBox: { minX, maxX, minY, maxY },
    };
  });

  return { dots, lines, zones };
}

const mapText = `MAP_WIDTH 100
MAP_HEIGHT 100
KOTH 46 46 54 54
d 1 100 56
d 2 100 54
d 3 100 2
d 4 100 4
d 5 100 8
d 6 100 6
d 9 100 0
d 10 100 10
d 11 100 12
d 12 100 14
d 13 100 16
d 14 100 18
d 15 100 20
d 16 100 22
d 17 100 24
d 18 100 26
d 19 100 28
d 20 100 32
d 21 100 30
d 22 100 34
d 23 100 36
d 24 100 38
d 25 100 40
d 26 100 42
d 27 100 44
d 28 100 46
d 29 100 48
d 32 100 50
d 33 100 52
d 34 100 58
d 35 100 60
d 36 100 62
d 37 100 64
d 38 100 66
d 39 100 68
d 41 100 72
d 42 100 74
d 43 100 76
d 44 100 78
d 45 100 80
d 46 100 82
d 47 100 84
d 48 100 86
d 49 100 88
d 50 100 90
d 51 100 92
d 52 100 94
d 53 100 96
d 54 100 98
d 57 98 100
d 58 96 100
d 59 94 100
d 60 92 100
d 61 90 100
d 62 88 100
d 63 86 100
d 67 100 100
d 70 84 100
d 71 82 100
d 72 80 100
d 73 78 100
d 74 76 100
d 75 74 100
d 76 72 100
d 77 70 100
d 78 68 100
d 79 66 100
d 80 64 100
d 81 62 100
d 82 60 100
d 83 58 100
d 84 56 100
d 85 54 100
d 86 52 100
d 87 50 100
d 88 48 100
d 89 46 100
d 90 42 100
d 91 44 100
d 92 40 100
d 93 4 100
d 94 2 100
d 95 6 100
d 96 8 100
d 97 10 100
d 98 14 100
d 99 12 100
d 100 16 100
d 101 18 100
d 102 20 100
d 103 22 100
d 104 24 100
d 105 26 100
d 106 28 100
d 107 30 100
d 108 32 100
d 109 34 100
d 110 36 100
d 111 38 100
d 112 98 0
d 113 94 0
d 114 96 0
d 115 90 0
d 116 92 0
d 117 88 0
d 118 86 0
d 119 84 0
d 120 82 0
d 121 80 0
d 122 78 0
d 123 74 0
d 124 76 0
d 125 72 0
d 126 70 0
d 127 68 0
d 128 66 0
d 129 64 0
d 130 62 0
d 131 60 0
d 132 58 0
d 133 56 0
d 134 52 0
d 135 54 0
d 136 50 0
d 138 44 0
d 139 48 0
d 141 46 0
d 142 42 0
d 143 40 0
d 144 38 0
d 145 36 0
d 146 34 0
d 147 32 0
d 148 30 0
d 149 28 0
d 150 26 0
d 151 24 0
d 152 22 0
d 153 20 0
d 154 18 0
d 155 16 0
d 156 14 0
d 157 12 0
d 158 10 0
d 159 8 0
d 160 6 0
d 161 4 0
d 162 2 0
d 163 0 0
d 164 0 2
d 165 0 4
d 167 0 6
d 168 0 8
d 169 0 10
d 170 0 12
d 171 0 16
d 172 0 14
d 173 0 18
d 174 0 20
d 175 0 24
d 176 0 22
d 177 0 26
d 178 0 28
d 179 0 32
d 180 0 30
d 181 0 34
d 182 0 36
d 183 0 38
d 184 0 42
d 185 0 40
d 186 0 44
d 187 0 46
d 188 0 48
d 189 0 52
d 190 0 50
d 191 0 54
d 192 0 58
d 193 0 56
d 194 0 60
d 195 0 64
d 196 0 62
d 197 0 66
d 198 0 68
d 199 0 70
d 200 0 74
d 201 0 72
d 204 0 76
d 205 0 78
d 206 0 80
d 207 0 82
d 208 0 84
d 209 0 86
d 210 0 88
d 211 0 90
d 212 0 94
d 213 0 92
d 214 0 96
d 215 0 98
d 216 0 100
d 240 54 50
d 246 46 50
d 250 46 48
d 251 46 46
d 253 46 52
d 254 46 54
d 256 48 54
d 257 54 54
d 259 52 54
d 261 50 54
d 262 54 46
d 263 52 46
d 264 50 46
d 265 48 46
d 269 54 48
d 272 54 52
d 300 52 48
d 301 52 52
d 303 48 52
d 305 48 48
d 311 46 42
d 312 54 42
d 314 50 4
d 318 58 46
d 319 58 54
d 325 95.87366485595703 49.19747543334961
d 329 46 58
d 330 54 58
d 332 50 96
d 336 42 46
d 339 4 50
d 343 40 48
d 346 48 60
d 347 52 60
d 349 60 52
d 350 60 48
d 352 52 40
d 353 48 40
d 355 44 40
d 356 40 44
d 362 60 44
d 363 56 40
d 368 42 54
d 372 40 52
d 375 40 56
d 376 44 60
d 378 56 60
d 379 60 56
d 383 60 40
d 384 60 60
d 385 40 60
d 386 40 40
d 432 62 62
d 433 64 64
d 434 66 66
d 435 68 68
d 436 38 62
d 438 36 64
d 439 34 66
d 440 32 68
d 441 38 38
d 442 36 36
d 443 34 34
d 444 32 32
d 445 62 38
d 446 64 36
d 448 66 34
d 449 68 32
d 450 70 30
d 451 70 24
d 455 76 30
d 459 70 70
d 460 70 76
d 464 76 70
d 468 30 70
d 469 24 70
d 473 30 76
d 477 30 30
d 478 30 24
d 482 24 30
d 486 78 22
d 489 78 78
d 493 22 78
d 497 22 22
d 503 64 60
d 504 60 64
d 506 40 64
d 508 36 60
d 509 32 64
d 510 36 68
d 511 68 64
d 512 64 68
d 513 60 36
d 515 64 40
d 516 68 36
d 517 64 32
d 518 40 36
d 519 36 40
d 520 32 36
d 521 36 32
l 300 301
l 301 303
l 303 305
l 305 300
l 305 301
l 300 303
l 311 312
l 312 314
l 314 311
l 318 319
l 325 318
l 319 325
l 329 330
l 330 332
l 332 329
l 339 336
l 346 347
l 349 350
l 352 353
l 368 336
l 368 339
l 343 372
l 375 376
l 378 379
l 362 363
l 355 356
l 450 451
l 455 450
l 459 460
l 464 459
l 468 469
l 473 468
l 477 478
l 482 477
l 486 451
l 486 455
l 489 464
l 489 460
l 493 469
l 493 473
l 497 482
l 497 478
z 300 301 303 305
z 314 311 312
z 319 325 318
z 332 329 330
z 368 339 336
z 489 464 459 460
z 493 469 468 473
z 477 478 497 482
z 486 451 450 455`;

export const mapFile = parseMapFile(mapText);
export const defaultGeometry = geometryFromMap(mapFile);
