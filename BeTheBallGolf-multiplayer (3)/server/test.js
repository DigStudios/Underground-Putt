// Starts the server and drives real WebSocket clients against it.
process.env.PORT = 8099; process.env.HOLE_MS = 4000; process.env.COUNT_MS = 200; process.env.BREAK_MS = 200;
const { collide } = require("./server");
const WebSocket = require("ws"), assert = require("assert");
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const client = () => new Promise((res) => {
  const ws = new WebSocket("ws://localhost:8099"), c = { ws, got: {}, send: (m) => ws.send(JSON.stringify(m)) };
  ws.on("message", (d) => { const m = JSON.parse(d); c.got[m.t] = m; });
  ws.on("open", () => res(c));
});
const ok = (s) => console.log("PASS", s);
(async () => {
  const a = { x: 0, y: 0, z: 0, vx: 2, vz: 0, st: 1, moving: true }, b = { x: 0.2, y: 0, z: 0, vx: 0, vz: 0, st: 1, moving: false };
  collide({ players: new Map([[1, a], [2, b]]), sim: { BALL: 0.13 } });
  assert(b.vx > a.vx && b.moving && Math.abs(a.vx + b.vx - 2) < 1e-9); ok("collision transfers momentum");
  const C = [await client()];
  C[0].send({ t: "create", public: true, name: "P0" }); await wait(100);
  const code = C[0].got.joined.code;
  for (let i = 1; i < 13; i++) { C.push(await client()); C[i].send({ t: "join", code, name: "P" + i }); await wait(30); }
  await wait(100);
  assert.equal(C[0].got.room.players.length, 12); assert(C[12].got.error); ok("12 join, 13th refused");
  C[12].send({ t: "list" }); await wait(100); assert.equal(C[12].got.list.rooms.length, 0); ok("full room hidden from browser");
  C.pop().ws.close();
  C[0].send({ t: "set", holes: 3, mode: "stroke", collide: true, course: 2 }); C[0].send({ t: "start" }); await wait(400);
  assert(C.every((c) => c.got.hole && c.got.hole.H == 0)); ok("all load hole 1");
  assert(C.every((c) => c.got.hole.seed == 20014)); ok("host course choice reaches everyone");
  C.forEach((c, i) => c.send({ t: "shot", k: 1, a: (i - 5.5) * 0.02, pw: 0.3 + i * 0.02, lob: false }));
  await wait(1000);
  const s = C[0].got.s.b;
  assert(s.every((b) => b[7] >= 1 && (Math.hypot(b[1], b[3]) > 0.5 || b[7] > 1))); ok("12 simultaneous shots move");
  assert(C.every((c) => c.got.s.b.length == 12)); ok("every client receives all 12 balls");
  const token = C[1].got.joined.token; C[1].ws.close(); await wait(100);
  C[1] = await client(); C[1].send({ t: "resume", code, token }); await wait(300);
  assert(C[1].got.joined && C[1].got.hole && C[1].got.s); ok("reconnect restores place");
  C[0].ws.close(); await wait(100); assert.notEqual(C[1].got.room.host, C[0].got.joined.id); ok("host migrates");
  await wait(12000);
  assert.equal(C[1].got.result.last, true); assert(C[1].got.room.players.every((p) => p.sc.length == 3)); ok("timer advances through 3 holes");
  const h = C.find((c) => c.ws.readyState == 1 && c.got.joined.id == C[1].got.room.host);
  h.send({ t: "lobby" }); await wait(100); assert.equal(C[1].got.room.phase, "lobby"); ok("return to lobby");
  process.exit(0);
})().catch((e) => { console.error("FAIL", e.message); process.exit(1); });
