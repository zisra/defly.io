import { readFileSync, writeFileSync } from "node:fs";
import skinData from "../skins/skinData.json";

type SkinData = {
  name: string;
  hidden?: boolean;
  list: {
    id: number;
    path: string;
  }[];
}[];

function buildSkinCategories(skinData: SkinData) {
  return skinData
    .map((category) => {
      if (category.hidden) return null;
      return {
        name: category.name,
        list: category.list.map((item) => item.id),
      };
    })
    .filter(Boolean);
}

function buildAddSkins(skinData: SkinData) {
  const output = {
    specs: {},
    images: {},
  };

  const skinList = skinData.flatMap((i) => i.list);

  for (const skin of skinList) {
    const skinFile = JSON.parse(
      readFileSync(`./skins${skin.path}.txt`, "utf8"),
    );
    output.specs[skin.id] = skinFile.spec;

    for (const image in skinFile.images) {
      output.images[image] = skinFile.images[image];
    }
  }

  return output;
}

writeFileSync(
  "./src/skin-categories.json",
  JSON.stringify(buildSkinCategories(skinData)),
);

writeFileSync("./src/add-skins.json", JSON.stringify(buildAddSkins(skinData)));
