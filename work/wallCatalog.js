import plaster from "./wallPlaster.png";
import timber from "./wallTimber.png";
import stone from "./wallStone.png";
import clay from "./wallClay.png";
import plaster2 from "./wallPlaster2.png";
import plaster3 from "./wallPlaster3.png";
import timber2 from "./wallTimber2.png";
import timber3 from "./wallTimber3.png";
import stone2 from "./wallStone2.png";
import stone3 from "./wallStone3.png";
import clay2 from "./wallClay2.png";
import clay3 from "./wallClay3.png";

// Keys in the first column are also the finish IDs in saved towns.
export const families = {
  Plaster: [
    ["Plaster", "Limewash", 0xffefcf, plaster],
    ["Tudor", "Tudor", 0xffedc7, plaster2],
    ["Painted Frieze", "Frieze", 0xffedcb, plaster3],
  ],
  Timber: [
    ["Timber", "Oak", 0xb87745, timber],
    ["Log Cabin", "Log cabin", 0xab6538, timber2],
    ["Board and Batten", "Batten", 0xc08a58, timber3],
  ],
  Stone: [
    ["Stone", "Fieldstone", 0xa6a19a, stone],
    ["Castle Ashlar", "Ashlar", 0xb4b3ae, stone2],
    ["River Rock", "River rock", 0x979da2, stone3],
  ],
  Clay: [
    ["Clay", "Brick", 0xd47b53, clay],
    ["Herringbone", "Herringbone", 0xd98659, clay2],
    ["Diamond Bond", "Diamond", 0xc66747, clay3],
  ],
};
export const textures = {},
  surfaces = {};
// Keep the original four shortcuts first when cycling with Y.
for (let index = 0; index < 3; index++)
  for (const [family, entries] of Object.entries(families)) {
    const [name, , color, src] = entries[index],
      key = "wall" + family + (index ? index + 1 : "");
    textures[name] = [key, color];
    surfaces[key] = src;
  }
