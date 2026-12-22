// Authoritative game server: serves the game and runs every match. PORT env sets the port.
const http = require("http"), fs = require("fs"), path = require("path"), crypto = require("crypto");
const { WebSocketServer } = require("ws");
const sim = require("./sim");
const ROOT = path.join(__dirname, ".."), MAX = 12, rooms = new Map();
const HOLE_MS = +process.env.HOLE_MS || 120000, COUNT_MS = +process.env.COUNT_MS || 3000, BREAK_MS = +process.env.BREAK_MS || 6000;
const TYPES = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css" };

const web = http.createServer((req, res) => {
  let u = req.url.split("?")[0];
  if (u == "/health") return res.end("ok");
  if (u == "/") u = "/index.html";
  if (!/^\/(index\.html|(js|css)\/[\w.-]+)$/.test(u)) return res.writeHead(404).end();
  fs.readFile(path.join(ROOT, u), (e, d) => (e ? res.writeHead(404).end() : res.writeHead(200, { "Content-Type": TYPES[path.extname(u)] }).end(d)));
});

const send = (p, m) => p.ws && p.ws.readyState == 1 && p.ws.send(JSON.stringify(m));
const all = (r, m) => r.players.forEach((p) => send(p, m));
const info = (r) => all(r, { t: "room", code: r.code, public: r.public, host: r.host, set: r.set, phase: r.phase,
  players: [...r.players.values()].map((p) => ({ id: p.id, name: p.name, on: !!p.ws, sc: p.sc })) });
const holeMsg = (r) => ({ t: "hole", H: r.H, set: r.set, seed: r.seed, wait: Math.max(0, r.go - Date.now()) });

function loadHole(r, i) {
  r.H = i; r.phase = "play"; r.go = Date.now() + COUNT_MS; r.end = r.go + HOLE_MS;
  r.sim.course(i, r.seed);
  r.players.forEach((p) => Object.assign(p, { x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, h: 0, st: 0, n: 0, done: false, moving: false, cup: false, air: false, rest: 0, time: 0, shot: { x: 0, z: 0 } }));
  info(r); all(r, holeMsg(r));
}
function finishHole(r) {
  r.phase = "between";
  r.players.forEach((p) => { p.sc[r.H] = p.done ? p.st + (r.set.mode == "speed" ? Math.floor(p.time0 / 10) : 0) : 8; p.moving = false; });
  snapshot(r);
  const last = r.H >= r.set.holes - 1;
  if (last) r.phase = "end";
  r.next = Date.now() + BREAK_MS;
  info(r); all(r, { t: "result", H: r.H, last });
}
function collide(r) {
  const b = [...r.players.values()].filter((p) => !p.done && !p.cup && p.st > 0), D = r.sim.BALL * 2;
  for (let i = 0; i < b.length; i++)
    for (let j = i + 1; j < b.length; j++) {
      const a = b[i], c = b[j], dx = c.x - a.x, dz = c.z - a.z, d = Math.hypot(dx, dz);
      if (d >= D || d < 1e-6 || Math.abs(a.y - c.y) >= D) continue;
      const nx = dx / d, nz = dz / d, v = (a.vx - c.vx) * nx + (a.vz - c.vz) * nz;
      if (v <= 0) continue; // already separating
      const k = v * 0.925; // equal masses, restitution 0.85
      a.vx -= k * nx; a.vz -= k * nz; c.vx += k * nx; c.vz += k * nz;
      for (const p of [a, c]) if (!p.moving) { p.moving = true; p.shot = { x: p.x, z: p.z }; p.time = 0; }
    }
}
const f = (v) => +v.toFixed(3);
function snapshot(r) {
  all(r, { t: "s", now: Date.now(), H: r.H, left: Math.max(0, r.end - Math.max(Date.now(), r.go)),
    b: [...r.players.values()].map((p) => [p.id, f(p.x), f(p.y), f(p.z), f(p.vx), f(p.vy), f(p.vz), p.st, +p.done, +p.moving, p.n, p.k, f(p.h), +p.cup, +p.air]) });
}
function step(r) {
  const now = Date.now();
  if (r.phase == "between" && now >= r.next) return loadHole(r, r.H + 1);
  if (r.phase != "play" || now < r.go) return;
  r.players.forEach((p) => {
    if (!p.done) p.time0 = (now - r.go) / 1000;
    if (p.moving) { r.sim.step(p); p.n++; }
  });
  if (r.set.collide) collide(r);
  if (++r.ticks % 2 == 0) snapshot(r);
  // a disconnected player never holds up the others
  const live = [...r.players.values()].filter((p) => p.ws);
  if (now >= r.end || (live.length && live.every((p) => p.done && !p.moving))) finishHole(r);
}
let due = Date.now();
setInterval(() => {
  for (let n = 0; due <= Date.now() && n < 10; n++, due += 1000 / 60) rooms.forEach(step);
  if (due < Date.now()) due = Date.now();
}, 8);

function drop(r, p) {
  r.players.delete(p.id);
  if (!r.players.size) return rooms.delete(r.code);
  if (r.host == p.id) r.host = ([...r.players.values()].find((q) => q.ws) || r.players.values().next().value).id;
  info(r);
}
const wss = new WebSocketServer({ server: web, maxPayload: 1024 });
let nextId = 1;
wss.on("connection", (ws) => {
  let r = null, p = null;
  ws.alive = true;
  ws.on("pong", () => (ws.alive = true));
  ws.on("error", () => {});
  const err = (text, gone) => ws.readyState == 1 && ws.send(JSON.stringify({ t: "error", text, gone }));
  const enter = (room, name) => {
    r = room;
    p = { id: nextId++, token: crypto.randomBytes(12).toString("hex"), name: String(name || "Player").slice(0, 14), ws, sc: [], k: 0 };
    Object.assign(p, { x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, h: 0, st: 0, n: 0, done: true, moving: false, shot: { x: 0, z: 0 } });
    r.players.set(p.id, p);
    r.host = r.host || p.id;
    send(p, { t: "joined", id: p.id, token: p.token, code: r.code });
    info(r);
  };
  ws.on("message", (raw) => {
    let m;
    try { m = JSON.parse(raw); } catch (e) { return; }
    if (!m) return;
    if (m.t == "ping") return ws.send('{"t":"pong"}');
    if (m.t == "list") return ws.send(JSON.stringify({ t: "list", rooms: [...rooms.values()].filter((q) => q.public && q.phase == "lobby" && q.players.size < MAX)
      .map((q) => ({ code: q.code, n: q.players.size, host: q.players.get(q.host).name })) }));
    if (!r && m.t == "create") {
      if (rooms.size >= 200) return err("Server is full");
      let code;
      do code = Array.from({ length: 5 }, () => "ABCDEFGHJKMNPQRSTUVWXYZ23456789"[crypto.randomInt(31)]).join(""); while (rooms.has(code));
      const room = { code, public: !!m.public, players: new Map(), phase: "lobby", set: { holes: 9, mode: "stroke", collide: true, course: 0 }, sim: sim(), ticks: 0 };
      rooms.set(code, room);
      return enter(room, m.name);
    }
    if (!r && (m.t == "join" || m.t == "resume")) {
      const q = rooms.get(String(m.code).toUpperCase());
      if (!q) return err("Room not found (it may have closed or the server restarted)", true);
      if (m.t == "resume") {
        const old = [...q.players.values()].find((x) => x.token === m.token);
        if (!old) return err("Your place in that room expired", true);
        if (old.ws) old.ws.terminate();
        r = q; p = old; p.ws = ws; clearTimeout(p.timer);
        send(p, { t: "joined", id: p.id, token: p.token, code: r.code, k: p.k });
        info(r);
        if (r.phase != "lobby") send(p, holeMsg(r));
        if (r.phase == "between" || r.phase == "end") send(p, { t: "result", H: r.H, last: r.phase == "end" });
        return;
      }
      if (q.phase != "lobby") return err("That match has already started");
      if (q.players.size >= MAX) return err("Room is full");
      return enter(q, m.name);
    }
    if (!p) return;
    const host = p.id == r.host;
    if (m.t == "shot") {
      if (!Number.isInteger(m.k) || m.k <= p.k) return;
      p.k = m.k;
      if (r.phase == "play" && Date.now() >= r.go - 100 && !p.done && !p.moving && Number.isFinite(m.a) && m.pw >= 0.04 && m.pw <= 1) {
        p.n = 0; p.time = 0; r.sim.hit(p, m.a, m.pw, !!m.lob);
      }
    } else if (m.t == "set" && host && r.phase == "lobby") {
      r.set = { holes: m.holes == 3 ? 3 : 9, mode: ["stroke", "match", "skins", "speed", "daily"].includes(m.mode) ? m.mode : "stroke", collide: !!m.collide, course: [0, 1, 2, 3].includes(m.course) ? m.course : 0 };
      if (r.set.mode == "daily") r.set.holes = 3;
      info(r);
    } else if (m.t == "start" && host && (r.phase == "lobby" || r.phase == "end")) {
      r.seed = r.set.mode == "daily" ? Math.floor(Date.now() / 864e5) * 31 + 500 : r.set.course * 10007;
      r.players.forEach((x) => { if (!x.ws) drop(r, x); else x.sc = []; });
      loadHole(r, 0);
    } else if (m.t == "lobby" && host && r.phase == "end") {
      r.phase = "lobby"; r.players.forEach((x) => (x.sc = [])); info(r);
    } else if (m.t == "leave") { drop(r, p); r = p = null; }
  });
  ws.on("close", () => {
    if (!p || p.ws !== ws) return;
    const room = r, me = p;
    me.ws = null;
    if (room.host == me.id) { const q = [...room.players.values()].find((x) => x.ws); if (q) room.host = q.id; }
    me.timer = setTimeout(() => drop(room, me), 60000); // grace period to reconnect
    info(room);
  });
});
setInterval(() => wss.clients.forEach((ws) => { if (!ws.alive) return ws.terminate(); ws.alive = false; ws.ping(); }), 10000);
module.exports = { collide };
web.listen(process.env.PORT || 8080, () => console.log("Golf server on http://localhost:" + (process.env.PORT || 8080)));
