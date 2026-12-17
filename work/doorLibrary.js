export function doorLibrary(
  tiles,
  image,
  activate,
  drop,
  windowImage,
  preview,
) {
  tiles.innerHTML = `
    <button type="button" data-t="door" title="Door" aria-describedby="doorUsage">
      <img draggable="false" alt="">Door
    </button>
    <button type="button" data-t="window" title="Window" aria-describedby="doorUsage">
      <img draggable="false" alt="">Window
    </button>
    <div class="doorNotes">
      <p id="doorUsage">Drag a door or window onto a wall, or choose one and click a wall. Press Esc to finish.</p>
      <strong>Shared walls</strong>
      <p>Rooms that share a wall get an opening automatically. Drag it along the wall to move it.</p>
    </div>`;
  tiles.closest("#library").scrollTop = 0;

  for (const button of tiles.querySelectorAll("button")) {
    const type = button.dataset.t;
    const thumbnail = button.querySelector("img");
    thumbnail.src = type === "door" ? image : windowImage;
    let press, ghost;
    const overMap = (e) =>
      document.elementFromPoint(e.clientX, e.clientY)?.id === "view";
    function reset() {
      if (!press) return;
      press = null;
      ghost?.remove();
      ghost = null;
      window.removeEventListener("keydown", escape);
      window.removeEventListener("blur", reset);
      preview(null, type);
    }
    function escape(event) {
      if (event.key === "Escape") reset();
    }
    button.onpointerdown = (e) => {
      if (!e.isPrimary || e.button !== 0) return;
      activate(type);
      press = { id: e.pointerId, x: e.clientX, y: e.clientY };
      button.setPointerCapture(e.pointerId);
      window.addEventListener("keydown", escape);
      window.addEventListener("blur", reset);
    };
    button.onpointermove = (e) => {
      if (press?.id !== e.pointerId) return;
      if (!ghost) {
        if (Math.hypot(e.clientX - press.x, e.clientY - press.y) < 4) return;
        ghost = thumbnail.cloneNode();
        ghost.className = "doorGhost";
        document.body.append(ghost);
      }
      if (overMap(e)) {
        ghost.hidden = true;
        preview(e, type);
      } else {
        if (ghost.hidden) preview(null, type);
        ghost.hidden = false;
        ghost.style.left = e.clientX + "px";
        ghost.style.top = e.clientY + "px";
      }
    };
    button.onpointerup = (e) => {
      if (press?.id !== e.pointerId) return;
      if (overMap(e)) drop(e, type);
      reset();
    };
    button.onlostpointercapture = button.onpointercancel = reset;
    button.onclick = (e) => {
      if (!e.detail) activate(type);
    };
  }
}
