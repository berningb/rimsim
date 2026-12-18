import { lootArt } from "./lootArt.js";

const jobs = [
  ["chop", "Woodcutting", "axe"],
  ["farm", "Farming", "hoe"],
  ["hunt", "Hunting", "bow"],
  ["haul", "Hauling", "wood"],
];
const modes = ["any", "work", "sleep", "free"];
const goods = ["axe", "hoe", "bow", "wood", "grain", "meat"];
const cap = (key) => key[0].toUpperCase() + key.slice(1);
const css = `
#characterSheet .cs-ledger {
  display:grid; gap:10px; grid-template-columns:minmax(0,1fr); padding:9px;
  background:#23242f; border:1px solid #484855; font-variant-numeric:tabular-nums;
}
#characterSheet .cs-ledger .cs-scroll {overflow:auto;max-height:52dvh;scrollbar-width:thin;touch-action:auto}
#characterSheet .cs-ledger .cs-scroll * {touch-action:pan-x pan-y}
#characterSheet .cs-ledger table {border-spacing:0;width:100%;text-align:center;color:inherit;font:inherit}
#characterSheet .cs-ledger th,#characterSheet .cs-ledger td {padding:5px;border-bottom:1px solid #434452}
#characterSheet .cs-ledger thead th {position:sticky;top:0;z-index:2;background:#31313f;color:#f6d7a6}
#characterSheet .cs-ledger th:first-child {text-align:left;padding-left:12px;position:sticky;left:0;min-width:105px}
#characterSheet .cs-ledger thead th:first-child {z-index:3}
#characterSheet .cs-ledger tbody th {background:#242430;z-index:1}
#characterSheet .cs-ledger tr:nth-child(even) {background:#ffffff05}
#characterSheet .cs-ledger tbody tr:hover {background:#ffffff0c}
#characterSheet .cs-ledger tr.cs-current th {box-shadow:inset 3px 0 var(--gold);color:#ffdc91;background:#3b312b}
#characterSheet .cs-ledger canvas {display:inline-block;width:34px;vertical-align:middle;image-rendering:pixelated;margin-right:6px}
#characterSheet .cs-ledger button {min-width:30px;padding:3px 6px}
#characterSheet .cs-ledger button[data-job] {width:100%;max-width:108px;font-size:18px}
#characterSheet .cs-ledger [data-level="1"] {color:#a9fa8a;background:#2c4839;border-color:#658b61}
#characterSheet .cs-ledger [data-level="2"] {color:#ffe392;background:#51412a;border-color:#907644}
#characterSheet .cs-ledger [data-level="3"] {color:#ffac85;background:#4e3535;border-color:#8c564d}
#characterSheet .cs-ledger [data-level="4"] {color:#cec5eb;background:#383548;border-color:#706480}
#characterSheet .cs-ledger [data-level="0"] {color:#aaa7b7;background:#181822;font-size:14px}
#characterSheet .cs-ledger .cs-day tr :is(th,td):not(:first-child) {padding:4px 1px;font-size:13px}
#characterSheet .cs-ledger .cs-day button {width:100%;padding:0;min-width:26px}
#characterSheet .cs-ledger [data-mode="work"] {background:#79532a;color:#fff1c1}
#characterSheet .cs-ledger [data-mode="sleep"] {background:#454b82;color:#efebff}
#characterSheet .cs-ledger [data-mode="free"] {background:#246356;color:#c6ffda}
#characterSheet .cs-ledger .cs-day [aria-current=true] {box-shadow:inset 0 0 0 2px #ffce72;border-color:#ffce72}
#characterSheet .cs-ledger button:is(:hover,:focus-visible) {filter:brightness(1.3);border-color:#ffe7b3}
#characterSheet .cs-ledger .cs-key {display:flex;justify-content:center;gap:6px 12px;align-items:center;flex-wrap:wrap;font-size:14px}
#characterSheet .cs-ledger :where(.cs-key) b {padding:3px 8px;border:1px solid #656575;border-radius:2px}
#characterSheet .cs-ledger [data-mode="any"] {background:#353745}
#characterSheet .cs-ledger > small {text-align:center}
#characterSheet .cs-ledger .cs-stock td:last-child {white-space:nowrap}
#characterSheet .cs-ledger .cs-stock button {width:72px;margin:0 3px}
@media(max-width:700px) {
 #characterSheet .cs-ledger {padding:5px;font-size:13px}
 #characterSheet .cs-ledger th:first-child {min-width:75px;padding-left:6px}
 #characterSheet .cs-ledger canvas {display:block;margin:auto}
 #characterSheet .cs-ledger .cs-stock button {width:auto;margin:0 1px}
}
`;

export function createFullTabs(container, dispatch) {
  container.classList.add("cs-ledger");
  const style = document.createElement("style");
  style.textContent = css;
  const panel = document.createElement("div");
  panel.className = "cs-scroll";
  let previous;
  let lastValues;
  let refresh;

  function build(tab, people) {
    const day = tab === 2,
      stock = tab === 4;
    const title = document.createElement("h3");
    title.textContent = day
      ? "Daily schedule"
      : stock
        ? "Shared stockpile"
        : "Work priority";
    const legend = document.createElement("div");
    legend.className = "cs-key";
    const hint = document.createElement("small");
    if (stock) {
      hint.textContent =
        "Stand by the stockpile to transfer one item at a time. Put away a held tool before storing it.";
    } else {
      legend.innerHTML = day
        ? modes.map((m) => `<b data-mode="${m}">${cap(m)}</b>`).join("") +
          "Gold marks the current hour."
        : ["1 First", "2", "3", "4 Last", "Off"]
            .map((v, i) => `<b data-level="${(i + 1) % 5}">${v}</b>`)
            .join("");
      hint.textContent =
        "Click to cycle forward. Right-click or Shift-click to cycle backward.";
    }
    container.replaceChildren(style, title, legend, panel, hint);
    const table = document.createElement("table");
    table.className = day ? "cs-day" : stock ? "cs-stock" : "cs-work";
    table.setAttribute("aria-label", title.textContent);
    panel.replaceChildren(table);
    panel.scrollTo(0, 0);
    const header = table.createTHead().insertRow();
    function heading(row, text, icon) {
      const th = document.createElement("th");
      th.scope = row === header ? "col" : "row";
      th.textContent = text;
      if (icon) th.prepend(lootArt(icon));
      row.append(th);
      return th;
    }
    const body = table.createTBody();
    if (stock) {
      for (const label of ["Item", "In stock", "In pack", "Transfer"])
        heading(header, label);
      const entries = goods.map((key) => {
        const row = body.insertRow();
        heading(row, cap(key), key);
        const amount = row.insertCell(),
          pack = row.insertCell(),
          actions = row.insertCell();
        actions.innerHTML = "<button>Take</button><button>Store</button>";
        const [take, store] = actions.children;
        take.title = "Take " + key;
        store.title = "Store " + key;
        return (n, colony) => {
          const available = colony?.stock?.[key] || 0;
          const carried = n.sim.inventory[key] || 0;
          amount.textContent = available;
          pack.textContent = carried;
          take.disabled = !available;
          store.disabled = !carried;
          take.onclick = () => dispatch("take", key, n.id);
          store.onclick = () => dispatch("storeItem", key, n.id);
        };
      });
      return (n, c) => {
        legend.textContent = "Transferring with " + n.sim.name;
        entries.forEach((update) => update(n, c));
      };
    }
    heading(header, "Villager");
    const columns = day
      ? Array.from({ length: 24 }, (_, i) =>
          heading(header, String(i).padStart(2, "0")),
        )
      : jobs.map(([, label, icon]) => heading(header, label, icon));
    const rows = people.map(({ id }) => {
      const row = body.insertRow();
      row.dataset.person = id;
      const name = heading(row, "");
      const cells = columns.map((_, i) => {
        const button = document.createElement("button");
        row.insertCell().append(button);
        const job = jobs[i]?.[0];
        if (day) button.dataset.hour = i;
        else button.dataset.job = job;
        function cycle(step) {
          if (day) {
            const mode =
              modes[(modes.indexOf(button.dataset.mode) + step + 4) % 4];
            dispatch("schedule", { hour: i, mode }, id);
          } else {
            const level = (Number(button.dataset.level) + step + 5) % 5;
            dispatch("priority", { job, level }, id);
          }
        }
        button.onclick = (e) => cycle(e.shiftKey ? -1 : 1);
        button.oncontextmenu = (e) => {
          e.preventDefault();
          cycle(-1);
        };
        return (s, hour) => {
          let label;
          if (day) {
            const mode = s.schedule?.[i] || "any";
            button.dataset.mode = mode;
            button.textContent = cap(mode)[0];
            button.setAttribute("aria-current", i === hour);
            label = `${s.name} · ${i}:00 · ${cap(mode)}`;
          } else {
            const value = s.priority[job] || 0;
            button.dataset.level = value;
            button.textContent = value || "Off";
            label = `${s.name} · ${jobs[i][1]} · Priority ${value || "Off"} · Skill ${s.skills[job]}`;
          }
          button.title = label;
          button.setAttribute("aria-label", label);
        };
      });
      return (n, s, hour) => {
        name.textContent = s.name;
        row.classList.toggle("cs-current", id === n.id);
        cells.forEach((update) => update(s, hour));
      };
    });
    return (n, c, list) => {
      const hour = Math.floor((c?.minutes ?? 0) / 60) % 24;
      if (day)
        columns.forEach((th, i) => th.setAttribute("aria-current", i === hour));
      rows.forEach((update, i) => update(n, list[i].sim, hour));
    };
  }

  return function update(tab, n, colony, people = [n]) {
    const key = JSON.stringify([tab, ...people.map((p) => p.id)]);
    if (previous !== key) {
      refresh = build(tab, people);
      previous = key;
      lastValues = null;
    }
    // The game refreshes the sheet even when no visible cell has changed.
    const values = JSON.stringify(
      tab === 4
        ? [n.id, n.sim.name, n.sim.inventory, colony?.stock]
        : [
            n.id,
            tab === 2 && Math.floor((colony?.minutes ?? 0) / 60),
            people.map(({ sim: s }) => [
              s.name,
              tab === 2 ? s.schedule : [s.priority, s.skills],
            ]),
          ],
    );
    if (values === lastValues) return;
    refresh(n, colony, people);
    lastValues = values;
  };
}
