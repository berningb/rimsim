import { Group, Mesh, MeshBasicMaterial } from "three";

const passThrough = () => {};
const variants = new Set(["window", "casement", "curtains"]);

export function createGhost(world, models) {
  const root = new Group();
  root.name = "Opening preview";
  root.visible = false;
  world.add(root);
  const materials = new Map(),
    assets = new Map();

  // Preserve the contrast between the Sculta frames, glazing and hardware.
  function material(name, valid) {
    const hex = parseInt(name.split("_")[1], 16);
    const light =
      0.3 * (hex >> 16) + 0.6 * ((hex >> 8) & 255) + 0.1 * (hex & 255);
    const tone = light < 85 ? 0 : light < 145 ? 1 : light < 200 ? 2 : 3;
    const color = (
      valid
        ? [0x005747, 0x00c999, 0x79ffe2, 0xecfff5]
        : [0x8f1022, 0xff3841, 0xff8871, 0xffe1d6]
    )[tone];
    if (!materials.has(color))
      materials.set(
        color,
        new MeshBasicMaterial({
          color,
          transparent: true,
          opacity: tone === 3 ? 0.94 : 0.77,
          depthWrite: false,
          depthTest: false,
          toneMapped: false,
        }),
      );
    return materials.get(color);
  }

  function asset(name, valid) {
    const key = name + ":" + valid;
    if (assets.has(key)) return assets.get(key);
    const group = new Group();
    group.renderOrder = 100;
    for (const source of models[name]) {
      const mesh = new Mesh(source.geometry, material(source.name, valid));
      mesh.matrixAutoUpdate = false;
      mesh.matrix.copy(source.matrix);
      mesh.raycast = passThrough;
      // These source parts are numbered from frame to foreground details.
      mesh.renderOrder = Number(source.name.split("_")[2]) || 0;
      group.add(mesh);
    }
    assets.set(key, group);
    return group;
  }
  function clear() {
    root.visible = false;
  }
  function show({
    type,
    style,
    x,
    y,
    z,
    r = 0,
    plan = false,
    valid = true,
    small = false,
  }) {
    const door = type === "door";
    const name = door ? "entry" : variants.has(style) ? style : "window";
    if (!models[name]?.length) return clear();
    const group = asset(name, !!valid);
    if (group.parent !== root) {
      root.clear();
      root.add(group);
    }
    root.position.set(x, y, z);
    root.rotation.y = (-r * Math.PI) / 2;
    const scale = door || small ? 1 : 0.93;
    const width = small ? 0.68 : door ? scale : 0.76;
    // In plan view turn the actual facade face-up, centred on the wall.
    const height = plan ? (door ? 0.39 : 0.52) : scale;
    group.rotation.x = plan ? -Math.PI / 2 : 0;
    group.scale.set(width, height, scale);
    group.position.set(
      0,
      plan ? 0.8 : door ? 0.14 : 0.15,
      plan ? height * (door ? 1.11 : 1.5) : small ? 0.11 : 0.01,
    );
    root.visible = true;
  }
  return { show, clear };
}
