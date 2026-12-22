// 26-multiplayer.js - Online play: lobby, prediction of your ball, interpolation of everyone else's
const net = { on: false, ws: null, id: 0, room: null, me: null, buf: [], off: null, goAt: 0, left: 0, acc: 0, spec: 0, seen: 0, sess: null };
const URL_WS = location.protocol.startsWith("http") ? location.origin.replace(/^http/, "ws") : "ws://localhost:8080";
const soloPhysics = physics, soloNext = nextTurn, netTick = tick;
let stepping = false;
physics = (dt) => (!net.on || stepping) && soloPhysics(dt);
nextTurn = () => (net.on ? net.me && (net.me.moving = false) : soloNext());

const box = document.createElement("div");
box.className = "ov"; box.hidden = true;
box.innerHTML = '<div class="card"></div>';
const info = document.createElement("div");
info.style.cssText = "position:fixed;top:30%;left:0;right:0;text-align:center;z-index:11;pointer-events:none;font:800 22px system-ui;text-shadow:0 2px 4px #000";
document.body.append(box, info);
function netView(h) { box.firstChild.innerHTML = h; box.hidden = false; }
const out = (m) => net.ws && net.ws.readyState == 1 && net.ws.send(JSON.stringify(m));
const name = () => (setupList[0] && setupList[0].name) || "Player";

function connect(first) {
  if (net.ws && net.ws.readyState < 2) { net.pending = first; return net.ws.readyState == 1 && out(first); }
  const ws = (net.ws = new WebSocket(URL_WS));
  ws.onopen = () => { net.seen = Date.now(); net.off = null; out(net.sess ? { t: "resume", ...net.sess } : net.pending || first || { t: "list" }); net.pending = null; };
  ws.onmessage = (e) => { net.seen = Date.now(); onMsg(JSON.parse(e.data)); };
  ws.onclose = () => {
    if (net.ws !== ws) return;
    if (net.sess) { toast("Connection lost. Reconnecting…", 2500); setTimeout(() => net.sess && connect(), 2000); }
    else if (!box.hidden) netView('<h2>Cannot reach the server</h2><p>It may be waking up. Try again in a minute.</p><button data-a="home">Retry</button><button data-a="close">Back</button>');
  };
}
setInterval(() => {
  out({ t: "ping" });
  if (net.sess && net.ws.readyState == 1 && Date.now() - net.seen > 8000) net.ws.close();
}, 3000);

function home() {
  netView(`<h2>Online multiplayer</h2><button class="go" data-a="pub">Create public lobby</button><button data-a="priv">Create private lobby</button>
  <div class="row"><input id="jc" placeholder="Room code" maxlength="5"><button data-a="join">Join</button></div>
  <h2>Public lobbies</h2><div id="rl"><p>Connecting…</p></div><button data-a="home">Refresh</button><button data-a="close">Back</button>`);
  connect({ t: "list" });
}
function lobbyView() {
  const R = net.room, s = R.set, host = R.host == net.id, dis = host ? "" : "disabled";
  netView(`<h2>Room ${R.code}</h2><p>${R.public ? "Public" : "Private"} · ${R.players.length}/12</p>
  ${R.players.map((p) => `<div>${esc(p.name)}${p.id == R.host ? " (host)" : ""}${p.on ? "" : " · reconnecting"}</div>`).join("")}
  <select id="sc2" ${dis}>${[1, 2, 3, 4].map((n) => `<option value="${n - 1}">Course ${n}</option>`).join("")}</select>
  <select id="sh" ${dis}><option value="3">3 holes</option><option value="9">9 holes</option></select>
  <select id="sm" ${dis}>${Object.keys(DESC).map((k) => `<option value="${k}">${k == "daily" ? "Daily course" : LBL[k]}</option>`).join("")}</select>
  <label><input type="checkbox" id="sc" style="width:auto" ${s.collide ? "checked" : ""} ${dis}> Ball collisions</label>
  ${host ? '<button class="go" data-a="start">Start match</button>' : "<p>Waiting for the host…</p>"}<button data-a="leave">Leave</button>`);
  $("sh").value = s.holes; $("sm").value = s.mode; $("sc2").value = s.course;
  ["sh", "sm", "sc", "sc2"].forEach((id) => ($(id).onchange = () => out({ t: "set", holes: +$("sh").value, mode: $("sm").value, collide: $("sc").checked, course: +$("sc2").value })));
}
box.onclick = (e) => {
  const a = e.target.dataset.a, code = e.target.dataset.code;
  if (code) connect({ t: "join", code, name: name() });
  else if (a == "pub" || a == "priv") connect({ t: "create", public: a == "pub", name: name() });
  else if (a == "join") connect({ t: "join", code: $("jc").value.trim(), name: name() });
  else if (a == "home") home();
  else if (a == "start") out({ t: "start" });
  else if (a == "close") box.hidden = true;
  else if (a == "leave") leave();
};
function clearBalls() { P.forEach((p) => p.g && scene.remove(p.g)); P = []; }
function quit() {
  net.on = false; net.sess = net.room = net.me = null; keep(null);
  clearBalls(); info.textContent = ""; $("panel").hidden = true;
  showSetup();
}
function leave() { out({ t: "leave" }); quit(); home(); }

function tag(text) {
  const c = document.createElement("canvas"); c.width = 256; c.height = 64;
  const x = c.getContext("2d"); x.font = "700 34px sans-serif"; x.textAlign = "center"; x.lineWidth = 6;
  x.strokeText(text, 128, 44); x.fillStyle = "#fff"; x.fillText(text, 128, 44);
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c) }));
  s.scale.set(0.9, 0.23, 1); s.position.y = 0.4;
  return s;
}
function sync() { // ball list always matches the room's player list
  P = net.room.players.map((q) => {
    let p = P.find((x) => x.id == q.id);
    if (!p) {
      p = { id: q.id, name: q.name, col: COL[0], tr: "none", h: 0, x: 0, y: 0, z: 0, st: 0, th: 0, n: 0, k: 0, done: false, moving: false, hist: [], ox: 0, oz: 0, g: ball(COL[0], "classic") };
      if (q.id != net.id) p.g.add(tag(q.name));
      scene.add(p.g);
    }
    p.sc = q.sc.slice();
    return p;
  }).concat((P.forEach((p) => net.room.players.some((q) => q.id == p.id) || scene.remove(p.g)), []));
  net.me = P.find((p) => p.id == net.id);
}
function onMsg(m) {
  if (m.t == "s") return onSnap(m);
  if (m.t == "list" && $("rl")) $("rl").innerHTML = m.rooms.map((r) => `<button data-code="${r.code}">${esc(r.host)}’s game · ${r.n}/12</button>`).join("") || "<p>None open right now.</p>";
  if (m.t == "joined") { net.id = m.id; net.sess = { code: m.code, token: m.token }; net.lastK = m.k || 0; keep(net.sess); }
  if (m.t == "error") { toast(m.text, 3000); if (m.gone) { net.sess = null; keep(null); if (net.on || net.room) { quit(); home(); } } }
  if (m.t == "room") {
    net.room = m;
    if (net.on) sync();
    if (m.phase == "lobby") { if (net.on) { net.on = false; clearBalls(); info.textContent = ""; $("panel").hidden = true; showSetup(); } lobbyView(); }
    else if (m.phase == "end" && !$("panel").hidden) results(true);
  }
  if (m.t == "hole") {
    net.on = true; box.hidden = true; $("panel").hidden = true;
    clearBalls(); H = m.H; N = m.set.holes; MODE = m.set.mode; SEED = m.seed;
    hole = mkHole(H); build(hole); sync();
    net.me.k = net.lastK || 0;
    net.buf = []; net.goAt = performance.now() + m.wait; net.acc = 0;
    turn = P.indexOf(net.me); state = "watch"; aim = camHead = ang(net.me);
    $("setup").hidden = true; $("lb").hidden = $("hud").hidden = $("ctl").hidden = false;
  }
  if (m.t == "result") results(m.last);
}
function results(last) {
  const S = stand(P), host = net.room.host == net.id, order = P.map((p, i) => i).sort((a, b) => (S.hi ? S.v[b] - S.v[a] : S.v[a] - S.v[b]));
  $("pc").innerHTML = `<h2>${last ? "Final results" : "Hole " + (H + 1) + " complete"}</h2>` +
    order.map((i) => `<div>${esc(P[i].name)} · ${P[i].sc.join(" ")} · <b>${S.v[i]} ${HDR[MODE]}</b></div>`).join("") +
    (!last ? "<p>Next hole starts shortly…</p>" : host ? '<button class="go" data-n="start">Rematch</button><button data-n="lobby">Return to lobby</button>' : "<p>Waiting for the host…</p>") +
    (last ? '<button data-n="leave">Leave</button>' : "");
  $("panel").hidden = false;
  $("pc").querySelectorAll("[data-n]").forEach((b) => (b.onclick = () => (b.dataset.n == "leave" ? leave() : out({ t: b.dataset.n }))));
}
function adopt(p, s) { // take the server's state and ease the visible jump away
  p.ox += p.x - s.x; p.oz += p.z - s.z;
  Object.assign(p, s, { hist: [] });
}
function onSnap(m) {
  if (!net.on || m.H != H) return;
  const off = m.now - performance.now();
  net.off = net.off == null || off > net.off ? off : net.off - 0.5;
  net.left = m.left;
  const map = {};
  for (const [id, x, y, z, vx, vy, vz, st, done, moving, n, k, h, cup, air] of m.b) {
    const p = P.find((q) => q.id == id), s = { x, y, z, vx, vy, vz, st, done: !!done, moving: !!moving, n, h, cup: !!cup, air: !!air, rest: 0 };
    if (!p) continue;
    map[id] = s;
    if (p != net.me) { if (s.done && !p.done) toast(p.name + " is in", 1200); p.st = st; p.done = !!done; p.moving = !!moving; continue; }
    if (k < p.k) continue; // server has not processed our latest shot yet
    const at = p.hist[n], good = at && Math.hypot(at[0] - x, at[1] - z) < 0.3;
    if (s.moving) { if (!good) { delete s.h; adopt(p, s); } }
    else if (!p.moving || !good || p.n > n + 5) { delete s.h; adopt(p, s); }
  }
  net.buf.push({ now: m.now, map });
  if (net.buf.length > 30) net.buf.shift();
}
function interpolate() {
  const t = performance.now() + net.off - 120, B = net.buf;
  if (!B.length) return;
  let i = B.length - 1;
  while (i > 0 && B[i].now > t) i--;
  const a = B[i], b = B[i + 1] || a, f = b == a ? 0 : Math.max(0, Math.min(1, (t - a.now) / (b.now - a.now)));
  P.forEach((p) => {
    const u = a.map[p.id], v = b.map[p.id] || u;
    if (p == net.me || !u) return;
    const jump = Math.hypot(v.x - u.x, v.z - u.z) > 3 ? Math.round(f) : f; // water resets don't glide
    p.x = u.x + (v.x - u.x) * jump; p.z = u.z + (v.z - u.z) * jump; p.y = u.y + (v.y - u.y) * f; p.h = v.h;
  });
}
function predict(dt) {
  const p = net.me;
  for (net.acc += dt; net.acc >= 1 / 60; net.acc -= 1 / 60) {
    if (!p.moving) continue;
    const was = turn; turn = P.indexOf(p); vx = p.vx; vy = p.vy; vz = p.vz; stepping = true;
    for (let i = 0; i < 12 && p.moving; i++) physics(1 / 720);
    stepping = false; turn = was; p.vx = vx; p.vy = vy; p.vz = vz;
    p.hist[++p.n] = [p.x, p.z];
  }
  p.ox *= 0.85; p.oz *= 0.85;
  if (Math.hypot(p.ox, p.oz) > 3) p.ox = p.oz = 0;
}
tick = function (dt) {
  if (!net.on || !net.me) return netTick(dt);
  const p = net.me, wait = net.goAt - performance.now();
  if (state == "roll" && !p.moving && P[turn] == p && p.fresh) { // release() just fired
    Object.assign(p, { moving: true, fresh: false, n: 0, hist: [], vx, vy, vz });
    net.lastK = ++p.k;
    out({ t: "shot", k: p.k, a: aim, pw, lob });
    pw = 0;
  }
  predict(dt);
  interpolate();
  const watching = p.done && !p.moving;
  let who = p;
  if (watching) {
    const rest = P.filter((q) => q != p && !q.done);
    who = rest[net.spec % rest.length] || p;
    if (who != p) aim = who.h;
  }
  turn = P.indexOf(who);
  const next = p.moving ? "roll" : watching || wait > 0 ? "watch" : "aim";
  if (next != state) { if (next == "aim") aim = ang(p); charging = false; state = next; hud(); }
  p.fresh = state == "aim";
  if (who.st !== net.shown) { net.shown = who.st; hud(); }
  info.textContent = wait > 0 ? Math.ceil(wait / 1000) : "";
  $("lb").innerHTML = `<div>⏱ ${Math.ceil(net.left / 1000)}s${watching ? " · spectating (Tab / tap here)" : ""}</div>` +
    P.map((q) => `<div>${q == p ? "▶ " : ""}${esc(q.name)} · ${q.st}${q.done ? " ✓" : ""} · ${q.sc.reduce((s, v) => s + v, 0)}</div>`).join("");
  // draw own ball with the smoothing offset, then restore the true position
  const x = p.x, z = p.z;
  p.x += p.ox; p.z += p.oz;
  netTick(dt);
  p.x = x; p.z = z;
};
$("lb").onclick = () => net.spec++;
addEventListener("keydown", (e) => { if (e.key == "Tab" && net.on) { e.preventDefault(); net.spec++; } });
const soloMenu = $("mn").onclick;
$("mn").onclick = () => (net.on ? confirm("Leave this match?") && leave() : soloMenu());
addEventListener("load", () => {
  if (!renderer) return;
  $("lb").style.pointerEvents = "auto";
  const before = scene.onBeforeRender;
  scene.onBeforeRender = (...a) => {
    before(...a);
    if (net.on) P.forEach((q) => (q.g.visible = !(camMode && q == P[turn])));
  };
});
// the new online button replaces the old claude.ai-only room controls
const play = document.createElement("button");
play.className = "go"; play.textContent = "Online multiplayer"; play.onclick = home;
$("start").before(play);
["rc", "rj", "rn", "invite", "lob"].forEach((id) => $(id) && ($(id).style.display = "none"));
joinInvite = () => {};
// a refresh in the same tab rejoins the match (the server holds the place for 60 s)
function keep(s) { try { s ? sessionStorage.setItem("golfRoom", JSON.stringify(s)) : sessionStorage.removeItem("golfRoom"); } catch (e) {} }
addEventListener("load", () => {
  try { net.sess = JSON.parse(sessionStorage.getItem("golfRoom")); } catch (e) {}
  if (net.sess) { netView("<h2>Rejoining your match…</h2>"); connect(); }
});
