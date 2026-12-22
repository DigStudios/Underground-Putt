// 24-course-life.js - Contoured greens, smart camera, living course, solid flagstick
/* ---- 1. contoured greens ---- */
const holeBeforeGreen = mkHole;
mkHole = function (i) {
  const h = holeBeforeGreen(i), r = rng(i * 613 + 5 + SEED);
  for (let t = 0, n = 0; t < 200 && n < 4; t++) {
    const R = 1.4 + r() * 0.9, a = r() * 6.283, d = R + 0.5 + r() * 2.5;
    const x = h.cup.x + Math.cos(a) * d, z = h.cup.z + Math.sin(a) * d;
    const clear = (o, gap) => Math.hypot(x - o.x, z - o.z) > gap;
    // low mounds only: enough to bend a putt, the cup itself stays level
    if (Math.abs(x) + R < h.hw && h.hz.every((q) => clear(q, q.R + R)) && h.hills.every((q) => clear(q, (q.R + R) * 0.8))) {
      h.hills.push({ x, z, R, h: R * (0.07 + r() * 0.04) });
      n++;
    }
  }
  return h;
};

let grid, beads, rings = [], wobble = 0;
const TIME = { value: 0 };
function makeGrid(h) {
  const pos = [], col = [], c = h.cup, step = 0.6;
  const point = (x, z) => {
    const y = H0(x, z), k = Math.min(1, y * 5);
    pos.push(x, y + 0.05, z);
    col.push(0.6 + 0.4 * k, 1, 1 - 0.8 * k); // pale = low, yellow = high
  };
  for (let u = -5.4; u <= 5.4; u += step)
    for (let v = -5.4; v < 5.4; v += step / 2)
      for (const [a, b, da, db] of [[u, v, 0, step / 2], [v, u, step / 2, 0]]) {
        const mid = Math.hypot(a + da / 2, b + db / 2);
        if (mid < 5.6 && mid > 0.65) { point(c.x + a, c.z + b); point(c.x + a + da, c.z + b + db); }
      }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
  grid = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.35, depthWrite: false }));
  // beads drift downhill so the break is readable at a glance
  const list = [];
  for (let t = 0; t < 900 && list.length < 60; t++) {
    const x = c.x + Math.random() * 10 - 5, z = c.z + Math.random() * 10 - 5;
    if (Math.hypot(...grad(x, z)) > 0.04) list.push({ x, z, t: Math.random() });
  }
  const bg = new THREE.BufferGeometry();
  bg.setAttribute("position", new THREE.Float32BufferAttribute(new Float32Array(list.length * 3), 3));
  beads = new THREE.Points(bg, new THREE.PointsMaterial({ color: 0xffffff, size: 0.09 }));
  beads.userData.list = list;
  world.add(grid, beads);
}

/* ---- 4. living course ---- */
function breeze(shader) {
  shader.uniforms.uT = TIME;
  shader.vertexShader = "uniform float uT;\n" + shader.vertexShader.replace("#include <begin_vertex>",
    "#include <begin_vertex>\nfloat ph = instanceMatrix[3][0] * .6 + instanceMatrix[3][2] * .4;\ntransformed.x += sin(uT * 2.3 + ph) * .28 * max(position.y, 0.);");
}
function cloudShade(shader) {
  shader.uniforms.uT = TIME;
  shader.vertexShader = "varying vec2 vW;\n" + shader.vertexShader.replace("#include <begin_vertex>",
    "#include <begin_vertex>\nvW = (modelMatrix * vec4(transformed, 1.)).xz;");
  shader.fragmentShader = "uniform float uT;\nvarying vec2 vW;\n" + shader.fragmentShader.replace("#include <map_fragment>",
    "#include <map_fragment>\nfloat cl = sin(vW.x * .12 + uT * .35) * sin(vW.y * .09 + uT * .22) + .3 * sin((vW.x + vW.y) * .21 + uT * .4);\ndiffuseColor.rgb *= 1. - .24 * smoothstep(.15, .8, cl);");
}
const buildBeforeLife = build;
build = function (h) {
  buildBeforeLife(h);
  world.children.forEach((m) => {
    if (m.isInstancedMesh && m.material.color.getHex() == 0x86d13a) m.material.onBeforeCompile = breeze;
    else if (m.material?.map && m.material.vertexColors) m.material.onBeforeCompile = cloudShade;
  });
  rings = [];
  h.hz.filter((q) => q.t == "water").forEach((q) => {
    for (let i = 0; i < 3; i++) {
      const m = new THREE.Mesh(new THREE.RingGeometry(0.9, 1, 32).rotateX(-Math.PI / 2),
        new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, depthWrite: false }));
      const a = i * 2.1, d = q.R * 0.45;
      m.position.set(q.x + Math.cos(a) * d, 0.06, q.z + Math.sin(a) * d);
      m.userData = { phase: i / 3, max: q.R * 0.45 };
      world.add(m);
      rings.push(m);
    }
  });
  makeGrid(h);
};

