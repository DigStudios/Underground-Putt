// 19-settings.js - Phase 10: accessibility and performance settings, menu buttons
function applySettings() {
  document.body.classList.toggle("contrast", SET.contrast);
  document.body.classList.toggle("big", SET.big);
  if (renderer) {
    renderer.setPixelRatio(SET.sharp ? Math.min(devicePixelRatio, 2) : 1);
    renderer.setSize(innerWidth, innerHeight, false);
  }
  sv("bg_set", SET);
}
function settings() {
  const slider = (k, label) => `<p>${label} <input type="range" min="0" max="1" step="0.1" data-k="${k}" value="${SET[k]}"></p>`;
  const box = (k, label) => `<p><label><input type="checkbox" style="width:auto" data-k="${k}" ${SET[k] ? "checked" : ""}> ${label}</label></p>`;
  panel(`<h2>Settings</h2>${slider("sfx", "Sound effects")}${slider("music", "Music")}${box("sharp", "Sharp graphics (turn off if slow)")}${box("contrast", "High contrast")}${box("big", "Large text")}${box("calm", "Reduce motion (no rain, from next hole)")}<button id="x">Close</button>`);
  $("pc").querySelectorAll("[data-k]").forEach((e) => (e.oninput = () => {
    SET[e.dataset.k] = e.type == "checkbox" ? e.checked : +e.value;
    applySettings();
  }));
}
[["Ranked", ladder], ["Settings", settings]].forEach(([label, fn]) => {
  const b = document.createElement("button");
  b.textContent = label;
  b.onclick = fn;
  $("rm1").parentNode.insertBefore(b, $("rm1"));
});
addEventListener("load", applySettings);
