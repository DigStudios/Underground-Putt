// 11-course-builder.js - Random hole layouts and their 3D models
const rng = (s) => () => (
  (s = Math.imul(s ^ (s >>> 15), 1 | s)),
  (s = (s + Math.imul(s ^ (s >>> 7), 61 | s)) ^ s),
  ((s ^ (s >>> 14)) >>> 0) / 4294967296
);
function mkHole(i) {
  const r = rng(i * 977 + 13 + SEED),
    len = 26 + i * 6,
    W = 18 + r() * 6,
    hw = W / 2,
    cx = (r() - 0.5) * (W - 8),
    hz = [];
  for (let k = 0, n = 1 + (i > 2) + (i > 5); k < n; k++)
    for (let t = 0; t < 20; t++) {
      const R = 2.5 + r() * 2.5,
        x = (r() - 0.5) * (W - R),
        z = -len * (0.2 + 0.6 * r());
      if (Math.hypot(x - cx, z + len) > R + 4 && Math.hypot(x, z) > R + 5) {
        hz.push({ x, z, R, t: r() < 0.5 ? "water" : "sand" });
        break;
      }
    }
  const wa = r() * 6.283,
    ws = i ? 1 + r() * 4 + i * 0.3 : 0,
    sl = [];
  for (let k = 0; k < 1 + (i > 3); k++) {
    const R = 3 + r() * 2.5,
      a = r() * 6.283,
      m = 1.2 + r() * 1.4;
    sl.push({
      x: (r() - 0.5) * (hw * 2 - R),
      z: -len * (0.15 + 0.7 * r()),
      R,
      ax: Math.sin(a) * m,
      az: -Math.cos(a) * m,
    });
  }
  return {
    len,
    hw,
    cup: { x: cx, z: -len },
    hz,
    sl,
    wa,
    ws,
    wx: Math.sin(wa) * ws,
    wz: -Math.cos(wa) * ws,
    par: len < 36 ? 3 : len < 56 ? 4 : 5,
    zmin: -len - 6,
    zmax: 5,
  };
}
function mat(c) {
  return new THREE.MeshLambertMaterial({ color: c });
}
function flat(g, c, y) {
  const m = new THREE.Mesh(g, mat(c));
  m.rotation.x = -Math.PI / 2;
  m.position.y = y;
  return m;
}
function build(h) {
  if (world) scene.remove(world);
  world = new THREE.Group();
  const L = h.len;
  world.add(Object.assign(flat(new THREE.PlaneGeometry(300, 300), 0x2f6d35, 0), {}));
  const f = flat(new THREE.PlaneGeometry((h.hw - 3) * 2, L + 12), 0x3a9444, 0.01);
  f.position.z = -L / 2 + 2.5;
  world.add(f);
  const gr = flat(new THREE.CircleGeometry(6, 32), 0x58c25e, 0.02);
  gr.position.set(h.cup.x, 0.02, h.cup.z);
  world.add(gr);
  h.hz.forEach((z) => {
    const m = flat(new THREE.CircleGeometry(z.R, 32), z.t == "water" ? 0x2e86de : 0xe6d39a, 0.03);
    m.position.x = z.x;
    m.position.z = z.z;
    world.add(m);
  });
  h.sl.forEach((z) => {
    const m = flat(new THREE.CircleGeometry(z.R, 28), 0xffffff, 0.035);
    m.material.transparent = true;
    m.material.opacity = 0.16;
    m.position.x = z.x;
    m.position.z = z.z;
    world.add(m);
    const g = new THREE.Group();
    for (const o of [-1, 0, 1]) {
      const c = new THREE.Mesh(
        new THREE.ConeGeometry(0.3, 0.8, 6).rotateX(-Math.PI / 2),
        new THREE.MeshBasicMaterial({ color: 0xffffff }),
      );
      c.position.set(o * z.R * 0.35, 0.1, 0);
      g.add(c);
    }
    g.position.set(z.x, 0, z.z);
    g.rotation.y = -Math.atan2(z.ax, -z.az);
    world.add(g);
  });
  const c = flat(new THREE.CircleGeometry(0.34, 20), 0x111111, 0.04);
  c.position.set(h.cup.x, 0.04, h.cup.z);
  world.add(c);
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 2.4), mat(0xffffff));
  pole.position.set(h.cup.x, 1.2, h.cup.z);
  world.add(pole);
  const fl = new THREE.Mesh(
    new THREE.PlaneGeometry(0.9, 0.55),
    new THREE.MeshBasicMaterial({ color: 0xff3b3b, side: 2 }),
  );
  fl.position.set(h.cup.x + 0.45, 2.1, h.cup.z);
  world.add(fl);
  const r = rng(7);
  for (let z = h.zmax; z > h.zmin; z -= 3.5)
    for (const s of [-1, 1]) {
      const x = s * (h.hw + 1.2 + r() * 2.5),
        t = new THREE.Group();
      const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.28, 1.6), mat(0x6b4423)),
        lf = new THREE.Mesh(new THREE.ConeGeometry(1.3, 3.2, 8), mat(r() < 0.5 ? 0x1f5e2a : 0x2b7a35));
      tr.position.y = 0.8;
      lf.position.y = 3;
      t.add(tr, lf);
      t.position.set(x, 0, z);
      world.add(t);
    }
  for (const s of [-1, 1]) {
    const w = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.5, L + 12), mat(0xf2e3c2));
    w.position.set(s * h.hw, 0.25, -L / 2 + 2.5);
    world.add(w);
  }
  scene.add(world);
}
