// 09-trails.js - Ball trail effects
const TL = [];
let hist = [];
function trail(p, on) {
  const k = p.tr;
  if (!on || !k || k == "none") {
    TL.forEach((m) => (m.visible = false));
    hist = [];
    return;
  }
  hist.unshift([p.x, p.y || 0, p.z]);
  if (hist.length > 26) hist.pop();
  while (TL.length < 26) {
    const m = new THREE.Mesh(
      new THREE.SphereGeometry(0.1, 8, 6),
      new THREE.MeshBasicMaterial({ transparent: true }),
    );
    scene.add(m);
    TL.push(m);
  }
  TL.forEach((m, i) => {
    const h = hist[i];
    m.visible = !!h && i > 1;
    if (!h) return;
    m.position.set(h[0], 0.22 + h[1], h[2]);
    const f = 1 - i / 26;
    m.scale.setScalar(0.4 + f);
    m.material.opacity = f * 0.8;
    if (k == "rainbow") m.material.color.setHSL((i / 26 + performance.now() / 1500) % 1, 1, 0.55);
    else
      m.material.color.setHex(
        { fire: 0xff7a1a, ice: 0x7be7ff, gold: 0xffd23f, comet: 0xffffff }[k] || 0xffffff,
      );
  });
}
/* ---- online rooms ---- */
