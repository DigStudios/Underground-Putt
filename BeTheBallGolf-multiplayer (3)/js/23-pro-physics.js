// 23-pro-physics.js - Hills, slope rolling, lip physics, grounded ball, power gauge
const BR = BALL - 0.01, CR = BALL * 2.53, DEPTH = 0.45, GRAV = 11; // ball rest height (slightly bedded into turf), cup radius, slope pull
const MU = { green: 1.9, fair: 2.6, rough: 5, sand: 9 };
function H0(x, z) {
  let y = 0;
  for (const k of (hole && hole.hills) || []) {
    const d = Math.hypot(x - k.x, z - k.z);
    if (d < k.R) y += (k.h * (1 + Math.cos((Math.PI * d) / k.R))) / 2;
  }
  return y;
}
const grad = (x, z) => [(H0(x + 0.05, z) - H0(x - 0.05, z)) / 0.1, (H0(x, z + 0.05) - H0(x, z - 0.05)) / 0.1];

const oldHole = mkHole;
mkHole = function (i) {
  const h = oldHole(i), r = rng(i * 331 + 7 + SEED), hills = [];
  for (let t = 0; t < 300 && hills.length < 2 + (h.len > 40) + (h.len > 56); t++) {
    const R = 3 + r() * 3, x = (r() - 0.5) * 2 * Math.max(0, h.hw - R), z = -h.len * (0.1 + 0.85 * r());
    const clear = (o, pad) => Math.hypot(x - o.x, z - o.z) > R + pad;
    // tee, cup and hazards stay level; hills never overlap
    if (clear({ x: 0, z: 0 }, 1) && clear(h.cup, 0.8) && h.hz.every((q) => clear(q, q.R + 0.2)) && hills.every((q) => clear(q, q.R)))
      hills.push({ x, z, R, h: R * (0.19 + r() * 0.11) });
  }
  h.hills = hills;
  h.sl = []; // real hills replace the old invisible slope circles
  return h;
};

/* ---- ball physics ---- */
// the cup is a real cylinder: gravity, a wall, a floor and the rim
function fall(p, dt) {
  const c = hole.cup;
  vy -= 9.8 * dt;
  p.y += vy * dt; p.x += vx * dt; p.z += vz * dt;
  const rx = p.x - c.x, rz = p.z - c.z, d = Math.hypot(rx, rz) || 1e-6, max = CR - BR;
  if (p.y > -BR * 0.6) {
    if (d < CR) return;
    // too fast to drop far enough: over the far lip it goes
    const dip = Math.max(0, -p.y), pop = dip > BR * 0.2;
    p.cup = false; p.y = pop ? 0.002 : 0; p.air = pop; vy = pop ? 1.2 : 0;
    if (pop) { vx *= 0.7; vz *= 0.7; toast("Rimmed out!", 900); beep(900, 0.08, SET.sfx, "triangle", 500); }
    return;
  }
  if (d > max) { // hits the inside wall
    const nx = rx / d, nz = rz / d, vn = vx * nx + vz * nz;
    p.x = c.x + nx * max; p.z = c.z + nz * max;
    if (vn > 0) { vx -= 1.35 * vn * nx; vz -= 1.35 * vn * nz; if (vn > 0.8) beep(1100, 0.08, SET.sfx, "triangle", 600); }
  }
  if (p.y <= -DEPTH) { // rattles on the floor, then comes to rest
    p.y = -DEPTH;
    vy = vy < -0.6 ? -vy * 0.35 : 0;
    const drag = Math.max(0, 1 - 6 * dt);
    vx *= drag; vz *= drag;
    if (!p.done && !vy) { p.done = true; p.rest = 0; toast(p.st == 1 ? "HOLE IN ONE!" : p.name + " sinks it in " + p.st, 1500); }
  }
  if (p.done && (p.rest += dt) > 1.2) { p.cup = false; settle(); }
}
physics = function (dt) {
  const p = P[turn], c = hole.cup;
  if (p.cup) return fall(p, dt);
  p.time = (p.time || 0) + dt;
  const air = p.air || p.y > 0 || vy > 0.01, g0 = H0(p.x, p.z), [gx0, gz0] = grad(p.x, p.z), rise = gx0 * vx + gz0 * vz;
  if (air) {
    vy -= 9.8 * dt;
    vx += hole.wx * 0.12 * dt; vz += hole.wz * 0.12 * dt;
  } else {
    const sf = surf(p), k = 1 + gx0 * gx0 + gz0 * gz0;
    vx += ((-GRAV * gx0) / k + hole.wx * 0.03) * dt;
    vz += ((-GRAV * gz0) / k + hole.wz * 0.03) * dt;
    const s = Math.hypot(vx, vz), ns = Math.max(0, s - ((MU[sf] || 2.6) + 0.05 * s) * dt);
    if (s > 0) { vx *= ns / s; vz *= ns / s; }
  }
  const alt = g0 + (p.y || 0) + (air ? vy * dt : 0);
  p.x += vx * dt; p.z += vz * dt;
  for (const [axis, lo, hi] of [["x", -hole.hw + BR, hole.hw - BR], ["z", hole.zmin, hole.zmax]])
    if (p[axis] < lo || p[axis] > hi) {
      p[axis] = Math.max(lo, Math.min(hi, p[axis]));
      if (axis == "x") vx *= -0.65; else vz *= -0.65;
      beep(180, 0.1, SET.sfx, "square", 90);
    }
  const g = H0(p.x, p.z), s = Math.hypot(vx, vz), d = Math.hypot(p.x - c.x, p.z - c.z);
  if (air) {
    p.y = alt - g;
    if (p.y <= 0 && d < CR) { p.cup = true; p.air = false; return; }
    if (p.y <= 0) {
      p.y = 0;
      const sf = surf(p);
      if (sf == "water") return sunk(p);
      // bounce off the slope's surface normal
      const [gx, gz] = grad(p.x, p.z), len = Math.hypot(gx, 1, gz), n = [-gx / len, 1 / len, -gz / len];
      const vn = vx * n[0] + vy * n[1] + vz * n[2], e = sf == "sand" ? 0 : vn < -1.3 ? 0.42 : 0, keep = sf == "sand" ? 0.25 : sf == "rough" ? 0.65 : 0.82;
      const out = [vx, vy, vz].map((v, j) => (v - vn * n[j]) * keep - vn * n[j] * e);
      [vx, vy, vz] = out;
      p.air = e > 0 && vy > 0.4;
      if (!p.air) vy = 0;
      else { p.y = 0.002; beep(160, 0.06, SET.sfx * 0.6, "sine", 80); }
    } else p.air = true;
    return;
  }
  if (s > 6 && g0 + rise * dt - 4.9 * dt * dt > g + 0.003) { // fly off a crest
    vy = rise; p.air = true; p.y = Math.max(0.002, g0 + rise * dt - g);
    return;
  }
  vy = 0; p.y = 0; p.air = false;
  if (surf(p) == "water") return sunk(p);
  if (d < CR) { p.cup = true; return; } // nothing under the ball: it falls
  if (s > 0.5) p.h = Math.atan2(vx, -vz);
  const [ax, az] = grad(p.x, p.z), pull = GRAV * Math.hypot(ax, az);
  // only stop if friction can hold the ball on this slope, otherwise it rolls back down
  if ((s < 0.3 && pull < (MU[surf(p)] || 2.6) * 0.95) || p.time > 25) { p.time = 0; settle(); }
};
function sunk(p) {
  p.st++; p.y = vy = 0; p.air = false; p.time = 0;
  toast("Splash! +1 stroke");
  p.x = shot.x; p.z = shot.z;
  settle();
}
const readySettle = settle;
settle = function () { P[turn].time = 0; P[turn].air = false; readySettle(); };

/* ---- terrain mesh ---- */
const hillBuild = build;
build = function (h) {
  hillBuild(h);
  let layer = 0;
  world.children.forEach((m) => {
    const q = m.geometry?.parameters;
    if (!q || Math.abs(m.rotation.x + Math.PI / 2) > 0.01 || !/Plane|Circle/.test(m.geometry.type) || q.width >= 300) return;
    const geo = q.radius
      ? new THREE.RingGeometry(0.001, q.radius, 72, 20)
      : new THREE.PlaneGeometry(q.width, q.height, Math.ceil(q.width / 0.35), Math.ceil(q.height / 0.35));
    const a = geo.attributes.position, col = [];
    for (let i = 0; i < a.count; i++) {
      const y = H0(m.position.x + a.getX(i), m.position.z - a.getY(i)), shade = 0.86 + Math.min(0.3, y * 0.18);
      a.setZ(i, y);
      col.push(shade, shade, shade * 0.95); // higher ground is sunlit so hills read clearly
    }
    geo.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
    geo.computeVertexNormals();
    m.geometry = geo;
    Object.assign(m.material, { vertexColors: true, polygonOffset: true, polygonOffsetFactor: -(++layer), polygonOffsetUnits: -layer });
  });
};

/* ---- grounding, camera, aim dots and power ring ---- */
const style = document.createElement("style");
style.textContent = `#ring{position:fixed;right:calc(5px + env(safe-area-inset-right,0px));bottom:calc(5px + env(safe-area-inset-bottom,0px));width:118px;height:118px;border-radius:50%;
background:conic-gradient(from 180deg,var(--c) calc(var(--p)*1turn),#0006 0);-webkit-mask:radial-gradient(circle,#0000 47px,#000 48px);mask:radial-gradient(circle,#0000 47px,#000 48px);filter:drop-shadow(0 3px 0 #0006)}`;
document.head.appendChild(style);
const ring = document.createElement("div");
ring.id = "ring";
$("ctl").appendChild(ring);

addEventListener("load", () => {
  if (!renderer) return;
  arrow.material.visible = false; // remove the old square bar at the ball
  scene.children.forEach((m) => m.geometry?.type == "PlaneGeometry" && m.material.opacity == 0.35 && (m.material.visible = false));
  const dots = Array.from({ length: 14 }, () => {
    const m = new THREE.Mesh(new THREE.SphereGeometry(0.075, 12, 8), new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false }));
    scene.add(m);
    return m;
  });
  const soft = paint("blob", 64, (x) => {
    const g = x.createRadialGradient(32, 32, 4, 32, 32, 32);
    g.addColorStop(0, "#000d"); g.addColorStop(1, "#0000");
    x.fillStyle = g; x.fillRect(0, 0, 64, 64);
  });
  const up = V(0, 0, 1);
  scene.onBeforeRender = (r, s, cam) => {
    const p = P[turn], live = p && state != "menu", aiming = live && state == "aim";
    const hue = `hsl(${120 - 120 * (pw || 0)},90%,55%)`;
    ring.style.setProperty("--p", aiming ? pw : 0);
    ring.style.setProperty("--c", hue);
    dots.forEach((m, i) => {
      m.visible = aiming;
      if (!aiming) return;
      const f = (i + 1) / 14, d = 0.35 + f * (2 + pw * 7), x = p.x + Math.sin(aim) * d, z = p.z - Math.cos(aim) * d;
      m.position.set(x, H0(x, z) + 0.09, z);
      m.scale.setScalar(1.15 - f * 0.6);
      m.material.color.set(charging ? hue : "#ffffff");
      m.material.opacity = 0.95 - f * 0.5;
    });
    if (!live) return;
    P.forEach((q) => {
      q.g.position.y = BR + (q.y || 0) + H0(q.x, q.z);
      const sh = q.g.userData.sh, [gx, gz] = grad(q.x, q.z);
      if (sh.material.map !== soft) { Object.assign(sh.material, { map: soft, opacity: 0.8, depthWrite: false }); sh.material.color.set(0); sh.material.needsUpdate = true; sh.scale.setScalar(1.25); }
      sh.position.y = -BR + 0.02 - (q.y || 0);
      sh.quaternion.setFromUnitVectors(up, V(-gx, 1, -gz).normalize()).premultiply(q.g.quaternion.clone().invert());
    });
    Object.values(ghosts).forEach((m) => (m.position.y = BR + H0(m.position.x, m.position.z)));
    TL.forEach((m, i) => hist[i] && (m.position.y = BR + hist[i][1] + H0(hist[i][0], hist[i][2])));
    const base = H0(p.x, p.z), sx = Math.sin(camHead), sz = -Math.cos(camHead);
    if (camMode) cam.position.y = base + 0.3 + (p.y || 0);
    else {
      cam.position.y = Math.max(cam.position.y + base, H0(cam.position.x, cam.position.z) + 0.35);
      cam.lookAt(p.x + sx * look, base + 0.2, p.z + sz * look);
    }
    s.updateMatrixWorld();
    cam.updateMatrixWorld();
  };
});
