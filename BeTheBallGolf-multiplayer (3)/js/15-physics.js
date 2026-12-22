// 15-physics.js - Rolling, bouncing, sand, water, walls, cup
const DEC = { water: 0, sand: 14, rough: 6.5, green: 2.4, fair: 3.2 };
function surf(p) {
  for (const z of hole.hz) if (Math.hypot(p.x - z.x, p.z - z.z) < z.R) return z.t;
  if (Math.hypot(p.x - hole.cup.x, p.z - hole.cup.z) < 6) return "green";
  return Math.abs(p.x) > hole.hw - 3 ? "rough" : "fair";
}
function settle() {
  const p = P[turn];
  vx = vz = vy = 0;
  p.y = 0;
  if (p.st >= 8 && !p.done) {
    p.done = true;
    toast("Pick up — 8 strokes max");
  }
  nextTurn();
}
function physics(dt) {
  const p = P[turn];
  let s = Math.hypot(vx, vz);
  const air = p.y > 0 || vy > 0;
  const wall = () => {
    if (p.x > hole.hw) {
      p.x = hole.hw;
      vx = -vx * 0.55;
    }
    if (p.x < -hole.hw) {
      p.x = -hole.hw;
      vx = -vx * 0.55;
    }
    if (p.z > hole.zmax) {
      p.z = hole.zmax;
      vz = -vz * 0.55;
    }
    if (p.z < hole.zmin) {
      p.z = hole.zmin;
      vz = -vz * 0.55;
    }
  };
  const splash = () => {
    p.st++;
    p.y = 0;
    vy = 0;
    toast("Splash! +1 stroke");
    p.x = shot.x;
    p.z = shot.z;
    settle();
  };
  if (air) {
    vy -= 9.8 * dt;
    p.y += vy * dt;
    vx += hole.wx * 0.4 * dt;
    vz += hole.wz * 0.4 * dt;
    p.x += vx * dt;
    p.z += vz * dt;
    wall();
    if (p.y <= 0) {
      p.y = 0;
      const sf = surf(p);
      if (sf == "water") return splash();
      if (sf == "sand") {
        vx *= 0.3;
        vz *= 0.3;
        vy = 0;
      } else if (vy < -2.2) {
        vy = -vy * 0.4;
        vx *= 0.65;
        vz *= 0.65;
      } else vy = 0;
    }
    return;
  }
  const sf = surf(p);
  if (sf == "water") return splash();
  for (const z of hole.sl)
    if (Math.hypot(p.x - z.x, p.z - z.z) < z.R) {
      vx += z.ax * dt;
      vz += z.az * dt;
    }
  vx += hole.wx * 0.03 * dt;
  vz += hole.wz * 0.03 * dt;
  s = Math.hypot(vx, vz);
  const ns = Math.max(0, s - DEC[sf] * dt);
  if (s > 0) {
    vx *= ns / s;
    vz *= ns / s;
  }
  s = ns;
  p.x += vx * dt;
  p.z += vz * dt;
  wall();
  if (Math.hypot(p.x - hole.cup.x, p.z - hole.cup.z) < 0.34 && s < 10) {
    p.x = hole.cup.x;
    p.z = hole.cup.z;
    p.done = true;
    toast(p.st == 1 ? "HOLE IN ONE!" : p.name + " sinks it in " + p.st, 1500);
    return settle();
  }
  if (s > 0.5) p.h = Math.atan2(vx, -vz);
  if (s < 0.35) settle();
}

/* ---- render ---- */
