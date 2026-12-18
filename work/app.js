import { preparePortraits } from "./portrait.js";
import { loadKit } from "./wearKit.js";
import { armorKeys } from "./colonySim.js";
import axeKit from "./axe.glb";
import { Backpack } from "lucide";
import { lootArt } from "./lootArt.js";
import { installMaps } from "./maps.js";
import { interactions } from "./interact.js";
import { wake } from "./landscape.js";
import rockKit from "./rocks.glb";
import villagerKit from "./villager.glb";
import hawkKit from "./hawk.glb";
import fauna from "./wildlife.glb";
import { colonyManager } from "./colony.js";
import { createWildlife, canSpawn, habitat } from "./wildlife.js";
import { installWeather } from "./weather.js";
import { weatherMaterial } from "./climate.js";
import {
  applyPattern,
  selectedPattern,
  surfacePaint,
} from "./surfaceFinishes.js";
import { patterns } from "./surfaceCatalog.js";
import { wallpaperPanel } from "./wallpaper.js";
import { textures } from "./wallCatalog.js";
import { wallsReady } from "./pixelMaterials.js";
import { waterReady } from "./landscape.js";
import stoveKit from "./stovekit.glb";
import { createSmoke, markOutlet, roofAt } from "./smoke.js";
import { autoStove } from "./autoStove.js";
import { flowWater } from "./hydrology.js";
import { transformRows, toLocal, toWorld } from "./diagonal.js";
import earthKit from "./earthblock.glb";
import {
  baseHeight,
  foundationTiles,
  elevation,
  sculpt,
  brushCells,
  blockedTiles,
  brushTargets,
} from "./terrainEdit.js";
import { earthLayer, groundPoint } from "./earth.js";
import { installTerrain } from "./terrainUI.js";
import curveKit from "./curves.glb";
import {
  rebaseFinishes,
  wallCell,
  roofCells,
  wallFinish,
  setFinish,
  cycleSurface,
} from "./tilePaint.js";
import { cornerStyle, cycleCorner } from "./cornerStyles.js";
import { installPaint } from "./paintUI.js";
import { paintWallCell, paintArea, paintBuilding } from "./tilePaint.js";
import { groupHits, drawGroup } from "./groupSelect.js";
import { snapshotGroup, pasteGroup } from "./groupCopy.js";
let groupIds = new Set(),
  floorHit = false;
import { insertFloor, removeFloor } from "./insertFloor.js";
import { intersection } from "./sectionCover.js";
import { roofOutline } from "./roofOverlay.js";
import {
  coverTiles,
  isDeck,
  coverKey,
  coverStyle,
  setCover,
  terraceRails,
  terraceExits,
} from "./sectionCover.js";
import { roofRect, roofArrowAction } from "./roofSelect.js";
import { propSize, resizeProp, refitDecor } from "./propResize.js";
import fortParts from "./fortparts.glb";
import { clearPlot, groundCover } from "./plot.js";
import { panelRun, joinPanel, aimRun } from "./panelRun.js";
import { snapPanel, refitPanels } from "./fortSnap.js";
import palisadeKit from "./palisade.glb";
import fortKit from "./fortkit.glb";
import chestKit from "./pixchest.glb";
import lanternKit from "./pixlantern.glb";
import { attach, smallItem, syncStack, fields } from "./stacking.js";
import { propTurn, rotateOffset } from "./tabletop.js";
import { paintMeadow } from "./meadow.js";
import { makeGlow } from "./placementGlow.js";
import { createDusk } from "./glow.js";
import sedge from "./sedge.glb";
import { scatter } from "./tufts.js";
import forestKit from "./forestkit.glb";
import { propose } from "./openPreview.js";
import { createGhost } from "./ghost.js";
import { wallStroke } from "./wallStroke.js";
import wallKit from "./wallkit.glb";
import { createBatches } from "./batches.js";
import { pickIndex } from "./pickIndex.js";
import { doorLibrary } from "./doorLibrary.js";
import { PanelsTopLeft } from "lucide";
import {
  snapProp,
  nearestSeam,
  strokePoints,
  footprintSize,
} from "./propBrush.js";
import waterKit from "./waterkit.glb";
import {
  paintStroke,
  hasWater,
  waterCell,
  waterTiles,
  waterSpot,
  freeWater,
} from "./waterBrush.js";
import { drawWater } from "./water.js";
import { snapBuilding } from "./grid.js";
import { installRoofDrag } from "./roofDrag.js";
import { supportPoints } from "./supports.js";
import supportKit from "./support.glb";
import { relocateDoor } from "./relocateDoor.js";
import { entrances, sharedSide } from "./entrances.js";
import { facadeWindows, editWindow, moveWindow } from "./windows.js";
import { snapshot, instantiate, commitCopy } from "./clipboard.js";
import { pitched } from "./roofs.js";
import { floorAt, inside } from "./storeys.js";
import {
  setback,
  rotated,
  resizeFloor,
  fits,
  perLevelDoors,
  complex,
  bounds,
  rectAt,
} from "./footprint.js";
import { parts, edges, pull, contains } from "./shape.js";
import { railRuns } from "./shapeCoverage.js";
import { installEdges } from "./edgeUI.js";
import {
  resolveDoors,
  addEntry,
  removeEntry,
  turnEntries,
  refitEntries,
} from "./manualDoors.js";
import { roofPlacement } from "./flat.js";
import { floorUI } from "./floorUI.js";
import {
  access,
  flightId,
  relocate,
  conflict,
  ladderRange,
  turnLadder,
} from "./access.js";
import * as T from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import kit from "./kit.glb";
import { furnish, sizes } from "./layout.js";
import {
  ArrowLeft,
  SwatchBook,
  Columns3,
  MousePointer2,
  Hand,
  Orbit,
  Undo2,
  Redo2,
  Grid2x2,
  Moon,
  CircleHelp,
  Download,
  Layers,
  Minus,
  Plus,
  Scan,
  Map as MapIcon,
  ChevronUp,
  ChevronDown,
  Mouse,
  Move,
  RotateCw,
  Trash2,
  Copy,
  GripVertical,
  DoorOpen,
  X,
  Upload,
  House,
  SquarePlus,
  ChevronsLeftRight,
  ChevronsUpDown,
  Eye,
} from "lucide";
const $ = (s) => document.querySelector(s),
  el = (id) => $("#" + id),
  canvas = el("view"),
  Q = Math.PI / 2,
  clamp = (x, a, b) => Math.max(a, Math.min(x, b)),
  snap = (x) => Math.round(x * 2) / 2;
function icon(data) {
  return (
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round">' +
    data
      .map(
        ([t, a]) =>
          "<" +
          t +
          " " +
          Object.entries(a)
            .map(([k, v]) => k + '="' + v + '"')
            .join(" ") +
          "/>",
      )
      .join("") +
    "</svg>"
  );
}
function btn(parent, img, label, fn, title = "") {
  let b = document.createElement("button");
  b.innerHTML =
    (img ? icon(img) : "") + (title ? "<span>" + title + "</span>" : "");
  b.title = label;
  b.setAttribute("aria-label", label);
  b.onclick = fn;
  parent.append(b);
  return b;
}
const bar = (p) => p.append(document.createElement("i"));
let timer;
function msg(s) {
  el("msg").hidden = false;
  el("msg").textContent = s;
  clearTimeout(timer);
  timer = setTimeout(() => (el("msg").hidden = true), 2300);
}
const specs = {
  cottage: [6, 5, 1, 0xc35b3a],
  bakery: [6, 5, 1, 0xd38a42],
  inn: [8, 6, 2, 0xb54e34],
  shop: [6, 5, 2, 0x50867e],
  studio: [5, 5, 1, 0x697e91],
  tower: [4, 4, 3, 0x465d77],
  bedroom: [6, 5],
  kitchen: [6, 5],
  lounge: [7, 6],
  library: [6, 6],
  forttower: [3, 3, 2, 0xb95336],
  bastion: [3, 3, 2, 0x929090],
};
const groups = {
  Buildings: Object.keys(specs).slice(0, 6),
  Rooms: Object.keys(specs).slice(6, 10),
  Props:
    "wall woodstove chimney tree pine bush rock lamp fence support bench well path table bowl mug vase crate flowers chest lantern sofa chair bed desk shelf plant rug counter stove".split(
      " ",
    ),
  Water: ["water", "bridge", "lily", "erase"],
  Doors: ["entry", "window"],
  Creatures: ["hare", "bird", "hawk"],
  NPC: ["villager"],
  Items: ["axe", "hoe", "bow", ...armorKeys, "wood", "grain", "meat"],
  Defense: ["stakes", "braced", "fortgate", "forttower", "bastion"],
};
const isActor = (t) => groups.Creatures.includes(t) || groups.NPC.includes(t);
const isFort = (type) => type === "forttower" || type === "bastion";
const propTypes = [
  ...groups.Props,
  ...groups.Defense.filter((t) => !isFort(t)),
];
const isStake = (t) => t === "stakes" || t === "braced";
function gateCovers(g, p) {
  return (
    g.type === "fortgate" &&
    isStake(p.type) &&
    !p.diag &&
    g.r % 2 === p.r % 2 &&
    (g.r % 2
      ? g.x === p.x && Math.abs(g.z - p.z) < 1.5
      : g.z === p.z && Math.abs(g.x - p.x) < 1.5)
  );
}
let serial = 0;
const uid = () => Date.now().toString(36) + "_" + serial++,
  name = (t) =>
    ({
      hare: "Rabbit",
      bird: "Swallow",
      woodstove: "Wood stove",
      chimney: "Chimney",
      stove: "Cookstove",
      stakes: "Palisade",
      braced: "Ironbound wall",
      fortgate: "Timber gate",
      forttower: "Sentry tower",
      bastion: "Stone keep",
      chest: "Oak chest",
      lantern: "Lantern",
      bowl: "Fruit bowl",
      flowers: "Wildflowers",
      support: "Column",
      water: "Water",
      erase: "Erase water",
      lily: "Lily pad",
      inn: "Village inn",
      shop: "Market",
      tower: "Watchtower",
      studio: "Workshop",
      shelf: "Bookcase",
    })[t] || t[0].toUpperCase() + t.slice(1);
const lastTurn = new Map();
function create(type, x, z, r = 0) {
  let [w, d, floors = 1] = specs[type] || [];
  return {
    type,
    x,
    z,
    r,
    id: uid(),
    ...(type === "bastion"
      ? { crown: "flat" }
      : type === "forttower"
        ? { noEntry: true }
        : {}),
    ...(type === "fence" && lastTurn.has(type) ? { locked: true } : {}),
    ...(w ? { w: r % 2 ? d : w, d: r % 2 ? w : d, floors } : {}),
  };
}
function sample() {
  let b = [
    create("inn", -6, -5),
    create("bakery", 5, -4.5),
    create("cottage", -6, 5.5),
    create("shop", 6, 6, 1),
    create("tower", -15, 1),
    create("studio", 1.5, -13.5),
  ];
  let p = [],
    add = (...a) => p.push(create(...a));
  for (let i = -26; i <= 26; i += 2) {
    add("path", i, 0);
    if (i) add("path", 0, i);
  }
  for (let x of [-2, 2]) for (let z of [-2, 2]) add("path", x, z);
  for (let [x, z] of [
    [-6, -2],
    [5, -2],
    [-6, 2],
    [2, 6],
    [-12, 0],
  ])
    add("path", x, z);
  add("well", 0, 0);
  add("bench", 2, -2, 1);
  add("bench", -2, 2, 3);
  for (let [x, z] of [
    [-3, -1.2],
    [3, 1.25],
    [-9, 1.3],
    [9, -1.3],
    [-1.3, 8],
    [1.3, -9],
  ])
    add("lamp", x, z);
  for (let [x, z] of [
    [-11, -3],
    [-12, 5],
    [10, -4],
    [9, 3],
    [3, 9],
    [-3, 4],
    [-9, 9],
    [-5, -11],
    [7, -10],
    [-15, -8],
    [14, 1],
    [4, 14],
  ]) {
    add("tree", x, z);
    add("bush", x + 0.8, z + 1);
  }
  for (let [x, z] of [
    [-10, 3],
    [-13, -5],
    [11, 4],
    [12, -6],
    [-10, -9],
    [-12, 8],
    [-4, 10],
    [9, -8],
    [-2, -10],
    [-16, 6],
    [8, 11],
    [-15, -3],
    [14, -3],
    [-7, -12],
    [-8, 12],
    [7, -13],
  ]) {
    add("pine", x, z);
    add("pine", x + 1.4, z - 0.8);
  }
  for (let x of [-9, -7, -5, -3, 5, 7, 9]) add("fence", x, 9.7);
  for (let x of [-9, -8, -4, -3, 3, 7, 8]) add("bush", x, -1.6);
  for (const [x, z] of [
    [-8.5, 2.5],
    [-7.5, 2.5],
    [4.5, 2.5],
    [6.5, 2.5],
    [-3.5, -1.5],
    [-10.5, 7.5],
    [11.5, -4.5],
    [1.5, 9.5],
    [-2.5, 9.5],
    [10.5, 8.5],
    [-14.5, -5.5],
    [12.5, -2.5],
  ])
    add("flowers", x, z);
  const town = {
    name: "Willowbrook",
    b,
    p,
    mods: {},
    offsets: {},
    creatures: [],
  };
  for (const [type, x, z] of [
    ["hare", 4, 4],
    ["hare", -6, 2],
    ["bird", -3, -4],
    ["bird", 7, -2],
    ["bird", -8, 5],
  ]) {
    for (let n = 0; n < 100; n++) {
      const u = x + Math.round(Math.sqrt(n) * Math.cos(n * 2.4)) + 0.5,
        v = z + Math.round(Math.sqrt(n) * Math.sin(n * 2.4)) + 0.5;
      if (canSpawn(town, u, v, type)) {
        town.creatures.push({ id: uid(), type, x: u, z: v });
        break;
      }
    }
  }
  return town;
}
const key = "hearth.map.v1";
let m = sample();
try {
  m = JSON.parse(localStorage.getItem(key)) || m;
} catch {}
// Apply a single translation to every part of each legacy building.
function upgradeForts(town) {
  // Keep the old prop if another building prevents a safe in-place conversion.
  town.p = town.p.filter((item) => {
    if (!isFort(item.type) || item.parent) return true;
    const b = snapBuilding({
      ...create(item.type, item.x, item.z, item.r || 0),
      id: item.id,
    });
    if (!fits(b, town.b)) return true;
    town.b.push(b);
    return false;
  });
}
function alignTown(town) {
  flowWater(town);
  upgradeForts(town);
  const buildings = town.b.map((b) => snapBuilding(b));
  if (!buildings.every((b) => fits(b, buildings))) return town;
  const shifts = new Map(
    buildings.map((b, i) => [
      b.id,
      { x: b.x - town.b[i].x, z: b.z - town.b[i].z },
    ]),
  );
  for (const item of town.p) {
    const delta = shifts.get(item.parent);
    if (delta) {
      item.x += delta.x;
      item.z += delta.z;
    }
  }
  if (Object.keys(town.offsets || {}).length)
    for (const o of perLevelDoors(town.b, town.offsets)) {
      if (Number.isFinite(town.offsets[o.key]))
        town.offsets[o.key] += shifts.get(o.a)[o.axis];
    }
  town.b = buildings;
  return town;
}
alignTown(m);
m.mapId ??= uid();
const visiblePosts = new Map();
let detail = null,
  hoverDetail = null;
function currentDetail() {
  if (
    !detail ||
    sel !== detail.id ||
    (!get(sel)?.w && get(sel)?.type !== "wall") ||
    opacity(detail.f) < 0.5
  )
    return null;
  if (detail.interior && (top(get(sel)) !== detail.f || roof(get(sel)) >= 0.5))
    return null;
  return detail;
}
function contents(d) {
  return items.filter(
    (p) => p.parent === d.id && p.f === d.f && inside(d.t, p.x, p.z),
  );
}
function selectContents(d) {
  const chosen = contents(d);
  if (!chosen.length) return msg("No objects in these tiles");
  sel = detail = null;
  groupIds = new Set(chosen.map((p) => p.id));
  render();
}
function cornerMarker(dots, d, hover = false) {
  const q = d.loose
    ? junctions.get(d.id)?.find((p) => p.x === d.x && p.z === d.z)
    : visiblePosts
        .get(d.id + ":" + d.f)
        ?.find((p) => p.x === d.x && p.z === d.z);
  if (!q) return;
  const { x, z, sx, sz, style } = q;
  const path = [];
  if (style === "round") {
    for (let i = 0; i <= 16; i++) {
      const t = (i * Math.PI) / 32;
      path.push([x - sx + sx * Math.cos(t), z - sz + sz * Math.sin(t)]);
    }
  } else {
    path.push([x, z - sz]);
    if (style !== "chamfer") path.push([x, z]);
    path.push([x - sx, z]);
  }
  const line = (offset) =>
    path.map(([a, c]) => {
      const p = project(a, d.f * H + offset, c, get(d.id));
      return p.x + "," + p.y;
    });
  const ns = "http://www.w3.org/2000/svg",
    svg = document.createElementNS(ns, "svg"),
    poly = document.createElementNS(ns, "polygon");
  svg.style.cssText =
    "position:absolute;inset:0;width:100vw;height:100vh;pointer-events:none;overflow:visible";
  poly.setAttribute(
    "points",
    [...line(0.2), ...line(0.23 + q.h).reverse()].join(" "),
  );
  poly.setAttribute("stroke", "#ffe339");
  poly.setAttribute("stroke-width", "2.5");
  poly.setAttribute("fill", "#ffdf3824");
  if (hover) {
    svg.id = "cornerPreview";
    poly.setAttribute("stroke-dasharray", "5 3");
  }
  svg.append(poly);
  dots.append(svg);
}
function cornerPiece(q, kind, y, h, c, finish = surfaceColors.get(c) || "") {
  const k = q.style === "round" ? "curve" : "cut";
  const r = q.sx > 0 ? (q.sz > 0 ? 0 : 3) : q.sz > 0 ? 1 : 2;
  push(
    shapes[k + kind],
    matrix(q.x - q.sx, y, q.z - q.sz, r, 1, h, 1),
    c,
    finish,
  );
}
function cornerWall(q, y, wood, base, c, finish) {
  const first = cache.length;
  cornerPiece(q, "wall", y + 0.22, q.h, c, finish);
  cornerPiece(q, "band", y + 0.145 + q.h, 0.13, wood);
  cornerPiece(q, "band", y + 0.235, 0.19, base);
  for (let i = first; i < cache.length; i++) cache[i].corner = q;
}
function cornerRuns(b, f, perimeter, cut) {
  const out = new Map(),
    taken = new Set();
  for (const a of perimeter) {
    if (a.axis !== "x") continue;
    for (const sx of [-1, 1]) {
      const x = sx > 0 ? a.max : a.min,
        z = a.at,
        sz = a.side === 0 ? 1 : -1;
      const c = perimeter.find(
        (e) =>
          e.axis === "z" &&
          e.at === x &&
          e.side === (sx > 0 ? 3 : 1) &&
          (sz > 0 ? e.max : e.min) === z,
      );
      if (!c) continue;
      const h =
        cut &&
        (preview ||
          plan !== null ||
          sx * Math.sin(plotView(b)) > 0 ||
          sz * Math.cos(plotView(b)) > 0)
          ? 0.48
          : H - 0.22;
      const tile = [x - sx * 0.5, z - sz * 0.5].join();
      const style = cornerStyle(b, f, x, z);
      if (taken.has(tile)) continue;
      if (style !== "square") taken.add(tile);
      out.set(x + "," + z, {
        id: b.id,
        f,
        x,
        z,
        sx,
        sz,
        px: x,
        pz: z,
        h,
        style,
        corner: true,
        runs: [a, c],
      });
    }
  }
  return out;
}
let selectedCover = null,
  pickedCover = null;
function roofSelection(b) {
  if (!b?.w || b.id !== selectedCover?.id) return null;
  const f = selectedCover.f;
  if (f > b.floors || (f === b.floors ? roof(b) : opacity(f)) < 0.5)
    return null;
  return selectedCover;
}
let activeId = null,
  activeFloor = 0,
  pickedFloor = 0;
function selectedFloor(b) {
  return activeId === b.id ? clamp(activeFloor, 0, b.floors - 1) : top(b);
}
let floorHighlighted = false;
function activate(b, f, explicit = false) {
  floorHighlighted = explicit;
  selectedWall = null;
  detail = null;
  activeId = b.id;
  activeFloor = clamp(f, 0, b.floors - 1);
}
let sel = null,
  drag = null,
  mode = 0,
  pending = null,
  history = [],
  redo = [],
  items = [],
  openings = [],
  grid = true,
  level = -1,
  zoom = 1,
  yaw = 0.61,
  pitch = 0.64,
  cx = 0,
  cz = 0;
const flights = new Map(),
  panes = new Map();
const get = (id) =>
    panes.get(id) ||
    openings.find((d) => d.id === id) ||
    flights.get(id) ||
    m.b.find((v) => v.id === id) ||
    items.find((v) => v.id === id),
  state = () => JSON.stringify(m);
const renderer = new T.WebGLRenderer({
  canvas,
  antialias: true,
  alpha: true,
  preserveDrawingBuffer: false,
});
const fullRatio = Math.min(devicePixelRatio, 1.5);
renderer.setPixelRatio(fullRatio);
// Reduce fragment work only while the camera is moving. Restore detail
// before presenting the final frame, including after lost pointer capture.
function motionResolution(on) {
  const ratio = on ? Math.min(fullRatio, 0.8) : fullRatio;
  if (renderer.getPixelRatio() === ratio) return false;
  renderer.setPixelRatio(ratio);
  return true;
}
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = T.PCFShadowMap;
renderer.shadowMap.autoUpdate = false;
let world = new T.Scene(),
  cam = new T.OrthographicCamera(-1, 1, 1, -1, 0.1, 400),
  sun = new T.DirectionalLight(0xffebcd, 3.22);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
const sky = new T.HemisphereLight(0xeef5ff, 0xffdfbf, 1.43);
world.add(sun, sun.target, sky);
const smoke = createSmoke(canvas);
const evening = createDusk(renderer, world, sun, sky);
export function setDusk(on) {
  evening.set(Boolean(on));
}
const shapes = {},
  models = {};
let layer = new T.Group();
world.add(layer);
let cache = [],
  pickables = [],
  preview = false,
  ghost = false,
  hit = null,
  wallHit = null,
  hoveredWall = null,
  roofHit = false,
  alpha = 1;
const I = new T.Matrix4(),
  matrix = (x, y, z, r = 0, w = 1, h = 1, d = 1) =>
    new T.Matrix4()
      .makeRotationY(-r * Q)
      .scale(new T.Vector3(w, h, d))
      .setPosition(x, y, z);
let activeRoofPaint, activeFloorPaint, activeRoofTint;
const paintedProps = new Map();
function tint(original, color) {
  const l =
    ((original >> 16) * 0.3 +
      ((original >> 8) & 255) * 0.58 +
      (original & 255) * 0.12) /
    155;
  const channel = (bit) =>
    Math.min(
      255,
      Math.round(
        ((color >> bit) & 255) * l * 0.87 + ((original >> bit) & 255) * 0.13,
      ),
    );
  return (channel(16) << 16) | (channel(8) << 8) | channel(0);
}
// Reserve headroom for alternating lighter courses in the roof material.
function roofBase(b, base) {
  const c = b.roofColor;
  if (!Number.isInteger(c)) return base;
  return (
    (Math.min(246, c >> 16) << 16) |
    (Math.min(246, (c >> 8) & 255) << 8) |
    Math.min(247, c & 255)
  );
}
function push(g, mat, c, finish = "") {
  if (alpha < 0.01) return;
  const paint = paintedProps.get(hit);
  if (
    !preview &&
    paint !== undefined &&
    typeof c === "number" &&
    finish !== "glass" &&
    !finish.startsWith("emit:")
  )
    c = tint(c, paint);
  cache.push({
    g,
    mat,
    c,
    finish,
    hit,
    wall: wallHit,
    roofHit,
    roofPaint: roofHit
      ? finish === "shingle" ||
        finish === "plank" ||
        g === shapes.flashing ||
        (g === shapes.brick && c === 0x929090)
        ? activeRoofPaint
        : activeRoofTint
      : finish === "plank"
        ? activeFloorPaint
        : undefined,
    alpha: ghost ? 0.57 : alpha,
  });
}
const surfaceColors = new Map();
for (const [finish, swatches] of Object.entries({
  plaster: "ffefcf ffe1ac ffe5b5 fff1cc",
  stone:
    "77777a 929090 a5a29c b9b5ab c9c3b4 68676a 897461 b2a899 bf7653 c7b79d a9957e d1b99a",
  plank: "e2b681 eac18e c58b58 d49e67 ae653b a2633a",
  glass: "446578 91bdc6 486372 4a6571 8ebfc6 8bbdc9 48728a",
  timber:
    "744737 a88060 c3884e 634735 835534 a17147 8b5437 dba56f 835136 563e32 543c34 dca570 754730 ac7041 683e2b 794933 5e382a a56a48 bc7b42 915338 945630",
  foliage: "568454 80a64d 8faf52",
}))
  for (const hex of swatches.split(" "))
    surfaceColors.set(parseInt(hex, 16), finish);

function modelFinish(k, name) {
  if (k === "forttower" && /_(994533|b95336|c76341)_/.test(name))
    return "shingle";
  if (
    k === "bastion" &&
    /_(77777a|929090|a5a29c|b9b5ab|c9c3b4|68676a)_/.test(name)
  )
    return "stone";
  if (k === "lantern" && name.includes("_core")) return "emit:amber:lantern";
  if (k === "lamp" && name.includes("_ffda82_")) return "lantern";
  if (k === "water") return "water";
  const c = parseInt(name.split("_")[1], 16);
  if (k === "fir" || k === "maple")
    return ((c >> 8) & 255) > c >> 16 ? "foliage" : "timber";
  if (k === "bridge") return "timber";
  if ((k === "well" && c === 0xd86345) || (k === "dormer" && c === 0x915338))
    return "shingle";
  return surfaceColors.get(c) || "";
}
function piece(k, c, x, y, z, w, h, d, r = 0) {
  const finish =
    /^(tile|peaked|gable)/.test(k) && c !== 0xffe5b5
      ? "shingle"
      : surfaceColors.get(c) || "";
  push(shapes[k], matrix(x, y, z, r, w, h, d), c, finish);
}
function box(...a) {
  piece("brick", ...a);
}
// A few warmer leaf palettes break up adjacent canopies. An object's
// identity fixes its autumn colour as the user moves it around the map.
function canopy(seed, c) {
  const red = c >> 16,
    green = (c >> 8) & 255;
  if (green < red * 0.85 || seed >= 2) return c;
  const t = Math.max(0, Math.min(1, (green - 125) / 95));
  const gradient =
    seed === 0
      ? [0x96492e, 0xe37b26, 0xffc744]
      : [0x9c7627, 0xe8ae21, 0xffe56b];
  const i = t < 0.5 ? 0 : 1;
  return new T.Color(gradient[i])
    .lerp(new T.Color(gradient[i + 1]), t * 2 - i)
    .getHex();
}
const furniture = (v) =>
  ["table", "desk", "bench", "counter", "bridge"].includes(v?.type);
const furnitureTop = (v) =>
  ({ table: 0.8, desk: 0.8, counter: 0.97, bench: 0.5, bridge: 0.12 })[v.type] +
  (v.parent ? v.f * H + 0.24 : groundY(v) + 0.03);
function worldSize(v) {
  const size = propSize(v);
  return v.r % 2 ? size.reverse() : size;
}
// Keep the feet, knobs, braces and props at their original thickness.
// Move the Sculta pieces relative to the new edges and extend the boards.
function furniturePart(v, a, base) {
  const [w, d] = propSize(v),
    [w0, d0] = propSize({ type: v.type });
  const dx = w - w0,
    dz = d - d0;
  const [kind, col, id] = a.name.split("_");
  const box = (a.userData.localBounds ??= new T.Box3().setFromObject(a));
  const x = (box.min.x + box.max.x) / 2,
    z = (box.min.z + box.max.z) / 2;
  let sx = 1,
    sz = 1,
    tx = 0,
    tz = 0;
  if (kind === "counter") {
    sx = 1 + dx / 1.5;
    sz = 1 + dz / 0.75;
    if (col === "543c34") {
      tx = x * (sx - 1);
      tz = dz / 2;
      sx = sz = 1;
    }
  } else if (col === "8b5437") {
    tx = (Math.sign(x) * dx) / 2;
    tz = (Math.sign(z) * dz) / 2;
  } else if (col === "dba56f") {
    sx = 1 + dx / (box.max.x - box.min.x);
    if (kind === "bench" && id !== "119") tz = -dz / 2;
    else sz = 1 + dz / (box.max.z - box.min.z);
  }
  return base
    .clone()
    .multiply(matrix(tx, 0, tz, 0, sx, 1, sz))
    .multiply(a.matrix);
}
const hinge = new T.Matrix4()
  .makeTranslation(-0.59, 0, 0)
  .multiply(new T.Matrix4().makeRotationY(-Math.PI / 2))
  .multiply(new T.Matrix4().makeTranslation(0.59, 0, 0));
function doorPart(base, part, id) {
  if (
    !preview &&
    m.switches?.[id] &&
    part.name.startsWith("entry_") &&
    !part.name.includes("_c7b79d_")
  )
    base.multiply(hinge);
  return base.multiply(part.matrix);
}
function model(k, x, y, z, r = 0, s = 1, color, tone, prop) {
  if (prop?.diagonal) r += 0.5;
  if (k === "pine") k = "fir";
  if (k === "tree") k = "maple";
  if (!models[k]) return;
  const first = cache.length;
  if (k === "woodstove") tone ??= "amber";
  let seed = 4;
  if (k === "fir" || k === "maple") {
    for (const ch of String(hit)) seed = (seed * 31 + ch.charCodeAt(0)) >>> 0;
    if (!preview) s *= 0.86 + (seed % 13) * 0.019;
    seed %= 5;
  }
  let base = Array.isArray(s)
    ? matrix(x, y, z, r, ...s)
    : matrix(x, y, z, r, s, s, s);
  const light =
    !preview && (k === "lamp" || k === "lantern")
      ? m.switches?.[prop?.id]
      : undefined;
  if (light === true) tone = tone || "amber";
  const clearTop =
    (k === "desk" || k === "table") && (occupied.has(hit) || prop?.spanX < 1);
  for (let a of models[k])
    if (!clearTop || !/_((518787)|(fff2d6))_/i.test(a.name)) {
      const dark = light === false && !!evening.accent(k, a, "amber");
      push(
        a.geometry,
        prop && furniture(prop) && (prop.spanX || prop.spanZ)
          ? furniturePart(prop, a, base)
          : k === "entry"
            ? doorPart(base.clone(), a, hit)
            : base.clone().multiply(a.matrix),
        dark
          ? 0x514844
          : (color ??
              (k === "maple"
                ? canopy(seed, parseInt(a.name.split("_")[1], 16))
                : parseInt(a.name.split("_")[1], 16))),
        dark
          ? ""
          : (tone && !preview && !ghost && evening.accent(k, a, tone)) ||
              (color == null || k === "water" ? modelFinish(k, a.name) : ""),
      );
    }
  if (!preview && !ghost && (k === "chimney" || k === "stovecap"))
    markOutlet(cache, first);
}
const batches = createBatches(layer);
function flush() {
  evening.reset();
  pickables = batches.flush(cache);
  if (!preview) {
    evening.collect(pickables);
    smoke.collect(
      cache,
      new Map([...m.b, ...items].map((v) => [v.id, v.smoke])),
    );
  }
  cache.length = 0;
}
function clear() {
  batches.clear();
  pickables = [];
}
const earth = earthLayer(world);
let editedGround = [];
let ground, updateGrass;
function meadow() {
  let c = document.createElement("canvas");
  c.width = c.height = 1024;
  paintMeadow(c, grid);
  let map = new T.CanvasTexture(c);
  map.colorSpace = T.SRGBColorSpace;
  map.wrapS = map.wrapT = T.RepeatWrapping;
  map.repeat.set(64, 64);
  map.anisotropy = 4;
  map.magFilter = T.NearestFilter;
  if (!ground) {
    ground = new T.Mesh(shapes.brick, new T.MeshStandardMaterial());
    ground.scale.set(1024, 0.1, 1024);
    ground.position.y = -0.06;
    ground.receiveShadow = true;
    world.add(ground);
  }
  ground.material.map?.dispose();
  ground.material.onBeforeCompile = (s) =>
    (s.vertexShader = s.vertexShader.replace(
      "#include <uv_vertex>",
      "#include <uv_vertex>\\n vMapUv=(modelMatrix*vec4(position,1.)).xz/16.;".replace(
        "\\n",
        "\n",
      ),
    ));
  weatherMaterial(ground.material, "ground");
  earth.attach(ground.material);
  ground.material.map = map;
  ground.material.needsUpdate = true;
}
const H = 3.15;
let highest = 3;
function opacity(f) {
  if (level >= 0) return +(level >= f);
  if (f === 0) return 1;
  const t = clamp(
    (1.49 + 0.5 * (f === 6 ? 0 : highest - f) - zoom) / 0.33,
    0,
    1,
  );
  return t * t * (3 - 2 * t);
}
function top(b) {
  if (pilot?.inside === b.id) return pilot.floor ?? 0;
  for (let i = b.floors - 1; i > 0; i--) if (opacity(i) > 0.5) return i;
  return 0;
}
const roof = (b) =>
  pilot?.inside === b.id ? 0 : specs[b.type][3] ? opacity(6) : 0;
function selectFloor(b, f, itemId = null, focus = null) {
  selectedCover = null;
  sel = itemId ?? b.id;
  activate(b, f, !itemId);
  const lift = baseY(b);
  b = toWorld(b, focus ?? floorAt(b, f));
  level = f;
  $("select[aria-label='Visible floor']").value = f;
  const dist = (lift + f * H + 1 - 2.4) / Math.tan(pitch);
  cx = b.x - Math.sin(yaw) * dist;
  cz = b.z - Math.cos(yaw) * dist;
  render();
}
function moveLink(v, x, z, r, turning = false) {
  const b = get(v.parent);
  const [first, last] = ladderRange(b, v.f);
  const obstacles = m.p
    .filter((p) => p.parent === b.id && p.f >= first && p.f <= last + 1)
    .map((p) => {
      const size = furniture(p) ? propSize(p) : sizes[p.type] || [0.8, 0.8];
      return { ...p, u: size[p.r % 2] / 2, v: size[1 - (p.r % 2)] / 2 };
    });
  for (const o of openings.filter((o) => o.a === b.id || o.b === b.id)) {
    if (
      o.f >= first &&
      o.f <= last + 1 &&
      get(o.a).floors > o.f &&
      (!o.b || get(o.b).floors > o.f)
    )
      obstacles.push({ ...o, u: 0.82, v: 0.82 });
  }
  if (relocate(b, v.f, x, z, r, obstacles)) return true;
  if (turning) {
    for (let t = 0.25; t <= 4; t += 0.25)
      for (const [dx, dz] of [
        [t, 0],
        [-t, 0],
        [0, t],
        [0, -t],
        [t, t],
        [t, -t],
        [-t, t],
        [-t, -t],
      ])
        if (relocate(b, v.f, x + dx, z + dz, r, obstacles)) return true;
    msg("Leave space on all linked floors to rotate");
  }
  return false;
}
function deck(b, f, y, corners, extra = null) {
  const flight = access(b, Math.max(0, f - 1)),
    base = extra || floorAt(b, f);
  const { stair, wide, len } = flight,
    r = stair ? flight.r : b.r,
    cs = [1, 0, -1, 0][r],
    sn = [0, 1, 0, -1][r];
  const w = r % 2 ? base.d : base.w,
    d = r % 2 ? base.w : base.d;
  const point = (u, v) => [base.x + u * cs - v * sn, base.z + u * sn + v * cs];
  const left = (flight.x - base.x) * cs + (flight.z - base.z) * sn - wide / 2;
  const back = (flight.z - base.z) * cs - (flight.x - base.x) * sn - len / 2,
    hole = !extra && f > 0;
  const cuts = [];
  for (const q of corners) {
    const dx = q.x - q.sx * 0.5 - base.x,
      dz = q.z - q.sz * 0.5 - base.z;
    const a = dx * cs + dz * sn,
      b = dz * cs - dx * sn;
    if (Math.abs(a) >= w / 2 || Math.abs(b) >= d / 2) continue;
    cuts.push([a - 0.5, b - 0.5]);
    if (hole && a >= left && a < left + wide && b >= back && b < back + len)
      continue;
    cornerPiece(q, "floor", y, 0.2, 0x897461);
    cornerPiece(
      q,
      "floor",
      y + 0.1875,
      0.045,
      Math.floor(b + d / 2) % 2 ? 0xe2b681 : 0xeac18e,
    );
  }
  function slab(u, v, U, V, start = 0) {
    if (U - u < 0.0001 || V - v < 0.0001) return;
    for (let i = start; i < cuts.length; i++) {
      const [a, b] = cuts[i];
      if (a >= U || b >= V || a + 1 <= u || b + 1 <= v) continue;
      slab(u, v, a, V, i + 1);
      slab(a + 1, v, U, V, i + 1);
      slab(Math.max(a, u), v, Math.min(a + 1, U), b, i + 1);
      slab(Math.max(a, u), b + 1, Math.min(a + 1, U), V, i + 1);
      return;
    }
    if (U - u < 0.0001 || V - v < 0.0001) return;
    let [X, Z] = point((u + U) / 2, (v + V) / 2);
    box(0x897461, X, y + 0.1, Z, U - u, 0.2, V - v, r);
    for (let j = Math.floor(v + d / 2); j < d && j - d / 2 < V; j++) {
      let z1 = Math.max(v, j - d / 2),
        z2 = Math.min(V, j + 1 - d / 2);
      if (z2 <= z1) continue;
      let [a, c] = point((u + U) / 2, (z1 + z2) / 2);
      box(
        j % 2 ? 0xe2b681 : 0xeac18e,
        a,
        y + 0.21,
        c,
        U - u,
        0.045,
        z2 - z1 - 0.014,
        r,
      );
    }
    if (grid && !preview)
      for (let j = 1; j < w; j++) {
        let q = j - w / 2;
        if (q < u || q > U) continue;
        let [a, c] = point(q, (v + V) / 2);
        box(0xbd8d60, a, y + 0.233, c, 0.019, 0.002, V - v, r);
      }
  }
  if (hole) {
    slab(-w / 2, -d / 2, left, d / 2);
    slab(left + wide, -d / 2, w / 2, d / 2);
    slab(left, -d / 2, left + wide, back);
    slab(left, back + len, left + wide, d / 2);
  } else slab(-w / 2, -d / 2, w / 2, d / 2);
  if (extra) return;
  if (hole && stair) {
    const [a, c] = point(left + wide / 2, back);
    hit = flightId(b, f - 1);
    model("rail", a, y + 0.24, c, r);
    hit = b.id;
  }
  if (f < b.floors - 1) {
    const up = access(b, f),
      [x, z] = up.point(up.left + up.wide / 2, up.back);
    hit = up.id;
    model(up.stair ? "stairs" : "ladder", x, y + 0.24, z, up.r);
    hit = b.id;
  }
}
function flatTiles(t, y, col) {
  const n = Math.ceil(t.w / 0.57),
    rows = Math.ceil(t.d / 0.4);
  for (let j = 0; j < rows; j++)
    for (let i = 0; i < n; i++) {
      piece(
        "flashing",
        col + ((i + 3 * j) % 4) * 0x030302,
        t.x - t.w / 2 + ((i + 0.5) * t.w) / n,
        y + 0.16,
        t.z - t.d / 2 + ((j + 0.5) * t.d) / rows,
        t.w / n - 0.008,
        0.085,
        t.d / rows - 0.012,
      );
    }
}
function surface(b, f, y) {
  const tiles = coverTiles(b, f);
  for (const t of tiles) {
    const deck = isDeck(b, f, t),
      style = coverStyle(b, f, t);
    roofHit = { id: b.id, f, key: coverKey(b, f, t), t };
    if (!deck && style !== "flat") {
      pitched(
        t,
        y,
        roofBase(b, specs[b.type][3] || 0x637b80),
        style,
        piece,
        box,
      );
      continue;
    }
    const col = roofBase(b, specs[b.type][3] || 0x637b80);
    box(0x744737, t.x, y + 0.06, t.z, t.w, 0.15, t.d);
    if (deck) {
      for (let j = 0; j < t.d; j += 0.25) {
        const d = Math.min(0.25, t.d - j);
        piece(
          "flashing",
          Math.round(j * 4) % 2 ? 0xc58b58 : 0xd49e67,
          t.x,
          y + 0.182,
          t.z - t.d / 2 + j + d / 2,
          t.w - 0.012,
          0.102,
          d - 0.01,
        );
      }
    } else {
      flatTiles(t, y, col);
    }
  }
  roofHit = false;
  if (!tiles.length) return;
  for (const { side, at, min, max, axis } of terraceRails(b, f)) {
    const dx = [0, -1, 0, 1][side],
      dz = [1, 0, -1, 0][side];
    const pos = (u, off = 0.07) =>
      axis === "x" ? [u, at - dz * off] : [at - dx * off, u];
    const start = min,
      u = max;
    {
      if (u - start <= 0.001) continue;
      let span = u - start,
        [x, z] = pos((u + start) / 2);
      const t = tiles.find((q) => inside(q, x, z));
      roofHit = t ? { id: b.id, f, key: coverKey(b, f, t), t } : false;
      piece("coping", 0x634735, x, y + 0.23, z, span, 0.12, 0.14, side);
      {
        piece("coping", 0x835534, x, y + 1.16, z, span, 0.1, 0.13, side);
        const n = Math.ceil(span / 0.37);
        for (let j = 0; j <= n; j++) {
          let [px, pz] = pos(start + 0.07 + ((span - 0.14) * j) / n);
          piece("baluster", 0xa17147, px, y + 0.24, pz, 1, 1, 1);
          if (j === 0 || j === n)
            piece("postcap", 0xedbc7c, px, y + 1.2, pz, 1, 1, 1);
        }
      }
    }
  }
}
function terraceDoors(b, f) {
  if (b.sectionCovers?.[f] || complex(b, f) || complex(b, f - 1))
    return terraceExits(b, f);
  if (!f || !b.terraces?.[f]) return [];
  const strips = setback(b, f);
  if (!strips.length) return [];
  const lower = floorAt(b, f - 1),
    upper = floorAt(b, f);
  const blocks = [];
  for (const link of [f - 1, f]) {
    if (link >= b.floors - 1) continue;
    const a = access(b, link);
    blocks.push(
      a.rect(a.stair ? -0.6 : 0, link < f ? a.len : a.stair ? 3.45 : 1, 0.05),
    );
  }
  // Opposite strips need independent exits unless a third strip connects them.
  const groups =
    strips.length === 2 && strips[0].axis === strips[1].axis
      ? strips.map((t) => [t])
      : [strips];
  return groups
    .map((group) => {
      let best,
        score = Infinity;
      for (const t of group) {
        const axis = t.axis === "x" ? "z" : "x",
          size = axis === "x" ? "w" : "d";
        const half =
          Math.min(
            lower[axis] + lower[size] / 2,
            upper[axis] + upper[size] / 2,
          ) - t.exit;
        const wall =
          upper[t.axis] + (t.sign * (t.axis === "x" ? upper.w : upper.d)) / 2;
        for (let offset = 0; offset <= half - 0.84; offset += 0.25) {
          for (const sign of offset ? [1, -1] : [1]) {
            const exit = {
              side: t.side,
              [axis]: t.exit + sign * offset,
              [t.axis]: wall,
              u: 0.85,
              v: 0.85,
            };
            let cost = offset * 0.01 - Math.min(t.depth, 2) * 0.002;
            for (const ob of blocks) {
              const dx = Math.max(0, ob.u + exit.u - Math.abs(exit.x - ob.x));
              const dz = Math.max(0, ob.v + exit.v - Math.abs(exit.z - ob.z));
              cost += dx * dz * 10;
            }
            if (cost < score) {
              best = exit;
              score = cost;
            }
          }
        }
      }
      return best;
    })
    .filter(Boolean);
}

function exclusions(b, f) {
  const blocks = terraceDoors(b, f);
  for (const o of openings) {
    if (
      o.f === f &&
      (o.a === b.id || o.b === b.id) &&
      get(o.a)?.floors > f &&
      (!o.b || get(o.b)?.floors > f)
    )
      blocks.push({
        x: o.x,
        z: o.z,
        u: o.axis === "x" ? 0.8 : 1.05,
        v: o.axis === "z" ? 0.8 : 1.05,
      });
  }
  for (
    let link = Math.max(0, f - 1);
    link <= Math.min(f, b.floors - 2);
    link++
  ) {
    const a = access(b, link);
    blocks.push(
      a.rect(
        a.stair ? -0.85 : -0.05,
        link === f ? (a.stair ? 3.93 : 1.45) : a.len + 0.12,
        0.08,
      ),
    );
  }
  return blocks;
}
function layout(b, f) {
  if (isFort(b.type)) return [];
  return furnish(floorAt(b, f), f, exclusions(b, f));
}
// Keep storey indices and saved prop poses local. The current terrain
// supplies the vertical translation of the entire building at render time.
const plotHeights = new Map();
function baseY(b) {
  if (!b?.w || preview || !editedGround.length) return 0;
  if (!plotHeights.has(b)) plotHeights.set(b, baseHeight(m, b));
  return plotHeights.get(b);
}
function plotRows(b, start) {
  if (!b) return;
  if (b.diagonal) transformRows(b, cache, start);
  const y = baseY(b);
  if (y)
    for (let i = start; i < cache.length; i++) cache[i].mat.elements[13] += y;
}
function drawFlue(v, base, b, start) {
  const r = propTurn(v),
    [dx, dz] = rotateOffset(0, -0.2, r);
  const x = v.x + dx,
    z = v.z + dz,
    y = base + 1.16;
  let stop = y + 0.46,
    cap = stop,
    masonry = null,
    fade = 1;
  if (b) {
    if (v.f > top(b)) return;
    if (contains(b, v.f, x, z) && specs[b.type][3]) {
      let exit = v.f + 1;
      while (exit < b.floors && contains(b, exit, x, z)) exit++;
      fade =
        pilot?.inside === b.id
          ? 0
          : exit === b.floors
            ? roof(b)
            : opacity(exit);
      stop = Math.min(exit, top(b) + 1) * H;
      if (fade > 0.01) {
        const profile = { setback: exit < b.floors };
        const surface = roofAt(
          cache,
          start,
          x,
          z,
          exit * H + 0.2,
          exit,
          profile,
        );
        // Sink the masonry into the low side of the slope. The black pipe
        // ends below it, leaving the brick cap clear of the ridge.
        masonry = Math.max(stop, profile.lowest - 0.18);
        cap = Math.max(
          surface + 0.08,
          Math.min(surface + 3, profile.ridge + 0.08),
        );
      }
    }
  }
  hit = v.id;
  if (stop > y) model("stovepipe", x, y - 0.03, z, r, [1, stop - y + 0.03, 1]);
  alpha = fade;
  if (fade > 0.01) {
    if (masonry !== null) {
      if (masonry > stop)
        model("stovepipe", x, stop, z, r, [1, masonry - stop, 1]);
      model("chimneyshaft", x, masonry, z, r, [
        0.64,
        (cap - masonry) / 1.8,
        0.64,
      ]);
    }
    model("stovecap", x, cap - 0.03, z, r);
  }
  alpha = 1;
  hit = null;
}
// A placed stack starts at the chosen storey. Use the original masonry
// instance for the shaft and keep the imported coping at its native size.
function drawStack(v, b, start) {
  if (v.f > top(b)) return;
  const { x, z, f } = v,
    r = propTurn(v),
    bottom = f * H + 0.24;
  hit = v.id;
  if (!contains(b, f, x, z) || !specs[b.type][3]) {
    model("chimney", x, bottom, z, r);
  } else {
    let exit = f + 1;
    while (exit < b.floors && contains(b, exit, x, z)) exit++;
    const ceiling = Math.min(exit, top(b) + 1) * H;
    const fade =
      pilot?.inside === b.id ? 0 : exit === b.floors ? roof(b) : opacity(exit);
    model("chimneyshaft", x, bottom, z, r, [1, (ceiling - bottom) / 1.8, 1]);
    if (fade > 0.01) {
      alpha = fade;
      const profile = { setback: exit < b.floors, radius: 0.325 };
      const surface = roofAt(cache, start, x, z, exit * H + 0.2, exit, profile);
      const anchor = Math.max(
        ceiling - 0.63,
        surface - 0.62,
        profile.ridge - 0.9,
      );
      if (anchor > ceiling)
        model("chimneyshaft", x, ceiling, z, r, [
          1,
          (anchor - ceiling + 0.01) / 1.8,
          1,
        ]);
      model("chimney", x, anchor, z, r);
    }
  }
  alpha = 1;
  hit = null;
}
function building(b) {
  const start = cache.length;
  const stoves =
    preview || ghost
      ? []
      : items.filter(
          (v) =>
            v.parent === b.id &&
            (v.type === "woodstove" || v.type === "chimney"),
        );
  renderBuilding(b, stoves.length > 0 || !!m.mods[b.id + ":woodstove"]);
  for (const v of stoves)
    if (v.type === "chimney") drawStack(v, b, start);
    else drawFlue(v, v.f * H + 0.24 + (v.lift || 0), b, start);
  if (
    !preview &&
    !ghost &&
    drag?.temp?.type === "chimney" &&
    drag.temp.parent === b.id
  ) {
    ghost = true;
    drawStack(drag.temp, b, start);
    ghost = false;
  }
  plotRows(b, start);
  if (preview || !editedGround.length) return;
  const lift = baseY(b),
    supports = foundationTiles(m, b);
  if (!supports.length) return;
  hit = b.id;
  // For angled plots keep the plinth within the rotated footprint.
  if (b.diagonal) {
    const first = cache.length;
    let bottom = lift;
    for (const t of supports) bottom = Math.min(bottom, t.y);
    for (const p of parts(b, 0))
      push(
        shapes.earthblock,
        matrix(p.x, bottom - 0.015, p.z, 0, p.w, lift - bottom + 0.015, p.d),
        0x948371,
        "wallStone",
      );
    transformRows(b, cache, first);
  } else
    for (const t of supports) {
      push(
        shapes.earthblock,
        matrix(t.x, t.y - 0.015, t.z, 0, 1, lift - t.y + 0.015, 1),
        0x948371,
        "wallStone",
      );
    }
  hit = null;
}
function renderBuilding(b, hasStove = false) {
  let { x, z, w, d, r, type, floors: n } = b,
    color = roofBase(b, specs[type][3]),
    stone = type === "bastion",
    sentry = type === "forttower",
    wood = stone ? 0x77777a : 0x744737,
    plaster = stone ? 0xa5a29c : type === "shop" ? 0xffe1ac : 0xffefcf;
  hit = b.id;
  for (let f = 0; f < n; f++) {
    let y = f * H;
    alpha =
      pilot?.inside === b.id ? Number(f <= (pilot.floor ?? 0)) : opacity(f);
    if (!alpha) continue;
    let cut =
      pilot?.inside === b.id
        ? f === (pilot.floor ?? 0)
        : (f === n - 1 ? roof(b) : opacity(f + 1)) < 0.5;
    ({ x, z, w, d } = floorAt(b, f));
    if (f) {
      if (!b.noPosts)
        for (const post of supportPoints(b, f)) {
          for (let k = post.base; k < f; k++)
            model("support", post.x, k * H, post.z);
        }
      roofHit = !b.terraces?.[f];
      activeRoofTint = roofCells(b, f);
      activeRoofPaint = surfacePaint(b, f, "roof");
      surface(b, f, y);
      activeRoofTint = activeRoofPaint = undefined;
      roofHit = false;
    }
    const perimeter = edges(b, f),
      posts = new Set(),
      postsByCorner = sentry ? new Map() : cornerRuns(b, f, perimeter, cut);
    const corners = [...postsByCorner.values()].filter(
      (q) => q.style !== "square",
    );
    activeFloorPaint = surfacePaint(b, f, "floor");
    deck(b, f, y, corners);
    const exits = terraceDoors(b, f);
    for (const t of parts(b, f).slice(1)) deck(b, f, y, corners, t);
    activeFloorPaint = undefined;
    const entrance = perimeter
      .filter((e) => e.side === r)
      .sort((a, b) => b.max - b.min - (a.max - a.min))[0];
    for (const run of perimeter) {
      const { side, at, min, max, axis } = run,
        dx = [0, -1, 0, 1][side],
        dz = [1, 0, -1, 0][side],
        len = max - min,
        start = (min + max) / 2,
        a = dx ? at : start,
        c = dx ? start : at;
      let face = dx * Math.sin(plotView(b)) + dz * Math.cos(plotView(b)),
        low = cut && (face > 0 || preview || plan !== null),
        h = low ? 0.48 : H - 0.22;
      const pos = (u, v = 0) => [a + dz * u + dx * v, c - dx * u + dz * v];
      wallHit = { id: b.id, f, run, h };
      const trim = (u) =>
        corners.some((q) => q.x === pos(u)[0] && q.z === pos(u)[1]) ? 1 : 0;
      const lo = -len / 2 + trim(-len / 2),
        hi = len / 2 - trim(len / 2);
      const fitsOpening = (along) => {
        const u = (along - start) * (dz || -dx);
        return u >= lo + 0.69 && u <= hi - 0.69;
      };
      function facade(u, v, t, l, height) {
        if (!b.wallCells && !b.wallFinishes)
          return panel(u, v, t, l, height, b.wallColor);
        let left = u - l / 2;
        while (left < u + l / 2 - 0.0001) {
          const right = Math.min(
            u + l / 2,
            Math.floor(left + len / 2 + 0.0001) + 1 - len / 2,
          );
          const mid = (left + right) / 2;
          panel(
            mid,
            v,
            t,
            right - left,
            height,
            wallCell(b, f, run, start + mid * (dz || -dx)),
          );
          left = right;
        }
      }
      function panel(u, v, t, l, height, paint) {
        const [X, Z] = pos(u, v);
        const style = textures[wallFinish(b, f, run, start + u * (dz || -dx))];
        const [finish, base] = Array.isArray(style)
          ? style
          : [stone ? "wallStone" : "wallPlaster", plaster];
        push(
          shapes.brick,
          matrix(X, y + t, Z, side, l, height, 0.2),
          paint ?? base,
          finish,
        );
      }
      function beam(col, u, v, t, l, height, depth) {
        let [X, Z] = pos(u, v);
        box(col, X, y + t, Z, l, height, depth, side);
      }
      const wallDoors = openings.filter(
        (o) =>
          o.f === f &&
          (o.a === b.id || o.b === b.id) &&
          o.axis === axis &&
          Math.abs(dx ? o.x - a : o.z - c) < 0.01 &&
          fitsOpening(o[axis]) &&
          o[axis] >= min + 0.69 &&
          o[axis] <= max - 0.69,
      );
      let gaps = wallDoors
        .map((o) => (o[axis] - start) * (dz || -dx))
        .sort((a, b) => a - b);
      for (const exit of exits)
        if (
          exit.side === side &&
          Math.abs((dx ? exit.x : exit.z) - at) < 0.01 &&
          fitsOpening(exit[axis]) &&
          exit[axis] >= min + 0.69 &&
          exit[axis] <= max - 0.69
        )
          gaps.push((exit[axis] - start) * (dz || -dx));
      gaps.sort((a, b) => a - b);
      if (sentry) {
        // Post and beam bays keep the sentry platform open on every level.
        const bays = Math.ceil(len / 4);
        for (let i = 0; i <= bays; i++) {
          const [X, Z] = pos((len - 0.32) * (i / bays - 0.5), -0.16);
          const key = X.toFixed(3) + "," + Z.toFixed(3);
          if (posts.has(key)) continue;
          posts.add(key);
          if (!low) model("logpillar", X, y + 0.19, Z, side);
        }
        if (!low) beam(wood, 0, -0.14, H - 0.11, len, 0.26, 0.31);
        beam(wood, 0, -0.14, 0.18, len, 0.22, 0.3);
        if (!f && !low && !preview) {
          // A terminating panel gets a post, even between the main supports.
          for (const p of m.p) {
            if (
              !isStake(p.type) ||
              p.diag ||
              p.r % 2 === side % 2 ||
              p[axis] <= min + 0.35 ||
              p[axis] >= max - 0.35
            )
              continue;
            const coord = axis === "x" ? p.z : p.x;
            if (Math.abs(coord - at - (dx || dz) * 0.5) > 0.001) continue;
            const [px, pz] = pos((p[axis] - start) * (dz || -dx), -0.16);
            const key = px.toFixed(3) + "," + pz.toFixed(3);
            if (!posts.has(key)) model("logpillar", px, y + 0.19, pz, side);
            posts.add(key);
          }
        }
        if (f > 0 || n === 1) {
          let left = -len / 2;
          for (const gap of [...gaps, len / 2 + 0.7]) {
            const span = gap - 0.7 - left;
            if (span > 0.02) {
              const [X, Z] = pos(left + span / 2, -0.14);
              model("woodrail", X, y + 0.23, Z, side, [
                span,
                low ? 0.55 : 1,
                1,
              ]);
              if (!low) {
                const steps = Math.max(1, Math.round(span));
                for (let j = 0; j < steps; j++) {
                  const [x1, z1] = pos(
                    left + (span * (j + 0.5)) / steps,
                    -0.14,
                  );
                  model("woodcrest", x1, y + 0.78, z1, side);
                }
              }
            }
            left = gap + 0.7;
          }
        }
        continue;
      }
      let left = lo;
      for (let edge of [...gaps, hi + 0.7]) {
        let right = edge - 0.7,
          l = right - left,
          u = (right + left) / 2;
        if (l > 0.01) {
          facade(u, -0.105, 0.22 + h / 2, l, h);
          beam(wood, u, -0.1, 0.21 + h, l, 0.13, 0.25);
          beam(stone ? 0x929090 : 0xa88060, u, -0.1, 0.33, l, 0.19, 0.24);
        }
        left = edge + 0.7;
      }
      for (let u of gaps) {
        const o = wallDoors.find(
          (o) => Math.abs((o[axis] - start) * (dz || -dx) - u) < 0.01,
        );
        if (o) hit = o.id;
        if (o && o.id === sel) {
          for (let s of [-1, 1])
            beam(
              0xffdc12,
              u + s * 0.71,
              0.035,
              0.24 + Math.min(2.2, h) / 2,
              0.16,
              Math.min(2.2, h),
              0.11,
            );
          beam(0xffdc12, u, 0, 0.31, 1.52, 0.065, 0.55);
          if (!low) beam(0xffdc12, u, 0.035, 2.48, 1.55, 0.13, 0.1);
        }
        beam(0xc3884e, u, 0, 0.24, 1.4, 0.06, 0.42);
        for (let s of [-1, 1])
          beam(
            wood,
            u + s * 0.69,
            -0.1,
            0.24 + Math.min(2.2, h) / 2,
            0.13,
            Math.min(2.2, h),
            0.24,
          );
        if (!low) {
          beam(wood, u, -0.1, 2.5, 1.46, 0.18, 0.24);
          facade(u, -0.1, 2.83, 1.4, 0.54);
        }
      }
      hit = b.id;
      if ((!low || plan) && len >= 1.5) {
        const front = run === entrance,
          door =
            wallDoors.some(
              (o) => o.front && Math.abs(o[axis] - start) < 0.01,
            ) ||
            (preview && front && !f && !!color);
        const wallGaps = gaps.map((u) => start + u * (dz || -dx));
        if (preview && door) {
          const [X, Z] = pos(0, 0.01);
          model("entry", X, y + 0.14, Z, side);
        }
        for (const o of wallDoors) {
          if (o.b || (cut && !pilot)) continue;
          hit = o.id;
          model("entry", o.x, y + 0.14, o.z, side);
          if (o.id === sel) {
            const u = (o[axis] - start) * (dz || -dx);
            for (let s of [-1, 1])
              beam(0xffdc12, u + s * 0.7, 0.16, 1.32, 0.085, 2.36, 0.09);
            beam(0xffdc12, u, 0.16, 2.48, 1.48, 0.09, 0.09);
          }
          hit = b.id;
        }
        const windows = facadeWindows(b, f, run, wallGaps, door);
        for (const pane of windows) {
          const u = (pane.along - start) * (dz || -dx),
            [X, Z] = pos(u, 0.01);
          if (u < lo + 0.5 - 1e-8 || u > hi - 0.5 + 1e-8) continue;
          const id = b.id + ":pane:" + pane.id;
          if (!ghost && !preview)
            panes.set(id, {
              ...pane,
              id,
              slot: pane.id,
              parent: b.id,
              f,
              run,
              window: true,
              type: "window",
              x: X,
              z: Z,
            });
          hit = id;
          if (plan) {
            const mark = matrix(X, y + 0.7, Z, side, 0.76, 0.13, 1.4);
            for (const part of models[pane.style])
              push(
                part.geometry,
                mark.clone().multiply(part.matrix),
                parseInt(part.name.split("_")[1], 16),
              );
          } else {
            const style =
              m.switches?.[id] === undefined
                ? pane.style
                : m.switches[id]
                  ? "casement"
                  : "window";
            const scale = stone ? [0.48, 0.93, 0.86] : [0.76, 0.93, 0.93];
            model(style, X, y + 0.15, Z, side, scale);
            if (cut && !preview) {
              const [ix, iz] = pos(u, -0.22);
              model(style, ix, y + 0.15, iz, (side + 2) % 4, scale);
            }
          }
          if (
            !plan &&
            !stone &&
            front &&
            len >= 6 &&
            pane.style === "window" &&
            u > lo + 0.73 &&
            u < hi - 0.73 &&
            !windows.some(
              (p) => p !== pane && Math.abs(p.along - pane.along) < 1.5,
            )
          )
            for (let s of [-1, 1])
              beam(color || wood, u + s * 0.61, 0.04, 1.59, 0.22, 1.18, 0.09);
          if (id === sel) {
            for (const sign of [-1, 1]) {
              beam(0xffdc12, u + sign * 0.45, 0.19, 1.57, 0.088, 1.55, 0.09);
              beam(0xffdc12, u, 0.19, 1.57 + sign * 0.74, 0.98, 0.086, 0.09);
            }
          }
          hit = b.id;
        }
        if (
          !plan &&
          front &&
          !f &&
          hi - lo === len &&
          ["shop", "bakery"].includes(type) &&
          !sharedSide(m.b, b, f, run)
        )
          for (let i = 0; i < 11; i++) {
            let col = i % 2 ? 0xfff3d5 : type === "shop" ? 0x397e6e : 0xd14f38,
              u = ((i - 5) * (len - 0.6)) / 11;
            beam(col, u, 0.48, 2.57, (len - 0.6) / 11, 0.14, 1);
            beam(col, u, 0.95, 2.42, (len - 0.6) / 11, 0.27, 0.12);
          }
      }
    }
    wallHit = null;
    for (const q of corners) {
      const run = q.runs[0];
      const [finish, base] = textures[
        wallFinish(b, f, run, q.x - q.sx * 0.5)
      ] || [stone ? "wallStone" : "wallPlaster", plaster];
      wallHit = { id: b.id, f, run, h: q.h };
      cornerWall(
        q,
        y,
        wood,
        stone ? 0x929090 : 0xa88060,
        wallCell(b, f, run, q.x - q.sx * 0.5) ?? base,
        finish,
      );
      wallHit = null;
    }
    if (!ghost && !preview)
      visiblePosts.set(b.id + ":" + f, [...postsByCorner.values()]);
    if (cut || roof(b) < 1 || b.floors > 1 || b.terraces?.[f]) {
      for (let v of items.filter((v) => v.parent === b.id && v.f === f)) {
        hit = v.id;
        if (v.type === "chimney") continue;
        if (v.type === "wall") drawWall(v, y + 0.23);
        else
          model(
            v.type,
            v.x,
            y + 0.24 + (v.lift || 0),
            v.z,
            v.r,
            1,
            undefined,
            v.glow,
            v,
          );
        hit = b.id;
      }
    }
  }
  ({ x, z, w, d } = floorAt(b, n - 1));
  activeRoofTint = roofCells(b, n);
  activeRoofPaint = surfacePaint(b, n, "roof");
  roofHit = true;
  alpha = roof(b);
  if (alpha && b.sectionCovers?.[n]?.patches?.length) {
    surface(b, n, n * H);
    alpha = 1;
    hit = null;
    roofHit = false;
    activeRoofTint = activeRoofPaint = undefined;
    return;
  }
  if (stone && b.crown === "flat") {
    if (alpha) {
      const y = n * H;
      for (const t of parts(b, n - 1))
        box(0x929090, t.x, y + 0.06, t.z, t.w, 0.18, t.d);
      for (const { side, at, min, max, axis } of edges(b, n - 1)) {
        const span = max - min;
        const place = (k, u, h, scale = 1) => {
          const offset =
            at - (side < 2 ? 1 : -1) * 0.135 * (axis === "x" ? 1 : -1);
          model(
            k,
            axis === "x" ? u : offset,
            y + h,
            axis === "x" ? offset : u,
            side,
            scale,
          );
        };
        place("stonerail", (min + max) / 2, 0.14, [span, 1, 1]);
        const count = Math.max(1, Math.round(span));
        for (let i = 0; i < count; i++)
          place("stonecrest", min + ((i + 0.5) * span) / count, 0.69);
      }
    }
    alpha = 1;
    hit = null;
    roofHit = false;
    activeRoofTint = activeRoofPaint = undefined;
    return;
  }
  if (alpha)
    for (const t of parts(b, n - 1).slice(1)) {
      if (b.crown === "flat") {
        box(wood, t.x, n * H + 0.05, t.z, t.w, 0.16, t.d);
        flatTiles(t, n * H + 0.02, color);
      } else
        pitched(
          { ...t, type },
          n * H,
          color,
          b.crown || "hip",
          piece,
          box,
          true,
        );
    }

  if (alpha && b.crown === "gable") {
    pitched({ x, z, w, d }, n * H, color, "gable", piece, box, true);
  } else if (alpha && b.crown === "flat") {
    const y = n * H;
    box(wood, x, y + 0.06, z, w + 0.32, 0.17, d + 0.32);
    flatTiles({ x, z, w: w + 0.28, d: d + 0.28 }, y + 0.03, color);
    for (const sign of [-1, 1]) {
      piece(
        "coping",
        wood,
        x + sign * (w / 2 + 0.08),
        y + 0.25,
        z,
        0.15,
        0.21,
        d + 0.3,
      );
      piece(
        "coping",
        wood,
        x,
        y + 0.25,
        z + sign * (d / 2 + 0.08),
        w + 0.27,
        0.21,
        0.15,
      );
    }
  } else if (alpha) {
    const roofStart = cache.length;
    let y = n * H,
      W = (r % 2 ? d : w) + 0.8,
      D = (r % 2 ? w : d) + 0.8,
      h = type === "tower" ? 3.2 : D * 0.37;
    box(wood, x, y + 0.06, z, W, 0.23, D, r);
    for (let j = 0; j < 6; j++) {
      let t = j / 6;
      piece(
        "tile" + j,
        color + (j % 2 ? 0x080504 : 0),
        x,
        y + 0.16 - t * 0.24,
        z,
        W,
        h + 0.24,
        D,
        r,
      );
    }
    piece("soft", wood, x, y + h + 0.17, z, W * 0.665, 0.21, 0.22, r);
    let local = (u, v) => [
      x + Math.cos(r * Q) * u - Math.sin(r * Q) * v,
      z + Math.sin(r * Q) * u + Math.cos(r * Q) * v,
    ];
    let [X, Z] = local(-W * 0.28, -D * 0.17);
    if (!isFort(type) && !hasStove) {
      const profile = { radius: 0.325 };
      const surface = roofAt(cache, roofStart, X, Z, y + 0.2, n, profile);
      const bottom = Math.max(y, profile.lowest - 0.16);
      const anchor = Math.max(bottom, surface - 0.62, profile.ridge - 0.9);
      if (anchor > bottom)
        model("chimneyshaft", X, bottom, Z, r, [
          1,
          (anchor - bottom + 0.01) / 1.8,
          1,
        ]);
      model("chimney", X, anchor, Z, r);
    }
    if (!isFort(type) && W > 5) {
      activeRoofTint = undefined;
      [X, Z] = local(0.35, D * 0.29);
      model("dormer", X, y + 0.48, Z, r);
    }
  }
  alpha = 1;
  hit = null;
  roofHit = false;
  activeRoofTint = activeRoofPaint = undefined;
}
let occupied = new Set();
function props() {
  occupied = new Set(m.p.filter((o) => o.host).map((o) => o.host));
  items = m.p.slice();
  for (let b of m.b) {
    for (let f = 0; f < b.floors; f++)
      for (let p of layout(b, f))
        if (
          !m.mods[p.id] &&
          !m.p.some(
            (q) =>
              q.parent === b.id &&
              q.f === f &&
              p.type !== "rug" &&
              q.type !== "rug" &&
              Math.abs(p.x - q.x) < 0.7 &&
              Math.abs(p.z - q.z) < 0.7,
          )
        )
          items.push({ ...p, f, parent: b.id, auto: true });
    if (
      specs[b.type][3] &&
      !isFort(b.type) &&
      b.crown !== "flat" &&
      b.crown !== "gable" &&
      !items.some((o) => o.parent === b.id && o.type === "chimney") &&
      !m.mods[b.id + ":woodstove"]
    ) {
      const stove = autoStove(b, items, (f) => exclusions(b, f));
      if (stove) items.push(stove);
    }
  }
}
let scale,
  shift,
  plan = null;
function camera() {
  let W = innerWidth,
    D = innerHeight;
  shift = !pilot && W > 880 && !$("section").hidden ? 134 : 0;
  scale = Math.min((W - 2 * shift) / 39, D / 29) * zoom;
  Object.assign(cam, {
    left: (-W / 2 - shift) / scale,
    right: (W / 2 - shift) / scale,
    top: D / 2 / scale,
    bottom: -D / 2 / scale,
  });
  // Include both ground intersections even at minimum pitch on tall screens.
  const span = D / (2 * scale),
    sin = Math.sin(pitch);
  const reach = span / Math.tan(pitch) + 48 / sin;
  const distance = Math.max(100, reach);
  cam.far = distance + reach + 64;
  if (ground) {
    const half = (W / 2 + shift) / scale + (span + 3) / sin + 16;
    const size = Math.max(1024, 32 * Math.ceil(half / 16));
    ground.scale.set(size, 0.1, size);
    ground.position.x = Math.round(cx / 16) * 16;
    ground.position.z = Math.round(cz / 16) * 16;
  }
  let target = new T.Vector3(cx, pilot?.lookY ?? 2.4, cz);
  cam.position
    .copy(target)
    .add(
      new T.Vector3(
        Math.sin(yaw) * Math.cos(pitch),
        Math.sin(pitch),
        Math.cos(yaw) * Math.cos(pitch),
      ).multiplyScalar(distance),
    );
  cam.lookAt(target);
  cam.updateProjectionMatrix();
  cam.updateMatrixWorld();
  // Reuse the same depth map through small pans and camera rotations.
  // Tighter coverage when inspecting a room keeps thin shadows readable.
  const radius = Math.hypot(W / (2 * scale), span / sin) + 6;
  const extent = [16, 24, 36, 52, 76, 112, 160].find((n) => n >= radius) || 224;
  const snap = extent < 36 ? 3 : 6;
  const sx = Math.round(cx / snap) * snap,
    sz = Math.round(cz / snap) * snap;
  const shadow = sun.shadow;
  if (
    sun.target.position.x !== sx ||
    sun.target.position.z !== sz ||
    shadow.camera.right !== extent
  ) {
    const distance = extent * 1.3 + 34;
    const texel = (2 * extent) / shadow.mapSize.x;
    Object.assign(shadow.camera, {
      left: -extent,
      right: extent,
      top: extent,
      bottom: -extent,
      near: 1,
      far: distance * 2,
    });
    shadow.camera.updateProjectionMatrix();
    shadow.bias = (-0.55 * texel) / shadow.camera.far;
    shadow.normalBias = 0.6 * texel;
    shadow.radius = T.MathUtils.clamp(0.054 / texel, 1, 2.5);
    sun.target.position.set(sx, 3, sz);
    sun.position.set(-42, 44, 24).setLength(distance).add(sun.target.position);
    renderer.shadowMap.needsUpdate = true;
  }
}
const junctions = new Map();
function indexJunctions() {
  junctions.clear();
  const points = new Map();
  for (const v of m.p) {
    if (v.type !== "wall" || v.diagonal) continue;
    const axis = v.r % 2;
    for (const sign of [-0.5, 0.5]) {
      const x = v.x + (axis ? 0 : sign),
        z = v.z + (axis ? sign : 0),
        f = v.f || 0;
      const k = [v.parent || "", f, x, z].join(":");
      let p = points.get(k);
      if (!p)
        points.set(
          k,
          (p = { f, x, z, px: x, pz: z, corner: true, loose: true, walls: [] }),
        );
      p.walls.push(v);
    }
  }
  for (const point of points.values()) {
    if (
      !point.walls.some((v) => v.r % 2) ||
      !point.walls.some((v) => !(v.r % 2))
    )
      continue;
    if (point.walls.length !== 2 || point.walls.some((v) => v.fitting))
      continue;
    const owner = point.walls.find((v) => !(v.r % 2));
    point.id = owner.id;
    point.sx = Math.sign(point.x - owner.x);
    point.sz = Math.sign(point.z - point.walls.find((v) => v.r % 2).z);
    point.style = cornerStyle(owner, point.f, point.x, point.z);
    for (const wall of point.walls) {
      if (!junctions.has(wall.id)) junctions.set(wall.id, []);
      junctions.get(wall.id).push(point);
    }
  }
}
function drawWall(v, y = 0) {
  const low = !preview && (!!plan || (v.parent && roof(get(v.parent)) < 0.5));
  const r = propTurn(v),
    face = (r + (v.reverse ? 2 : 0)) % 4;
  for (const q of junctions.get(v.id) || []) {
    q.h = low ? 0.43 : 2.78;
    if (q.style === "square") continue;
    if (q.id === v.id)
      cornerWall(q, y - 0.2, 0x744737, 0xa88060, 0xffefcf, "plaster");
    return;
  }
  if (v.fitting !== "door") model(low ? "lowwall" : "wall", v.x, y, v.z, r);
  else if (!low) model("header", v.x, y, v.z, r);
  if (v.fitting) {
    const isDoor = v.fitting === "door";
    const base = plan
      ? matrix(v.x, y + 0.73, v.z, face)
          .multiply(new T.Matrix4().makeTranslation(0, 0, isDoor ? 0.39 : 0.46))
          .multiply(new T.Matrix4().makeRotationX(-Q))
          .scale(new T.Vector3(0.68, isDoor ? 0.35 : 0.31, 1))
      : matrix(
          v.x - Math.sin(face * Q) * 0.11,
          y + (isDoor ? 0.13 : 0.15),
          v.z + Math.cos(face * Q) * 0.11,
          face,
          0.68,
          low ? 0.32 : 1,
          1,
        );
    if (!isDoor && !plan) {
      const style = m.switches?.[v.id] ? "casement" : "window";
      for (const side of [face, face + 2])
        model(
          style,
          v.x - Math.sin(side * Q) * 0.11,
          y + 0.15,
          v.z + Math.cos(side * Q) * 0.11,
          side,
          [0.68, low ? 0.32 : 1, 1],
        );
      return;
    }
    for (const part of models[isDoor ? "entry" : "window"])
      push(
        part.geometry,
        doorPart(base.clone(), part, v.id),
        parseInt(part.name.split("_")[1], 16),
        modelFinish(isDoor ? "entry" : "window", part.name),
      );
  }
}
function groundY(v) {
  if (!m.heights || preview || v.w || v.parent || groups.Water.includes(v.type))
    return 0;
  // Stacked items use the supporting prop's ground, even across a tile edge.
  for (let depth = 0; v.host && depth < m.p.length; depth++) {
    const host = get(v.host);
    if (!host) break;
    v = host;
  }
  return elevation(m, v.x, v.z);
}
// Replay the placed tree with its original seed, rotation and tint while it falls.
function onFell(v) {
  const start = cache.length;
  outside(v);
  const tree = new T.Group();
  tree.position.set(v.x, groundY(v) + 0.03, v.z);
  for (const { g, mat, c } of cache.splice(start)) {
    const part = new T.Mesh(g, new T.MeshLambertMaterial({ color: c }));
    part.matrixAutoUpdate = false;
    part.matrix.copy(mat);
    part.matrix.elements[12] -= tree.position.x;
    part.matrix.elements[13] -= tree.position.y;
    part.matrix.elements[14] -= tree.position.z;
    tree.add(part);
  }
  world.add(tree);
  const begin = performance.now(),
    map = m;
  const angle = v.x * 17.3 + v.z * 7.9;
  const axis = new T.Vector3(Math.sin(angle), 0, Math.cos(angle));
  function fall(now) {
    const t = Math.max(0, (now - begin) / 900);
    if (
      t >= 1.55 ||
      map !== m ||
      (m.p.some((p) => p.id === v.id) && t > 0.15)
    ) {
      world.remove(tree);
      tree.children.forEach((p) => p.material.dispose());
    } else {
      const tilt =
        t < 1
          ? t * t
          : 1 -
            0.055 * Math.abs(Math.sin((t - 1) * 13)) * Math.exp(-5 * (t - 1));
      tree.quaternion.setFromAxisAngle(axis, tilt * 1.45);
      if (t > 1.2) tree.scale.setScalar(Math.max(0, (1.55 - t) / 0.35));
      requestAnimationFrame(fall);
    }
    evening.draw(cam);
  }
  requestAnimationFrame(fall);
}
function outside(v) {
  hit = v.id;
  const y = groundY(v) + (v.lift || 0);
  if (v.type === "bridge") {
    for (const tile of waterTiles(v)) {
      const base = matrix(tile.x, 0, tile.z, v.r);
      for (const part of models.bridge) {
        // Keep the full deck but omit the interior rails on wider bridges.
        const box = (part.userData.localBounds ??= new T.Box3().setFromObject(
          part,
        ));
        const x = (box.min.x + box.max.x) / 2;
        if ((x < -0.3 && !tile.left) || (x > 0.3 && !tile.right)) continue;
        push(
          part.geometry,
          base.clone().multiply(part.matrix),
          parseInt(part.name.split("_")[1], 16),
          "timber",
        );
      }
    }
  } else if (isStake(v.type) && v.diag)
    model(v.type, v.x, y + 0.03, v.z, v.r + 0.5, [Math.SQRT2, 1, 1]);
  else if (v.type === "wall") drawWall(v, y);
  else if (v.type === "path")
    push(
      shapes.soft,
      matrix(v.x, y + 0.005, v.z, propTurn(v), 2.025, 0.058, 2.025),
      0xe0bb7d,
      "path",
    );
  else if (v.type === "support") {
    let count = 1;
    for (const b of m.b) {
      if (contains(b, 0, v.x, v.z)) continue;
      for (let f = 1; f < b.floors; f++)
        if (contains(b, f, v.x, v.z)) {
          count = f;
          break;
        }
    }
    for (let i = 0; i < count; i++) model(v.type, v.x, y + i * H, v.z, v.r);
  } else
    model(
      v.type,
      v.x,
      aquatic(v.type) ? 0 : 0.03 + y,
      v.z,
      v.r,
      1,
      undefined,
      v.glow,
      v,
    );
  if (v.type === "woodstove") drawFlue(v, 0.03 + y);
  hit = null;
}
function render() {
  wildlife?.invalidate();
  refreshCreatures();
  plotHeights.clear();
  editedGround = earth.update(m, shapes.earthblock, ground.material.map);
  const plots = drag?.temp?.w ? [...m.b, drag.temp] : m.b;
  const covered = groundCover(plots);

  syncStack(m);
  highest = Math.max(3, ...m.b.map((b) => b.floors));
  panes.clear();
  visiblePosts.clear();
  indexJunctions();
  flights.clear();
  for (const b of m.b)
    for (let i = 0; i < b.floors - 1; i++) {
      const a = access(b, i);
      flights.set(a.id, a);
    }
  clear();
  camera();
  openings = entrances(m, specs).filter(
    (o) => !o.b || baseY(get(o.a)) === baseY(get(o.b)),
  );
  props();
  colony?.furnishings();
  renderDrops();
  paintedProps.clear();
  for (const o of openings) {
    const color = get(o.a)?.doorColors?.[o.key];
    if (color != null) paintedProps.set(o.id, color);
  }
  for (const item of items)
    if (Number.isInteger(item.paintColor))
      paintedProps.set(item.id, item.paintColor);
  if (drag?.temp?.paintColor != null)
    paintedProps.set(drag.temp.id, drag.temp.paintColor);
  hit = null;
  if (m.sand?.length) {
    const wet = new Set((m.water || []).map((t) => t.x + "," + t.z));
    for (const { x, z } of m.sand)
      if (!wet.has(x + "," + z))
        push(
          shapes.soft,
          matrix(x, elevation(m, x, z) + 0.004, z, 0, 1.01, 0.038, 1.01),
          0xf5dfa1,
          "path",
        );
  }
  if (m.water?.length) drawWater(m.water, model, grid, m);
  for (let b of m.b) building(b);
  for (let v of m.p) if (!v.parent && !covered(v)) outside(v);
  let v = get(sel);
  const highlightStart = cache.length,
    highlightOwner = v?.w ? v : get(v?.parent);
  const patch = roofSelection(v);
  if (
    selectedWall &&
    (!v?.w ||
      sel !== selectedWall.id ||
      patch ||
      detail ||
      groupIds.size ||
      selectedFloor(v) !== selectedWall.f ||
      !edges(v, selectedWall.f).some((edge) =>
        sameWall(edge, selectedWall.run),
      ))
  )
    selectedWall = null;
  if (
    v?.id !== activeId ||
    detail ||
    selectedWall ||
    selectedCover ||
    groupIds.size
  )
    floorHighlighted = false;
  if (
    selectedWall ||
    patch ||
    currentDetail()?.corner ||
    (altHeld && v?.w && !floorHighlighted)
  ) {
    hit = null;
  } else if (v?.flight) {
    const b = get(v.parent),
      f = top(b);
    if (roof(b) < 0.5 && (f === v.f || f === v.f + 1)) {
      const rect = v.rect(0, f === v.f && v.stair ? 3.36 : v.len);
      hit = v.id;
      for (const side of [-1, 1]) {
        box(
          0xffdc12,
          rect.x + side * rect.u,
          f * H + 0.28,
          rect.z,
          0.065,
          0.07,
          rect.v * 2,
        );
        box(
          0xffdc12,
          rect.x,
          f * H + 0.28,
          rect.z + side * rect.v,
          rect.u * 2,
          0.07,
          0.065,
        );
      }
      hit = null;
    }
  } else if (v?.w && complex(v, selectedFloor(v))) {
    const f = selectedFloor(v);
    for (const e of edges(v, f)) {
      const len = e.max - e.min,
        u = (e.max + e.min) / 2,
        h = e.axis === "x";
      const at = e.at + ([0, 3].includes(e.side) ? 0.1 : -0.1);
      box(
        0xffdc12,
        h ? u : at,
        f * H + 0.31,
        h ? at : u,
        h ? len : 0.09,
        0.08,
        h ? 0.09 : len,
      );
    }
  } else if (v && !v.window && !v.door) {
    if (v.w) v = floorAt(v, selectedFloor(v));
    let y = v.w
        ? selectedFloor(v) * H + 0.31
        : v.parent
          ? v.f * H + 0.31
          : groundY(v) + 0.1,
      w = (v.w || 1.4) + 0.33,
      d = (v.d || 1.4) + 0.33;
    if (furniture(v)) [w, d] = worldSize(v).map((n) => n + 0.1);
    if (v.type === "bridge") y = 0.18;
    if (smallItem(v)) {
      y += v.lift || 0;
      w = d = v.type === "crate" ? 0.98 : 0.52;
    }
    if (v.type === "wall") {
      w = v.r % 2 ? 0.35 : 1;
      d = v.r % 2 ? 1 : 0.35;
      y += plan ? 0.63 : 0;
    }
    const offset = v.diagonal || v.diag ? 0.5 : 0;
    for (let s of [-1, 1]) {
      const [x1, z1] = rotateOffset((s * w) / 2, 0, offset);
      const [x2, z2] = rotateOffset(0, (s * d) / 2, offset);
      box(0xffdc12, v.x + x1, y, v.z + z1, 0.095, 0.08, d, offset);
      box(0xffdc12, v.x + x2, y, v.z + z2, w, 0.08, 0.095, offset);
    }
  }
  plotRows(highlightOwner, highlightStart);
  if (drag?.temp) {
    let t = drag.temp;
    ghost = true;
    if (t.w) {
      building(t);
      const outlineStart = cache.length;
      let col = fits(t, m.b) ? 0x147964 : 0xbe321f;
      for (let s of [-1, 1]) {
        box(col, t.x + (s * t.w) / 2, 0.3, t.z, 0.14, 0.15, t.d);
        box(col, t.x, 0.3, t.z + (s * t.d) / 2, t.w, 0.15, 0.14);
      }
      plotRows(t, outlineStart);
    } else if (t.parent) {
      const start = cache.length;
      if (t.type !== "chimney")
        model(
          t.type,
          t.x,
          t.f * H + 0.24 + (t.lift || 0),
          t.z,
          t.r,
          1,
          undefined,
          t.glow,
          t,
        );
      const owner = get(t.parent);
      plotRows(owner, start);
    } else outside(t);
    ghost = false;
  }
  if (drag?.temp) glowAt(drag.temp);
  else if (drag?.kind === "move" && drag.moved && v && !v.flight && !v.window)
    glowAt(v);
  flush();
  renderer.shadowMap.needsUpdate = true;
  draw();
  ui();
}
function draw() {
  clearPreview(false);
  edgeTool?.clear();
  roofTool?.clear();
  const moving = !!(
    pilot ||
    wheelFrame ||
    held.size ||
    sectionEdit ||
    (drag &&
      (drag.moved ||
        drag.temp ||
        drag.kind === "paint" ||
        drag.kind === "height" ||
        drag.kind === "furniture"))
  );
  motionResolution(moving);
  updateGrass?.(m, cx, cz, cam, editedGround);
  syncWeather();
  evening.draw(cam);
  smoke.view(
    project,
    scale,
    yaw,
    pitch,
    plan,
    duskButton.getAttribute("aria-pressed") === "true",
  );
  if (!pilot) handles();
}
const ray = new T.Raycaster();
function cursor(e) {
  ray.setFromCamera(
    new T.Vector2(
      (e.clientX / innerWidth) * 2 - 1,
      1 - (e.clientY / innerHeight) * 2,
    ),
    cam,
  );
}
function plane(e, y = 0) {
  cursor(e);
  return ray.ray.intersectPlane(
    new T.Plane(new T.Vector3(0, 1, 0), -y),
    new T.Vector3(),
  );
}
function pick(e) {
  hoveredWall = null;
  hoverDetail = null;
  floorHit = false;
  pickedCover = null;
  cursor(e);
  let nearest = Infinity,
    result;
  for (const h of pickIndex(ray, pickables)) {
    const id = h.object.userData.ids[h.instanceId];
    if (id && id !== drag?.temp?.id && h.object.material.opacity > 0.49) {
      result = get(id);
      const owner = result?.w ? result : get(result?.parent);
      h.point = toLocal(owner, h.point);
      h.point.y -= baseY(owner);
      const wall = h.object.userData.walls?.[h.instanceId];
      hoveredWall = wall && { ...wall, along: h.point[wall.run.axis] };
      const post = h.object.userData.corners?.[h.instanceId];
      if (post && post.id === id) {
        hoverDetail = post;
        pickedFloor = post.f;
        return result;
      }
      if (result?.w)
        pickedFloor = clamp(Math.floor(h.point.y / H), 0, result.floors - 1);
      floorHit =
        !!result?.w &&
        roof(result) < 0.5 &&
        pickedFloor === top(result) &&
        Math.abs(h.point.y - pickedFloor * H - 0.24) < 0.1;
      const patch = h.object.userData.roofs[h.instanceId];
      if (result?.type === "wall")
        hoverDetail = junctions
          .get(result.id)
          ?.find((q) => Math.hypot(h.point.x - q.x, h.point.z - q.z) < 0.27);
      if (!patch && result?.w) {
        const f = pickedFloor,
          point = h.point;
        // A small hit margin covers the trim beside a pillar and the seam
        // left after its trim is removed. Limit it to the visible wall.
        const margin = Math.min(0.4, 0.23 + 5 / scale);
        const nearPost = visiblePosts
          .get(result.id + ":" + f)
          ?.find(
            (q) =>
              q.style === "square" &&
              Math.hypot(point.x - q.px, point.z - q.pz) < margin &&
              point.y <= f * H + q.h + 0.32,
          );
        if (nearPost) {
          hoverDetail = nearPost;
          floorHit = false;
        } else if (floorHit) {
          const tile = roofRect(bounds(result, f), point);
          if (tile && contains(result, f, tile.x, tile.z))
            hoverDetail = { interior: true, id: result.id, f, t: tile, point };
        }
      }
      if (patch && result?.w) {
        const f = patch.t ? patch.f : result.floors;
        const t =
          patch.t ||
          parts(result, f - 1).find((t) => inside(t, h.point.x, h.point.z)) ||
          parts(result, f - 1)[0];
        pickedCover = {
          id: result.id,
          f,
          t,
          top: f === result.floors,
          point: h.point,
        };
        pickedFloor = Math.min(f, result.floors - 1);
      }
      nearest = h.distance;
      break;
    }
  }
  // Raycast the empty opening itself, including the threshold in a cutaway.
  for (const o of openings) {
    const a = get(o.a),
      other = o.b && get(o.b);
    if (
      !a ||
      top(a) !== o.f ||
      roof(a) > 0.5 ||
      (other && (top(other) !== o.f || roof(other) > 0.5))
    )
      continue;
    const w = o.axis === "x" ? 0.68 : 0.2,
      d = o.axis === "x" ? 0.2 : 0.68,
      y = o.f * H + 0.2;
    const box = new T.Box3(
      new T.Vector3(o.x - w, y, o.z - d),
      new T.Vector3(o.x + w, y + 2.26, o.z + d),
    );
    const local = localRay(a),
      p = local.intersectBox(box, new T.Vector3());
    if (p && p.distanceTo(local.origin) < nearest) {
      nearest = p.distanceTo(local.origin);
      result = o;
    }
  }
  // Include the space between rungs and the open hatch on the landing.
  for (const a of flights.values()) {
    const b = get(a.parent),
      f = top(b);
    if (roof(b) > 0.5 || f < a.f || f > a.f + 1) continue;
    const above = f === a.f + 1;
    const q = a.rect(above ? 0 : 0.08, above ? a.len : a.stair ? 3.36 : 0.31);
    const y = f * H + 0.24;
    const box = new T.Box3(
      new T.Vector3(q.x - q.u, y - 0.025, q.z - q.v),
      new T.Vector3(
        q.x + q.u,
        y + (above ? 0.025 : a.stair ? 0.08 : H),
        q.z + q.v,
      ),
    );
    const local = localRay(b),
      p = local.intersectBox(box, new T.Vector3());
    if (p && p.distanceTo(local.origin) < nearest) {
      nearest = p.distanceTo(local.origin);
      result = a;
    }
  }
  // The tiny gaps between palisade posts should still pick the segment.
  if (!result) {
    const sample = plane(e, 1.15);
    for (const p of m.p) {
      if (!isStake(p.type)) continue;
      const x = sample.x - p.x,
        z = sample.z - p.z;
      if (Math.abs(x) > 1 || Math.abs(z) > 1) continue;
      const angle = (p.r + (p.diag ? 0.5 : 0)) * Q,
        c = Math.cos(angle),
        s = Math.sin(angle);
      if (
        Math.abs(x * c + z * s) <= (p.diag ? Math.SQRT1_2 : 0.5) &&
        Math.abs(z * c - x * s) < 0.15
      )
        return p;
    }
  }
  return result;
}
function stepFloor(b, step) {
  let count = clamp(b.floors + step, 1, 6);
  if (count === b.floors) return;
  const base = selectedFloor(b);
  if (step < 0 && floorHighlighted) {
    if (!removeFloor(m, b, base)) {
      msg("Leave space to connect the remaining floors");
      return false;
    }
    activate(b, Math.max(0, base - 1), true);
    return true;
  }
  if (step > 0 && base < b.floors - 1) {
    if (!insertFloor(m, b, base)) {
      msg(
        "Leave room for the upper floors and a clear stair or ladder landing",
      );
      return false;
    }
    activate(b, base + 1, floorHighlighted);
    return true;
  }
  let oldPlans = b.plans;
  const oldWings = b.wings;
  if (oldWings)
    b.wings =
      step > 0
        ? [
            ...oldWings,
            ...oldWings
              .filter((w) => w.f === count - 2)
              .map((w) => ({ ...w, f: w.f + 1 })),
          ]
        : oldWings.filter((w) => w.f < count);
  if (b.plans)
    b.plans =
      step > 0 ? [...b.plans, { ...b.plans.at(-1) }] : b.plans.slice(0, count);
  b.floors = count;
  if (!fits(b, m.b)) {
    b.floors -= step;
    b.plans = oldPlans;
    b.wings = oldWings;
    msg("Leave room for the new floor");
    return false;
  }
  if (step > 0) {
    const link = count - 2,
      a = access(b, link);
    if (
      !moveLink(a, a.x, a.z, a.r, true) &&
      !moveLink(a, a.x, a.z, (a.r + 2) % 4, true)
    ) {
      b.floors--;
      b.plans = oldPlans;
      b.wings = oldWings;
      return msg("Move the previous landing to make space");
    }
  }
  if (b.entries) b.entries = b.entries.filter((e) => e.f < count);
  if (b.flights) delete b.flights[count - 1];
  if (b.windows)
    for (const key of Object.keys(b.windows))
      if (Number(key.split(":")[0]) >= count) delete b.windows[key];

  if (b.sectionCovers) delete b.sectionCovers[count];
  if (b.terraces) delete b.terraces[count];
  if (b.roofStyles) delete b.roofStyles[count];
  if (b.roomLevels) delete b.roomLevels[count];
  activate(b, count - 1, floorHighlighted);
  m.p = m.p.filter((q) => q.parent !== b.id || q.f < count);

  return true;
}
function heightPoint(b) {
  const f = selectedFloor(b),
    t = floorAt(b, f);
  const p = toWorld(b, new T.Vector3(t.x, baseY(b) + (f + 1) * H, t.z)).project(
    cam,
  );
  return { x: ((1 + p.x) * innerWidth) / 2, y: ((1 - p.y) * innerHeight) / 2 };
}
function beginHeight(b, e) {
  if (e.button || drag) return;
  e.preventDefault();
  document.body.setPointerCapture(e.pointerId);
  drag = {
    kind: "height",
    before: state(),
    x: e.clientX,
    z: e.clientY,
    pointerY: e.clientY,
    level,
    cx,
    cz,
    exterior: roof(b) > 0.5,
    startFloor: b.floors,
    previousFloor: selectedFloor(b),
    floorHighlighted,
    requested: b.floors,
    step: clamp(H * scale * Math.cos(pitch), 38, 68),
  };
  document.body.classList.add("lifting");
}

function heightHandle(b, dots) {
  const moving = drag?.kind === "height";
  const pt = heightPoint(b);
  const label = "Floor " + (selectedFloor(b) + 1) + " / " + b.floors;
  const h = btn(
    dots,
    ChevronsUpDown,
    "Drag up to insert above this floor or down to remove it",
    () => {},
    label,
  );
  h.className = "height";
  h.style.left = (moving ? drag.x : pt.x) + "px";
  h.style.top =
    clamp(moving ? drag.pointerY : pt.y, 102, innerHeight - 105) + "px";
  h.onpointerdown = (e) => beginHeight(b, e);
  h.onkeydown = (e) => {
    if (e.key !== "ArrowUp" && e.key !== "ArrowDown") return;
    e.preventDefault();
    change((v) => {
      if (stepFloor(v, e.key === "ArrowUp" ? 1 : -1) && roof(v) < 0.5)
        selectFloor(v, selectedFloor(v));
    });
    document.querySelector("#dots .height")?.focus();
  };
}
function restoreHeight(a) {
  m = JSON.parse(a.before);
  level = a.level;
  activate(get(sel), a.previousFloor, a.floorHighlighted);
  cx = a.cx;
  cz = a.cz;
  $("select[aria-label='Visible floor']").value = level;
}
function previewHeight(a, y) {
  a.pointerY = y;
  const dy = a.z - y;
  // Keep the first floor reachable near either edge without compressing every
  // remaining storey into the available pointer travel.
  const available = dy > 0 ? a.z : innerHeight - a.z;
  const unit = Math.min(Math.max(48, a.step), Math.max(16, available - 5));
  const count = clamp(a.startFloor + Math.round(dy / unit), 1, 6);
  if (count === a.requested) {
    const h = document.querySelector("#dots .height");
    if (h) h.style.top = clamp(y, 102, innerHeight - 105) + "px";
    return;
  }
  a.requested = count;
  // Rebuild from the starting map so reversing a drag restores custom furnishings.
  restoreHeight(a);
  const b = get(sel);
  while (b.floors !== count)
    if (!stepFloor(b, Math.sign(count - b.floors))) break;
  if (b.floors !== a.startFloor) {
    if (!a.exterior) {
      level = selectedFloor(b);
      $("select[aria-label='Visible floor']").value = level;
    }
    camera();
    const pos = heightPoint(b);
    const delta =
      (clamp(pos.y, 125, innerHeight - 150) - pos.y) /
      (scale * Math.sin(pitch));
    cx -= Math.sin(yaw) * delta;
    cz -= Math.cos(yaw) * delta;
  }
  render();
}
let doorMode = false,
  sectionEdit = null;
function localRay(b) {
  const lift = baseY(b);
  if (!b?.diagonal && !lift) return ray.ray;
  const o = toLocal(b, ray.ray.origin.clone()),
    p = toLocal(b, ray.ray.at(1, new T.Vector3()));
  p.sub(o).normalize();
  o.y -= lift;
  return new T.Ray(o, p);
}
function plotView(b) {
  return yaw + (b?.diagonal ? Math.PI / 4 : 0);
}
function project(x, y, z, b) {
  if (b?.diagonal) ({ x, z } = toWorld(b, { x, z }));
  const p = new T.Vector3(x, y + baseY(b), z).project(cam);
  return { x: ((1 + p.x) * innerWidth) / 2, y: ((1 - p.y) * innerHeight) / 2 };
}
function pickRoof(e, ignoreSelection = false, ignoreId = null) {
  cursor(e);
  for (const h of pickIndex(ray, pickables)) {
    if (h.object.material.opacity < 0.5) continue;
    const { ids, roofs } = h.object.userData;
    if (ignoreId && ids[h.instanceId] === ignoreId) continue;
    const o = get(ids[h.instanceId]);
    if (o) {
      h.point = toLocal(o, h.point);
      h.point.y -= baseY(o);
      const part = roofs[h.instanceId];
      const chosen = !ignoreSelection && roofSelection(o);
      if (
        part &&
        chosen &&
        // Include the eave of an outside cell, just as the initial drag does.
        (inside(chosen.t, h.point.x, h.point.z) ||
          (() => {
            const cell = roofRect(part.t || bounds(o, o.floors - 1), h.point);
            return cell && inside(chosen.t, cell.x, cell.z);
          })()) &&
        chosen.f === (part.f || o.floors) &&
        sel === o.id &&
        !e.shiftKey
      )
        return { ...o, patch: chosen, point: h.point, fixed: true };
      if (part?.t && o.w)
        return {
          ...o,
          patch: { ...part, top: part.f === o.floors },
          point: h.point,
        };
      if (!part || !o.w) return null;
      const t =
        parts(o, o.floors - 1).find((t) => inside(t, h.point.x, h.point.z)) ||
        floorAt(o, o.floors - 1);
      return {
        ...o,
        point: h.point,
        cap: { id: o.id, f: o.floors, t, top: true },
      };
    }
  }
  return null;
}
function targets(e) {
  if (altHeld) clearHighlight();
  if (roofTool.active() && !doorMode) return [];
  let hit = pick(e);
  if (altHeld && !doorMode) {
    if (hoverDetail?.interior) return [];
    if (hoverDetail?.corner && !e.shiftKey)
      cornerMarker(el("dots"), hoverDetail, true);
    else if (hit?.type === "wall") highlightHit(hit);
    if (hit && propTypes.includes(hit.type)) return [];
    if (hit?.w && hoveredWall?.id === hit.id && !pickedCover) {
      const { f, run, along } = hoveredWall;
      return [
        {
          b: hit,
          f,
          edge: run,
          paneAlong: along,
          y: f * H + 0.22,
          height: H - 0.22,
        },
      ];
    }
  }
  // A picked window already identifies its exact storey and wall. In a
  // cutaway another wall's projected rim can be closer than the window.
  if (altHeld && !doorMode && hit?.window && hit.run) {
    const b = get(hit.parent);
    if (b?.w)
      return [
        {
          b,
          f: hit.f,
          edge: hit.run,
          windowId: hit.id,
          paneAlong: hit.along,
          y: hit.f * H + 0.25,
          height: H - 0.25,
        },
      ];
  }
  if ((hit?.window || hit?.door) && (doorMode || pinned || altHeld)) {
    pickedFloor = hit.f;
    hit = get(hit.parent);
  }
  if (hit && !hit.w) return [];
  const b = hit || get(sel);
  if (!b?.w) return [];
  const f = hit ? pickedFloor : selectedFloor(b);
  const cut = (f === b.floors - 1 ? roof(b) : opacity(f + 1)) < 0.5;
  // A cutaway exposes the inner faces of rear walls. Only allow their
  // projected area when the ray actually hit the building above its floor.
  const insideFace = !!hit && cut && !floorHit && !pickedCover && plan === null;
  return edges(b, f).map((edge) => {
    let face = [
      Math.cos(plotView(b)),
      -Math.sin(plotView(b)),
      -Math.cos(plotView(b)),
      Math.sin(plotView(b)),
    ][edge.side];
    return {
      b,
      f,
      edge,
      insideFace,
      y: f * H + 0.25,
      height: cut && (face > 0 || plan !== null) ? 0.48 : H - 0.25,
      displayHeight: H - 0.25,
    };
  });
}
function beginSection({ b, f, edge }, start, end) {
  groupIds.clear();
  pinned = null;
  clearPreview(false);
  selectedCover = null;
  sectionEdit = { before: state(), b, f, edge, start, end };
  sel = b.id;
  activate(b, f);
  render();
}
function updateSection(delta) {
  const a = sectionEdit;
  if (!a) return;
  const { b, f, edge, start, end } = a;
  const next = delta ? pull(b, f, edge, start, end, delta) : b;
  if (!next || !fits(next, m.b) || conflict(next)) {
    a.invalid = true;
    return;
  }
  a.invalid = false;
  m = JSON.parse(a.before);
  if (delta) {
    refitEntries(b, next);
    rebaseFinishes(b, next);
    m.b[m.b.findIndex((t) => t.id === b.id)] = next;
    for (const v of m.p.filter((v) => v.parent === b.id && v.f === f)) {
      if (!contains(next, f, v.x, v.z, 0.2) && !onTerrace(next, f, v.x, v.z))
        settle(v, floorAt(next, f), v.x, v.z, false);
    }
  }
  render();
}
const roofTool = installRoofDrag({
  canvas,
  pickRoof,
  outlineFor: (patch) =>
    roofOutline(
      pickables,
      patch,
      H,
      project,
      get(patch.id),
      baseY(get(patch.id)),
    ),
  enabled: () =>
    !!scale &&
    altHeld &&
    !mode &&
    !drag &&
    !pending &&
    !space &&
    !doorMode &&
    !sectionEdit &&
    !$("dialog").open,
  begin: (b, e) => {
    groupIds.clear();
    sel = b.id;
    selectedCover = b.patch || null;
    if (b.patch) {
      activate(b, Math.min(b.floors - 1, b.patch.f));
      drag = {
        kind: "liftSection",
        before: state(),
        x: e.clientX,
        z: e.clientY,
        patch: b.patch,
        steps: 0,
        step: clamp(H * scale * Math.cos(pitch), 38, 68),
      };
      render();
      return;
    }
    activate(b, b.floors - 1);
    beginHeight(b, e);
    if (drag && b.cap) drag.cap = b.cap;
    render();
  },
});
let selectedWall = null;
function sameWall(a, b) {
  return (
    a.side === b.side && a.at === b.at && a.min === b.min && a.max === b.max
  );
}
function selectedWallCells() {
  if (!selectedWall || selectedWall.id !== sel) return [];
  const { run, start, width } = selectedWall;
  return Array.from({ length: width }, (_, i) => run.min + start + i + 0.5);
}
function selectWindowWall(v, shiftKey) {
  const b = get(v.parent),
    run = v.run;
  if (!b?.w || !run) return;
  groupIds.clear();
  pinned = selectedCover = null;
  sel = b.id;
  activate(b, v.f);
  const press = edgeTool.paneSelection(v.id);
  const along = press?.along ?? v.along - run.min;
  const length = Math.round(run.max - run.min);
  const width = shiftKey ? length : (press?.width ?? 1);
  selectWall({
    target: { b, f: v.f, edge: run, height: H - 0.25 },
    along,
    width,
    start: clamp(Math.round(along - width / 2), 0, length - width),
  });
}
function selectWall({ target, start, width, along }) {
  const { b, f, edge: run } = target;
  selectedWall = {
    id: b.id,
    f,
    run,
    along: run.min + along,
    start,
    width,
    h: target.displayHeight ?? target.height,
  };
  render();
}
const edgeTool = installEdges({
  canvas,
  project,
  targets,
  selected({ b, f, edge }) {
    return selectedWall?.id === b.id &&
      selectedWall.f === f &&
      sameWall(edge, selectedWall.run)
      ? selectedWall
      : null;
  },
  select: selectWall,
  begin: beginSection,
  update: updateSection,
  enabled: () =>
    !!scale &&
    altHeld &&
    !mode &&
    !drag &&
    !pending &&
    !space &&
    !doorMode &&
    !$("dialog").open,
  finish() {
    const a = sectionEdit;
    sectionEdit = null;
    if (!a) return;
    if (a.noRoom) msg("No space there · Kept the last valid position");
    if (a.invalid) msg("Keep the room connected and leave space for stairs");
    save(a.before);
  },
  cancel() {
    if (!sectionEdit) return;
    m = JSON.parse(sectionEdit.before);
    sectionEdit = null;
    render();
  },
});
function toggleDoor(on, type = "door") {
  if (on) {
    brush.close();
    terrain.close();
  }
  if (on) {
    groupIds.clear();
    choose(null);
    edgeTool.clear();
  }
  doorMode = on ? type : false;
  pinned = null;
  if (on) sel = null;
  doorBtn.classList.toggle("active", doorMode === "door");
  for (const k of ["door", "window"])
    document
      .querySelector("#tiles [data-t=" + k + "]")
      ?.classList.toggle("chosen", doorMode === k);
  canvas.style.cursor = on ? "crosshair" : "default";
  if (on) msg("Click a wall to add a " + type + " · Esc to finish");
  render();
}
function wallPoint(e) {
  let best,
    score = Infinity;
  const candidates = plan
    ? m.b.flatMap((b) => {
        const f = top(b);
        return edges(b, f).map((edge) => ({
          b,
          f,
          edge,
          y: f * H + 0.25,
          height: 0.48,
        }));
      })
    : targets(e);
  for (const t of candidates) {
    const { edge: a, y, height } = t;
    if (a.max - a.min < 1) continue;
    const pos = (s, h) =>
      a.axis === "x" ? project(s, h, a.at, t.b) : project(a.at, h, s, t.b);
    const p = pos(a.min, y),
      q = pos(a.max, y),
      dx = q.x - p.x,
      dy = q.y - p.y;
    const ratio = clamp(
      Math.abs(dx) > 1 ? (e.clientX - p.x) / dx : (e.clientY - p.y) / dy,
      0,
      1,
    );
    const x = p.x + ratio * dx,
      z = p.y + ratio * dy;
    const d = Math.hypot(
      e.clientX - x,
      e.clientY - clamp(e.clientY, z - height * scale * Math.cos(pitch), z),
    );
    const cost =
      d +
      ([Math.cos(yaw), -Math.sin(yaw), -Math.cos(yaw), Math.sin(yaw)][a.side] <
      0
        ? 2
        : 0);
    if (d < 13 && cost < score) {
      score = cost;
      best = { ...t, along: a.min + ratio * (a.max - a.min) };
    }
  }
  return best;
}

// Compare the projected visible wall faces, including parallel recessed runs.
// A grab at an off-centre point keeps its offset on the original wall.
function dragOpening(a, e) {
  const o = a.kind === "door" ? a.o : a.old;
  const draft = JSON.parse(a.before),
    owner = draft.b.find((b) => b.id === o.parent);
  if (!owner) return;
  const candidates = [];
  for (let f = 0; f <= top(owner); f++) {
    const cut = (f === owner.floors - 1 ? roof(owner) : opacity(f + 1)) < 0.5;
    for (const edge of edges(owner, f)) {
      const { axis, min, max, at, side } = edge;
      if (max - min < (o.window ? 1 : 1.4)) continue;
      const face = [
        Math.cos(plotView(owner)),
        -Math.sin(plotView(owner)),
        -Math.cos(plotView(owner)),
        Math.sin(plotView(owner)),
      ][side];
      const low = cut && face > 0;
      if (low && o.window && !plan) continue;
      const base = f * H + 0.2,
        height = low ? 0.55 : H - 0.2;
      const pos = (t, y) =>
        axis === "x" ? project(t, y, at, owner) : project(at, y, t, owner);
      const l = pos(min, base),
        r = pos(max, base);
      const dx = r.x - l.x,
        dy = r.y - l.y,
        h = height * scale * Math.cos(pitch);
      const x = e.clientX - l.x,
        y = e.clientY - l.y;
      const near = (y) => clamp((x * dx + y * dy) / (dx * dx + dy * dy), 0, 1);
      let distance = Infinity,
        ratio;
      for (const t of [
        near(y),
        near(y + h),
        clamp(x / (dx || 0.0001), 0, 1),
        0,
        1,
      ]) {
        const d = Math.hypot(x - t * dx, y - clamp(y, t * dy - h, t * dy));
        if (d < distance) {
          distance = d;
          ratio = t;
        }
      }
      let along = min + ratio * (max - min);
      const same =
        f === o.f &&
        axis === (o.run || o).axis &&
        Math.abs(at - o[axis === "x" ? "z" : "x"]) < 0.1 &&
        o[axis] >= min &&
        o[axis] <= max;
      if (same && Math.abs(dx) > scale * 0.16 * (max - min))
        along = o[axis] + ((e.clientX - a.x) * (max - min)) / dx;
      const depth =
        (axis === "x"
          ? along * Math.sin(plotView(owner)) + at * Math.cos(plotView(owner))
          : at * Math.sin(plotView(owner)) +
            along * Math.cos(plotView(owner))) *
          Math.cos(pitch) +
        f * H * Math.sin(pitch);
      candidates.push({
        edge,
        f,
        along,
        score: distance + (face < 0 && !cut ? 3 : 0) - depth * 0.015,
      });
    }
  }
  const target = candidates.sort((x, y) => x.score - y.score)[0];
  if (!target) return;
  const { edge, f, along } = target;
  let id;
  if (o.window) {
    const normal = edge.axis === "x" ? "z" : "x";
    const gaps = [
      ...entrances(draft, specs).filter(
        (d) =>
          d.f === f &&
          (d.a === owner.id || d.b === owner.id) &&
          d.axis === edge.axis,
      ),
      ...terraceDoors(owner, f).filter((d) => d.side === edge.side),
    ]
      .filter(
        (d) =>
          Math.abs(d[normal] - edge.at) < 0.01 &&
          d[edge.axis] >= edge.min &&
          d[edge.axis] <= edge.max,
      )
      .map((d) => d[edge.axis]);
    const slot = moveWindow(
      owner,
      o,
      f,
      edge,
      along,
      gaps,
      false,
      a.between || e.altKey,
    );
    if (slot) id = owner.id + ":pane:" + slot;
  } else
    id = relocateDoor(draft, specs, o, f, edge, Math.round(along * 4) / 4)?.id;
  a.noRoom = !id;
  if (!id) return;
  m = draft;
  sel = id;
  render();
}
const phantom = createGhost(world, models);
let pinned = null,
  previewKey = "";
function clearPreview(repaint = true) {
  if (!previewKey) return;
  previewKey = "";
  phantom.clear();
  delete canvas.dataset.ghost;
  if (repaint) evening.draw(cam);
}
function previewOpening(e, type, commit = false) {
  if (!e || !type || altHeld || drag) {
    clearPreview();
    return false;
  }
  const source = doorMode ? null : get(pinned);
  const under = pick(e);
  if (source && (under?.id === source.id || under?.door || under?.window)) {
    clearPreview();
    return false;
  }
  const loose = under?.type === "wall" ? under : null;
  const target = loose ? null : wallPoint(e);
  if (
    (!loose && !target) ||
    (source && (loose || source.parent !== target.b.id))
  ) {
    clearPreview();
    return false;
  }
  let solution, pose;
  if (loose) {
    const owner = get(loose.parent);
    const view = owner ? plotView(owner) : yaw;
    const side =
      loose.r % 2 ? (Math.sin(view) > 0 ? 3 : 1) : Math.cos(view) > 0 ? 0 : 2;
    pose = {
      x: loose.x,
      z: loose.z,
      r: side,
      y: (loose.f || 0) * H + (owner ? baseY(owner) + 0.23 : groundY(loose)),
      valid: true,
      small: true,
    };
  } else {
    const { b, f, edge, along } = target;
    solution = propose(
      m,
      specs,
      target,
      type,
      source,
      terraceDoors(b, f),
      commit ? uid() : "__preview__",
    );
    const at = clamp(along, edge.min + 0.7, edge.max - 0.7);
    pose = {
      x: solution?.x ?? (edge.axis === "x" ? at : edge.at),
      z: solution?.z ?? (edge.axis === "z" ? at : edge.at),
      y: baseY(b) + f * H,
      r: edge.side,
      valid: !!solution,
    };
  }
  if (commit) {
    if (!pose.valid) {
      msg("Leave more space for the " + type);
      return true;
    }
    const before = state();
    if (loose) {
      loose.fitting = type;
      loose.reverse = pose.r !== loose.r;
      sel = loose.id;
    } else {
      m = solution.draft;
      sel = solution.id;
      activate(get(target.b.id), target.f);
    }
    pinned = null;
    if (doorMode) toggleDoor(false);
    save(before);
    return true;
  }
  const owner = loose ? get(loose.parent) : target.b;
  if (owner?.diagonal) {
    pose = toWorld(owner, pose);
    pose.r += 0.5;
  }
  const key = JSON.stringify([type, pose, source?.style]);
  if (key !== previewKey) {
    phantom.show({ ...pose, type, style: source?.style, plan: !!plan });
    canvas.dataset.ghost = type;
    previewKey = key;
    evening.draw(cam);
  }
  return true;
}
function placeEntry(e, type = doorMode) {
  if (!previewOpening(e, type, true))
    msg("Point at a wall to place the " + type);
}
canvas.addEventListener("pointerleave", () => clearPreview());
window.addEventListener("blur", () => clearPreview());
function startFurniture(v, e, side) {
  const owner = get(v.parent);
  const y = baseY(owner) + furnitureTop(v);
  const start = plane(e, y);
  if (side === undefined) {
    const local = toLocal(owner, start);
    const [w, d] = worldSize(v),
      [dx, dz] = rotateOffset(
        local.x - v.x,
        local.z - v.z,
        v.diagonal ? -0.5 : 0,
      ),
      x = dx / w,
      z = dz / d;
    if (Math.max(Math.abs(x), Math.abs(z)) < 0.3) return false;
    side = Math.abs(x) > Math.abs(z) ? (x > 0 ? 3 : 1) : z > 0 ? 0 : 2;
  }
  e.preventDefault();
  sel = v.id;
  drag = {
    kind: "furniture",
    side,
    x: e.clientX,
    z: e.clientY,
    y,
    start,
    old: { ...v },
    before: state(),
  };
  render();
  return true;
}
function sizeFurniture(a, u, v) {
  if (a.old.diagonal) [u, v] = rotateOffset(u, v, -0.5);
  const next = resizeProp(a.old, a.side, [v, -u, -v, u][a.side]);
  if (next.diagonal) {
    const [dx, dz] = rotateOffset(next.x - a.old.x, next.z - a.old.z, 0.5);
    next.x = a.old.x + dx;
    next.z = a.old.z + dz;
  }
  if (next.type === "bridge" && !canFloat(next)) {
    a.blocked = true;
    return;
  }
  const [w, d] = worldSize(next);
  const owner = next.parent && get(next.parent);
  if (owner) {
    for (const sx of [-1, 1])
      for (const sz of [-1, 1]) {
        const [dx, dz] = rotateOffset(
          sx * (w / 2 + 0.12),
          sz * (d / 2 + 0.12),
          next.diagonal ? 0.5 : 0,
        );
        const x = next.x + dx,
          z = next.z + dz;
        if (!contains(owner, next.f, x, z) && !onTerrace(owner, next.f, x, z)) {
          a.blocked = true;
          return;
        }
      }
  }
  const candidate = JSON.parse(a.before);
  if (!refitDecor(a.old, next, candidate.p)) {
    a.blocked = true;
    return;
  }
  a.blocked = false;
  m = candidate;
  const changed = next.spanX !== a.old.spanX || next.spanZ !== a.old.spanZ;
  if (changed) {
    if (next.auto) {
      m.mods[next.id] = true;
      next.auto = false;
      m.p.push(next);
    } else m.p[m.p.findIndex((p) => p.id === next.id)] = next;
  }
  render();
}
function handles() {
  let dots = el("dots");
  dots.replaceChildren();
  if (groupIds.size) {
    drawGroup(dots, pickables, groupIds, project);
    return;
  }
  if (doorMode) return;
  function dot(x, y, z, k, o) {
    const item = get(sel),
      owner = item?.w ? item : get(item?.parent);
    let p = toWorld(owner, new T.Vector3(x, y + baseY(owner), z)).project(cam),
      b = btn(
        dots,
        k === "door" ? DoorOpen : ChevronsLeftRight,
        k === "door" ? "Drag opening to another wall" : "Resize whole side",
        () => {},
      );
    b.style.left = ((1 + p.x) * innerWidth) / 2 + "px";
    b.style.top = ((1 - p.y) * innerHeight) / 2 + "px";
    b.className = k;
    if (k === "door" && o.manual) {
      b.title = "Drag door · Right-click to remove";
      b.oncontextmenu = (e) => {
        e.preventDefault();
        const before = state();
        removeEntry(get(o.owner), o.key);
        save(before);
      };
      b.onkeydown = (e) => {
        if (e.key === "Delete") {
          e.stopPropagation();
          const before = state();
          removeEntry(get(o.owner), o.key);
          save(before);
        }
      };
    }
    if (k === "resize") {
      let a = yaw - (o[0] === "z" ? Q : 0);
      b.style.rotate =
        Math.atan2(Math.sin(a) * Math.sin(pitch), Math.cos(a)) + "rad";
    }
    b.onpointerdown = (e) => {
      if (e.button !== 0) return;
      e.preventDefault();
      drag = {
        x: e.clientX,
        z: e.clientY,
        kind: k,
        o,
        before: state(),
        y,
        start: plane(e, y),
        old: { ...get(sel) },
      };
    };
  }
  let b = get(sel);
  const d = currentDetail();
  if (selectedWall && selectedWall.id === sel) {
    const { run, start, width } = selectedWall;
    const min = run.min + start;
    highlightHit(
      b,
      { ...selectedWall, run: { ...run, min, max: min + width } },
      false,
      "wallSelection",
    );
  }
  if (d && !altHeld) {
    if (d.corner) cornerMarker(dots, d);
    else roofButtons(dots, b, d);
    return;
  }
  const selection = roofSelection(b);
  if (selection && (!altHeld || drag?.kind === "liftSection"))
    roofButtons(dots, b, selection);
  if (
    selection &&
    altHeld &&
    (roofTool.active() || drag?.kind === "liftSection")
  )
    return;
  if ((altHeld || drag?.kind === "furniture") && furniture(b)) {
    const [w, d] = worldSize(b),
      y = furnitureTop(b);
    for (let i = 0; i < 4; i++) {
      const [dx, dz] = rotateOffset(
        ([0, -1, 0, 1][i] * w) / 2,
        ([1, 0, -1, 0][i] * d) / 2,
        b.diagonal ? 0.5 : 0,
      );
      dot(b.x + dx, y, b.z + dz, "resize", [i % 2 ? "x" : "z"]);
      const handle = dots.lastElementChild;
      handle.classList.add("prop-edge");
      handle.dataset.side = i;
      handle.title = "Resize " + name(b.type).toLowerCase();
      handle.setAttribute("aria-label", handle.title);
      handle.onpointerdown = (e) => {
        if (!e.button) startFurniture(b, e, i);
      };
    }
  }
  if (altHeld && (b?.window || b?.door)) {
    b = get(b.parent);
  }
  if (
    altHeld &&
    floorHighlighted &&
    b?.w &&
    b.id === sel &&
    activeId === sel &&
    !d &&
    !selectedWall &&
    !selectedCover &&
    !sectionEdit &&
    selectedFloor(b) <= top(b)
  )
    heightHandle(b, dots);
  if (b?.flight) b = get(b.parent);
  if (!altHeld && b?.w && b.floors > 1 && roof(b) < 0.5) {
    let f = top(b);
    for (let step of [-1, 1]) {
      if (f + step < 0 || f + step >= b.floors) continue;
      const { left, wide, back, len, point } = access(b, step > 0 ? f : f - 1);
      let [a, c] = point(left + wide / 2, back + (step > 0 ? len : 0.1));
      let pt = toWorld(
        b,
        new T.Vector3(a, baseY(b) + H * f + (step > 0 ? 1.6 : 0.75), c),
      ).project(cam);
      let go = btn(
        dots,
        step > 0 ? ChevronUp : ChevronDown,
        step > 0 ? "Go upstairs" : "Go downstairs",
        () => {
          selectFloor(b, f + step);
        },
      );
      go.style.left = ((1 + pt.x) * innerWidth) / 2 + "px";
      go.style.top = ((1 - pt.y) * innerHeight) / 2 + "px";
    }
  }
  const entry = get(sel);
  if (entry?.door && !altHeld && entry.f <= top(get(entry.a)))
    dot(entry.x, entry.f * H + 0.67, entry.z, "door", entry);
}
function save(before, clearPlants = true) {
  wildlife?.invalidateRoutes();
  if (before && clearPlants) clearPlot(m, JSON.parse(before));
  if (before && m.b.some((b) => isFort(b.type))) {
    const original = JSON.parse(before);
    for (const b of m.b.filter((q) => isFort(q.type))) {
      const prev = original.b.find((q) => q.id === b.id);
      if (
        (!prev && !original.p.some((p) => p.id === b.id)) ||
        (prev && JSON.stringify(parts(prev, 0)) !== JSON.stringify(parts(b, 0)))
      ) {
        const resized =
          prev &&
          prev.r === b.r &&
          (prev.w !== b.w ||
            prev.d !== b.d ||
            JSON.stringify(prev.wings) !== JSON.stringify(b.wings));
        m.p = refitPanels(resized ? prev : b, b, m.p, uid);
      }
    }
  }
  syncStack(m);
  if (before && before !== state()) {
    history.push(before);
    if (history.length > 80) history.shift();
    redo = [];
  }
  try {
    localStorage.setItem(key, state());
  } catch {
    msg("Browser storage unavailable. Export to save.");
  }
  render();
}
function undo(back = true) {
  detail = null;
  groupIds.clear();
  selectedCover = null;
  let from = back ? history : redo;
  if (!from.length) return;
  (back ? redo : history).push(state());
  m = JSON.parse(from.pop());
  sel = null;

  save();
}
function edit(v) {
  if (v.auto) {
    m.mods[v.id] = true;
    v = { ...v, auto: false };
    m.p.push(v);
  }
  return v;
}
function change(fn) {
  let v = get(sel);
  if (!v) return;
  let prev = state();
  fn(v);
  if (drag) render();
  else save(prev);
}
function remove() {
  if (selectedWall) return msg("Alt-drag to reshape this wall");
  if (roofSelection(get(sel)))
    return msg("Use the down arrow to lower this section");
  const d = currentDetail();
  if (d?.corner) {
    const before = state();
    while (cornerStyle(get(sel), d.f, d.x, d.z) !== "square")
      cycleCorner(get(sel), d.f, d.x, d.z);
    save(before);
    return;
  }
  if (d?.interior) return msg("Choose Select objects before deleting items");
  if (groupIds.size) {
    const before = state();
    for (const id of groupIds) if (get(id)?.auto) m.mods[id] = true;
    const gone = new Set(groupIds);
    for (let n = -1; n !== gone.size;) {
      n = gone.size;
      for (const p of m.p)
        if (gone.has(p.parent) || gone.has(p.host)) gone.add(p.id);
    }
    m.p = m.p.filter((p) => !gone.has(p.id));
    m.b = m.b.filter((b) => !gone.has(b.id));
    groupIds.clear();
    sel = null;
    save(before);
    return;
  }
  if (get(sel) && propTypes.includes(pending)) choose(null);
  if (get(sel)?.door)
    return change((o) => {
      if (o.front) get(o.a).noEntry = true;
      else if (o.manual) removeEntry(get(o.owner), o.key);
      else (m.hiddenDoors ??= {})[o.key] = true;
      sel = null;
    });
  if (get(sel)?.window)
    return change((v) => {
      editWindow(get(v.parent), v.f, v.run, v.slot, { deleted: true });
      sel = null;
    });
  if (get(sel)?.flight)
    return msg("Remove the upper floor to remove this connection");
  change((v) => {
    if (v.auto) m.mods[v.id] = true;
    m.b = m.b.filter((b) => b.id !== sel);
    m.p = m.p.filter((p) => p.id !== sel && p.parent !== sel);
    sel = null;
  });
}
let altHeld = false,
  hoverTimer,
  hoveredId = null;
function setAlt(on) {
  if (on && selectedNpc()) return;
  if (on && terrain.active()) return;
  if (on && brush.active()) return;
  if (altHeld === on) return;
  altHeld = on;
  clearTimeout(hoverTimer);
  if (!scale || drag || sectionEdit) return;
  if (on && propTypes.includes(pending)) choose(null);
  if (
    on &&
    !groupIds.size &&
    !floorHighlighted &&
    !get(sel) &&
    !pending &&
    mousePoint &&
    !roofSelection(get(sel)) &&
    !selectedWall
  ) {
    const o = pick(mousePoint);
    if (furniture(o)) sel = o.id;
    const b = o?.w ? o : o?.window || o?.door ? get(o.parent) : null;
    if (b && (b.id !== sel || o.window || o.door)) {
      sel = b.id;
      activate(b, o.w ? pickedFloor : o.f);
    }
  }
  render();
}
function clearHighlight() {
  document.getElementById("hoverOutline")?.remove();
  document.getElementById("cornerPreview")?.remove();
}
canvas.addEventListener("pointerleave", clearHighlight);
function highlightHit(
  v,
  wall = v?.w && hoveredWall?.id === v.id ? hoveredWall : null,
  building = false,
  outlineId = "hoverOutline",
) {
  const old = document.getElementById(outlineId);
  const key = wall || v?.id;
  if (old && old.hitKey === key) return;
  old?.remove();
  if (!v || (v.w && !wall && !building)) return;
  const layer = document.createElement("div");
  layer.id = outlineId;
  layer.hitKey = key;
  layer.style.cssText = "position:absolute;inset:0;pointer-events:none";
  if (wall) {
    const { axis, at, min, max } = wall.run;
    const y = wall.f * H + 0.21;
    const pts = [
      [min, y],
      [max, y],
      [max, y + wall.h],
      [min, y + wall.h],
    ].map(([u, h]) => {
      const p = axis === "x" ? project(u, h, at, v) : project(at, h, u, v);
      return p.x + "," + p.y;
    });
    layer.innerHTML =
      '<svg width="100%" height="100%" style="overflow:visible"><polygon points="' +
      pts.join(" ") +
      '" fill="#ffdf3824" stroke="#ffdf38" stroke-linejoin="round" stroke-width="2.5"/></svg>';
  } else {
    drawGroup(layer, pickables, new Set([v.id]), project);
    layer.firstChild?.setAttribute("class", "hover-object");
  }
  el("dots").append(layer);
}
function hoverTarget(e) {
  if (terrain.active()) return showTerrain(e.target === canvas ? e : null);
  if (brush.active()) {
    brushPointer = e.target === canvas && !space ? e : null;
    previewBrush(brushPointer);
    return;
  }
  if (altHeld && e.target === canvas) return;
  document.getElementById("cornerPreview")?.remove();
  if (groupIds.size || e.target !== canvas) {
    clearHighlight();
    return;
  }
  if (pinned !== sel) pinned = null;
  if (
    e.target === canvas &&
    !e.buttons &&
    !mode &&
    !space &&
    !sectionEdit &&
    (doorMode || pinned)
  ) {
    const o = get(pinned);
    if (
      previewOpening(
        e,
        doorMode || (o?.window ? "window" : o?.door ? "door" : null),
      )
    ) {
      clearTimeout(hoverTimer);
      hoveredId = null;
      canvas.dataset.hover = "";
      return;
    }
  } else if (!e.buttons) clearPreview();

  if (
    !scale ||
    e.target !== canvas ||
    altHeld ||
    pending ||
    doorMode ||
    mode ||
    e.buttons ||
    sectionEdit
  ) {
    clearTimeout(hoverTimer);
    hoveredId = null;
    canvas.dataset.hover = "";
    return;
  }
  const v = pick(e);
  const cell =
    v?.w && hoverDetail?.interior
      ? hoverDetail
      : pickedCover &&
          v?.w &&
          (v.id !== sel || !pickedCover.top) &&
          !roofSelection(get(sel))
        ? { ...pickedCover, t: roofRect(pickedCover.t, pickedCover.point) }
        : null;
  roofTool.preview(cell);
  highlightHit(
    hoverDetail || pickedCover || v?.w || v?.type === "wall" ? null : v,
  );
  const kind = v?.window
    ? "window"
    : v?.door
      ? "door"
      : v?.w
        ? "building"
        : v
          ? "prop"
          : "";
  canvas.dataset.hover = hoverDetail?.corner ? "corner" : kind;
  canvas.style.cursor =
    cell || (pickedCover && v?.w && roofSelection(v))
      ? "crosshair"
      : v?.window || v?.door
        ? "pointer"
        : v
          ? wallFamily(v.type) || (v.w && floorHit && !pickedCover)
            ? "crosshair"
            : "grab"
          : "default";
  if (hoveredId === v?.id) return;
  clearTimeout(hoverTimer);
  hoveredId = v?.id;
  if ((v?.door || v?.window) && v.id !== sel)
    hoverTimer = setTimeout(() => {
      if (
        !drag &&
        hoveredId === v.id &&
        !roofSelection(get(sel)) &&
        !get(sel)?.w &&
        !get(sel)?.flight &&
        !altHeld &&
        !sectionEdit &&
        !pending &&
        get(v.id)
      ) {
        sel = v.id;
        render();
      }
    }, 90);
}
let paperKind = "wall";
function switchPaper(kind) {
  paperKind = kind;
  armedFinish = null;
  el("library").scrollTop = 0;
  refreshPaper();
}
function paperScope(b) {
  const roof = roofSelection(b),
    d = currentDetail();
  if (roof && (paperKind === "roof" || isDeck(b, roof.f, roof.t)))
    return { kind: "roof", f: roof.f, tiles: [roof.t], label: "Selected area" };
  if (paperKind === "floor") {
    if (d?.interior)
      return { kind: "floor", f: d.f, tiles: [d.t], label: "Selected area" };
    if (!groupIds.size && floorHighlighted && b.id === activeId) {
      const f = selectedFloor(b);
      return {
        kind: "floor",
        f,
        tiles: parts(b, f),
        label: "Floor " + (f + 1),
      };
    }
  }
  return null;
}
function surfaceTargets() {
  if (groupIds.size) return [...groupIds].map(get).filter((b) => b?.w);
  const b = get(sel);
  if (!b?.w || selectedWall || currentDetail()?.corner) return [];
  if ((roofSelection(b) || currentDetail()) && !paperScope(b)) return [];
  return [b];
}
function setPattern(targets, id) {
  const before = state();
  for (const b of targets) {
    const scope = paperScope(b);
    applyPattern(b, scope?.kind ?? paperKind, scope, id);
  }
  save(before);
}
let updatePaper,
  armedFinish = null;
function paperTargets() {
  const targets = groupIds.size ? [...groupIds].map(get) : [get(sel)];
  return targets.filter(
    (b) =>
      b?.w &&
      b.type !== "forttower" &&
      (groupIds.size || (!currentDetail() && !roofSelection(b))),
  );
}
function refreshPaper() {
  if (!updatePaper || el("wallpaper").hidden) return;
  if (paperKind !== "wall") {
    const targets = surfaceTargets();
    if (!targets.length)
      return updatePaper(
        armedFinish !== null
          ? "Click a building to apply " + patterns[armedFinish][0] + "."
          : "Double-click a building or select " + paperKind + " tiles.",
        armedFinish,
        paperKind,
      );
    armedFinish = null;
    const values = targets.map((b) => {
      const scope = paperScope(b);
      return selectedPattern(b, scope?.kind ?? paperKind, scope);
    });
    const active = values.every((id) => id === values[0]) ? values[0] : -1;
    const label =
      targets.length > 1
        ? targets.length + " buildings"
        : (paperScope(targets[0])?.label ??
          (paperKind === "roof" ? "All roofs" : "All floors"));
    return updatePaper(
      label + " · " + (patterns[active]?.[0] ?? "Mixed"),
      active,
      paperKind,
    );
  }
  const targets = paperTargets(),
    b = targets[0],
    cells = selectedWallCells();
  if (!b)
    return updatePaper(
      armedFinish
        ? "Click a building to apply " + armedFinish + "."
        : "Double-click a building or Alt-click a wall tile.",
      armedFinish,
    );
  armedFinish = null;
  const base = (b) =>
    b.wallTexture ?? (b.type === "bastion" ? "Stone" : "Plaster");
  const ids = cells.length
    ? cells.map(
        (c) => wallFinish(b, selectedWall.f, selectedWall.run, c) ?? base(b),
      )
    : targets.map((v) =>
        Object.keys(v.wallFinishes || {}).length ? "Mixed" : base(v),
      );
  const active = ids.every((v) => v === ids[0]) ? ids[0] : "Mixed";
  const scope = cells.length
    ? cells.length + " wall tile" + (cells.length === 1 ? "" : "s")
    : targets.length === 1
      ? "Whole building"
      : targets.length + " buildings";
  updatePaper(scope + " · " + active, active);
}
function choosePaper(id) {
  if (paperKind !== "wall") {
    const targets = surfaceTargets();
    if (targets.length) return setPattern(targets, id);
    armedFinish = armedFinish === id ? null : id;
    refreshPaper();
    return;
  }
  const targets = paperTargets(),
    cells = selectedWallCells();
  if (!targets.length) {
    armedFinish = armedFinish === id ? null : id;
    refreshPaper();
    return;
  }
  if (cells.length) {
    const { f, run } = selectedWall;
    change((b) => {
      for (const c of cells) setFinish(b, f, run, c, id);
    });
  } else applyWallFinish(targets, id);
}
function togglePaper(open, kind = "wall") {
  paperKind = kind;
  if (open) {
    brush.close();
    terrain.close();
    choose(null);
  }
  armedFinish = null;
  el("library").classList.toggle("paperMode", open);
  el("wallpaper").hidden = !open;
  el("paperBack").hidden = !open;
  $("#library h2").textContent = open ? "Wallpaper" : "Asset library";
  if (open && $("section").hidden) {
    $("section").hidden = false;
    collapse.innerHTML = icon(ChevronUp);
    render();
  }
  if (open && !updatePaper)
    updatePaper = wallpaperPanel(el("wallpaper"), choosePaper, switchPaper);
  el("library").scrollTop = 0;
  refreshPaper();
}
function finishMenu(panel, building) {
  const select = document.createElement("select");
  select.id = "buildingFinish";
  select.title = "Wall finish (Y)";
  select.setAttribute("aria-label", "Wall finish");
  if (Object.keys(building.wallFinishes || {}).length)
    select.add(new Option("Walls · Mixed", "mixed", true, true));
  for (const name of Object.keys(textures))
    select.add(new Option("Walls · " + name, name));
  if (select.value === "mixed") select.options[0].disabled = true;
  else
    select.value =
      building.wallTexture ??
      (building.type === "bastion" ? "Stone" : "Plaster");
  select.onchange = () => applyWallFinish([building], select.value);
  panel.append(select);
  btn(panel, SwatchBook, "Open wallpaper", () => togglePaper(true));
}
function cycleTexture() {
  const d = currentDetail();
  if (d?.corner) {
    const before = state(),
      style = cycleCorner(get(sel), d.f, d.x, d.z);
    save(before);
    msg("Corner · " + style + " · Y to cycle");
    return;
  }
  const v = get(sel);
  if (!groupIds.size && v) {
    if (d?.interior || roofSelection(v)) {
      const q = d?.interior ? d : roofSelection(v);
      return change((b) => cycleSurface(b, q.f, q.t, !!d?.interior));
    }
    if (v.window || v.flight) return rotate();
    const hues = [0x315f59, 0x875037, 0x536987, 0x9b4035, null];
    const nextHue = (c) => hues[(hues.indexOf(c ?? null) + 1) % hues.length];
    if (v.door)
      return change((o) => {
        const b = get(o.a);
        b.doorColors = {
          ...b.doorColors,
          [o.key]: nextHue(b.doorColors?.[o.key]),
        };
      });
    if (!v.w)
      return change((item) => {
        const obj = edit(item),
          next = nextHue(obj.paintColor);
        if (next == null) delete obj.paintColor;
        else obj.paintColor = next;
      });
    if (selectedWall?.id === v.id) {
      const cells = selectedWallCells(),
        { f, run } = selectedWall;
      if (cells.length) {
        const names = Object.keys(textures),
          current =
            wallFinish(v, f, run, cells[0]) ??
            (v.type === "bastion" ? "Stone" : "Plaster");
        const next = names[(names.indexOf(current) + 1) % names.length];
        return change((b) => {
          for (const along of cells) setFinish(b, f, run, along, next);
          msg(next + " · " + cells.length + " wall tiles");
        });
      }
    }
  }
  const targets = groupIds.size ? [...groupIds].map(get) : [get(sel)];
  const buildings = targets.filter((v) => v?.w && v.type !== "forttower");
  if (!buildings.length) return msg("Select a building with solid walls first");
  applyWallFinish(buildings);
}
function applyWallFinish(buildings, requested) {
  const before = state(),
    names = Object.keys(textures);
  const first = buildings[0],
    current =
      first.wallTexture ?? (first.type === "bastion" ? "Stone" : "Plaster");
  const next = requested ?? names[(names.indexOf(current) + 1) % names.length];
  for (const b of buildings) {
    b.wallTexture = next;
    delete b.wallFinishes;
  }
  save(before);
  msg(next + " walls · Y to cycle");
}
function rotateTarget() {
  if (currentDetail()?.corner) return cycleTexture();
  if (groupIds.size) return;
  if (sectionEdit || doorMode) return;
  if (groups.Water.includes(pending)) {
    if (!aquatic(pending)) return;
    turn = (turn + 1) % 4;
    lastTurn.set(pending, turn);
    if (drag?.kind === "paint") {
      drag.r = turn;
      drag.manual = true;
      if (drag.last) dab(drag, drag.last);
    }
    waterHint();
    return;
  }
  if (drag?.temp) {
    const a = drag.temp;
    if (a.w) {
      turnEntries(a);
      Object.assign(a, rotated(a));
    } else a.r = (a.r + 1) % 4;
    turn = a.r;
    remember(a);
    render();
    return;
  }
  if (pending) return rotate();
  if (drag && drag.kind !== "move") return;
  const hovered = get(hoveredId);
  if (
    !drag &&
    !get(sel) &&
    hovered &&
    !hovered.door &&
    (!hovered.w || !get(sel))
  )
    sel = hovered.id;
  if (get(sel)?.door) return msg("Drag the door to a wall");
  if (!get(sel)) return;
  rotate();
  if (drag?.old && get(sel)) {
    const current = get(sel);
    drag.old = { ...current, x: drag.old.x, z: drag.old.z };
  }
}
function turnProp45(v) {
  if (!v || v.w || v.door || v.window || v.flight) return;
  if (v.type === "bridge" || v.type === "fortgate")
    return msg("This piece needs a straight grid edge");
  const obj = edit(v);
  if (isStake(obj.type)) {
    const next = {
      ...obj,
      r: (obj.r + (obj.diag ? 1 : 0)) % 4,
      diag: !obj.diag,
    };
    if (next.diag) {
      next.x = Math.floor(obj.x) + 0.5;
      next.z = Math.floor(obj.z) + 0.5;
    } else if (next.r % 2) next.x = Math.floor(obj.x);
    else next.z = Math.floor(obj.z);
    if (
      m.p.some(
        (q) =>
          q.id !== obj.id &&
          (gateCovers(q, next) ||
            (isStake(q.type) && q.x === next.x && q.z === next.z)),
      ) ||
      m.b.some((b) => isFort(b.type) && contains(b, 0, next.x, next.z))
    )
      return msg("Leave space to turn the panel");
    Object.assign(obj, next);
    return;
  }
  if (obj.diagonal) {
    obj.r = ((obj.r || 0) + 1) % 4;
    delete obj.diagonal;
  } else obj.diagonal = true;
  if (obj.host) obj.spin = ((obj.spin || 0) + 0.5) % 4;
  remember(obj);
}
function rotate(half = false) {
  if (isStake(pending)) {
    if (diagonalPanel) turn = (turn + 1) % 4;
    diagonalPanel = !diagonalPanel;
    lastTurn.set(pending, turn);
    if (mousePoint) outlineCell({ ...mousePoint, target: canvas });
    msg("Palisade " + (turn * 90 + (diagonalPanel ? 45 : 0)) + "°");
    return;
  }
  if (pending) {
    turn = (turn + 1) % 4;
    if (!specs[pending]) lastTurn.set(pending, turn);
    if (drag?.props) drag.anchor = drag.last = null;
    if (mousePoint) outlineCell({ ...mousePoint, target: canvas });
    msg("Rotation " + turn * 90 + "°");
    return;
  }
  change((v) => {
    if (v.window)
      return editWindow(get(v.parent), v.f, v.run, v.slot, {
        style: { window: "casement", casement: "curtains", curtains: "window" }[
          v.style
        ],
      });
    if (v.flight && !v.stair) return turnLadder(get(v.parent), v.f);
    if (v.flight) return moveLink(v, v.x, v.z, (v.r + 1) % 4, true);
    if (v.w) {
      selectedCover = null;
      const residual = half && !v.diagonal;
      const next = residual ? { ...v, diagonal: true } : rotated(v);
      if (half && !residual) delete next.diagonal;
      if (!fits(next, m.b)) return msg("Leave space to rotate");
      if (residual) {
        v.diagonal = true;
        return;
      }
      for (let p of m.p.filter((p) => p.parent === sel)) {
        [p.x, p.z] = [next.x - (p.z - v.z), next.z + p.x - v.x];
        p.r = (p.r + 1) % 4;
      }
      turnEntries(v);
      Object.assign(v, rotated(v));
      if (half) delete v.diagonal;
      return;
    }
    if (half && !isStake(v.type)) return turnProp45(v);
    const obj = edit(v);
    const keepSeam =
      drag?.kind === "move" &&
      altHeld &&
      !groups.Defense.includes(obj.type) &&
      !["wall", "path", "support", "fence"].includes(obj.type);
    if (obj.type === "bridge") {
      const next = { ...obj, r: (obj.r + 1) % 4 };
      if (keepSeam) {
        if (!canFloat(next))
          return msg("Leave enough clear water to turn the bridge");
        Object.assign(obj, next);
        remember(obj);
        return;
      }
      for (const bias of next.r % 2 ? [1, -1] : [-1, 1]) {
        for (const axis of ["x", "z"])
          next[axis] = bias * snapProp(next, axis, bias * obj[axis]);
        if (canFloat(next)) {
          Object.assign(obj, next);
          remember(obj);
          return;
        }
      }
      return msg("Leave enough clear water to turn the bridge");
    }
    if (isStake(obj.type)) return turnProp45(obj);
    obj.r = (v.r + 1) % 4;
    remember(obj);
    if (obj.host) {
      obj.spin = (obj.spin + 1) % 4;
      return;
    }
    if (obj.diagonal) return;
    if (obj.type === "wall") {
      const delta = obj.r % 2 ? 0.5 : -0.5;
      wallAt(obj, obj.x + delta, obj.z + delta);
      return;
    }
    if (!obj.parent && !keepSeam) {
      const bias = obj.r % 2 ? 1 : -1;
      for (const key of ["x", "z"])
        obj[key] = bias * snapProp(obj, key, bias * obj[key]);
      if (!drag && obj.type === "fortgate")
        m.p = m.p.filter((p) => !gateCovers(obj, p));
    }
    if (obj.parent && !onTerrace(get(obj.parent), obj.f, obj.x, obj.z))
      settle(
        obj,
        rectAt(get(obj.parent), obj.f, obj.x, obj.z),
        obj.x,
        obj.z,
        false,
      );
  });
}
function settle(p, b, x, z, gridSnap) {
  if (p.type === "wall" || p.host) return;
  let size = furniture(p) ? propSize(p) : sizes[p.type] || [0.82, 0.82];
  for (const [axis, dim, val, index] of [
    ["x", "w", x, 0],
    ["z", "d", z, 1],
  ]) {
    const limit = b[dim] / 2 - 0.24 - size[(p.r + index) % 2] / 2;
    const offset = val - b[axis];
    p[axis] =
      Math.abs(offset) >= limit - 0.24
        ? b[axis] + Math.sign(offset) * limit
        : clamp(
            gridSnap ? snapProp(p, axis, val) : val,
            b[axis] - limit,
            b[axis] + limit,
          );
  }
}
function fit(b, old) {
  for (let p of m.p.filter((p) => p.parent === b.id)) {
    let pre = floorAt(old, p.f),
      next = floorAt(b, p.f);
    p.x += next.x - pre.x;
    p.z += next.z - pre.z;
  }
}
function onTerrace(b, f, x, z) {
  return coverTiles(b, f).some(
    (t) =>
      inside(t, x, z) && (isDeck(b, f, t) || coverStyle(b, f, t) === "flat"),
  );
}
// Resolve each exposed deck in screen space. The highest visible floor is
// not necessarily the floor beneath the cursor on a stepped building.
function placeOnTerrace(v, e, seam = false) {
  if (v.w || v.type === "path" || v.type === "support" || v.type === "wall")
    return false;
  for (let f = highest - 1; f > 0; f--) {
    if (opacity(f) < 0.5) continue;
    for (const b of m.b) {
      if (f >= b.floors) continue;
      const point = plane(e, baseY(b) + f * H + 0.24);
      const local = toLocal(b, point);
      const { x, z } = seam ? nearestSeam(local.x, local.z) : local;
      const patches = coverTiles(b, f);
      if (!patches.some((t) => inside(t, x, z) && isDeck(b, f, t))) {
        const flat = patches.filter(
          (t) => !isDeck(b, f, t) && coverStyle(b, f, t) === "flat",
        );
        if (!flat.length) continue;
        const q = roofPlacement(
          { ...b, terraces: { [f]: false }, roofStyles: { [f]: "flat" } },
          f,
          flat,
          x,
          z,
          v.type,
          v.r,
          v.locked,
        );
        if (q) {
          Object.assign(v, q, { parent: b.id, f });
          return true;
        }
        if (v.locked && flat.some((t) => inside(t, x, z))) {
          v.invalidDeck = true;
          return true;
        }
        continue;
      }
      const t = patches.find((t) => inside(t, x, z));
      if (!t) continue;
      v.parent = b.id;
      v.f = f;
      v.x = clamp(
        seam ? x : snapProp(v, "x", x),
        t.x - t.w / 2 + 0.4,
        t.x + t.w / 2 - 0.4,
      );
      v.z = clamp(
        seam ? z : snapProp(v, "z", z),
        t.z - t.d / 2 + 0.4,
        t.z + t.d / 2 - 0.4,
      );
      return true;
    }
  }
  return false;
}
function locate(v, x, z, seam = false) {
  if (isStake(v.type) && v.diag) {
    v.x = Math.floor(x) + 0.5;
    v.z = Math.floor(z) + 0.5;
    return;
  }
  if (v.type === "wall") return wallAt(v, x, z);
  if (v.w) {
    Object.assign(v, snapBuilding(v, x, z));
    return;
  }
  if (seam && !m.b.some((b) => b.diagonal && roof(b) < 0.5))
    ({ x, z } = nearestSeam(x, z));
  v.x = seam ? x : snapProp(v, "x", x);
  v.z = seam ? z : snapProp(v, "z", z);
  if (isStake(v.type)) {
    delete v.invalidDeck;
    if (!snapPanel(m.b, v)) v.invalidDeck = true;
  }
  if (
    groups.Defense.includes(v.type) ||
    v.type === "path" ||
    v.type === "support"
  ) {
    delete v.parent;
    v.f = 0;
    return;
  }
  let b = m.b.find((b) => {
    if (roof(b) >= 0.5) return false;
    const p = toLocal(b, { x, z });
    return contains(b, top(b), p.x, p.z) || onTerrace(b, top(b), p.x, p.z);
  });
  if (b?.diagonal) {
    ({ x, z } = toLocal(b, { x, z }));
    if (seam) ({ x, z } = nearestSeam(x, z));
    v.x = seam ? x : snapProp(v, "x", x);
    v.z = seam ? z : snapProp(v, "z", z);
  }
  if (!b?.diagonal && seam) Object.assign(v, nearestSeam(x, z));
  v.parent = b?.id;
  v.f = b ? top(b) : 0;
  if (b) {
    if (onTerrace(b, v.f, x, z)) {
      const t = coverTiles(b, v.f).find((t) => inside(t, x, z));
      v.x = clamp(v.x, t.x - t.w / 2 + 0.4, t.x + t.w / 2 - 0.4);
      v.z = clamp(v.z, t.z - t.d / 2 + 0.4, t.z + t.d / 2 - 0.4);
    } else settle(v, rectAt(b, v.f, x, z), x, z, !seam);
  }
}

function remember(v) {
  if (!v.w && !v.window && !v.flight && !v.door) {
    lastTurn.set(v.type, v.r);
    if (v.type === "fence") v.locked = true;
  }
}
let turn = 0,
  diagonalPanel = false;
const aquatic = (t) => t === "bridge" || t === "lily";
function waterHint() {
  if (groups.Items.includes(pending)) {
    $("footer").textContent = "Place on ground · E to pick up";
    return;
  }
  if (isActor(pending)) {
    $("footer").textContent = "Click clear ground · Esc to stop";
    return;
  }
  const tip = isStake(pending)
    ? "Drag in 8 directions · R turns 45°"
    : pending === "bridge"
      ? "R to turn · " + (turn % 2 ? "East–west" : "North–south")
      : pending === "lily"
        ? "Click water to plant · Esc to stop"
        : pending === "erase"
          ? "Drag to erase · Esc to stop"
          : "Drag to paint · Esc to stop";
  $("footer").innerHTML =
    groups.Water.includes(pending) || propTypes.includes(pending)
      ? tip
      : icon(GripVertical) + " Drag onto the map to place";
}
const glow = makeGlow(canvas, project);
function glowAt(pt) {
  if (!pt || !Number.isFinite(pt.x)) return glow.clear();
  const host = !!pt.host;
  const [w, d] = host
    ? [0.39, 0.39]
    : pt.w
      ? [pt.w, pt.d]
      : pt.type === "wall"
        ? pt.r % 2
          ? [0.24, 1]
          : [1, 0.24]
        : pt.type === "bridge"
          ? worldSize(pt)
          : footprintSize(pt.type, pt.r);
  const y =
    (pt.parent
      ? baseY(get(pt.parent)) + (pt.f || 0) * H + 0.27
      : groundY(pt) + 0.05) + (pt.lift || 0);
  const bad =
    pt.invalidDeck ||
    pt.crowded ||
    pending === "erase" ||
    (pt.w && !fits(pt, m.b)) ||
    (aquatic(pending) && !hasWater(m, pt));
  const center = toWorld(get(pt.parent), pt);
  glow.show({ x: center.x, z: center.z, y, w, d, host, bad });
}
function outlineCell(e) {
  if (
    !pending ||
    e.target !== canvas ||
    !scale ||
    mode ||
    space ||
    drag?.kind === "new"
  )
    return glow.clear();
  if (isActor(pending) || groups.Items.includes(pending)) {
    const { x, z } = waterCell(terrainPoint(e));
    return glow.show({
      x,
      z,
      y: elevation(m, x, z) + 0.05,
      w: 1,
      d: 1,
      bad: groups.Items.includes(pending)
        ? !clearDrop(x, z)
        : !!plan || !canSpawn(m, x, z, pending),
    });
  }
  if (groups.Water.includes(pending))
    return glowAt({ ...waterCell(plane(e, 0)), type: pending });
  const pt = create(pending, 0, 0, turn);
  place(e, pt);
  glowAt(pt);
}
window.addEventListener("pointermove", outlineCell, true);
window.addEventListener("pointerup", () => glow.clear(), true);
window.addEventListener("blur", () => glow.clear());
canvas.addEventListener("pointerleave", () => glow.clear());
function dab(a, point) {
  const tile = waterCell(point);
  if (pending === "bridge") {
    a.anchor ??= tile;
    const dx = tile.x - a.anchor.x,
      dz = tile.z - a.anchor.z;
    if (!a.manual && (dx || dz)) a.r = Math.abs(dx) > Math.abs(dz) ? 1 : 0;
    const end =
      a.r % 2 ? { x: tile.x, z: a.anchor.z } : { x: a.anchor.x, z: tile.z };
    m = JSON.parse(a.before);
    a.changed = paintStroke(
      m,
      pending,
      dx || dz ? a.anchor : null,
      end,
      a.r,
      uid,
    );
    render();
  } else if (paintStroke(m, pending, a.last, tile, a.r, uid)) {
    a.changed = true;
    render();
  }
  a.last = tile;
}
// Keep a stroke on the surface where it began. Interpolate in world space,
// so fast drags and diagonals do not leave holes in paths.
function wallAt(v, x, z) {
  const vertical = v.r % 2;
  v.x = vertical ? Math.round(x) : Math.floor(x) + 0.5;
  v.z = vertical ? Math.floor(z) + 0.5 : Math.round(z);
  const owner = m.b.find(
    (b) => roof(b) < 0.5 && contains(b, top(b), v.x, v.z, 0.11),
  );
  v.parent = owner?.id;
  v.f = owner ? top(owner) : 0;
}
function wallPointOnMap(e) {
  const hit = pick(e),
    b = hit?.w ? hit : get(hit?.parent);
  const point =
    b && roof(b) < 0.5
      ? plane(e, baseY(b) + top(b) * H + 0.24)
      : terrainPoint(e);
  return { x: point.x, z: point.z };
}
function paintWall(a, e) {
  const palisade = isStake(pending);
  const tidy = (q) => (Math.abs(q - Math.round(q)) < 0.055 ? Math.round(q) : q);
  if (!a.anchor) {
    const q = palisade ? terrainPoint(e) : wallPointOnMap(e);
    a.anchor = { x: tidy(q.x), z: tidy(q.z) };
    const initial = create(pending, 0, 0, turn);
    if (!palisade) wallAt(initial, q.x, q.z);
    a.parent = initial.parent;
    a.y = a.parent ? baseY(get(a.parent)) + initial.f * H + 0.24 : 0;
  }
  const p = a.parent ? plane(e, a.y) : terrainPoint(e);
  const end = { x: tidy(p.x), z: tidy(p.z) };
  const row = palisade
    ? panelRun(
        m.b,
        (a.basePanels ??= JSON.parse(a.before).p),
        a.anchor,
        end,
        turn,
        diagonalPanel,
      )
    : wallStroke(a.anchor, end, turn);
  const signature = JSON.stringify(row);
  if (a.signature === signature) return;
  a.signature = signature;
  m = JSON.parse(a.before);
  a.lastId = null;
  for (const point of row) {
    const item = create(pending, point.x, point.z, point.r);
    if (palisade) {
      if (point.diag) item.diag = true;
      if (m.p.some((g) => gateCovers(g, item))) continue;
      const existing = m.p.find(
        (v) =>
          isStake(v.type) &&
          v.x === item.x &&
          v.z === item.z &&
          v.r % 2 === item.r % 2,
      );
      if (existing) {
        if (existing.type !== pending) {
          existing.type = pending;
          a.lastId = existing.id;
        }
      } else {
        item.f = 0;
        m.p.push(item);
        a.lastId = item.id;
      }
      continue;
    }
    wallAt(item, point.x, point.z);
    if (
      m.p.some(
        (v) =>
          v.type === "wall" &&
          v.parent === item.parent &&
          (v.f || 0) === item.f &&
          v.x === item.x &&
          v.z === item.z &&
          v.r % 2 === item.r % 2,
      )
    )
      continue;
    m.p.push(item);
    a.lastId = item.id;
  }
  a.changed = !!a.lastId;
  render();
}
function paintProps(a, e) {
  if (pending === "wall" || isStake(pending)) return paintWall(a, e);
  if (a.stacked) return;

  const sample = create(pending, 0, 0, turn);
  if (!a.anchor) {
    place(e, sample);
    if (sample.host) {
      a.stacked = true;
      if (sample.crowded) return msg("Leave space on the surface");
      keepHost(sample);
      m.p.push(sample);
      a.changed = true;
      a.lastId = sample.id;
      render();
      return;
    }
    if (sample.invalidDeck || hiddenByTerrace(sample)) return;
    a.parent = sample.parent;
    a.floor = sample.f || 0;
    a.y = a.parent ? baseY(get(a.parent)) + a.floor * H + 0.24 : 0;
    a.anchor = a.parent
      ? toLocal(get(a.parent), plane(e, a.y))
      : terrainPoint(e);
    a.seen = new Set();
  }
  const point = a.parent
    ? toLocal(get(a.parent), plane(e, a.y))
    : terrainPoint(e);
  let changed = false;
  for (const pos of strokePoints(
    pending,
    turn,
    a.anchor,
    a.last,
    point,
    a.seen,
  )) {
    const item = create(pending, pos.x, pos.z, turn);
    if (!a.last) Object.assign(item, sample);
    else if (a.parent) {
      const owner = get(a.parent);
      const pt = project(pos.x, a.floor * H + 0.24, pos.z, owner);
      if (!placeOnTerrace(item, { clientX: pt.x, clientY: pt.y })) {
        if (!contains(owner, a.floor, pos.x, pos.z)) continue;
        item.parent = a.parent;
        item.f = a.floor;
        settle(item, rectAt(owner, a.floor, pos.x, pos.z), pos.x, pos.z, true);
      }
    } else item.f = 0;
    if (
      item.parent !== a.parent ||
      (item.f || 0) !== a.floor ||
      item.invalidDeck ||
      hiddenByTerrace(item)
    )
      continue;
    const [w, d] = footprintSize(item.type, item.r);
    if (
      m.p.some(
        (p) =>
          p.type === item.type &&
          p.parent === item.parent &&
          (p.f || 0) === a.floor &&
          (p.type !== "fence" || p.r % 2 === item.r % 2) &&
          Math.abs(p.x - item.x) < w - 0.01 &&
          Math.abs(p.z - item.z) < d - 0.01,
      )
    )
      continue;
    if (item.type === "fortgate") m.p = m.p.filter((p) => !gateCovers(item, p));
    m.p.push(item);
    a.lastId = item.id;
    changed = a.changed = true;
  }
  a.last = point;
  if (changed) render();
}
function startPaint(e, library) {
  sel = null;
  drag = {
    kind: "paint",
    library,
    before: state(),
    r: turn,
    manual: lastTurn.has(pending),
  };
  if (propTypes.includes(pending)) {
    drag.props = true;
    paintProps(drag, e);
    return;
  }
  if (!library) dab(drag, plane(e, 0));
  else render();
}
function canFloat(v) {
  return freeWater(m, v);
}
function choose(t) {
  if (t && selectedNpc()) {
    sel = null;
    ui();
    updateMarker();
  }
  if (t) {
    brush.close();
    terrain.close();
  }
  if (t && (groupIds.size || selectedWall)) {
    selectedWall = null;
    groupIds.clear();
    render();
  }
  pinned = null;
  clearPreview();
  if (doorMode) toggleDoor(false);
  pending = t;
  glow.clear();
  turn = lastTurn.get(t) ?? 0;
  diagonalPanel = false;
  waterHint();
  setMode(0, true);
  for (let a of el("tiles").children)
    a.classList.toggle("chosen", a.dataset.t === t);
  canvas.style.cursor = t ? "crosshair" : "default";
}
function restOnSurface(e, v) {
  if (!smallItem(v)) return false;
  cursor(e);
  // Hit-test in world space but keep the saved lift relative to the host.
  const surfaces =
    m.heights || m.b.some((b) => b.diagonal)
      ? items.map((item) => {
          const owner = item.parent && get(item.parent);
          const y = owner ? baseY(owner) : groundY(item);
          if (owner?.diagonal) {
            const world = toWorld(owner, item);
            world.r = propTurn(item) + 0.5;
            world.diagonal = false;
            world.lift = (item.lift || 0) + y;
            return world;
          }
          return y ? { ...item, lift: (item.lift || 0) + y } : item;
        })
      : items;
  const attached = attach(v, ray.ray, surfaces, (p) => {
    if (!p.parent) return true;
    const b = get(p.parent);
    if (!b || opacity(p.f) <= 0.5) return false;
    const local = toLocal(b, p);
    return (
      (top(b) === p.f && roof(b) < 0.5) || onTerrace(b, p.f, local.x, local.z)
    );
  });
  if (attached) {
    const owner = v.parent && get(v.parent);
    const host = get(v.host);
    v.lift = (host.lift || 0) + v.rise;
    if (owner?.diagonal) {
      ({ x: v.x, z: v.z } = toLocal(owner, v));
      v.spin = (propTurn(v) - propTurn(host) + 4) % 4;
    }
  }
  return attached;
}
function keepHost(v) {
  const p = v.host && get(v.host);
  if (p?.auto) edit(p);
}
function placeStackOnRoof(v, e) {
  const b = pickRoof(e, true, v.id);
  if (b) {
    const f = (b.patch?.f ?? b.floors) - 1;
    const { x, z } = b.point;
    if (f >= 0 && contains(b, f, x, z)) {
      v.parent = b.id;
      v.f = f;
      settle(v, rectAt(b, f, x, z), x, z, true);
      return true;
    }
  }
}
function place(e, v) {
  if (isStake(v.type)) {
    const point = terrainPoint(e);
    const piece = joinPanel(
      m.b,
      m.p,
      point,
      v.r,
      !!v.diag || (pending === v.type && diagonalPanel),
    );
    if (piece) {
      delete v.invalidDeck;
      Object.assign(v, piece, { diag: !!piece.diag });
    } else {
      v.x = point.x;
      v.z = point.z;
      v.invalidDeck = true;
    }
    return;
  }
  if (groups.Defense.includes(v.type)) {
    const point = v.w ? plane(e, 0) : terrainPoint(e);
    return locate(v, point.x, point.z);
  }
  if (restOnSurface(e, v)) return;
  if (v.type === "wall") {
    const p = wallPointOnMap(e);
    wallAt(v, p.x, p.z);
    return;
  }
  delete v.invalidDeck;
  if (aquatic(v.type) || v.type === "support") {
    Object.assign(
      v,
      waterSpot(v, v.type === "support" ? terrainPoint(e) : plane(e, 0)),
    );
    return;
  }
  if (v.type === "chimney" && placeStackOnRoof(v, e)) return;
  if (placeOnTerrace(v, e)) return;
  let under = pick(e),
    parent = under?.w ? under : get(under?.parent),
    point = v.w
      ? plane(e, 0)
      : parent && roof(parent) < 0.5
        ? plane(e, baseY(parent) + top(parent) * H + 0.24)
        : terrainPoint(e);
  locate(v, point.x, point.z);
}
function hiddenByTerrace(v, buildings = m.b) {
  return (
    !v.w &&
    !v.parent &&
    v.type !== "path" &&
    buildings.some(
      (b) =>
        (b.terraces || b.sectionCovers) &&
        inside(floorAt(b, 0), v.x, v.z) &&
        Object.keys({ ...b.terraces, ...b.sectionCovers }).some(
          (f) => +f < b.floors && onTerrace(b, +f, v.x, v.z),
        ),
    )
  );
}
let copied = null,
  mousePoint = null;
function trackMap(e) {
  if (e.target === canvas || e.target.closest?.("#dots"))
    mousePoint = { clientX: e.clientX, clientY: e.clientY };
}
window.addEventListener("pointermove", trackMap, true);
window.addEventListener("pointerdown", trackMap, true);
function copySelected() {
  const d = currentDetail();
  if (d?.interior) {
    const area = snapshotGroup(m, contents(d));
    if (!area) return msg("No objects in these tiles");
    copied = area;
    msg(area.snaps.length + " objects copied");
    return;
  }
  if (groupIds.size) {
    copied = snapshotGroup(m, [...groupIds].map(get).filter(Boolean));
    if (copied)
      msg(
        copied.snaps.length + " selected · Point at the destination and paste",
      );
    return;
  }
  const v = get(sel);
  if (!v) return;
  if (v.door || v.window)
    return msg("Doors and windows copy with their building");
  if (v.flight) {
    msg("Stairs and ladders copy with their building");
    return;
  }
  copied = snapshot(m, v);
  msg(name(v.type) + " copied · Move the pointer and paste");
}
function groupPoint(group, target) {
  let point = plane(target, 0);
  if (!group.snaps.some((s) => s.v.w)) {
    const hit = pick(target);
    const b = hit?.w ? hit : get(hit?.parent);
    if (b?.w) {
      const f = pickedCover?.id === b.id ? pickedCover.f : top(b);
      const q = toLocal(b, plane(target, baseY(b) + f * H + 0.24));
      if (
        f < b.floors &&
        ((roof(b) < 0.5 && f === top(b) && contains(b, f, q.x, q.z)) ||
          onTerrace(b, f, q.x, q.z))
      )
        point = { x: q.x, z: q.z, parent: b.id, f };
    }
  }

  return point;
}
function startGroupClone(e, hit) {
  if (!groupIds.size || e.altKey || (e.shiftKey && (e.ctrlKey || e.metaKey)))
    return false;
  const outlines = el("dots").querySelector(".group-selection");
  if (
    !groupIds.has(hit?.id) &&
    !groupIds.has(hit?.parent) &&
    !groupIds.has(hit?.host) &&
    ![...(outlines?.children || [])].some((p) =>
      p.isPointInFill(new DOMPoint(e.clientX, e.clientY)),
    )
  )
    return false;
  const group = snapshotGroup(m, [...groupIds].map(get).filter(Boolean));
  if (!group) return false;
  const start = groupPoint(group, e);
  drag = {
    kind: "cloneGroup",
    moving: !e.shiftKey,
    x: e.clientX,
    z: e.clientY,
    start,
    group,
    before: state(),
  };
  canvas.setPointerCapture(e.pointerId);
  canvas.style.cursor = e.shiftKey ? "copy" : "grabbing";
  e.preventDefault();
  return true;
}
function previewGroupClone(a, e) {
  const q = groupPoint(a.group, e);
  const dx = Math.round(q.x - a.start.x),
    dz = Math.round(q.z - a.start.z);
  const key = JSON.stringify([dx, dz, q.parent, q.f]);
  if (a.key === key) return;
  a.key = key;
  const point = {
    x: a.group.x + dx,
    z: a.group.z + dz,
    parent: q.parent,
    f: q.f,
  };
  // Stage additions separately so Escape, invalid drops and pointer cancellation never edit the map.
  const draft = {
    ...m,
    b: m.b.slice(),
    p: m.p.slice(),
    mods: { ...m.mods },
    offsets: { ...m.offsets },
  };
  if (m.hiddenDoors) draft.hiddenDoors = { ...m.hiddenDoors };
  a.ids = pasteGroup(
    draft,
    a.group,
    point,
    uid,
    (v, fixed) =>
      !hiddenByTerrace(v, fixed.b) && (!aquatic(v.type) || freeWater(fixed, v)),
    true,
    a.moving,
  );
  if (a.ids && draft.b.length > m.b.length) {
    const covered = groundCover(draft.b.slice(m.b.length));
    if (a.group.snaps.some((s) => covered(s.v))) a.ids = null;
  }
  a.draft = a.ids ? draft : null;
  const dots = el("dots"),
    source = dots.querySelector(".group-selection");
  if (!source) return;
  a.ghost?.remove();
  const ghost = (a.ghost = source.cloneNode(true));
  ghost.classList.replace("group-selection", "group-copy");
  const from = project(
      a.start.x,
      (a.start.f || 0) * H,
      a.start.z,
      get(a.start.parent),
    ),
    to = project(a.start.x + dx, (q.f || 0) * H, a.start.z + dz, get(q.parent));
  ghost.style.transform =
    "translate(" + (to.x - from.x) + "px," + (to.y - from.y) + "px)";
  ghost.setAttribute("fill", a.ids ? "#5fffc654" : "#ff60594a");
  ghost.setAttribute("stroke", a.ids ? "#aaffda" : "#ff534c");
  dots.append(ghost);
}
function finishGroupClone(a, e) {
  if (!a.moved && Math.hypot(e.clientX - a.x, e.clientY - a.z) < 4)
    return cancel();
  previewGroupClone(a, e);
  drag = null;
  canvas.style.cursor = "default";
  const target = document.elementFromPoint(e.clientX, e.clientY);
  if (!a.ids || (target !== canvas && !target?.closest("#dots"))) {
    handles();
    msg("Drop the group on a clear area");
    return;
  }
  m = a.draft;
  groupIds = new Set(a.ids);
  save(a.before);
}
function pasteSelected() {
  if (!copied || drag) return;
  const target = mousePoint || {
    clientX: innerWidth / 2 + shift,
    clientY: innerHeight / 2,
  };
  if (copied.snaps) {
    const point = groupPoint(copied, target);
    const before = state();
    const aimed =
      !point.parent &&
      aimRun(
        copied,
        m.p,
        point,
        (p) =>
          !m.b.some((b) => contains(b, 0, p.x, p.z, 0.01)) &&
          !m.p.some((q) => gateCovers(q, p)),
      );
    const ids = pasteGroup(
      m,
      aimed || copied,
      aimed || point,
      uid,
      (v) => !hiddenByTerrace(v) && (!aquatic(v.type) || canFloat(v)),
    );
    if (!ids) return msg("No room for the whole group here");
    choose(null);
    sel = selectedCover = null;
    groupIds = new Set(ids);
    roofTool.clear();
    save(before);
    return;
  }
  const v = instantiate(copied, uid);
  place(target, v);
  // Find the nearest vacant plot when the pointer is still on the original.
  if (v.w && !fits(v, m.b)) {
    const x = v.x,
      z = v.z;
    let best = Infinity,
      found = null;
    for (let ring = 1; ring <= 32 && ring <= best; ring++) {
      for (let k = -ring; k <= ring; k++)
        for (const [u, d] of [
          [ring, k],
          [-ring, k],
          [k, ring],
          [k, -ring],
        ]) {
          const distance = Math.hypot(u, d);
          if (distance >= best) continue;
          const t = { ...v, x: x + u, z: z + d };
          if (fits(t, m.b)) {
            found = t;
            best = distance;
          }
        }
    }
    if (found) Object.assign(v, found);
  }
  if (!v.w && !v.host && !isStake(v.type)) {
    const same = (x, z) =>
      items.some(
        (p) =>
          p.parent === v.parent &&
          (p.f || 0) === (v.f || 0) &&
          Math.hypot(x - p.x, z - p.z) < 0.45,
      );
    const parent = get(v.parent);
    if (same(v.x, v.z))
      for (const [dx, dz] of [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
        [2, 0],
        [-2, 0],
        [0, 2],
        [0, -2],
      ]) {
        const x = v.x + dx,
          z = v.z + dz;
        if (same(x, z)) continue;
        if (
          parent &&
          !contains(parent, v.f, x, z, 0.5) &&
          !onTerrace(parent, v.f, x, z)
        )
          continue;
        v.x = x;
        v.z = z;
        break;
      }
  }
  drop(v, state(), copied);
}
function drop(v, before, source = null) {
  if (v.crowded) {
    msg("Leave space on the surface");
    render();
    return;
  }
  keepHost(v);
  if (aquatic(v.type) && !canFloat(v)) {
    msg("Choose an empty water tile");
    render();
    return;
  }
  if (v.invalidDeck) {
    msg(
      isStake(v.type)
        ? "Keep panels outside towers"
        : "Leave room for the rotated fence",
    );
    render();
    return;
  }
  if (hiddenByTerrace(v)) {
    msg("Drop onto the visible deck or clear ground");
    render();
    return;
  }
  if (v.w && !fits(v, m.b)) {
    msg("Buildings need clear ground");
    render();
    return;
  }
  if (source && v.entries)
    v.entries = v.entries.map((e) => ({ ...e, id: uid() }));
  if (v.type === "fortgate") m.p = m.p.filter((p) => !gateCovers(v, p));
  if (isStake(v.type)) {
    if (m.p.some((g) => gateCovers(g, v))) {
      msg("Keep the gate clear");
      render();
      return;
    }
    m.p = m.p.filter(
      (p) =>
        !isStake(p.type) || p.x !== v.x || p.z !== v.z || p.r % 2 !== v.r % 2,
    );
  }
  if (source) commitCopy(m, source, v, uid);
  else if (v.w) m.b.push(v);
  else m.p.push(v);
  sel = v.id;
  choose(null);
  save(before);
}
canvas.onauxclick = (e) => e.preventDefault();
canvas.oncontextmenu = (e) => e.preventDefault();
canvas.ondblclick = (e) => {
  if (brush.active() || pilot || terrain.active() || doorMode) return;
  const npc = npcAt(e);
  if (npc && npc === sel) return enterNpc(npc);
  if (
    mode ||
    space ||
    pending ||
    doorMode ||
    e.altKey ||
    e.ctrlKey ||
    e.shiftKey ||
    e.metaKey
  )
    return;
  const hit = pick(e);
  if (!hit) return;
  const b = hit.w ? hit : get(hit.parent ?? hit.a);
  if (!b?.w) return;
  groupIds.clear();
  clearTimeout(hoverTimer);
  clearHighlight();
  pinned = selectedCover = null;
  sel = b.id;
  activate(b, hit.w ? pickedFloor : (hit.f ?? top(b)));
  render();
};
let pilot = null;
const selectedNpc = () => m.npcs?.find((n) => n.id === sel);
const marker = el("npcMarker");
function npcAt(e) {
  if (plan || !m.npcs?.length) return;
  let best,
    score = Infinity;
  for (const a of wildlife.positions()) {
    if (!m.npcs.some((n) => n.id === a.id)) continue;
    const pt = project(a.x, a.y, a.z);
    const dx = (e.clientX - pt.x) / Math.max(9, scale * 0.48);
    const dy =
      (e.clientY - pt.y) /
      Math.max(11, scale * (0.91 * Math.cos(pitch) + 0.36 * Math.sin(pitch)));
    const d = dx * dx + dy * dy;
    if (d < 1.22 && d < score) {
      score = d;
      best = a.id;
    }
  }
  return best;
}
function updateMarker() {
  const id = pilot?.id || selectedNpc()?.id;
  const a = id && !plan && wildlife?.positions().find((q) => q.id === id);
  marker.hidden = !a;
  marker.style.visibility = pilot?.wet ? "hidden" : "";
  if (!a) return;
  const p = project(a.x, pilot?.base ?? a.y - 0.81, a.z);
  marker.style.left = p.x + "px";
  marker.style.top = p.y + "px";
  marker.style.width = Math.max(22, scale * 1.24) + "px";
  marker.style.height = Math.max(10, scale * 1.24 * Math.sin(pitch)) + "px";
}
function selectNpc(id) {
  groupIds.clear();
  selectedWall = detail = selectedCover = pinned = null;
  choose(null);
  sel = id;
  render();
}
function removeNpc(id) {
  const before = state();
  m.npcs = m.npcs.filter((n) => n.id !== id);
  if (sel === id) sel = null;
  save(before, false);
}
function enterNpc(id) {
  if (pilot || drag || sectionEdit) return;
  stopWheel();
  stopPan();
  const original = { cx, cz, yaw, pitch, zoom, plan, level };
  if (plan) togglePlan();
  brush.close();
  terrain.close();
  clearHighlight();
  selectNpc(id);
  const actions = npcActions();
  const a = wildlife.control(id, actions);
  if (!a) return msg("No clear ground for this villager");
  pilot = {
    id,
    original,
    actor: a,
    actions,
    block: 0,
    guard: false,
    swing: 0,
    before: state(),
    keys: new Set(),
    last: performance.now(),
    lookY: a.base + 0.9,
    base: a.base,
    ride: null,
  };
  document.activeElement?.blur();
  document.body.classList.add("piloting");
  el("msg").hidden = true;
  el("pilotHud").dataset.inside = "";
  el("floorBadge").hidden = true;
  level = 6;
  zoom = 3.15;
  pitch = 0.71;
  cx = a.x;
  cz = a.z;

  render();
  actions.registerWindows();
  colony?.refresh();
  pilot.frame = requestAnimationFrame(playFrame);
}
function npcActions() {
  return interactions(
    m,
    openings,
    items,
    panes,
    baseY,
    duskButton.getAttribute("aria-pressed") === "true",
  );
}
function npcPrompt(p) {
  const q = p.actions.nearby(p.actor);
  if (q && ["stand", "ladder", "door"].includes(q.type)) return q;
  const label = colony?.manual();
  if (label === "Rest" && q?.type === "bed") return q;
  return label ? { label, job: true } : q;
}
function playFrame(now) {
  if (!pilot) return;
  const p = pilot,
    dt = clamp((now - p.last) / 1000, 0, 0.1);
  p.last = now;
  const axis = (pos, neg) => Number(p.keys.has(pos)) - Number(p.keys.has(neg));
  yaw += axis("ArrowRight", "ArrowLeft") * dt * 2.25;
  p.block += ((p.guard ? 1 : 0) - p.block) * (1 - Math.exp(-dt * 21));
  if (p.swing > 0) {
    p.swing += dt / 0.43;
    if (p.swing >= 1) p.swing = 0;
  }
  const sprint = p.keys.has("ShiftLeft") || p.keys.has("ShiftRight");
  if (p.chopping) {
    const tree = get(colony.ctx.chopping?.tree);
    if (tree)
      p.actor.heading = Math.atan2(tree.x - p.actor.x, tree.z - p.actor.z);
  }
  const a = wildlife.drive(
    dt,
    axis("KeyD", "KeyA"),
    axis("KeyW", "KeyS"),
    yaw,
    p.jump,
    {
      sprint,
      guard: p.guard,
      chopping: p.chopping,
      swing: p.swing,
      block: p.block,
    },
  );
  if (a.impact > 8.8) colony.landing(a.impact);
  p.jump = false;
  cx = a.x;
  cz = a.z;
  p.base = a.base;
  p.wet = a.wet;
  wake.value.set(
    a.x,
    a.z,
    a.clock,
    a.wet ? 0.18 + Math.min(0.82, a.speed * 0.38) : 0,
  );
  const inside = p.actions.inside(a.x, a.z),
    floor = p.actions.nav.floor,
    changed = p.inside !== inside || p.floor !== floor;
  p.floor = floor;
  if (changed) {
    el("pilotHud").dataset.floor = String(floor + 1);
    el("floorBadge").hidden = !inside;
    el("floorBadge").textContent = "Floor " + (floor + 1);
  }
  // Rebuild only when a different pair of walls faces the camera.
  const facing = inside ? Math.floor(plotView(get(inside)) / Q) : null;
  const turned = inside && facing !== p.facing;
  p.facing = facing;
  p.inside = inside;
  if (changed) el("pilotHud").dataset.inside = inside || "";
  const near = a.wet ? null : npcPrompt(p);
  const prompt = el("interactHint"),
    bar = el("swimHud");
  prompt.hidden = !near;
  if (near && el("useLabel").textContent !== near.label)
    el("useLabel").textContent = near.label;
  bar.hidden = !(a.swim > 0.04 || a.stamina < 0.999);
  const pct = Math.round(a.stamina * 100);
  el("swimMeter").value = pct;
  el("swimValue").textContent = pct + "%";
  bar.classList.toggle("tired", pct < 25);
  el("pilotHud").dataset.action = p.actions.nav.seat
    ? "sit"
    : p.actions.nav.route
      ? p.actions.nav.route.l.stair
        ? "stairs"
        : "ladder"
      : a.swim > 0.5
        ? "swim"
        : p.guard
          ? "block"
          : p.swing
            ? "swing"
            : sprint
              ? "sprint"
              : "walk";
  p.lookY +=
    (a.base + 0.9 + a.height * 0.2 - p.lookY) * (1 - Math.exp(-dt * 13));
  if (changed || turned) render();
  else {
    camera();
    draw();
  }
  p.frame = requestAnimationFrame(playFrame);
}
function leaveNpc() {
  if (!pilot) return;
  const { original, id, frame, before } = pilot;
  cancelAnimationFrame(frame);
  const landing = wildlife.release(),
    npc = m.npcs.find((a) => a.id === id);
  pilot = null;
  wake.value.w = 0;
  el("swimHud").hidden = el("interactHint").hidden = true;
  marker.style.visibility = "";
  document.body.classList.remove("piloting");
  ({ cx, cz, yaw, pitch, zoom, plan, level } = original);
  $("select[aria-label='Visible floor']").value = level;
  sel = plan ? null : id;
  colony?.refresh();
  if (npc) {
    Object.assign(npc, landing);
    if (npc.sim) delete npc.sim.position;
  }
  if (state() !== before) save(before, false);
  else render();
}
el("leaveNpc").onclick = leaveNpc;
window.addEventListener(
  "wheel",
  (e) => {
    if (
      e.altKey &&
      !e.shiftKey &&
      !e.ctrlKey &&
      !e.metaKey &&
      (e.target === canvas || e.target.closest?.("#quickbar")) &&
      !el("maps").open &&
      !$("dialog").open &&
      colony?.cycleSlot(e.deltaY || e.deltaX)
    ) {
      e.preventDefault();
      e.stopImmediatePropagation();
    }
  },
  { capture: true, passive: false },
);
for (const event of ["keydown", "keyup"])
  window.addEventListener(
    event,
    (e) => {
      if (colony?.sheetOpen) {
        if (
          event === "keydown" &&
          !e.altKey &&
          !e.ctrlKey &&
          !e.metaKey &&
          !e.shiftKey
        ) {
          if (
            ["Tab", "Escape", "KeyI"].includes(e.code) ||
            (pilot && e.code === "KeyK")
          ) {
            e.preventDefault();
            e.stopImmediatePropagation();
            if (!e.repeat) {
              colony.closeSheet();
              if (e.code === "KeyK") leaveNpc();
            }
            return;
          }
          if (/^Digit[1-5]$/.test(e.code)) colony.keyboard(e);
        }
        e.stopImmediatePropagation();
        return;
      }
      if (!pilot) return;
      if (e.metaKey || e.ctrlKey || /^F\d+$/.test(e.key)) {
        pilot.keys.delete(e.code);
        e.stopImmediatePropagation();
        return;
      }
      e.preventDefault();
      e.stopImmediatePropagation();
      if (event === "keyup") {
        pilot.keys.delete(e.code);
        return;
      }
      if (colony?.keyboard(e)) return;
      if (!e.repeat && (e.code === "KeyK" || e.key === "Escape"))
        return leaveNpc();
      if (
        !e.repeat &&
        e.code === "KeyE" &&
        !pilot.wet &&
        (npcPrompt(pilot)?.job
          ? colony.manual(true)
          : pilot.actions.use(pilot.actor, e.shiftKey))
      )
        render();
      if (!e.repeat && e.code === "KeyP") cyclePixels();
      if (!e.repeat && e.code === "Space") pilot.jump = true;
      pilot.keys.add(e.code);
    },
    true,
  );
for (const event of [
  "pointerdown",
  "pointermove",
  "pointerup",
  "pointercancel",
  "dblclick",
  "wheel",
])
  window.addEventListener(
    event,
    (e) => {
      if (
        !pilot ||
        colony?.sheetOpen ||
        e.target.closest?.("#pilotHud,#colonyUI,#quickbar")
      )
        return;
      e.stopImmediatePropagation();
      e.preventDefault();
      if (event === "wheel")
        zoom = clamp(zoom * Math.exp(-e.deltaY * 0.001), 1.5, 5);
      if (
        event === "pointerdown" &&
        e.button === 0 &&
        !pilot.guard &&
        !pilot.swing
      )
        pilot.swing = 0.001;
      if (event === "pointerdown" && e.button === 2) {
        canvas.setPointerCapture(e.pointerId);
        pilot.guard = true;
        pilot.swing = 0;
      }
      if (
        event === "pointercancel" ||
        (event === "pointerup" && e.button === 2)
      )
        pilot.guard = false;
      if (event === "pointerdown" && e.button === 1) {
        canvas.setPointerCapture(e.pointerId);
        pilot.ride = { x: e.clientX, y: e.clientY, yaw, pitch };
      }
      if (event === "pointermove" && pilot.ride) {
        const r = pilot.ride;
        yaw = r.yaw - (e.clientX - r.x) * 0.009;
        pitch = clamp(r.pitch + (e.clientY - r.y) * 0.007, 0.32, 1.38);
      }
      if (event === "pointerup" || event === "pointercancel") pilot.ride = null;
    },
    { capture: true, passive: false },
  );
window.addEventListener("blur", () => {
  if (pilot) {
    pilot.guard = false;
    pilot.keys.clear();
    pilot.jump = false;
    pilot.ride = null;
  }
});

function spawnCreature(e, type) {
  if (plan) return msg("Exit plan view to place creatures");
  const npc = type === "villager";
  if (npc && m.npcs?.length >= 12) return msg("This town has all 12 villagers");
  if (!npc && m.creatures?.length >= 24)
    return msg("This town has all 24 creatures");
  const { x, z } = waterCell(terrainPoint(e));
  if (!canSpawn(m, x, z, type))
    return msg("Choose clear, level ground with room to roam");
  const before = state();
  (m[npc ? "npcs" : "creatures"] ??= []).push({ id: uid(), type, x, z });
  save(before, false);
  msg(name(type) + " added");
}
function refreshCreatures() {
  const list = el("creatureList");
  if (!list) return;
  const field = list.dataset.field,
    npc = field === "npcs",
    entries = m[field] || [],
    key = JSON.stringify(entries.map(({ id, x, z, type }) => [id, x, z, type]));
  if (list.dataset.key === key) return;
  list.dataset.key = key;
  list.replaceChildren();
  const title = document.createElement("strong");
  title.textContent =
    "In this town · " + entries.length + (npc ? " / 12" : " / 24");
  list.append(title);
  if (!entries.length) {
    const tip = document.createElement("p");
    tip.textContent = npc
      ? "Place a villager on open ground. They explore nearby streets and return home."
      : "Click or drag a creature onto open ground. It will roam near that spot.";
    list.append(tip);
  }
  entries.forEach(({ id, type, x, z }, i) => {
    const row = document.createElement("div");
    list.append(row);
    const label = name(type) + " " + (i + 1);
    btn(
      row,
      Eye,
      "Find " + label,
      () => {
        choose(null);
        if (plan) togglePlan();
        const pos = wildlife.positions().find((a) => a.id === id);
        const d = (2.4 - (pos?.y ?? elevation(m, x, z))) / Math.tan(pitch);
        cx = (pos?.x ?? x) + Math.sin(yaw) * d;
        cz = (pos?.z ?? z) + Math.cos(yaw) * d;
        if (npc) {
          selectNpc(id);
          if (pos?.inside) {
            level = pos.f;
            $("select[aria-label='Visible floor']").value = level;
          }
        }
        zoom = Math.max(zoom, 3.6);
        render();
      },
      label,
    );
    if (npc) btn(row, null, "Control " + label, () => enterNpc(id), "Play");
    btn(row, Trash2, "Remove " + label, () => {
      if (npc) return removeNpc(id);
      const before = state();
      m[field] = m[field].filter((a) => a.id !== id);
      save(before, false);
    });
  });
}
canvas.onpointerdown = (e) => {
  if (pilot) return;
  if (
    !e.button &&
    !mode &&
    !space &&
    !drag &&
    !e.altKey &&
    !e.shiftKey &&
    (!pending || pending === "villager") &&
    !brush.active() &&
    !terrain.active() &&
    !doorMode &&
    armedFinish === null
  ) {
    const id = npcAt(e);
    if (id) {
      clearHighlight();
      clearTimeout(hoverTimer);
      selectNpc(id);
      return;
    }
    if (selectedNpc()) {
      sel = null;
      ui();
      updateMarker();
    }
  }
  clearHighlight();
  clearTimeout(hoverTimer);
  if (drag) return;
  if (
    armedFinish !== null &&
    !e.button &&
    !space &&
    !mode &&
    !pending &&
    !brush.active() &&
    !terrain.active() &&
    !doorMode &&
    !e.altKey
  ) {
    const hit = pick(e),
      b = hit?.w ? hit : get(hit?.parent ?? hit?.a);
    if (!b?.w || (paperKind === "wall" && b.type === "forttower"))
      return msg("Click a building");
    const finish = armedFinish;
    armedFinish = null;
    groupIds.clear();
    sel = b.id;
    selectedCover = null;
    activate(b, hit.w ? pickedFloor : (hit.f ?? top(b)));
    if (paperKind !== "wall") return setPattern([b], finish);
    return applyWallFinish([b], finish);
  }
  if (terrain.active() && !e.button && !space) {
    const p = terrainPoint(e);
    drag = {
      kind: "sculpt",
      y: p.y,
      step: terrain.step() * (e.shiftKey ? -1 : 1),
      size: terrain.size(),
      before: state(),
      seen: new Set(),
    };
    canvas.setPointerCapture(e.pointerId);
    sculptAt(drag, e);
    return;
  }
  if (brush.active() && !e.button && !space) {
    drag = {
      kind: "recolor",
      target: brush.target(),
      color: brush.color(),
      finish: brush.finish(),
      seen: new Set(),
      before: state(),
    };
    canvas.setPointerCapture(e.pointerId);
    brushAt(e);
    return;
  }
  if (!e.button && !space && !mode && groups.Items.includes(pending))
    return placeDrop(e, pending);
  if (!e.button && !space && !mode && isActor(pending))
    return spawnCreature(e, pending);
  if (doorMode && e.button === 0) return placeEntry(e);
  if (
    !e.button &&
    !mode &&
    !space &&
    !e.altKey &&
    pinned &&
    pinned === sel &&
    get(pinned)
  ) {
    if (previewOpening(e, get(pinned).window ? "window" : "door", true)) return;
  }
  pinned = null;
  if (
    !e.button &&
    !mode &&
    !space &&
    (groups.Water.includes(pending) || propTypes.includes(pending))
  )
    return startPaint(e, false);
  let v = e.button || mode || space || pending ? null : pick(e),
    kind =
      e.button === 1 || (!e.button && mode === 2)
        ? "orbit"
        : e.button === 2 || mode === 1 || space
          ? "pan"
          : pending
            ? "new"
            : v
              ? "move"
              : "select";
  if ((kind === "move" || kind === "select") && startGroupClone(e, v)) return;
  if (kind === "select" || kind === "move") groupIds.clear();
  // A plain press is a click until it crosses the drag threshold.
  // Keep its original hit even when the pointer is released over another item.
  const plain = !e.altKey && !e.ctrlKey && !e.metaKey && !e.shiftKey;
  const onRoof = kind === "move" && v.w && pickedCover;
  const grabRoof =
    onRoof && pickedCover.top && plain && sel === v.id && !roofSelection(v);
  if (kind === "move" || kind === "select") detail = null;
  const part =
    kind === "move" && (v.w || v.type === "wall") && !onRoof && hoverDetail;
  if (part && (plain || (e.altKey && !e.shiftKey))) {
    sel = part.id;
    selectedCover = null;
    if (v.w) activate(v, part.f);
    detail = part;
    drag = { kind: "partSelect", x: e.clientX, z: e.clientY, part };
    canvas.setPointerCapture(e.pointerId);
    render();
    return;
  }
  const boxStart =
    kind === "move" &&
    !onRoof &&
    ((plain && wallFamily(v.type)) ||
      (v.w && floorHit && (plain || e.shiftKey)));
  if (kind === "select" || boxStart) {
    sel = selectedCover = null;
    drag = {
      kind: "marquee",
      x: e.clientX,
      z: e.clientY,
      clickId: v?.id,
      walls: wallFamily(v?.type),
      room: v?.w && floorHit ? v.id : null,
      f: pickedFloor,
    };
    canvas.setPointerCapture(e.pointerId);
    canvas.style.cursor = "crosshair";
    render();
    return;
  }
  if (
    onRoof &&
    !grabRoof &&
    (plain || ((e.ctrlKey || e.metaKey) && e.shiftKey && !e.altKey))
  ) {
    sel = v.id;
    activate(v, pickedFloor);
    selectedCover = {
      ...pickedCover,
      t: roofRect(pickedCover.t, pickedCover.point),
    };
    drag = {
      kind: "roofRect",
      patch: pickedCover,
      x: e.clientX,
      z: e.clientY,
      before: state(),
    };
    canvas.setPointerCapture(e.pointerId);
    render();
    return;
  }
  if (
    kind === "move" &&
    (e.altKey || altHeld) &&
    furniture(v) &&
    startFurniture(v, e)
  )
    return;
  if (kind === "move" && v.door && !altHeld) {
    sel = v.id;
    const y = baseY(get(v.parent)) + v.f * H + 1;
    drag = {
      kind: "door",
      o: v,
      before: state(),
      x: e.clientX,
      z: e.clientY,
      y,
      start: plane(e, y),
    };
    render();
    return;
  }
  if (kind === "move" && altHeld && v.door) {
    pickedFloor = v.f;
    v = get(v.parent);
  }
  if (kind === "move") {
    sel = v.id;
    selectedCover = null;
    if (v.w) activate(v, pickedFloor, plain && !onRoof);
  }

  let y = kind === "move" && v.parent ? baseY(get(v.parent)) + v.f * H : 0;
  drag = {
    kind,
    x: e.clientX,
    z: e.clientY,
    y,
    start: plane(e, y),
    yaw,
    pitch,
    old: { ...v },
    between: kind === "move" && v.window && (e.altKey || altHeld),
    clickRoof: grabRoof ? pickedCover : null,
    before: state(),
  };

  if (kind === "orbit" || kind === "pan") {
    e.preventDefault();
    canvas.setPointerCapture(e.pointerId);
  }
  if (brush.active() && e.button === 1) drag.sample = true;
  if (kind === "move") canvas.setPointerCapture(e.pointerId);
  if (kind === "move" && e.shiftKey && !v.flight && !v.window)
    drag.source = snapshot(m, v);
  if (kind === "new") {
    drag.temp = create(pending, 0, 0, turn);
    place(e, drag.temp);
  }
  if (kind === "orbit") return;
  render();
};
function wallFamily(type) {
  if (isStake(type)) return "palisade";
  if (type === "wall" || type === "fence") return type;
  return null;
}
function wallTarget() {
  return get(sel) || get(groupIds.values().next().value);
}
function selectWalls() {
  const v = wallTarget(),
    family = wallFamily(pending) || wallFamily(v?.type);
  if (!family) return;
  const parent = v?.parent,
    floor = v?.f || 0;
  const ids = m.p
    .filter(
      (p) =>
        wallFamily(p.type) === family &&
        ((!p.parent && !parent) ||
          (parent && p.parent === parent && (p.f || 0) === floor)),
    )
    .map((p) => p.id);
  if (!ids.length) return msg("No matching walls here");
  choose(null);
  sel = selectedCover = null;
  groupIds = new Set(ids);
  render();
}
function updateGroup(a, e) {
  const left = Math.min(a.x, e.clientX),
    right = Math.max(a.x, e.clientX),
    upper = Math.min(a.z, e.clientY),
    bottom = Math.max(a.z, e.clientY);
  const objects = (a.objects ??= new Map(
    [...m.b, ...items]
      .filter((o) => {
        if (a.walls) {
          const source = get(a.clickId);
          return (
            wallFamily(o.type) === a.walls &&
            (o.parent || null) === (source?.parent || null) &&
            (o.f || 0) === (source?.f || 0)
          );
        }
        if (a.room) return o.parent === a.room && o.f === a.f;
        if (!o.parent) return true;
        const b = get(o.parent);
        return (
          b?.w &&
          ((roof(b) < 0.5 && top(b) === o.f) ||
            (o.f > 0 && !contains(b, o.f, o.x, o.z)))
        );
      })
      .map((o) => [o.id, o]),
  ));
  const pad = a.walls ? 8 : 0;
  const hits = new Set(
    groupHits(
      pickables,
      {
        left: left - pad,
        top: upper - pad,
        right: right + pad,
        bottom: bottom + pad,
      },
      project,
      objects,
    ),
  );
  if (a.walls) hits.add(a.clickId);
  groupIds = new Set(
    [...hits].filter((id) => {
      const obj = objects.get(id);
      return obj && !hits.has(obj.parent) && !hits.has(obj.host);
    }),
  );
  handles();
  const box = (a.box ??= document.createElement("div"));
  box.style.cssText =
    "position:fixed;pointer-events:none;border:2px solid #ffdf38;background:#ffdf3829;left:" +
    left +
    "px;top:" +
    upper +
    "px;width:" +
    (right - left) +
    "px;height:" +
    (bottom - upper) +
    "px";
  el("dots").append(box);
}
window.onpointermove = (e) => {
  if (drag?.kind === "creature" || drag?.kind === "dropItem") return;
  let a = drag;
  if (!a) return hoverTarget(e);
  if (a.kind === "sculpt") return sculptAt(a, e);
  if (terrain.active()) showTerrain(null);
  if (a.kind === "recolor") {
    a.moved = true;
    brushAt(e);
    return;
  }
  if (a.kind === "paint") {
    if (a.props) {
      if (e.target === canvas) paintProps(a, e);
      else a.anchor = a.last = null;
      return;
    }
    if (e.target === canvas && !a.library) dab(a, plane(e, 0));
    else if (e.target !== canvas) a.last = null;
    return;
  }

  let dx = e.clientX - a.x,
    dz = e.clientY - a.z;
  if (Math.hypot(dx, dz) < 4 && !a.moved) return;
  a.moved = true;
  if (a.kind === "partSelect") {
    const q = a.part;
    if (q.interior) {
      const b = get(q.id),
        end = toLocal(b, plane(e, baseY(b) + q.f * H + 0.24));
      const t = roofRect(bounds(b, q.f), q.point, end);
      if (
        t &&
        parts(b, q.f).reduce((n, r) => {
          const u = intersection(t, r);
          return n + (u ? u.w * u.d : 0);
        }, 0) >=
          t.w * t.d - 1e-6
      ) {
        detail = { ...q, t };
        handles();
        ui();
      }
    }
    return;
  }
  if (a.kind === "cloneGroup") return previewGroupClone(a, e);
  if (a.kind === "marquee") {
    updateGroup(a, e);
    return;
  }
  if (a.kind === "roofRect") {
    const q = a.patch,
      start = q.point;
    const hit = pickRoof(e);
    const end =
      hit?.id === q.id && (hit.patch || hit.cap)?.f === q.f
        ? hit.point
        : toLocal(get(q.id), plane(e, baseY(get(q.id)) + start.y));
    const b = get(q.id),
      surface = q.top ? parts(b, q.f - 1) : setback(b, q.f);
    let t = roofRect(bounds(b, q.f - 1), start, end);
    if (
      !t ||
      surface.reduce((sum, r) => {
        const overlap = intersection(r, t);
        return sum + (overlap ? overlap.w * overlap.d : 0);
      }, 0) <
        t.w * t.d - 1e-6
    )
      t = roofRect(q.t, start, end);
    if (t) selectedCover = { ...q, t };
    handles();
    ui();
    return;
  }
  if (a.kind === "liftSection") {
    const count = clamp(
      Math.round(-dz / a.step),
      a.patch.f === 1 ? -1 : 1 - a.patch.f,
      6 - a.patch.f,
    );
    if (a.steps === count) return;
    a.steps = count;
    m = JSON.parse(a.before);
    selectedCover = a.patch;
    activate(get(sel), Math.min(a.patch.f, get(sel).floors - 1));
    a.invalid = false;
    for (let i = 0; i < Math.abs(count); i++) {
      if (!changeRoofHeight(Math.sign(count))) {
        a.invalid = true;
        break;
      }
    }
    render();
    return;
  }
  if ((a.kind === "move" || a.kind === "resize") && a.old?.w)
    selectedCover = null;
  if (a.kind === "height") return previewHeight(a, e.clientY);
  if (a.kind === "orbit") {
    const lastFaces = faces();
    if (plan) {
      plan = null;
      planButton.classList.remove("active");
      planButton.setAttribute("aria-pressed", "false");
    }
    yaw = a.yaw - dx * 0.009;
    pitch = clamp(a.pitch + dz * 0.007, 0.22, 1.49);
    if (lastFaces !== faces() && m.b.some((b) => roof(b) < 0.5)) render();
    else {
      camera();
      // While moving, panFrame draws the combined view once per frame.
      if (!held.size) draw();
    }
    return;
  }
  let p = plane(e, a.y),
    u = p.x - a.start.x,
    v = p.z - a.start.z,
    b = get(sel);
  const owner = b?.w ? b : get(b?.parent);
  if (
    owner?.diagonal &&
    (a.kind === "resize" ||
      a.kind === "furniture" ||
      (a.kind === "move" && !b.w))
  ) {
    [u, v] = [(u + v) * Math.SQRT1_2, (v - u) * Math.SQRT1_2];
  }
  if (a.kind === "furniture") return sizeFurniture(a, u, v);
  if (a.kind === "pan") {
    cx -= u;
    cz -= v;
    camera();
    draw();
    return;
  }
  if (a.kind === "new") {
    place(e, a.temp);
    if (a.temp.w) {
      const cell = [a.temp.x, a.temp.z, a.temp.r].join(",");
      if (a.previewCell === cell) return;
      a.previewCell = cell;
    }
  }
  if (a.kind === "door" || (a.old?.window && a.kind === "move"))
    return dragOpening(a, e);
  if (a.kind === "resize") {
    const [axis, dim, sign] = a.o,
      f = selectedFloor(b);
    const t = a.o.run
      ? pull(
          a.old,
          f,
          a.o.run,
          a.o.run.min,
          a.o.run.max,
          (axis === "x" ? u : v) * sign,
        )
      : resizeFloor(a.old, f, axis, dim, sign, axis === "x" ? u : v);
    if (!t) return;
    if (fits(t, m.b) && !conflict(t)) {
      refitEntries(a.old, t);
      rebaseFinishes(a.old, t);
      Object.assign(b, t);
      const original = JSON.parse(a.before);
      for (const item of m.p.filter((p) => p.parent === b.id)) {
        const prior = original.p.find((q) => q.id === item.id);
        Object.assign(item, prior);
        const q = rectAt(b, item.f, item.x, item.z);
        if (!onTerrace(b, item.f, item.x, item.z))
          settle(item, q, item.x, item.z, false);
      }
      a.invalid = false;
    } else a.invalid = true;
  }
  if (a.kind === "move") {
    let t = { ...a.old };
    if (t.flight) {
      // Resolve the group from the grab, not from a transient snap mid-drag.
      const building = get(t.parent),
        previous = building.flights;
      a.sourceFlights ??= { ...previous };
      building.flights = a.sourceFlights;
      a.blocked = !moveLink(
        t,
        t.x + Math.round(u * 4) / 4,
        t.z + Math.round(v * 4) / 4,
        t.r,
      );
      if (a.blocked) building.flights = previous;
      render();
      return;
    }
    // Project the dragged item's base, retaining the original grab offset.
    const footWorld = toWorld(get(t.parent), { x: t.x + u, z: t.z + v });
    const base = new T.Vector3(footWorld.x, a.y + 0.24, footWorld.z).project(
      cam,
    );
    const at = {
      clientX: ((base.x + 1) * innerWidth) / 2,
      clientY: ((1 - base.y) * innerHeight) / 2,
    };
    const seam =
      (e.altKey || altHeld) &&
      !t.w &&
      !groups.Defense.includes(t.type) &&
      !["wall", "path", "support", "fence"].includes(t.type);
    if (t.type === "chimney" && placeStackOnRoof(t, e)) {
      if (
        t.parent === a.old.parent &&
        t.f >= a.old.f &&
        contains(get(t.parent), a.old.f, t.x, t.z)
      )
        t.f = a.old.f;
    } else if (restOnSurface(e, t)) {
      if (t.crowded) {
        glowAt(t);
        return;
      }
    } else if (aquatic(t.type)) {
      Object.assign(
        t,
        seam
          ? nearestSeam(t.x + u, t.z + v)
          : waterSpot(t, { x: t.x + u, z: t.z + v }),
      );
      if (!canFloat(t)) return;
    } else if (!placeOnTerrace(t, at, seam) && !placeOnTerrace(t, e, seam)) {
      if (m.heights && !t.w && !a.old.parent) {
        const foot = project(t.x + u, groundY(a.old), t.z + v);
        const point = terrainPoint({ clientX: foot.x, clientY: foot.y });
        locate(t, point.x, point.z, seam);
      } else locate(t, footWorld.x, footWorld.z, seam);
    }
    if (t.invalidDeck) return;
    if (a.source) {
      if (!a.temp) a.temp = instantiate(a.source, uid);
      Object.assign(a.temp, { x: t.x, z: t.z, parent: t.parent, f: t.f });
      if (smallItem(t)) for (const key of fields) a.temp[key] = t[key];
    } else if (t.w) {
      if (t.x === b.x && t.z === b.z) return;
      if (fits(t, m.b)) {
        fit(t, b);
        Object.assign(b, t);
      } else return;
    } else if (!hiddenByTerrace(t)) {
      keepHost(t);
      Object.assign(edit(b), t, { auto: false });
    }
  }
  render();
};
window.onpointerup = (e) => {
  if (drag?.kind === "dropItem") {
    const key = drag.type;
    drag = null;
    if (document.elementFromPoint(e.clientX, e.clientY) === canvas)
      placeDrop(e, key);
    return;
  }
  if (drag?.kind === "creature") {
    const type = drag.type;
    drag = null;
    if (document.elementFromPoint(e.clientX, e.clientY) === canvas)
      spawnCreature(e, type);
    return;
  }
  let a = drag;
  if (a?.kind === "sculpt") {
    drag = null;
    if (a.changed) save(a.before, false);
    else msg("Choose clear ground within the height limits");
    showTerrain(e);
    return;
  }
  if (a?.sample && !a.moved && brush.active()) {
    drag = null;
    sampleBrush(e);
    return;
  }
  if (a?.kind === "recolor") {
    brushAt(e);
    drag = null;
    if (a.changed) save(a.before, false);
    else if (!a.seen.size)
      msg(
        {
          walls: "Brush over a wall",
          roof: "Brush over a roof",
          props: "Brush over a prop",
          bucket: "Brush over a building",
        }[a.target],
      );
    return;
  }
  if (a?.kind === "partSelect") {
    drag = null;
    handles();
    ui();
    return;
  }
  if (a?.kind === "cloneGroup") return finishGroupClone(a, e);
  if (!a) return;
  if (!a.moved && a.between) {
    drag = null;
    return selectWindowWall(a.old, e.shiftKey);
  }
  if (!a.moved && a.clickRoof) {
    const q = a.clickRoof;
    selectedCover = { ...q, t: roofRect(q.t, q.point) };
  }
  if (!a.moved && (a.kind === "door" || (a.kind === "move" && a.old?.window)))
    pinned = sel;
  if (a.kind === "roofRect" || a.kind === "marquee") {
    if (a.kind === "marquee") {
      if (a.moved || Math.hypot(e.clientX - a.x, e.clientY - a.z) >= 4)
        updateGroup(a, e);
      else if (a.clickId) {
        sel = a.clickId;
        const item = get(sel);
        if (item?.w) {
          activate(item, a.f, true);
          selectedCover = null;
        }
        if (item?.door || item?.window) pinned = sel;
      }
      canvas.style.cursor = "default";
      if (groupIds.size === 1) {
        sel = [...groupIds][0];
        groupIds.clear();
      }
    }
    a.box?.remove();
    drag = null;
    render();
    return;
  }
  if (a.kind === "height") {
    document.body.classList.remove("lifting");
    previewHeight(a, e.clientY);
    if (a.cap && !a.moved && a.startFloor === get(sel)?.floors)
      selectedCover = a.cap;
  }
  if (a.kind === "paint") {
    if (a.props) {
      if (e.target === canvas) paintProps(a, e);
      drag = null;
      sel = a.lastId || null;
      if (a.changed) save(a.before);
      else render();
      return;
    }
    if (e.target === canvas) dab(a, plane(e, 0));
    drag = null;
    if (a.changed) save(a.before);
    else {
      draw();
      if (e.target === canvas && aquatic(pending) && !hasWater(m, plane(e, 0)))
        msg("Place this on water");
    }
    return;
  }
  drag = null;
  if (a.source) {
    const target = document.elementFromPoint(e.clientX, e.clientY);
    if (a.temp && (target === canvas || target?.closest("#dots")))
      drop(a.temp, a.before, a.source);
    else render();
    return;
  }
  if (a.kind === "new") {
    const target = document.elementFromPoint(e.clientX, e.clientY);
    if (target === canvas || target?.closest("#dots")) {
      place(e, a.temp);
      drop(a.temp, a.before);
    } else render();
    return;
  }
  if (a.noRoom) msg("No space there · Kept the last valid position");
  if (a.invalid)
    msg(
      a.kind === "liftSection"
        ? a.steps < 0
          ? "Clear this area and keep the remaining floor connected"
          : roofRaiseHint(a.patch)
        : "Keep a 2 × 2 overlap and clear space for stairs",
    );
  if (a.blocked)
    msg(
      a.kind === "furniture"
        ? a.old.type === "bridge"
          ? "Keep the bridge over clear water"
          : "Leave space for furniture and decorations"
        : "Keep all linked landings clear",
    );
  if (a.kind === "move" && get(sel)?.type === "fortgate")
    m.p = m.p.filter((p) => !gateCovers(get(sel), p));
  if (mode && ["pan", "orbit"].includes(a.kind)) setMode(0, true);
  if (!["pan", "orbit"].includes(a.kind)) save(a.before);
  else if (a.moved) draw();
};
window.addEventListener("blur", () => {
  if (drag?.kind === "pan" || drag?.kind === "orbit") {
    drag = null;
    draw();
  } else if (
    [
      "height",
      "paint",
      "recolor",
      "move",
      "new",
      "door",
      "resize",
      "liftSection",
      "furniture",
      "roofRect",
      "marquee",
      "partSelect",
      "cloneGroup",
    ].includes(drag?.kind)
  )
    cancel();
});
function cancel() {
  detail = null;
  if (drag?.kind === "cloneGroup") {
    drag = null;
    canvas.style.cursor = "default";
    handles();
    return;
  }
  groupIds.clear();
  roofTool.clear();
  selectedCover = null;
  motionResolution(false);
  if (drag?.kind === "height") {
    restoreHeight(drag);
    document.body.classList.remove("lifting");
    drag = null;
    render();
    return;
  }
  if (drag?.before) m = JSON.parse(drag.before);
  drag = null;
  sel = null;
  choose(null);
  render();
}
window.onpointercancel = cancel;
function faces() {
  return plan ? "plan" : Math.floor(yaw / (Math.PI / 4));
}
function fadeState() {
  return [
    opacity(1),
    opacity(2),
    opacity(3),
    opacity(4),
    opacity(5),
    opacity(6),
  ].join(",");
}
function magnify(n, e) {
  const previous = fadeState();
  let pt = e && plane(e, 2.4);
  const current = get(sel),
    priorTop = current?.w ? top(current) : null;
  zoom = clamp(n, 0.1, 5);
  if (current?.w && level === -1 && priorTop !== top(current))
    activate(current, top(current));
  camera();
  if (pt) {
    let q = plane(e, 2.4);
    cx += pt.x - q.x;
    cz += pt.z - q.z;
    camera();
  }
  if (previous !== fadeState()) render();
  else {
    draw();
    pct.textContent = Math.round(zoom * 100) + "%";
  }
  if (terrain.active()) showTerrain(terrainPointer);
}
let wheelFrame = 0,
  goal = 1,
  anchor;
function stopWheel() {
  if (!wheelFrame) return;
  cancelAnimationFrame(wheelFrame);
  wheelFrame = 0;
  draw();
}
function scrollFrame() {
  let delta = goal - zoom,
    done = Math.abs(delta) < 0.005;
  wheelFrame = done ? 0 : requestAnimationFrame(scrollFrame);
  magnify(done ? goal : zoom + delta * 0.32, anchor);
}
canvas.onwheel = (e) => {
  e.preventDefault();
  if (terrain.active() && e.altKey) {
    if (!drag) {
      stopWheel();
      terrain.resize(-Math.sign(e.deltaY));
      showTerrain(e);
    }
    return;
  }
  if (brush.active()) {
    if (drag && drag.kind !== "recolor") return;
    brush.resize(-Math.sign(e.deltaY || (e.shiftKey ? e.deltaX : 0)));
    brushPointer = e;
    previewBrush(e);
    return;
  }
  if (drag) return;
  goal = clamp(
    (wheelFrame ? goal : zoom) *
      Math.exp(-clamp(e.deltaY * (e.deltaMode ? 20 : 1), -130, 130) * 0.00115),
    0.1,
    5,
  );
  anchor = e;
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) magnify(goal, e);
  else if (!wheelFrame) wheelFrame = requestAnimationFrame(scrollFrame);
};
window.addEventListener("pointerdown", stopWheel, true);
let space = false;
const held = new Set();
let frame = 0,
  last = 0;
function stopPan() {
  setAlt(false);
  held.clear();
  cancelAnimationFrame(frame);
  if (frame && (!drag || drag.kind === "orbit")) draw();
  frame = 0;
  space = false;
}
function panFrame(time) {
  if (
    !held.size ||
    $("dialog").open ||
    document.activeElement.matches("input,textarea,[contenteditable]")
  )
    return stopPan();
  const right = held.has("d") - held.has("a"),
    forward = held.has("w") - held.has("s");
  const dt = clamp(time - last, 0, 65) / 1000;
  last = time;
  const orbiting = drag?.kind === "orbit";
  if ((!drag || orbiting) && (right || forward)) {
    const step = (dt * 420) / (scale * Math.hypot(right, forward)),
      up = forward / Math.sin(pitch);
    cx += step * (right * Math.cos(yaw) - up * Math.sin(yaw));
    cz -= step * (right * Math.sin(yaw) + up * Math.cos(yaw));
    camera();
    draw();
  } else if (orbiting) draw(); // Opposing keys cancel movement, not rotation.
  frame = requestAnimationFrame(panFrame);
}
window.addEventListener("blur", stopPan);
document.addEventListener("visibilitychange", stopPan);
window.onkeydown = (e) => {
  if (el("maps").open || pilot) return;
  if (
    !e.target.matches("input,textarea,select,[contenteditable]") &&
    colony?.keyboard(e)
  ) {
    e.preventDefault();
    return;
  }
  if (
    e.code === "KeyP" &&
    !e.repeat &&
    !e.metaKey &&
    !e.ctrlKey &&
    !e.altKey &&
    !e.target.matches("input,textarea,select,[contenteditable]") &&
    !$("dialog").open
  )
    return cyclePixels();
  if (
    !e.ctrlKey &&
    !e.altKey &&
    !e.metaKey &&
    !e.target.matches("input,textarea,select,[contenteditable]") &&
    !$("dialog").open &&
    !drag &&
    selectedNpc()
  ) {
    if (["Delete", "Backspace", "x", "X", "k", "K"].includes(e.key)) {
      e.preventDefault();
      if (!e.repeat) {
        if (e.key.toLowerCase() === "k") enterNpc(sel);
        else removeNpc(sel);
      }
      return;
    }
  }
  if (
    e.key === "Escape" &&
    !drag &&
    !el("wallpaper").hidden &&
    !terrain.active() &&
    !brush.active() &&
    !$("dialog").open
  ) {
    if (armedFinish !== null) {
      armedFinish = null;
      refreshPaper();
    } else togglePaper(false);
    return;
  }
  if (drag?.kind === "sculpt") {
    if (e.key === "Escape") {
      cancel();
      showTerrain(null);
    }
    return;
  }
  if (terrain.active()) {
    if (
      e.key.toLowerCase() === "r" &&
      !e.ctrlKey &&
      !e.metaKey &&
      !e.target.matches(
        "input:not([type=range]), textarea, select, [contenteditable]",
      ) &&
      !$("dialog").open
    ) {
      e.preventDefault();
      if (!drag && !e.repeat && !e.altKey && !e.shiftKey) {
        terrain.switchMode();
        showTerrain(terrainPointer, false);
      }
      return;
    }
    if (e.key === "Escape") {
      terrain.close();
      return;
    }
    if (e.key === "Shift") {
      showTerrain(terrainPointer, true);
      return;
    }
  }
  if (brush.active() && ["Alt", "Shift"].includes(e.key)) {
    if (e.key === "Alt") e.preventDefault();
    if (!e.repeat) refreshBrush(e);
    return;
  }
  if (drag?.kind === "recolor") {
    if (e.key === "Escape") cancel();
    return;
  }
  if (e.key === "Escape" && brush.active()) {
    brush.close();
    return;
  }
  if (e.key === "Alt" && !e.ctrlKey && !e.metaKey) {
    e.preventDefault();
    setAlt(true);
    return;
  }
  if (
    [
      "height",
      "liftSection",
      "furniture",
      "roofRect",
      "marquee",
      "partSelect",
      "cloneGroup",
    ].includes(drag?.kind)
  ) {
    if (e.key === "Escape") cancel();
    return;
  }
  if (e.target.matches("input,textarea,[contenteditable]") || $("dialog").open)
    return;
  const k = e.key.toLowerCase();
  if (
    !e.repeat &&
    !drag &&
    !sectionEdit &&
    !e.altKey &&
    !e.metaKey &&
    !e.ctrlKey &&
    !e.target.matches("select")
  ) {
    if (k === "y") {
      e.preventDefault();
      cycleTexture();
      return;
    }
    if (k === "p") {
      e.preventDefault();
      brush.toggle();
      return;
    }
  }
  if (
    k === "a" &&
    (e.ctrlKey || e.metaKey) &&
    !drag &&
    !e.altKey &&
    (wallFamily(pending) || wallFamily(wallTarget()?.type))
  ) {
    e.preventDefault();
    selectWalls();
    return;
  }
  if (
    k === "t" &&
    !e.ctrlKey &&
    !e.altKey &&
    !e.metaKey &&
    !e.repeat &&
    !drag &&
    !sectionEdit
  ) {
    e.preventDefault();
    togglePlan();
    return;
  }
  if (
    (e.ctrlKey || e.metaKey) &&
    !e.altKey &&
    !drag &&
    (k === "c" || k === "v") &&
    !e.target.matches("textarea,[contenteditable]")
  ) {
    if (k === "c" && (groupIds.size || get(sel))) {
      e.preventDefault();
      copySelected();
    }
    if (k === "v" && copied) {
      e.preventDefault();
      if (!e.repeat) pasteSelected();
    }
    return;
  }
  if (
    !e.metaKey &&
    !e.ctrlKey &&
    !e.altKey &&
    ["w", "a", "s", "d"].includes(k) &&
    scale
  ) {
    e.preventDefault();
    held.add(k);
    if (!frame) {
      last = performance.now();
      frame = requestAnimationFrame(panFrame);
    }
    return;
  }
  if (e.key.toLowerCase() === "d" && e.altKey) {
    e.preventDefault();
    toggleDoor(doorMode !== "door");
    return;
  }
  if (e.key === "Escape") cancel();
  if (e.code === "Space") {
    e.preventDefault();
    if (!drag) space = true;
  }
  if (
    (e.key === "Delete" || e.key === "Backspace" || k === "x") &&
    !e.ctrlKey &&
    !e.metaKey &&
    !e.altKey &&
    !drag &&
    !sectionEdit &&
    !e.target.matches("input,textarea,select,[contenteditable]") &&
    (groupIds.size || get(sel))
  ) {
    e.preventDefault();
    if (!e.repeat) remove();
  }
  if (k === "r" && e.altKey && !drag && !pending && !e.ctrlKey && !e.metaKey) {
    e.preventDefault();
    if (e.repeat || sectionEdit || groupIds.size) return;
    const v = get(sel);
    if (!v || v.flight || v.door || v.window)
      return msg("Select a building or prop to turn 45°");
    selectedWall = detail = selectedCover = null;
    rotate(true);
    return;
  }
  if (
    k === "r" &&
    !e.ctrlKey &&
    !e.metaKey &&
    (!e.altKey || drag?.kind === "move") &&
    !e.repeat
  ) {
    e.preventDefault();
    rotateTarget();
  }
  if (!drag && (e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z") {
    e.preventDefault();
    undo(!e.shiftKey);
  }
};
window.onkeyup = (e) => {
  if (terrain.active() && e.key === "Shift") showTerrain(terrainPointer, false);
  if (e.key === "Alt") setAlt(false);
  if (brush.active() && ["Alt", "Shift"].includes(e.key)) refreshBrush(e);
  held.delete(e.key.toLowerCase());
  if (e.code === "Space") space = false;
};
function togglePlan() {
  if (drag || sectionEdit) return;
  stopWheel();
  if (plan) {
    ({ pitch, yaw, level } = plan);
    plan = null;
  } else {
    plan = { pitch, yaw, level };
    pitch = Math.PI / 2 - 0.00001;
    yaw = 0;
    const selected = get(sel);
    if (level < 0 || level === 6)
      level = selected?.w ? selectedFloor(selected) : selected?.f || 0;
  }
  $("select[aria-label='Visible floor']").value = level;
  if (get(sel)?.w) activate(get(sel), top(get(sel)));
  render();
}
function reset() {
  plan = null;
  cx = cz = 0;
  pitch = 0.64;
  yaw = 0.61;
  level = -1;
  $("select[aria-label='Visible floor']").value = -1;
  zoom = 1;
  cancel();
}
const tools = el("tools"),
  modes = [MousePointer2, Hand, Orbit].map((a, i) =>
    btn(
      tools,
      a,
      ["Select and move", "Pan once (or hold Space)", "Orbit and tilt"][i],
      () => setMode(i),
    ),
  );
function setMode(i, keep = false) {
  if (!keep) {
    brush.close();
    terrain.close();
  }
  mode = i;
  if (!keep) {
    choose(null);
    mode = i;
  }
  modes.forEach((a, j) => a.classList.toggle("active", i === j));
  canvas.style.cursor = ["default", "grab", "move"][i];
}
bar(tools);
let back = btn(tools, Undo2, "Undo", () => undo()),
  next = btn(tools, Redo2, "Redo", () => undo(false));
bar(tools);
const doorBtn = btn(
  tools,
  DoorOpen,
  "Place a door",
  () => toggleDoor(doorMode !== "door"),
  "Door",
);
doorBtn.id = "placeDoor";
let toggle = btn(tools, Grid2x2, "Toggle grid", () => {
  grid = !grid;
  meadow();
  render();
});
const duskButton = btn(tools, Moon, "Toggle dusk lighting", () => {
  const on = duskButton.getAttribute("aria-pressed") !== "true";
  duskButton.setAttribute("aria-pressed", String(on));
  duskButton.classList.toggle("active", on);
  setDusk(on);
  render();
});
let brushPointer;
canvas.addEventListener("pointerleave", () => {
  brushPointer = null;
});
const brush = installPaint(tools, {
  onChange(open) {
    if (open) terrain.close();
    brushPointer = null;
    clearHighlight();
    roofTool.clear();
    if (open) {
      stopWheel();
      setAlt(false);
      choose(null);
      groupIds.clear();
      sel = selectedCover = null;
      clearTimeout(hoverTimer);
      render();
    }
    canvas.style.cursor = open ? "crosshair" : "default";
  },
});
let terrainPointer = null;
const terrainPreview = document.createElementNS(
  "http://www.w3.org/2000/svg",
  "svg",
);
terrainPreview.style.cssText =
  "position:fixed;inset:0;width:100vw;height:100vh;pointer-events:none;z-index:2";
canvas.after(terrainPreview);
const terrain = installTerrain(tools, {
  onChange(open) {
    if (open) {
      brush.close();
      stopWheel();
      setAlt(false);
      choose(null);
      groupIds.clear();
      selectedWall = detail = sel = selectedCover = null;
      clearTimeout(hoverTimer);
      clearHighlight();
      render();
    }
    terrainPointer = null;
    terrainPreview.replaceChildren();
    canvas.style.cursor = open ? "crosshair" : "default";
  },
});
function terrainPoint(e) {
  if (!editedGround.length) return plane(e, 0);
  cursor(e);
  const p = groundPoint(m, ray.ray);
  if (p.y < 0 && m.water?.length) {
    const surface = plane(e, 0);
    if (hasWater(m, surface)) return surface;
  }
  return p;
}
function showTerrain(e, alternate = e?.shiftKey) {
  if (!terrain.active()) return;
  terrainPointer = e;
  if (!e || space || (drag && drag.kind !== "sculpt"))
    return terrainPreview.replaceChildren();
  const size = terrain.size(),
    step = terrain.step() * (alternate ? -1 : 1);
  const tiles = brushCells(terrainPoint(e), size),
    blocked = blockedTiles(m, tiles, size),
    targets = brushTargets(m, tiles, blocked, step);
  terrainPreview.id = "terrainPreview";
  let html = "";
  for (const [i, t] of tiles.entries()) {
    const y = hasWater(m, t) ? 0 : elevation(m, t.x, t.z);
    const next = targets[i];
    const color = blocked[i]
      ? "#f46d59"
      : step < 0
        ? "#ffd078"
        : step > 0
          ? "#aaffc8"
          : "#d0ecff";
    const points = (h) =>
      [
        [-0.5, -0.5],
        [0.5, -0.5],
        [0.5, 0.5],
        [-0.5, 0.5],
      ]
        .map(([a, b]) => {
          const p = project(t.x + a, h, t.z + b);
          return p.x + "," + p.y;
        })
        .join(" ");
    html +=
      '<polygon fill="' +
      color +
      (next === y && !blocked[i] && !drag
        ? '" opacity=".38" fill-opacity=".05" stroke="'
        : '" fill-opacity=".21" stroke="') +
      color +
      '" stroke-width="1.6" points="' +
      points(y) +
      '"/>';
    if (!blocked[i] && next !== y && !drag)
      html +=
        '<polygon fill="none" stroke="' +
        color +
        '" stroke-width="1" stroke-dasharray="3 3" points="' +
        points(next) +
        '"/>';
  }
  terrainPreview.innerHTML = html;
}
function sculptAt(a, e) {
  const p = plane(e, a.y),
    from = a.last || p;
  const span = Math.max(
    1,
    Math.ceil(Math.max(Math.abs(p.x - from.x), Math.abs(p.z - from.z)) * 2),
  );
  let n = 0;
  for (let i = 1; i <= span; i++)
    n += sculpt(
      m,
      {
        x: from.x + ((p.x - from.x) * i) / span,
        z: from.z + ((p.z - from.z) * i) / span,
      },
      a.size,
      a.step,
      a.seen,
    );
  a.last = p;
  if (n) {
    a.changed = true;
    earth.invalidate();
    // Rebuild building instances only when this stroke can touch a base.
    const padding = a.size / 2 + 0.5;
    const crossesPlot = m.b.some((b) =>
      parts(b, 0).some((part) => {
        const center = toWorld(b, part),
          radius = ((part.w + part.d) * Math.SQRT1_2) / 2;
        const w = padding + (b.diagonal ? radius : part.w / 2);
        const d = padding + (b.diagonal ? radius : part.d / 2);
        return (
          center.x + w >= Math.min(from.x, p.x) &&
          center.x - w <= Math.max(from.x, p.x) &&
          center.z + d >= Math.min(from.z, p.z) &&
          center.z - d <= Math.max(from.z, p.z)
        );
      }),
    );
    if (crossesPlot || m.water?.length || m.dryWater?.length) render();
    else {
      editedGround = earth.update(m, shapes.earthblock, ground.material.map);
      renderer.shadowMap.needsUpdate = true;
      draw();
    }
  }
  showTerrain(e);
}
canvas.addEventListener("pointerleave", () => showTerrain(null));

// Redraw after the roof drag tool clears its temporary modifier outline.
function refreshBrush(e) {
  requestAnimationFrame(() => {
    if (brush.active() && brushPointer) previewBrush(brushPointer, e);
  });
}
function brushSpan(min, length, point) {
  const width = Math.min(length, brush.width());
  const start =
    min + clamp(Math.round(point - min - width / 2), 0, length - width);
  return { start, width };
}
function brushTarget(e, target, modifiers = e, hit = pick(e)) {
  if (!hit) return;
  if (target === "props") {
    if (hit.w || hit.door || hit.flight || hit.window) return;
    return { hit, key: hit.id };
  }
  if (target === "bucket" && !modifiers.shiftKey) {
    const b = hit.w ? hit : get(hit.parent);
    if (b?.w) return { hit: b, key: b.id };
    return;
  }
  if (target === "roof") {
    if (!hit.w || pickedCover?.id !== hit.id) return;
    const { t: area, point } = pickedCover;
    if (!roofRect(area, point)) return;
    const x = brushSpan(area.x - area.w / 2, area.w, point.x);
    const z = brushSpan(area.z - area.d / 2, area.d, point.z);
    const t = modifiers.shiftKey
      ? area
      : {
          x: x.start + x.width / 2,
          z: z.start + z.width / 2,
          w: x.width,
          d: z.width,
        };
    return {
      hit,
      cover: { ...pickedCover, t },
      key: [hit.id, pickedCover.f, t.x, t.z, t.w, t.d].join(":"),
    };
  }
  const b = hit.w ? hit : hit.window || hit.door ? get(hit.parent) : null;
  if (!b?.w) return;
  let wall = hoveredWall;
  if (hit.window || hit.door) {
    const run =
      hit.run ??
      edges(b, hit.f).find(
        (r) =>
          r.axis === hit.axis &&
          Math.abs(r.at - hit[r.axis === "x" ? "z" : "x"]) < 0.1 &&
          hit[r.axis] >= r.min &&
          hit[r.axis] <= r.max,
      );
    if (!run) return;
    wall = {
      id: b.id,
      f: hit.f,
      run,
      along: hit.along ?? hit[run.axis],
      h: H - 0.22,
    };
  }
  if (wall?.id !== b.id) return;
  const { f, run, along } = wall;
  const { start, width } = brushSpan(run.min, run.max - run.min, along);
  const cell = modifiers.shiftKey
    ? run
    : { ...run, min: start, max: start + width };
  return {
    hit: b,
    sourceRun: run,
    wall: { ...wall, run: cell },
    key: [b.id, f, run.side, run.at, cell.min, cell.max].join(":"),
  };
}
function sampleBrush(e) {
  const hit = pick(e);
  if (!hit) return msg("Middle-click a wall, roof or painted prop");
  if (hit.w && pickedCover?.id === hit.id) {
    const { f, t, point } = pickedCover;
    const tile = roofRect(t, point);
    if (!tile) return;
    const cell = roofCells(hit, f)?.find(
      (c) => c.x === tile.x && c.z === tile.z,
    );
    const base =
      hit.type === "bastion" && hit.crown === "flat" && f === hit.floors
        ? 0x929090
        : (specs[hit.type][3] ?? 0x637b80);
    brush.sample("roof", cell?.color ?? hit.roofColor ?? base);
  } else if (hit.w || hit.window || hit.door) {
    const q = brushTarget(e, "walls", e, hit);
    if (!q?.wall) return msg("Middle-click a wall or roof tile");
    const {
      hit: b,
      sourceRun: run,
      wall: { f, along },
    } = q;
    const finish = wallFinish(b, f, run, along);
    const stone = b.type === "bastion";
    const base =
      textures[finish]?.[1] ??
      (stone ? 0xa5a29c : b.type === "shop" ? 0xffe1ac : 0xffefcf);
    brush.sample(
      "walls",
      wallCell(b, f, run, along) ?? base,
      finish ?? (stone ? "Stone" : "Plaster"),
    );
  } else {
    if (hit.flight) return msg("Middle-click a wall, roof or prop");
    brush.sample("props", hit.paintColor ?? null);
  }
  brushPointer = e;
  previewBrush(e);
}
function previewBrush(e, modifiers = e) {
  const q = e && brushTarget(e, brush.target(), modifiers);
  roofTool.preview(q?.cover);
  highlightHit(
    q?.cover ? null : q?.hit,
    q?.wall ?? null,
    brush.target() === "bucket",
  );
}
function brushAt(e) {
  const a = drag,
    prev = a.last || e;
  brushPointer = e;
  a.last = e;
  const dx = e.clientX - prev.clientX,
    dy = e.clientY - prev.clientY;
  const steps = Math.max(
    1,
    Math.ceil(Math.hypot(dx, dy) / Math.max(4, scale / 3)),
  );
  let changed = false;
  for (let i = 1; i <= steps; i++) {
    const q = brushTarget(
      {
        clientX: prev.clientX + (dx * i) / steps,
        clientY: prev.clientY + (dy * i) / steps,
      },
      a.target,
      e,
    );
    if (!q || a.seen.has(q.key)) continue;
    a.seen.add(q.key);
    const { hit, wall, cover } = q;
    if (wall) {
      if (paintWallCell(hit, wall.f, wall.run, wall.along, a.color, true))
        changed = true;
      if (a.finish)
        for (let u = wall.run.min + 0.5; u < wall.run.max; u++)
          if (setFinish(hit, wall.f, wall.run, u, a.finish)) changed = true;
    } else if (cover) {
      if (paintArea(hit, cover.f, cover.t, a.color)) changed = true;
    } else if (a.target === "bucket") {
      if (paintBuilding(hit, a.color)) changed = true;
      if (a.finish && (hit.wallTexture !== a.finish || hit.wallFinishes)) {
        hit.wallTexture = a.finish;
        delete hit.wallFinishes;
        changed = true;
      }
    } else if ((hit.paintColor ?? null) !== a.color) {
      const dest = edit(hit);
      if (a.color === null) delete dest.paintColor;
      else dest.paintColor = a.color;
      changed = true;
    }
  }
  if (changed) {
    a.changed = true;
    render();
  }
  previewBrush(e);
}
duskButton.id = "dusk";
duskButton.setAttribute("aria-pressed", "false");
const maps = installMaps({
  current: () => m,
  key,
  uid,
  replace,
  download,
  sample,
  rename(name) {
    m.name = name;
    save(null, false);
  },
});
btn(el("brand"), House, "Maps", maps, "Maps");
btn(el("actions"), CircleHelp, "Help and map files", () =>
  $("dialog").showModal(),
);
function download() {
  let a = document.createElement("a");
  a.href = URL.createObjectURL(
    new Blob([state()], { type: "application/json" }),
  );
  a.download = m.name + ".json";
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}
btn(el("actions"), Download, "Export map", download, "Export").className =
  "primary";
btn($("dialog header"), X, "Close", () => $("dialog").close());
function replace(v) {
  const prev = state();
  v = alignTown(v);
  try {
    localStorage.setItem("hearth.slot." + m.mapId, prev);
    localStorage.setItem(key, JSON.stringify(v));
  } catch {
    return false;
  }
  groupIds.clear();
  selectedWall = null;
  selectedCover = null;
  history = [];
  redo = [];
  m = v;
  $("dialog").close();
  el("maps").close();
  reset();
  save(null, false);
  return true;
}
btn(el("files"), Upload, "Open map", () => $("[type=file]").click(), "Open");
btn(el("files"), House, "Demo town", () => maps("demo"), "Demo town");
btn(el("files"), SquarePlus, "New map", () => maps("new"), "New map");
$("[type=file]").onchange = async (e) => {
  try {
    let v = JSON.parse(await e.target.files[0].text());
    if (
      !v.b.every(
        (b) =>
          specs[b.type] &&
          fits(b, v.b) &&
          b.w <= 32 &&
          b.d <= 32 &&
          b.floors >= 1 &&
          b.floors <= 6,
      ) ||
      !v.p.every(
        (p) => propTypes.includes(p.type) || isFort(p.type) || aquatic(p.type),
      ) ||
      (v.water !== undefined &&
        (!Array.isArray(v.water) ||
          !v.water.every(
            (t) => Number.isFinite(t.x) && Number.isFinite(t.z),
          ))) ||
      !v.mods ||
      !v.offsets
    )
      throw Error();
    if (
      v.creatures &&
      (!Array.isArray(v.creatures) ||
        v.creatures.length > 24 ||
        !v.creatures.every(
          (a) =>
            groups.Creatures.includes(a.type) &&
            Number.isFinite(a.x) &&
            Number.isFinite(a.z) &&
            typeof a.id === "string",
        ) ||
        new Set(v.creatures.map((a) => a.id)).size !== v.creatures.length)
    )
      throw Error();
    if (
      v.npcs &&
      (!Array.isArray(v.npcs) ||
        v.npcs.length > 12 ||
        !v.npcs.every(
          (a) =>
            a.type === "villager" &&
            Number.isFinite(a.x) &&
            Number.isFinite(a.z) &&
            typeof a.id === "string",
        ) ||
        new Set([...v.npcs, ...(v.creatures || [])].map((a) => a.id)).size !==
          v.npcs.length + (v.creatures?.length || 0))
    )
      throw Error();
    if (
      v.drops !== undefined &&
      (!Array.isArray(v.drops) ||
        !v.drops.every(
          (d) =>
            typeof d?.id === "string" &&
            Number.isFinite(d.x) &&
            Number.isFinite(d.z) &&
            groups.Items.includes(d.key),
        ) ||
        new Set(v.drops.map((d) => d.id)).size !== v.drops.length)
    )
      throw Error();
    if (v.colony) {
      const c = v.colony;
      const point = (p) => Number.isFinite(p?.x) && Number.isFinite(p?.z);
      const bag = (o) =>
        ["grain", "wood", "meat"].every(
          (k) => Number.isSafeInteger(o?.[k]) && o[k] >= 0,
        ) &&
        ["axe", "hoe", "bow", ...armorKeys].every(
          (k) =>
            o[k] === undefined || (Number.isSafeInteger(o[k]) && o[k] >= 0),
        );
      if (
        ![0, 1, 2, 3].includes(c.speed) ||
        !Number.isFinite(c.minutes) ||
        !bag(c.stock) ||
        !point(c.store) ||
        !Array.isArray(c.plots) ||
        !c.plots.every(
          (p) =>
            point(p) && Number.isFinite(p.growth) && typeof p.id === "string",
        ) ||
        ![c.hunt, c.chop].every(
          (a) => Array.isArray(a) && a.every((id) => typeof id === "string"),
        ) ||
        !Array.isArray(v.npcs) ||
        !v.npcs.every(
          ({ sim: s }) =>
            !s ||
            (bag(s.inventory) &&
              s.skills &&
              s.priority &&
              Number.isFinite(s.hunger) &&
              Number.isFinite(s.energy)),
        )
      )
        throw Error();
    }
    if (
      v.sand &&
      (!Array.isArray(v.sand) ||
        !v.sand.every((a) => Number.isFinite(a.x) && Number.isFinite(a.z)))
    )
      throw Error();
    v.mapId = uid();
    if (!replace(v)) msg("Storage full. Export the current map first.");
  } catch {
    msg("Could not open this map");
  }
  e.target.value = "";
};
el("layers").insertAdjacentHTML("afterbegin", icon(Layers));
$("select[aria-label='Visible floor']").onchange = (e) => {
  level = +e.target.value;
  const b = get(sel);
  if (b?.w) activate(b, top(b), level >= 0 && level < b.floors);
  render();
};
btn(el("zoom"), Minus, "Zoom out", () => magnify(zoom / 1.16));
let pct = btn(el("zoom"), null, "Zoom to 100%", () => magnify(1));
btn(el("zoom"), Plus, "Zoom in", () => magnify(zoom * 1.16));
bar(el("zoom"));
const planButton = btn(
  el("zoom"),
  PanelsTopLeft,
  "Toggle plan view (T)",
  togglePlan,
);
btn(el("zoom"), MapIcon, "Map overview", () => {
  if (drag || sectionEdit) return;
  stopWheel();
  cx = cz = 0;
  if (!plan) {
    pitch = 1.16;
    yaw = 0;
  }
  const width = innerWidth - 2 * shift;
  const target =
    Math.min(width * 0.91, innerHeight * 0.78) /
    ((Number.isInteger(m.size) ? clamp(m.size, 44, 200) : 44) + 4);
  magnify(target / Math.min(width / 39, innerHeight / 29));
});
btn(el("zoom"), Scan, "Reset view", reset);
let collapse = btn($("#library header"), ChevronUp, "Toggle library", () => {
  $("section").hidden = !$("section").hidden;
  collapse.innerHTML = icon($("section").hidden ? ChevronDown : ChevronUp);
  render();
});
$("footer").innerHTML = icon(GripVertical) + " Drag onto the map to place";
function roofRaiseHint(patch) {
  return patch.top || Math.min(patch.t.w, patch.t.d) < 2
    ? "Join an existing room or select at least 2 × 2 tiles"
    : "Leave a walkable terrace between rooms with space for both doors";
}
function changeRoofHeight(direction) {
  const patch = selectedCover;
  if (!patch) return false;
  const b = get(patch.id),
    f = patch.f;
  let addedAccess = false;
  const next = roofArrowAction(b, patch, direction, m.b, () => {
    addedAccess = true;
  });
  if (!next) return false;
  const i = direction > 0 ? f : f - 1;
  if (
    direction < 0 &&
    m.p.some((p) => p.parent === b.id && p.f === i && inside(patch.t, p.x, p.z))
  )
    return false;
  // Reapply painted areas in world coordinates after a footprint change.
  for (let j = 1; j < next.floors; j++) {
    if (
      (direction > 0 && j === i && addedAccess) ||
      !b.sectionCovers?.[j] ||
      (next.x === b.x && next.z === b.z && j !== i && j !== i + 1)
    )
      continue;
    next.sectionCovers = { ...next.sectionCovers };
    delete next.sectionCovers[j];
    for (const prev of coverTiles(b, j))
      for (const t of setback(next, j)) {
        const area = intersection(prev, t);
        if (area)
          setCover(next, j, area, isDeck(b, j, prev), coverStyle(b, j, prev));
      }
  }
  refitEntries(b, next);
  rebaseFinishes(b, next);
  m.b[m.b.indexOf(b)] = next;
  if (addedAccess && !drag) msg("Added a connecting terrace for access");
  const plane = f + direction;
  if (!plane) {
    selectedCover = null;
    activate(next, 0);
    return true;
  }
  selectedCover = {
    id: b.id,
    f: plane,
    t: patch.t,
    top: plane === next.floors,
  };
  activate(next, Math.min(plane, next.floors - 1));
  return true;
}
function roofButtons(dots, b, patch) {
  const { x, z, w, d } = patch.t;
  const y = patch.f * H + 0.28;
  const corners = [
    [-1, -1],
    [1, -1],
    [1, 1],
    [-1, 1],
  ].map(([i, j]) => project(x + (i * w) / 2, y, z + (j * d) / 2, b));
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.style.cssText =
    "position:absolute;inset:0;width:100%;height:100%;pointer-events:none;overflow:visible";
  const poly = document.createElementNS(svg.namespaceURI, "polygon");
  const shape = roofOutline(
    pickables,
    patch,
    H,
    project,
    get(patch.id),
    baseY(get(patch.id)),
  );
  poly.setAttribute("points", shape.points);
  const lines = document.createElementNS(svg.namespaceURI, "path");
  lines.setAttribute("d", shape.grid);
  lines.style.cssText =
    "fill:none;stroke:#fff8be;stroke-width:1.3;filter:drop-shadow(0 1px 1px #39251388)";
  svg.append(lines);
  poly.style.cssText =
    "stroke:#ffdf38;stroke-width:2.5px;stroke-linejoin:round;fill:#ffdf3829;filter:drop-shadow(0 1px 1px #39251388)";
  svg.append(poly);
  dots.append(svg);
  const right = clamp(
    Math.max(...corners.map((p) => p.x)) + 23,
    30,
    innerWidth - 32,
  );
  const heights = shape.points.split(" ").map((p) => Number(p.split(",")[1]));
  const mid = clamp(
    (Math.min(...heights) + Math.max(...heights)) / 2,
    124,
    Math.max(125, innerHeight - 205),
  );
  const badge = document.createElement("span");
  badge.textContent = w + " × " + d;
  badge.style.cssText =
    "position:absolute;transform:translate(-50%,-50%);font-size:12px;font-weight:900;border-radius:9px;background:#18463fee;color:white;padding:3px 7px;pointer-events:none;left:" +
    right +
    "px;top:" +
    mid +
    "px";
  dots.append(badge);
  if (drag || patch.interior) return;
  for (const dir of [1, -1]) {
    const arrow = btn(
      dots,
      dir > 0 ? ChevronUp : ChevronDown,
      dir > 0 ? "Raise section" : "Lower section",
      () => {
        const before = state();
        if (changeRoofHeight(dir)) {
          if (level >= 0 && level < selectedCover?.f) {
            level = 6;
            $("select[aria-label='Visible floor']").value = 6;
          }
          save(before);
        } else
          msg(
            dir > 0
              ? roofRaiseHint(patch)
              : "Keep a connected floor and clear the selected area",
          );
      },
    );
    arrow.className = "roof-arrow";
    arrow.style.cssText =
      "left:" +
      right +
      "px;top:" +
      (mid - dir * 31) +
      "px;width:32px;height:32px;cursor:pointer";
    arrow.disabled =
      dir > 0 ? patch.f >= 6 : patch.f === 1 && w * d >= bounds(b, 0).area;
  }
}
function ui() {
  colony?.updateBar();
  refreshPaper();
  back.disabled = !history.length;
  next.disabled = !redo.length;
  toggle.classList.toggle("active", grid);
  planButton.classList.toggle("active", !!plan);
  planButton.setAttribute("aria-pressed", String(!!plan));
  pct.textContent = Math.round(zoom * 100) + "%";
  let p = el("selection"),
    v = get(sel);
  const current = v?.w ? selectedFloor(v) : 0;
  const selectedRoof = roofSelection(v);
  const section = selectedRoof?.t;
  const coverLevel = selectedRoof?.f ?? current;
  floorUI(
    section
      ? {
          ...v,
          terraces: { [current]: isDeck(v, coverLevel, section) },
          roofStyles: { [current]: coverStyle(v, coverLevel, section) },
          sectionSelected: true,
        }
      : v?.w
        ? v
        : null,
    current,
    !!section || (!!v?.w && setback(v, current).length > 0),
    (i) => selectFloor(v, i),
    (enabled) =>
      change((b) => {
        setCover(b, coverLevel, section, enabled);

        if (!enabled)
          for (const p of m.p.filter(
            (p) =>
              p.parent === b.id &&
              p.f === coverLevel &&
              (!section || inside(section, p.x, p.z)) &&
              !onTerrace(b, coverLevel, p.x, p.z) &&
              !contains(b, coverLevel, p.x, p.z),
          ))
            settle(p, floorAt(b, current), p.x, p.z, false);
      }),
    (style) =>
      change((b) => {
        setCover(b, coverLevel, section, false, style);
      }),
    (style) =>
      change((b) => {
        b.crown = style;
        if (b.sectionCovers) delete b.sectionCovers[b.floors];
        if (roof(b) < 0.5) {
          level = 6;
          $("select[aria-label='Visible floor']").value = level;
        }
      }),
  );
  if (selectedNpc() && !plan) {
    p.hidden = false;

    p.replaceChildren();
    const label = document.createElement("strong");
    label.textContent =
      "Villager " + (m.npcs.findIndex((n) => n.id === sel) + 1);
    p.append(label);
    btn(
      p,
      null,
      "Control villager",
      () => enterNpc(sel),
      "Control · K",
    ).className = "primary";
    const resident = selectedNpc();
    label.textContent = resident.sim?.name || label.textContent;
    btn(
      p,
      Backpack,
      "Open backpack",
      () => colony.inventory(resident.id),
      "Pack · Tab",
    );
    btn(
      p,
      null,
      "Place items",
      () => {
        if ($("section").hidden) collapse.click();
        togglePaper(false);
        tab("Items");
      },
      "Items",
    );
    if (resident.stay) {
      if (resident.f) label.textContent += " · Floor " + (resident.f + 1);
      btn(
        p,
        null,
        "Resume roaming",
        () => {
          const before = state();
          delete resident.stay;
          if (resident.rest) {
            resident.x = resident.rest.x;
            resident.z = resident.rest.z;
            delete resident.rest;
          }
          save(before, false);
        },
        "Resume roaming",
      );
    }
    btn(p, Trash2, "Delete villager", () => removeNpc(sel), "Delete");
    btn(p, X, "Deselect", cancel);
    return;
  }
  if (selectedWall && selectedWall.id === sel) {
    p.hidden = false;

    p.replaceChildren();
    const label = document.createElement("strong");
    label.textContent =
      "Wall · " +
      selectedWall.width +
      (selectedWall.width === 1 ? " tile" : " tiles");
    p.append(label);
    bar(p);
    btn(p, SwatchBook, "Open wallpaper", () => togglePaper(true), "Wallpaper");
    btn(p, null, "Change selected wall finish", cycleTexture, "Finish · Y");
    btn(p, House, "Select whole building", () => {
      selectedWall = null;
      render();
    });
    btn(p, X, "Deselect", cancel);
    return;
  }
  const roofPatch = roofSelection(v);
  if (roofPatch) {
    p.hidden = false;

    p.replaceChildren();
    const label = document.createElement("strong");
    label.textContent =
      (isDeck(v, roofPatch.f, roofPatch.t) ? "Terrace" : "Roof") +
      " · " +
      roofPatch.t.w +
      " × " +
      roofPatch.t.d;
    p.append(label);
    bar(p);
    btn(
      p,
      SwatchBook,
      "Roof textures",
      () =>
        togglePaper(
          true,
          isDeck(v, roofPatch.f, roofPatch.t) ? "floor" : "roof",
        ),
      "Textures",
    );
    btn(p, null, "Cycle roof color", cycleTexture, "Color · Y");
    btn(
      p,
      House,
      "Select whole building",
      () => {
        selectedCover = null;
        render();
      },
      "Whole building",
    );
    btn(p, X, "Deselect", cancel);
    return;
  }
  const selectedPart = currentDetail();
  if (selectedPart) {
    p.hidden = false;

    p.replaceChildren();
    const d = selectedPart,
      label = document.createElement("strong");
    label.textContent = d.corner
      ? "Corner · " + cornerStyle(v, d.f, d.x, d.z)
      : "Floor " + (d.f + 1) + " · " + d.t.w + " × " + d.t.d;
    p.append(label);
    bar(p);
    if (d.interior)
      btn(
        p,
        SwatchBook,
        "Floor textures",
        () => togglePaper(true, "floor"),
        "Textures",
      );
    if (d.corner)
      btn(p, null, "Cycle corner (Y)", cycleTexture, "Next shape · Y");
    else
      btn(
        p,
        null,
        "Select objects in tiles",
        () => selectContents(d),
        "Select objects",
      ).disabled = !contents(d).length;
    btn(p, House, d.loose ? "Select wall" : "Select whole building", () => {
      detail = null;
      render();
    });
    btn(p, X, "Deselect", cancel);
    return;
  }
  if (groupIds.size) {
    p.hidden = false;

    p.replaceChildren();
    const label = document.createElement("strong");
    label.textContent = groupIds.size + " selected";
    p.append(label);
    bar(p);
    if (
      [...groupIds].every(
        (id) =>
          wallFamily(get(id)?.type) &&
          wallFamily(get(id)?.type) === wallFamily(wallTarget()?.type),
      )
    )
      btn(
        p,
        null,
        "Select all matching walls (Ctrl+A)",
        selectWalls,
        "All walls",
      );
    btn(p, Copy, "Copy group", copySelected, "Copy");
    btn(p, Trash2, "Delete group", remove);
    btn(p, X, "Deselect", cancel);
    return;
  }
  p.hidden = !v;

  if (!v) return;
  p.replaceChildren();
  if (v.door) {
    const label = document.createElement("strong");
    label.textContent =
      (v.b ? "Shared door" : "Door") + " · Floor " + (v.f + 1);
    p.append(label);
    bar(p);
    btn(p, House, "Select building", () => {
      sel = v.parent;
      activate(get(sel), v.f);
      render();
    });
    btn(p, Trash2, "Delete", remove);
    btn(p, X, "Deselect", cancel);
    return;
  }
  if (v.window) {
    let title = document.createElement("strong");
    title.textContent = "Window · Floor " + (v.f + 1);
    p.append(title);
    bar(p);
    for (const [value, label, tip] of [
      ["window", "Closed", "Closed window"],
      ["casement", "Open", "Open window"],
      ["curtains", "Curtains", "Curtains"],
    ]) {
      const option = btn(
        p,
        null,
        tip,
        () =>
          change((win) =>
            editWindow(get(win.parent), win.f, win.run, win.slot, {
              style: value,
            }),
          ),
        label,
      );
      option.classList.toggle("active", v.style === value);
    }
    bar(p);
    btn(p, House, "Select building", () => {
      sel = v.parent;
      activate(get(sel), v.f);
      render();
    });
    btn(p, Trash2, "Delete", remove);
    btn(p, X, "Deselect", cancel);
    return;
  }
  let title = document.createElement("strong");
  title.textContent =
    name(v.type) +
    (v.w
      ? "  ·  " + floorAt(v, current).w + " × " + floorAt(v, current).d + " m"
      : "");
  if (v.w && complex(v, current))
    title.textContent = name(v.type) + " · " + bounds(v, current).area + " m²";
  if (furniture(v)) {
    const [w, d] = worldSize(v);
    title.textContent +=
      " · " + Number(w.toFixed(2)) + " × " + Number(d.toFixed(2)) + " m";
    title.title = "Alt + drag an edge to resize";
  }
  p.append(title);
  bar(p);
  if (v.w && v.type !== "forttower") finishMenu(p, v);
  if (wallFamily(v.type))
    btn(
      p,
      null,
      "Select all matching walls (Ctrl+A)",
      selectWalls,
      "All walls",
    );
  if (v.w)
    btn(p, Eye, "Look inside", () => {
      cx = v.x;
      cz = v.z;
      selectedCover = null;
      level = current;
      activate(v, current, true);
      cx = floorAt(v, current).x;
      cz = floorAt(v, current).z;
      $("select[aria-label='Visible floor']").value = level;
      plan = null;
      pitch = 0.94;
      magnify(2.1);
      let distance = (baseY(v) + level * H + 1 - 2.4) / Math.tan(pitch);
      cx -= Math.sin(yaw) * distance;
      cz -= Math.cos(yaw) * distance;
      render();
    });
  if (v.w) {
    if (
      v.floors > 1 &&
      Array.from(
        { length: v.floors - 1 },
        (_, i) => supportPoints(v, i + 1).length,
      ).some(Boolean)
    ) {
      btn(
        p,
        Columns3,
        v.noPosts ? "Show corner columns" : "Hide corner columns",
        () =>
          change((b) => {
            b.noPosts = !b.noPosts;
          }),
      ).classList.toggle("active", !v.noPosts);
    }
    {
      const floors = (step) =>
        change((b) => {
          if (stepFloor(b, step)) selectFloor(b, selectedFloor(b));
        });
      btn(
        p,
        Minus,
        floorHighlighted ? "Remove selected floor" : "Remove top floor",
        () => floors(-1),
        "Remove floor",
      ).disabled = v.floors <= 1;
      let n = document.createElement("span");
      n.textContent = v.floors + (v.floors === 1 ? " floor" : " floors");
      p.append(n);
      btn(
        p,
        Plus,
        "Add floor",
        () => floors(1),
        current < v.floors - 1 ? "Add above " + (current + 1) : "Add floor",
      ).disabled = v.floors >= 6;
    }
    bar(p);
  }
  const stove =
    v.w &&
    items.find(
      (o) =>
        o.parent === v.id && (o.type === "woodstove" || o.type === "chimney"),
    );
  if (stove) {
    btn(
      p,
      null,
      stove.type === "chimney" ? "Show chimney" : "Show wood stove",
      () => {
        plan = null;
        pitch = 1.04;
        zoom = 2.5;
        selectFloor(v, stove.f, stove.id, stove);
      },
      stove.type === "chimney" ? "Show chimney" : "Show stove",
    );
    bar(p);
  }
  if (
    v.type === "woodstove" ||
    v.type === "chimney" ||
    (v.w && smoke.has(v.id))
  ) {
    const density = document.createElement("select");
    density.title = "Chimney smoke";
    density.setAttribute("aria-label", density.title);
    for (const label of ["Auto", "Light", "Heavy", "Off"])
      density.add(new Option("Smoke · " + label, label));
    density.value = v.smoke || "Auto";
    density.onchange = () =>
      change((obj) => {
        obj = edit(obj);
        if (density.value === "Auto") delete obj.smoke;
        else obj.smoke = density.value;
      });
    p.append(density);
    bar(p);
  }
  if (evening.supports(v.type)) {
    const glow = document.createElement("select");
    glow.id = "propGlow";
    glow.title = "Glow color";
    glow.setAttribute("aria-label", glow.title);
    for (const [value, label] of [
      ["", ["lamp", "lantern"].includes(v.type) ? "Glow · Auto" : "Glow · Off"],
      ["cyan", "Glow · Cyan"],
      ["amber", "Glow · Amber"],
      ["rose", "Glow · Rose"],
    ])
      glow.add(new Option(label, value));
    glow.value = v.glow ?? (v.type === "woodstove" ? "amber" : "");
    glow.onchange = () =>
      change((obj) => {
        const target = edit(obj);
        if (glow.value || v.type === "woodstove") target.glow = glow.value;
        else delete target.glow;
      });
    p.append(glow);
    bar(p);
  }
  if (v.type === "wall" && v.fitting)
    btn(
      p,
      DoorOpen,
      "Remove fitting",
      () =>
        change((obj) => {
          delete obj.fitting;
          delete obj.reverse;
        }),
      "Clear " + v.fitting,
    );
  btn(p, RotateCw, "Rotate (R)", rotate);
  if (v.flight) {
    const [first, last] = ladderRange(get(v.parent), v.f);
    title.textContent = name(v.type) + " · " + (first + 1) + " ↔ " + (last + 2);
    const b = get(v.parent),
      up = top(b) === v.f;
    btn(
      p,
      up ? ChevronUp : ChevronDown,
      "Inspect other end",
      () => selectFloor(b, up ? v.f + 1 : v.f, v.stair ? null : v.id),
      up ? "Opening" : "Base",
    );
    btn(p, House, "Select building", () => {
      sel = v.parent;
      render();
    });
  } else btn(p, Trash2, "Delete", remove);
  btn(p, X, "Deselect", cancel);
}
function thumb(t) {
  let animal;
  let v = create(t, 0, 0),
    s = specs[t],
    h = s ? (s[2] ? s[2] * H + 2 : 1) : 1;
  if (s) {
    items = layout(v, 0).map((p) => ({ ...p, parent: v.id, f: 0 }));
    building(v);
  } else if (isActor(t)) {
    animal = wildlife.thumbnail(t);
    world.add(animal);
  } else if (groups.Water.includes(t)) {
    if (t === "erase") piece("soft", 0xb0c97a, 0, 0, 0, 1, 0.08, 1);
    else {
      drawWater([{ x: 0, z: 0 }], model, false);
      if (aquatic(t)) outside(v);
    }
  } else outside(v);
  flush();
  let bounds = new T.Box3().setFromObject(animal || layer),
    c = bounds.getCenter(new T.Vector3()),
    extent = bounds.getSize(new T.Vector3()),
    size = Math.max(extent.x, extent.z, extent.y) * 0.72;
  let camera = new T.OrthographicCamera(-size, size, size, -size, 0.01, 100);
  camera.position.copy(c).add(new T.Vector3(8, s && !s[2] ? 22 : 10, 15));
  camera.lookAt(c);
  renderer.render(world, camera);
  if (animal) {
    world.remove(animal);
    animal.children.forEach((c) => c.material.dispose());
  }
  let url = canvas.toDataURL();
  clear();
  return url;
}
let thumbs = {};
const looseItems = new T.Group();
world.add(looseItems);
let itemGround, makeItem;
const groundModels = new Map();
function renderDrops() {
  itemGround = null;
  const remaining = new Set(groundModels.keys());
  for (const { id, x, z, key } of m.drops || []) {
    if (!groups.Items.includes(key)) continue;
    let item = groundModels.get(id);
    if (item?.userData.dropKey !== key) {
      if (item) looseItems.remove(item);
      item = makeItem(key);
      item.userData.dropKey = key;
      looseItems.add(item);
      groundModels.set(id, item);
    }
    remaining.delete(id);
    item.position.set(x, elevation(m, x, z) + 0.045, z);
  }
  for (const id of remaining) {
    looseItems.remove(groundModels.get(id));
    groundModels.delete(id);
  }
}
function clearDrop(x, z) {
  return (
    !(m.drops || []).some((d) => d.x === x && d.z === z) &&
    (itemGround ??= habitat(m)).clear(x, z, 0.16)
  );
}
function placeDrop(e, key) {
  const { x, z } = waterCell(terrainPoint(e));
  if (!clearDrop(x, z)) return msg("Choose a free ground tile");
  const before = state();
  (m.drops ??= []).push({ id: uid(), key, x, z });
  save(before, false);
}
function itemMenu(tiles) {
  for (const key of groups.Items) {
    const label = key[0].toUpperCase() + key.slice(1);
    const b = btn(tiles, null, "Place " + label, () => choose(key), label);
    b.dataset.t = key;
    b.className = "dropItem";
    b.prepend(lootArt(key));
    b.onpointerdown = (e) => {
      if (e.button) return;
      choose(key);
      drag = { kind: "dropItem", type: key };
    };
  }
  $("footer").textContent = "Place on ground · E to pick up";
}
function tab(k) {
  choose(null);
  for (let a of $("nav").children)
    a.classList.toggle("on", a.textContent === k);
  let tiles = el("tiles");
  tiles.replaceChildren();
  if (k === "Items") return itemMenu(tiles);
  if (k === "Doors") {
    $("footer").textContent = "";
    return doorLibrary(
      tiles,
      thumbs.entry,
      (t) => toggleDoor(true, t),
      placeEntry,
      thumbs.window,
      previewOpening,
    );
  }
  for (let t of groups[k]) {
    let b = btn(tiles, null, name(t), () => {
      choose(t);
      if (propTypes.includes(t)) {
        sel = null;
        render();
      }
    });
    b.dataset.t = t;
    b.innerHTML = '<img draggable=false src="' + thumbs[t] + '">' + name(t);
    b.onpointerdown = (e) => {
      if (e.button !== 0) return;
      if (e.button) return;
      choose(t);
      if (isActor(t)) {
        drag = { kind: "creature", type: t };
        return;
      }
      if (groups.Water.includes(t)) return startPaint(e, true);
      drag = {
        kind: "new",
        x: e.clientX,
        z: e.clientY,
        start: plane(e),
        y: 0,
        temp: create(t, 0, 0, turn),
        before: state(),
      };
    };
  }
  if (k === "Creatures" || k === "NPC") {
    const list = document.createElement("div");
    list.id = "creatureList";
    list.dataset.field = k === "NPC" ? "npcs" : "creatures";
    tiles.append(list);
    refreshCreatures();
    $("footer").textContent = "Click or drag to spawn";
  }
  if (k === "Props")
    $("footer").textContent = "Click to paint · Drag to place one";
  if (k === "Defense")
    $("footer").textContent = "Drag a tower or paint palisades";
  el("library").scrollTop = 0;
}
let wildlife, colony;
const syncWeather = installWeather({
  wildlife: (state, time) => {
    wildlife?.draw(m, state, time, colony);
    updateMarker();
  },
  canvas,
  actions: el("actions"),
  btn,
  icon,
  sun,
  sky,
  view: () => ({
    yaw,
    pitch,
    scale,
    cx,
    cz,
    project,
    plan,
    dusk: duskButton.getAttribute("aria-pressed") === "true",
    placed: !!m.creatures?.length || !!m.npcs?.length,
    water: !!m.water?.length,
    busy: !!(pilot || held.size || wheelFrame || drag?.moved),
  }),
  redraw: () => evening.draw(cam),
});
el("weatherPanel").insertAdjacentHTML(
  "beforeend",
  '<label style="display:flex;align-items:center;justify-content:space-between;margin-top:12px;font-size:13px;font-weight:bold">Pixel shader · P<select id="pixelStyle" style="font:inherit;color:inherit;border:1px solid #deded0;border-radius:8px;padding:7px;background:#fffef8"><option value="0">Original</option><option value="2">Fine · 2 px</option><option value="3">Chunky · 3 px</option></select></label>',
);
const pixelSelect = el("pixelStyle");
function cyclePixels() {
  pixelSelect.selectedIndex = (pixelSelect.selectedIndex + 1) % 3;
  pixelSelect.onchange();
}
pixelSelect.onchange = () => {
  evening.setPixels(Number(pixelSelect.value));
  draw();
};
const loader = new GLTFLoader();
const faunaReady = loader.loadAsync(fauna);

Promise.all(
  [
    kit,
    supportKit,
    waterKit,
    wallKit,
    forestKit,
    sedge,
    palisadeKit,
    fortKit,
    fortParts,
    chestKit,
    lanternKit,
    curveKit,
    earthKit,
    rockKit,
    stoveKit,
  ].map((url) => loader.loadAsync(url)),
).then(async (kits) => {
  await Promise.all([wallsReady, waterReady]);
  for (const g of kits)
    for (let a of g.scene.children) {
      if (g === kits.at(-1) && a.name.startsWith("stove_"))
        a.name = "wood" + a.name;
      if (/^pix(chest|lantern)_/.test(a.name)) {
        const key = a.name.startsWith("pixchest") ? "chest" : "lantern";
        a.name = key + "_" + a.material.color.getHexString() + "_" + a.name;
        (models[key] ??= []).push(a);
      } else if (a.name.includes("_"))
        (models[a.name.split("_")[0]] ??= []).push(a);
      else shapes[a.name] = a.geometry.clone().applyMatrix4(a.matrix);
    }
  models.chimneyshaft = models.chimney.filter((a) =>
    a.name.includes("_bf7653_"),
  );
  const animals = (await faunaReady).scene;
  for (const kit of await Promise.all([
    loader.loadAsync(hawkKit),
    loader.loadAsync(villagerKit),
    loader.loadAsync(axeKit),
  ]))
    animals.add(...[...kit.scene.children]);
  makeItem = await loadKit(loader, animals);
  let pendingDoors = false;
  wildlife = createWildlife(
    world,
    animals,
    npcActions,
    () => {
      if (pendingDoors) return;
      pendingDoors = true;
      requestAnimationFrame(() => {
        pendingDoors = false;
        if (!drag) render();
      });
    },
    (a) => {
      const floor = a.actions?.nav.floor;
      if (!floor) return true;
      if (pilot?.inside && pilot.inside === a.actions.inside(a.x, a.z))
        return floor <= (pilot.floor ?? 0);
      return opacity(floor) > 0.5;
    },
  );
  renderer.setSize(210, 210, false);
  preview = true;
  renderer.shadowMap.enabled = false;
  for (let k in groups) {
    btn($("nav"), null, k, () => tab(k), k);
    if (k !== "Items") for (let t of groups[k]) thumbs[t] = thumb(t);
  }

  preparePortraits(renderer, wildlife, makeItem);
  preview = false;
  renderer.shadowMap.enabled = true;
  btn(
    $("nav"),
    SwatchBook,
    "Wallpaper",
    () => togglePaper(true),
    "Wallpaper",
  ).id = "paperOpen";
  const backPaper = btn($("#library header"), ArrowLeft, "Back to assets", () =>
    togglePaper(false),
  );
  backPaper.id = "paperBack";
  backPaper.hidden = true;
  $("#library header").prepend(backPaper);
  tab("Buildings");

  const mount = document.createElement("button");
  el("actions").prepend(mount);
  colony = colonyManager({
    clearDrop,
    beforeSheet() {
      stopPan();
      stopWheel();
      setAlt(false);
      if (pilot) {
        pilot.keys.clear();
        pilot.guard = false;
        pilot.ride = null;
        pilot.jump = false;
      }
    },
    onFell,
    mount,
    canvas,
    world,
    uid,
    render,
    draw,
    project,
    icon,
    save,
    state,
    storageKey: key,
    view: () => ({
      m,
      pilot,
      wildlife,
      cx,
      cz,
      plan,
      busy: !!(
        colony?.sheetOpen ||
        drag ||
        sectionEdit ||
        preview ||
        el("maps").open ||
        $("dialog").open
      ),
    }),
    actions: npcActions,
    selected: () => selectedNpc()?.id,
    enter: enterNpc,
    leave: leaveNpc,
    habitat: () => habitat(m),
    ground: terrainPoint,
    pick,
    msg,
    reset: () => {
      cancel();
      terrain.close();
      brush.close();
      if (plan) togglePlan();
      setMode(0);
      wildlife.invalidateRoutes();
    },
  });
  updateGrass = scatter(world, models.sedge);
  meadow();
  window.onresize = () => {
    renderer.setSize(innerWidth, innerHeight);
    render();
  };
  window.onresize();
});
