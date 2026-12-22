// 12-ball.js - Ball model: one white ball for everyone
function ball() {
  const k = BALL / 0.22, // eyes and shadow shrink with the ball
    g = new THREE.Group(),
    b = new THREE.Mesh(new THREE.SphereGeometry(BALL, 24, 16), mat("#ffffff"));
  g.add(b);
  for (const s of [-1, 1]) {
    const e = new THREE.Mesh(
        new THREE.SphereGeometry(0.07 * k, 12, 8),
        new THREE.MeshBasicMaterial({ color: 0xffffff }),
      ),
      p = new THREE.Mesh(new THREE.SphereGeometry(0.035 * k, 8, 6), new THREE.MeshBasicMaterial({ color: 0 }));
    e.position.set(s * 0.08, 0.07, -0.17).multiplyScalar(k);
    p.position.set(s * 0.08, 0.07, -0.23).multiplyScalar(k);
    g.add(e, p);
  }
  const sh = flat(new THREE.CircleGeometry(0.24 * k, 16), 0x000000, 0.05);
  sh.material.transparent = true;
  sh.material.opacity = 0.35;
  g.add(sh);
  sh.position.y = -0.17;
  g.userData.sh = sh;
  return g;
}

/* ---- round flow ---- */
$("gm").onchange = () => ($("gd").textContent = DESC[$("gm").value]);
$("gd").textContent = DESC.stroke;
$("start").onclick = () => {
  N = +$("nh").value;
  MODE = $("gm").value;
  if (online && (MODE == "speed" || MODE == "daily")) {
    MODE = "stroke";
    toast("Speed and daily are solo modes, using stroke play", 2400);
  }
  if (MODE == "daily") {
    N = 3;
    setupList = setupList.slice(0, 1);
  }
  if (online) {
    const t = Date.now();
    lastGo = t;
    pres({ go: { t, n: N, m: MODE } });
  }
  begin();
};
