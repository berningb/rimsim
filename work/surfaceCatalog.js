import map0 from "./roof1.png";
import map1 from "./roof2.png";
import map2 from "./roof3.png";
import map3 from "./roof4.png";
import map4 from "./roof5.png";
import map5 from "./roof6.png";
import map6 from "./roof7.png";
import map7 from "./roof8.png";
import map8 from "./roof9.png";
import map9 from "./floor1.png";
import map10 from "./floor2.png";
import map11 from "./floor3.png";
import map12 from "./floor4.png";
import map13 from "./floor5.png";
import map14 from "./floor6.png";
import map15 from "./floor7.png";
import map16 from "./floor8.png";
import map17 from "./floor9.png";
export const surfaceURLs = [
  map0,
  map1,
  map2,
  map3,
  map4,
  map5,
  map6,
  map7,
  map8,
  map9,
  map10,
  map11,
  map12,
  map13,
  map14,
  map15,
  map16,
  map17,
];
export const roofFamilies = {
  Clay: [
    ["Barrel", 0xc65b39],
    ["Scallop", 0xb85336],
    ["Ridge tile", 0xca6942],
  ],
  Slate: [
    ["Welsh", 0x626d86],
    ["Diamond", 0x4e6880],
    ["Banded", 0x596980],
  ],
  Rustic: [
    ["Thatch", 0xc79a4b],
    ["Cedar shake", 0x9c623e],
    ["Turf", 0x759348],
  ],
};
export const floorFamilies = {
  Wood: [
    ["Planks", 0xb47b4b],
    ["Herringbone", 0xa3693f],
    ["Parquet", 0xad7848],
  ],
  Stone: [
    ["Flagstone", 0xa29d92],
    ["Cobble", 0x918d85],
    ["Checker", 0xc4bcab],
  ],
  Tile: [
    ["Terracotta", 0xbd6744],
    ["Cloister", 0xc09368],
    ["Star mosaic", 0xa29579],
  ],
};
export const patterns = [
  ["Original"],
  ...Object.values(roofFamilies).flat(),
  ...Object.values(floorFamilies).flat(),
];
