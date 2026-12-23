import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import skinData from "../skins/skinData.json";

type SkinData = {
  single: {
    id: number;
    path: string;
  }[];
  categories: {
    name: string;
    hidden?: boolean;
    list: {
      id: number;
      path: string;
    }[];
  }[];
};

function buildSkinCategories(skinData: SkinData) {
  return skinData.categories
    .map((category) => {
      if (category.hidden) return null;
      return {
        name: category.name,
        list: category.list.map((item) => item.id),
      };
    })
    .filter(Boolean);
}

// Served forever from the browser's cache, as a changed picture gets a new name.
const PICTURES = "./public/assets/skins";

// These come with the game's sprite sheets, which are always loaded. To change one
// of them, change the sheet.
const inSpriteSheets = new Set(
  ["spritesheet9", "spritesheet92"].flatMap((sheet) =>
    Object.keys(JSON.parse(readFileSync(`./public/img/${sheet}.json`, "utf8")).frames),
  ),
);

/** The type and size of a picture: PNG from the skin editor, or lossless WebP, which is much smaller. */
function measure(name: string, data: Buffer): [string, number, number] {
  if (data.readUInt32BE(0) === 0x89504e47) {
    return ["png", data.readUInt32BE(16), data.readUInt32BE(20)];
  }
  if (data.toString("latin1", 8, 16) === "WEBPVP8L") {
    const size = data.readUInt32LE(21);
    return ["webp", (size & 0x3fff) + 1, ((size >> 14) & 0x3fff) + 1];
  }
  throw new Error(`${name} is neither a PNG nor a lossless WebP`);
}

/** Saves a picture and returns its file name and size, which sprites need before it has loaded. */
function savePicture(name: string, dataUrl: string): [string, number, number] {
  const data = Buffer.from(dataUrl.slice(dataUrl.indexOf(",") + 1), "base64");
  const [type, width, height] = measure(name, data);
  const file = `${createHash("sha256").update(data).digest("hex").slice(0, 12)}.${type}`;
  writeFileSync(`${PICTURES}/${file}`, data);
  return [file, width, height];
}

function buildSkins(skinData: SkinData) {
  const output: {
    specs: Record<
      string,
      {
        id: number;
      }
    >;
    images: Record<string, [string, number, number]>;
  } = {
    specs: {},
    images: {},
  };

  const skinList = [
    ...skinData.categories.flatMap((i) => i.list),
    ...skinData.single,
  ];

  for (const skin of skinList) {
    let filePath = `./skins${skin.path}.txt`;
    if (!existsSync(filePath)) {
      const alt1 = `./skins${skin.path.replace("/[In-Game]/", "/[In-game]/")}.txt`;
      const alt2 = `./skins${skin.path.replace("/[In-game]/", "/[In-Game]/")}.txt`;
      if (existsSync(alt1)) filePath = alt1;
      else if (existsSync(alt2)) filePath = alt2;
    }
    const skinFile = JSON.parse(readFileSync(filePath, "utf8"));
    output.specs[skin.id] = skinFile.spec;

    for (const image in skinFile.images) {
      if (inSpriteSheets.has(image)) continue;
      output.images[image] = savePicture(image, skinFile.images[image]);
    }
  }

  return output;
}

writeFileSync(
  "./src/skin-categories.json",
  JSON.stringify({
    categories: buildSkinCategories(skinData as SkinData),
    single: skinData.single.map((item) => item.id),
  }),
);

rmSync(PICTURES, { recursive: true, force: true });
mkdirSync(PICTURES, { recursive: true });
writeFileSync("./src/skins.json", JSON.stringify(buildSkins(skinData as SkinData)));
