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

const mapText = `MAP_WIDTH 30
MAP_HEIGHT 30
KOTH 5 5 15 15
d 4 8.517277717590332 5.77396297454834
d 7 11.166850090026855 5.859432697296143
d 10 12.577106475830078 9.192766189575195
d 13 10.568559646606445 11.115842819213867
d 16 8.132661819458008 10.688492774963379
d 20 7.491636276245117 8.808151245117188
d 23 9.671123504638672 9.107295989990234
d 38 15.312149047851562 13.808151245117188
d 39 16.97881507873535 16.244049072265625
d 41 18.688217163085938 15.004732131958008
d 43 19.201038360595703 11.244048118591309
d 53 15.269413948059082 9.620116233825684
d 56 17.02155113220215 7.226954460144043
d 58 11.936080932617188 2.440629482269287
d 60 7.491636276245117 2.61156964302063
d 62 5.483089447021484 4.4919114112854
d 64 4.243772983551025 6.543193817138672
d 66 4.286508083343506 10.17567253112793
d 68 4.713858604431152 12.739774703979492
d 70 4.799328804016113 14.620116233825684
d 72 4.842063903808594 16.329519271850586
d 74 5.141209125518799 17.825244903564453
d 76 6.209585189819336 17.910715103149414
d 78 8.26086711883545 18.03891944885254
d 80 8.688218116760254 19.32097053527832
d 82 7.961721897125244 20.987638473510742
d 84 9.628388404846191 23.50900650024414
d 86 10.910439491271973 21.970544815063477
d 88 11.765140533447266 20.987638473510742
d 90 13.38907241821289 22.184219360351562
d 92 13.517277717590332 24.6201171875
d 94 14.884799003601074 25.603023529052734
d 96 15.397619247436523 23.20985984802246
d 98 15.312149047851562 18.380800247192383
d 100 17.918987274169922 20.26114273071289
d 102 18.346336364746094 22.0987491607666
d 104 17.918987274169922 25.303876876831055
d 106 19.671123504638672 26.970544815063477
d 108 21.209585189819336 23.42353630065918
d 110 22.83351707458496 23.936355590820312
d 112 22.918987274169922 26.585927963256836
d 114 22.705310821533203 27.269689559936523
d 116 21.765140533447266 28.85088539123535
d 118 18.602746963500977 29.40644073486328
d 120 17.27796173095703 28.295330047607422
d 122 16.2523193359375 27.355159759521484
l 7 4
l 7 10
l 13 10
l 20 16
l 20 4
l 4 23
l 16 23
l 23 20
l 7 23
l 23 13
l 10 23
l 13 16
l 38 39
l 39 41
l 41 43
l 53 38
l 53 43
l 43 56
l 56 58
l 58 60
l 60 62
l 62 64
l 64 66
l 66 68
l 68 70
l 70 72
l 72 74
l 74 76
l 76 78
l 78 80
l 80 82
l 82 84
l 84 86
l 86 88
l 88 90
l 90 92
l 92 94
l 94 96
l 96 98
l 98 100
l 100 102
l 102 104
l 104 106
l 106 108
l 108 110
l 110 112
l 112 114
l 114 116
l 116 118
l 118 120
l 120 122
l 122 94
z 23 13 10
z 13 16 23
z 7 10 23
z 4 23 20
z 7 23 4
z 16 23 20
z 94 96 98 100 102 104 106 108 110 112 114 116 118 120 122
`;

export const mapFile = parseMapFile(mapText);
export const defaultGeometry = geometryFromMap(mapFile);
