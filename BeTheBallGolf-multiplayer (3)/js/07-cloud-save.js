// 07-cloud-save.js - Cloud save (only works when hosted on claude.ai)
let cloud = null;
const cloudReady = (async () => {
  try {
    if (!window.claude) return;
    const [db, u] = await Promise.all([claude.use("db"), claude.use("user")]);
    if (!db || !u) return;
    cloud = db.doc("data/users/" + (await u.id()) + "/golf");
  } catch (e) {
    cloud = null;
  }
})();
function mirror(n, w) {
  const U = ls("bg_users", {});
  if (U[me]) {
    Object.assign(U[me], { rounds: n.rounds || 0, aces: n.aces || 0, best: n.best ?? null });
    if (w && n.prog) U[me].prog = n.prog;
    sv("bg_users", U);
  }
}
async function cloudSync(k) {
  await cloudReady;
  if (!cloud) return;
  try {
    const U = ls("bg_users", {}),
      u = U[k],
      snap = await cloud.get();
    if (snap.exists) {
      mirror(snap.data(), true);
      toast("Cloud save loaded", 1200);
    } else {
      await cloud.set({
        name: u.name,
        rounds: u.rounds || 0,
        aces: u.aces || 0,
        best: u.best ?? null,
        prog: u.prog || null,
        at: Date.now(),
      });
      toast("Cloud save started", 1200);
    }
  } catch (e) {
    cloud = null;
  }
}
let cloudQ = Promise.resolve();
const cq = (fn) => {
  cloudQ = cloudQ.then(fn).catch(() => {});
};
const cloudAdd = (...a) => cq(() => cloudAdd0(...a));
const cloudProg = (p) =>
  cq(async () => {
    if (!cloud) return;
    const s = await cloud.get(),
      c = s.exists ? s.data() : {};
    await cloud.set({ ...c, prog: p });
  });
async function cloudAdd0(r, a, b) {
  if (!cloud) return;
  try {
    const s = await cloud.get(),
      c = s.exists ? s.data() : {},
      n = {
        ...c,
        name: (ls("bg_users", {})[me] || {}).name || "",
        rounds: (c.rounds || 0) + r,
        aces: (c.aces || 0) + a,
        best: b == null ? (c.best ?? null) : c.best == null ? b : Math.min(c.best, b),
        at: Date.now(),
      };
    await cloud.set(n);
    mirror(n);
  } catch (e) {}
}
