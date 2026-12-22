// 14-controls.js - Power bar, keyboard, mouse and touch
function press() {
  if (state == "aim" && !charging) {
    charging = true;
    ct = 0;
  }
}
function release() {
  if (state == "aim" && charging) {
    charging = false;
    if (pw < 0.04) return;
    const p = P[turn],
      s = (3 + 14 * pw + 38 * pw ** 4) * (lob ? 0.85 : 1); // fine touch low down, huge at the top
    vx = Math.sin(aim) * s;
    vz = -Math.cos(aim) * s;
    vy = lob ? 4 + pw * 7 : 0;
    p.y = lob ? 0.001 : 0;
    shot = { x: p.x, z: p.z };
    p.st++;
    p.h = aim;
    state = "roll";
    hud();
  }
}
const hit = $("hit");
hit.onpointerdown = (e) => {
  e.preventDefault();
  hit.setPointerCapture(e.pointerId);
  press();
};
hit.onpointerup = hit.onpointercancel = release;
const keys = {};
addEventListener("keydown", (e) => {
  keys[e.key] = 1;
  if (e.code == "Space" && !e.repeat) {
    e.preventDefault();
    press();
  }
});
addEventListener("keyup", (e) => {
  keys[e.key] = 0;
  if (e.code == "Space") release();
});
let drag = null;
addEventListener("pointerdown", (e) => {
  if (e.target.id == "c") drag = e.clientX;
});
addEventListener("pointermove", (e) => {
  if (drag != null && state == "aim") {
    aim += (e.clientX - drag) * 0.006;
    drag = e.clientX;
  }
});
addEventListener("pointerup", () => (drag = null));
