const roofed = new Set([
  "cottage",
  "bakery",
  "inn",
  "shop",
  "studio",
  "tower",
  "forttower",
  "bastion",
]);

function stylePicker(id, visible, value, change) {
  const select = document.getElementById(id);
  select.parentElement.hidden = !visible;
  if (!visible) return;
  select.value = value || "hip";
  select.onchange = () => change(select.value);
  select.onkeydown = (event) => event.stopPropagation();
}

export function floorUI(
  b,
  f,
  hasSetback,
  onChoose,
  onTerrace,
  onStyle,
  onCrown,
) {
  const panel = document.getElementById("floorUI");
  panel.hidden = !b;
  if (!b) return;

  // Keep focus on the chosen button when the editor redraws the selection.
  const floors = document.getElementById("floorNumbers");
  const cover = document.getElementById("floorCover");
  while (floors.childElementCount > b.floors) floors.lastChild.remove();
  for (let i = 0; i < b.floors; i++) {
    let button = floors.children[i];
    if (!button) {
      button = document.createElement("button");
      button.dataset.floor = i;
      button.textContent = i + 1;
      button.title =
        i === 0 ? "Edit floor 1 (ground)" : "Edit floor " + (i + 1);
      button.setAttribute("aria-label", button.title);
      floors.append(button);
    }
    button.setAttribute("aria-pressed", i === f);
    button.onclick = () => onChoose(i);
  }

  cover.parentElement.hidden = !hasSetback;
  if (hasSetback) {
    for (const button of cover.children) {
      const terrace = button.dataset.cover === "terrace";
      button.setAttribute("aria-pressed", terrace === !!b.terraces?.[f]);
      button.onclick = () => onTerrace(terrace);
    }
  }
  stylePicker(
    "roofStyle",
    hasSetback && !b.terraces?.[f],
    b.roofStyles?.[f],
    onStyle,
  );
  stylePicker(
    "crownStyle",
    !b.sectionSelected && f === b.floors - 1 && roofed.has(b.type),
    b.crown,
    onCrown,
  );
}
