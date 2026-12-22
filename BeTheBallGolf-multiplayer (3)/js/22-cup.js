// 22-cup.js - A real hole in the ground, and the ball dropping into it
const flatBuild = build;
build = function (h) {
  flatBuild(h);
  const { x, z } = h.cup;
  world.children.slice().forEach((m) => {
    if (m.material?.color?.getHex() === 0x111111) world.remove(m); // old painted-on black circle
    // stop every ground layer drawing where the cup mouth is
    else if (Math.abs(m.rotation.x + Math.PI / 2) < 0.01 && /Plane|Circle/.test(m.geometry.type))
      Object.assign(m.material, { stencilWrite: true, stencilRef: 1, stencilFunc: THREE.NotEqualStencilFunc });
  });
  const put = (geo, opts, y, order = 0) => {
    const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial(opts));
    m.position.set(x, y, z);
    m.renderOrder = order;
    world.add(m);
  };
  const mouth = () => new THREE.CircleGeometry(CR, 32).rotateX(-Math.PI / 2);
  put(mouth(), { colorWrite: false, depthWrite: false, stencilWrite: true, stencilRef: 1, stencilZPass: THREE.ReplaceStencilOp }, 0.05, -10);
  put(new THREE.CylinderGeometry(CR, CR, DEPTH, 32, 1, true), { color: 0x3b2a1c, side: THREE.BackSide }, -DEPTH / 2);
  put(mouth(), { color: 0x0d0906 }, -DEPTH);
  put(new THREE.TorusGeometry(CR, 0.012, 8, 40).rotateX(Math.PI / 2), { color: 0xf4f4f4 }, 0.04); // white rim
};

let view = null; // camera settings to restore after the drop
const cupTick = tick;
tick = function (dt) {
  const b = P[turn];
  if (b && b.cup && state == "roll") { // look down into the cup
    view = view || { pitch, zoom };
    const k = Math.min(1, dt * 4);
    pitch += (0.85 - pitch) * k; zoom += (1.6 - zoom) * k; look *= 1 - k;
    b.g.userData.sh.visible = false;
  } else if (view) {
    ({ pitch, zoom } = view); look = LOOK; view = null;
    P.forEach((q) => (q.g.userData.sh.visible = true));
  }
  // lift the flag out of the way when the ball gets close, like taking out the pin
  const ball = P[turn];
  if (flag && ball && hole) {
    const near = state != "menu" && Math.hypot(ball.x - hole.cup.x, ball.z - hole.cup.z) < 3;
    const pole = world.children[world.children.indexOf(flag) - 1];
    pole.position.y += ((near ? 3.4 : 1.2) - pole.position.y) * Math.min(1, dt * 4);
    flag.position.y = pole.position.y + 0.9;
  }
  if (arrow) Object.assign(arrow.material, { stencilWrite: true, stencilRef: 1, stencilFunc: THREE.NotEqualStencilFunc });
  cupTick(dt);
};
