import { generateMap } from "./mapGen.js";
import { previewMap } from "./mapPreview.js";
export function installMaps({
  current,
  key,
  uid,
  replace,
  download,
  sample,
  rename,
}) {
  const d = document.getElementById("maps");
  d.innerHTML = `<header><h2>Maps</h2><button id="closeMaps" aria-label="Close maps">×</button></header>
 <div class="atlas"><aside><label>Current map<input maxlength="28" id="townName" aria-label="Map name"></label>
 <div class="mapActions"><button id="saveTown">Save</button><button id="exportTown">Export</button></div>
 <h3>Saved maps</h3><div id="slots"></div></aside>
 <article><header><h2 id="mapTitle"></h2><button id="newTown">New map</button></header>
 <div id="biomes"></div>
 <div class="terrainLayout"><canvas id="mapPreview" aria-label="Terrain preview"></canvas>
 <div id="tuning"><header><strong>Generation</strong><button id="defaults">Reset</button></header></div></div>
 <div id="census"></div>
 <div id="mapControls"><input id="newName" maxlength="28" aria-label="New map name"><button id="roll">Reroll</button><button id="play" class="primary">Play</button></div></article></div>
 <div role="status" id="mapStatus"></div>`;
  const $ = (id) => d.querySelector("#" + id);
  const status = (s) => ($("mapStatus").textContent = s);
  let draft, kind, creating;
  const kinds = ["Plains", "Highlands", "Beach", "River", "Blank"];
  let seed,
    frame = 0;
  const fields = [
    ["size", "Map size", 44, 200, 2, 140],
    ["trees", "Trees", 0, 200, 5, 100],
    ["rocks", "Rocks", 0, 200, 5, 100],
    ["hills", "Hills", 0, 200, 5, 100],
    ["water", "Water", 0, 200, 5, 0],
    ["animals", "Animals", 0, 24, 1, 12],
  ];
  const settings = {};
  const waterDefault = (k) => (k === "River" || k === "Beach" ? 100 : 0);
  const showValue = (id) => {
    const value = settings[id];
    const label =
      id === "size"
        ? value + " × " + value
        : id === "animals"
          ? String(value)
          : value + "%";
    const slider = $("tune-" + id);
    slider.value = value;
    slider.setAttribute("aria-valuetext", label);
    $("val-" + id).textContent = label;
  };
  function resetSettings() {
    for (const [id, , , , , initial] of fields) {
      settings[id] = id === "water" ? waterDefault(kind) : initial;
      showValue(id);
    }
  }
  function refresh() {
    cancelAnimationFrame(frame);
    frame = 0;
    if (!creating) return;
    if (kind === "Blank") draft.size = settings.size;
    else if (kind !== "Demo") draft = generateMap(kind, seed, { ...settings });
    display();
  }
  for (const [id, label, min, max, step] of fields) {
    const row = document.createElement("div");
    row.innerHTML =
      '<label for="tune-' +
      id +
      '">' +
      label +
      '</label><output id="val-' +
      id +
      '" for="tune-' +
      id +
      '"></output><input type="range" min="' +
      min +
      '" max="' +
      max +
      '" step="' +
      step +
      '" id="tune-' +
      id +
      '">';
    $("tuning").append(row);
    const slider = $("tune-" + id);
    slider.oninput = () => {
      settings[id] = slider.valueAsNumber;
      showValue(id);
      if (!frame) frame = requestAnimationFrame(refresh);
    };
    slider.onchange = () => {
      if (frame) refresh();
    };
  }
  $("defaults").onclick = () => {
    resetSettings();
    refresh();
  };
  function saved() {
    const slots = $("slots");
    slots.replaceChildren();
    const list = [current()];
    try {
      for (const k of Object.keys(localStorage).filter((k) =>
        k.startsWith("hearth.slot."),
      )) {
        const m = JSON.parse(localStorage.getItem(k));
        if (m.mapId !== current().mapId) list.push(m);
      }
    } catch {
      status("Browser storage unavailable. Use Export for backups.");
    }
    list.forEach((m, i) => {
      const b = document.createElement("button");
      b.textContent = m.name || "Untitled";
      b.title = b.textContent;
      b.dataset.map = m.mapId;
      b.onclick = () => {
        cancelAnimationFrame(frame);
        frame = 0;
        draft = m;
        creating = false;
        display();
      };
      slots.append(b);
    });
  }
  function display() {
    const live = !creating && draft.mapId === current().mapId;
    $("mapTitle").textContent = creating ? "Terraformer" : draft.name;
    $("biomes").hidden = $("newName").hidden = !creating;
    $("roll").hidden = !creating || !kinds.slice(0, 4).includes(kind);
    $("newTown").hidden = creating;
    $("tuning").hidden = !creating || kind === "Demo";
    d.classList.toggle("tunable", !$("tuning").hidden);
    for (const [id] of fields)
      $("tune-" + id).parentElement.hidden = kind === "Blank" && id !== "size";
    $("play").textContent = live ? "Resume" : "Play";
    for (const b of $("slots").children)
      b.classList.toggle("active", !creating && b.dataset.map === draft.mapId);
    for (const b of $("biomes").children)
      b.classList.toggle("active", b.textContent === kind);
    previewMap($("mapPreview"), draft);
    const n = draft.creatures?.length || 0;
    $("census").textContent = [
      Number.isInteger(draft.size) ? draft.size + " × " + draft.size : null,
      draft.seed != null ? "Seed " + draft.seed : null,
      draft.b.length ? draft.b.length + " buildings" : null,
      draft.p.filter((p) => ["tree", "pine"].includes(p.type)).length +
        " trees",
      draft.p.filter((p) => p.type === "rock").length + " rocks",
      (draft.water?.length || 0) + " water tiles",
      n + " animals",
      draft.npcs?.length ? draft.npcs.length + " villagers" : null,
    ]
      .filter(Boolean)
      .join("  ·  ");
    status(
      creating
        ? "Preview only. Play saves your current map and opens this one."
        : "Edits save automatically in this browser.",
    );
  }
  function generate(type, keepName = false) {
    cancelAnimationFrame(frame);
    frame = 0;
    creating = true;
    if (!keepName) {
      kind = type;
      resetSettings();
    } else if (kind !== type && settings.water === waterDefault(kind)) {
      settings.water = waterDefault(type);
      showValue("water");
    }
    kind = type;
    seed = crypto.getRandomValues(new Uint32Array(1))[0] % 1000000;
    draft =
      type === "Demo"
        ? sample()
        : type === "Blank"
          ? {
              name: "Untitled",
              size: settings.size,
              b: [],
              p: [],
              mods: {},
              offsets: {},
              creatures: [],
            }
          : generateMap(type, seed, { ...settings });
    if (
      !keepName ||
      !$("newName").value ||
      $("newName").value === $("newName").defaultValue
    )
      $("newName").value = draft.name + (draft.seed != null ? " " + seed : "");
    $("newName").defaultValue =
      draft.name + (draft.seed != null ? " " + seed : "");
    display();
  }
  for (const k of kinds) {
    const b = document.createElement("button");
    b.textContent = k;
    b.onclick = () => generate(k, true);
    $("biomes").append(b);
  }
  $("closeMaps").onclick = () => d.close();
  $("roll").onclick = () => generate(kind, true);
  $("newTown").onclick = () => generate("Plains");
  $("exportTown").onclick = download;
  $("saveTown").onclick = () => {
    const name = $("townName").value.trim() || "Untitled";
    rename(name);
    saved();
    display();
    try {
      localStorage.setItem(key, JSON.stringify(current()));
      status(name + " saved in this browser.");
    } catch {
      status("Storage full. Use Export to save a copy.");
    }
  };
  $("play").onclick = () => {
    if (frame) refresh();
    if (!creating && draft.mapId === current().mapId) return d.close();
    if (creating) {
      draft.mapId = uid();
      draft.name = $("newName").value.trim() || draft.name;
    }
    if (!replace(draft))
      status("Map switch cancelled. Browser storage is full.");
  };
  return (mode) => {
    document.querySelector("dialog").close();
    $("townName").value = current().name;
    saved();
    generate(mode === "demo" ? "Demo" : "Plains");
    d.showModal();
  };
}
