// 16-main-loop.js - Starts 3D, camera, draws every frame
function init() {
  renderer = new THREE.WebGLRenderer({ canvas: $("c"), antialias: true });
  scene = new THREE.Scene();
  scene.background = new THREE.Color(0x9fd3ff);
  scene.fog = new THREE.Fog(0x9fd3ff, 40, 140);
  camera = new THREE.PerspectiveCamera(65, 1, 0.05, 300);
  scene.add(new THREE.HemisphereLight(0xffffff, 0x44663a, 0.95));
  const d = new THREE.DirectionalLight(0xfff0d0, 0.8);
  d.position.set(30, 50, 20);
  scene.add(d);
  arrow = new THREE.Mesh(
    new THREE.PlaneGeometry(0.2, 1).translate(0, 0.5, 0).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.85 }),
  );
  arrow.position.y = 0.08;
  scene.add(arrow);
  const rs = () => {
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    renderer.setSize(innerWidth, innerHeight, false);
    camera.aspect = innerWidth / innerHeight;
    camera.updateProjectionMatrix();
  };
  addEventListener("resize", rs);
  rs();
  let last = performance.now();
  (function loop(n) {
    requestAnimationFrame(loop);
    const dt = Math.min(0.05, (n - last) / 1000);
    last = n;
    tick(dt);
  })(last);
}
function tick(dt) {
  const p = P[turn];
  if (!p || state == "menu") {
    camera.position.set(0, 6, 14);
    camera.lookAt(0, 1, -20);
    renderer.render(scene, camera);
    return;
  }
  if (state == "aim" || state == "roll") {
    p.th += dt;
    const e = MODE == "speed" && $("tm");
    if (e) e.textContent = `Time ${Math.floor(p.th)}s (+${Math.floor(p.th / 10)})`;
  }
  if (state == "aim") {
    if (keys.ArrowLeft || keys.a) aim -= 1.3 * dt;
    if (keys.ArrowRight || keys.d) aim += 1.3 * dt;
    if (charging) {
      ct += dt;
      pw = (1 - Math.abs(((ct * 0.75) % 2) - 1)) ** 1.6; // creeps at low power
    }
  }
  if (state == "roll") {
    for (let i = 0; i < 12 && state == "roll"; i++) physics(dt / 12);
  }
  $("fill").style.width = (state == "aim" ? pw * 100 : 0) + "%";
  P.forEach((q) => {
    q.g.position.set(q.x, 0.22 + (q.y || 0), q.z);
    q.g.userData.sh.position.y = -0.17 - (q.y || 0);
    q.g.rotation.y = -(q == p && state == "aim" ? aim : q.h);
    q.g.visible = q == p || !(Math.hypot(q.x - p.x, q.z - p.z) < 0.5);
  });
  if (online && R) {
    const now = performance.now();
    if (now - lastP > 180) {
      lastP = now;
      pres({ h: H, s: p.st, x: +p.x.toFixed(2), z: +p.z.toFixed(2), t: p.sc, d: p.done });
      board();
    }
    const seen = {};
    R.peers().forEach((q) => {
      const e = q.presence;
      if (q.isMe || !e || e.h !== H) return;
      seen[q.peer] = 1;
      let g = ghosts[q.peer];
      if (!g) {
        g = ghosts[q.peer] = ball(COL[ci(e.n)], e.k);
        scene.add(g);
      }
      g.visible = true;
      const k = Math.min(1, dt * 8);
      g.position.x += ((+e.x || 0) - g.position.x) * k;
      g.position.z += ((+e.z || 0) - g.position.z) * k;
      g.position.y = 0.22;
    });
    Object.keys(ghosts).forEach((k) => {
      if (!seen[k]) ghosts[k].visible = false;
    });
  }
  trail(p, state == "roll");
  const wd = $("wd");
  if (wd && hole.ws) wd.style.transform = `rotate(${hole.wa - camHead}rad)`;
  arrow.visible = state == "aim";
  if (arrow.visible) {
    arrow.position.set(p.x, 0.08, p.z);
    arrow.rotation.y = -aim;
    arrow.scale.z = 2.5 + pw * 10;
    arrow.material.color.setHSL(0.33 - 0.33 * pw, 1, 0.55);
  }
  const hd = aim; // the camera holds your shot line, even when the ball curves or bounces
  let df = hd - camHead;
  df = Math.atan2(Math.sin(df), Math.cos(df));
  camHead += df * Math.min(1, dt * 6);
  const sx = Math.sin(camHead),
    sz = -Math.cos(camHead);
  if (camMode) {
    camera.position.set(p.x, 0.3, p.z);
    camera.lookAt(p.x + sx * 8, 0.25, p.z + sz * 8);
    p.g.visible = false;
  } else {
    camera.position.set(p.x - sx * 3, 1, p.z - sz * 3);
    camera.lookAt(p.x + sx * 9, 0.2, p.z + sz * 9);
  }
  renderer.render(scene, camera);
}
window.addEventListener("load", () => {
  if (!window.THREE) {
    document.body.insertAdjacentHTML(
      "beforeend",
      '<p style="position:fixed;top:40%;width:100%;text-align:center">Could not load the 3D engine. Check your connection.</p>',
    );
    return;
  }
  init();
  const k = ls("bg_me", null),
    U = ls("bg_users", {});
  if (k && U[k]) {
    $("un").value = U[k].name;
  }
});
