// 10-online-rooms.js - Room codes and ghost balls (claude.ai only)
let R = null,
  online = false,
  ghosts = {},
  lastP = 0,
  rc = "",
  began = false,
  lastGo = 0;
const mp = { n: "", h: -1, s: 0, x: 0, z: 0, t: [], d: false, go: null };
const esc = (s) =>
    String(s).replace(
      /[&<>"']/g,
      (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c],
    ),
  ci = (n) => [...String(n)].reduce((a, c) => a + c.charCodeAt(0), 0) % 6;
function pres(p) {
  Object.assign(mp, p);
  R && R.presence(mp).catch(() => {});
}
const peerRows = () =>
  R.peers().map((q) => {
    const s = q.presence || {};
    return {
      name: s.n || "Player",
      col: COL[ci(s.n)],
      sc: Array.isArray(s.t) ? s.t.map((x) => +x || 0) : [],
    };
  });
function board() {
  const L = R ? R.peers() : [];
  $("lb").innerHTML = L.map((q) => {
    const s = q.presence || {},
      t = (Array.isArray(s.t) ? s.t : []).reduce((a, b) => a + (+b || 0), 0);
    return `<div>${q.isMe ? "▶ " : ""}${esc(s.n || "Player")} · hole ${(+s.h || 0) + 1} · ${t + (+s.s || 0)}</div>`;
  }).join("");
}
function lobby() {
  $("lob").innerHTML = R
    ? `<p>Room <b>${esc(rc.toUpperCase())}</b>: share this code. In the room: ${
        R.peers()
          .map((q) => esc((q.presence && q.presence.n) || "Player"))
          .join(", ") || "just you"
      }</p>`
    : "";
}
function onPeers() {
  board();
  lobby();
  R.peers().forEach((q) => {
    const g = q.presence && q.presence.go;
    if (g && !q.isMe && +g.t !== lastGo && setupList[0] && !began && state == "menu") {
      lastGo = +g.t;
      N = g.n == 3 ? 3 : 9;
      MODE = ["match", "skins", "speed", "daily"].includes(g.m) ? g.m : "stroke";
      begin();
    }
  });
}
async function goOnline(code) {
  const room = window.claude && (await claude.use("room").catch(() => null));
  if (!room) return toast("Online rooms are not available in this view", 2600);
  rc = (code || Math.random().toString(36).slice(2, 6)).toLowerCase().replace(/[^a-z0-9]/g, "");
  if (rc.length < 3) return toast("Enter a room code", 1800);
  if (R) await R.leave().catch(() => {});
  try {
    R = await room.join("golf-" + rc);
  } catch (e) {
    R = null;
    return toast("Could not join the room (" + ((e && e.code) || "error") + ")", 2800);
  }
  online = true;
  $("rc").value = rc.toUpperCase();
  R.onPeers(onPeers);
  pres({ n: setupList[0].name, h: -1, t: [], go: null, k: prog().sk });
  onPeers();
}
$("rn").onclick = () => goOnline("");
$("rj").onclick = () => goOnline($("rc").value);
/* ---- course ---- */
