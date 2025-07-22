import { readFileSync, writeFileSync } from "node:fs";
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

function buildAddSkins(skinData: SkinData) {
  const output = {
    specs: {},
    images: {},
  };

  const skinList = [
    ...skinData.categories.flatMap((i) => i.list),
    ...skinData.single,
  ];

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
  JSON.stringify({
    categories: buildSkinCategories(skinData as SkinData),
    single: skinData.single.map((item) => item.id),
  }),
);

writeFileSync(
  "./src/add-skins.json",
  JSON.stringify(buildAddSkins(skinData as SkinData)),
);
