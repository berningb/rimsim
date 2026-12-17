import assert from "node:assert/strict";
import test from "node:test";
import { fits, resizeFloor } from "./storeys.js";

const base = {
  id: "main",
  type: "lounge",
  x: 0,
  z: 0,
  w: 3,
  d: 3,
  r: 0,
  floors: 2,
};
const adjacent = { ...base, id: "next", x: 3 };
const overhang = resizeFloor(base, 1, "x", "w", 1, 1);
function eitherWay(a, b, expected) {
  assert.equal(fits(a, [a, b]), expected);
  assert.equal(fits(b, [a, b]), expected);
}
test("a projecting storey cannot cut into a neighbor's roof or terrace", () => {
  const setback = resizeFloor(adjacent, 1, "x", "w", -1, 1);
  eitherWay(base, setback, true);
  eitherWay(overhang, setback, false);
  eitherWay(overhang, { ...setback, terraces: { 1: true } }, false);
  eitherWay(overhang, { ...setback, x: 4 }, true);
});
test("roofed buildings need headroom even when no upper room exists", () => {
  for (const type of ["bakery", "cottage", "inn", "shop", "tower", "studio"]) {
    const neighbor = { ...adjacent, type, floors: 1 };
    eitherWay(overhang, neighbor, false);
    eitherWay(base, neighbor, true);
  }
  eitherWay(overhang, { ...adjacent, floors: 1 }, true);
  eitherWay(overhang, { ...adjacent, x: 4, floors: 1, type: "bakery" }, true);
});
test("clearance applies on higher floors in either direction", () => {
  const tall = resizeFloor({ ...base, floors: 4 }, 3, "z", "d", -1, -1);
  const hall = { ...adjacent, x: 0, z: -3, floors: 3, type: "inn" };
  eitherWay(tall, hall, false);
  eitherWay(tall, { ...hall, z: -4 }, true);
});
