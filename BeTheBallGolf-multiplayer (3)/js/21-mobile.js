// 21-mobile.js - Camera drag/pinch/scroll, fullscreen, round shoot button, power bar at the ball
const LOOK = 5; // how far past the ball the camera looks
let zoom = 2.1, pitch = 0.22, look = LOOK, pull = 0;
const touches = new Map(), canvas = $("c");
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const setZoom = (z) => (zoom = clamp(z, 1.4, 14));
canvas.addEventListener("wheel", (e) => { e.preventDefault(); setZoom(zoom * (e.deltaY > 0 ? 1.12 : 0.89)); }, { passive: false });
canvas.addEventListener("pointerdown", (e) => {
  touches.set(e.pointerId, { x: e.clientX, y: e.clientY });
  if (touches.size > 1) drag = null; // two fingers zoom instead of aiming
});
addEventListener("pointermove", (e) => {
  const old = touches.get(e.pointerId);
  if (!old) return;
  const now = { x: e.clientX, y: e.clientY };
  if (touches.size == 1) pitch = clamp(pitch + (now.y - old.y) * 0.004, 0.08, 1.3); // up/down tilts; left/right aims
  else {
    const other = [...touches].find(([id]) => id != e.pointerId)[1];
    const before = Math.hypot(old.x - other.x, old.y - other.y), after = Math.hypot(now.x - other.x, now.y - other.y);
    if (after > 10) setZoom(zoom * (before / after));
  }
  touches.set(e.pointerId, now);
});
["pointerup", "pointercancel"].forEach((n) => addEventListener(n, (e) => touches.delete(e.pointerId)));

function goFullscreen() {
  const el = document.documentElement, ask = el.requestFullscreen || el.webkitRequestFullscreen;
  if (ask && !document.fullscreenElement) Promise.resolve(ask.call(el)).catch(() => {});
}
$("start").addEventListener("click", () => matchMedia("(pointer: coarse)").matches && goFullscreen());
const full = document.createElement("button");
full.textContent = "Full";
full.onclick = goFullscreen;
$("tools").appendChild(full);

$("hit").textContent = "SHOOT";
$("hit").oncontextmenu = (e) => e.preventDefault();

addEventListener("load", () => {
  if (!renderer) return;
  const track = new THREE.Mesh(
    new THREE.PlaneGeometry(0.46, 5).translate(0, 2.5, 0).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.35, depthWrite: false }),
  );
  scene.add(track);
  const draw = renderer.render.bind(renderer);
  renderer.render = (s, cam) => {
    const p = P[turn], live = p && state != "menu";
    track.visible = live && state == "aim";
    if (live && !camMode) {
      const sx = Math.sin(camHead), sz = -Math.cos(camHead), back = Math.cos(pitch) * zoom + pull;
      // lean back while charging, widen the lens with speed (off in calm mode)
      pull += ((state == "aim" && !SET.calm ? pw * 0.8 : 0) - pull) * 0.12;
      const fov = 65 + (state == "roll" && !SET.calm ? Math.min(12, Math.hypot(vx, vz) * 0.25) : 0);
      cam.fov += (fov - cam.fov) * 0.08;
      cam.updateProjectionMatrix();
      cam.position.set(p.x - sx * back, 0.3 + Math.sin(pitch) * zoom, p.z - sz * back);
      cam.lookAt(p.x + sx * look, 0.2, p.z + sz * look);
    }
    if (track.visible) {
      track.position.set(p.x, 0.07, p.z);
      track.rotation.y = -aim;
      arrow.scale.set(2, 1, Math.max(0.3, pw * 5)); // coloured fill grows along the dark track
    }
    draw(s, cam);
  };
});
