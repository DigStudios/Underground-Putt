// 08-progression-and-shop.js - Profile, XP, trophies, skins shop
function profile() {
  const u = ls("bg_users", {})[me] || {};
  panel(
    `<h2>${esc(u.name || "")}</h2><p>Level <b>${lvl(prog().xp)}</b> · ${prog().xp} XP · ${prog().coins} coins</p><p>Trophies: ${trophyList()}</p><p>Rounds played: <b>${u.rounds || 0}</b></p><p>Best 9 holes: <b>${u.best ?? "-"}</b></p><p>Holes in one: <b>${u.aces || 0}</b></p><p>${cloud ? "Cloud save is on: your stats follow you across devices." : "Cloud save is off here: stats stay on this device. Open the page signed in to claude.ai to turn it on."}</p><button id="x">Close</button>`,
  );
}
$("pf").onclick = profile;
$("sh").onclick = shop;
/* ---- progression ---- */
const SKINS = [["classic", "Classic", 0, 1]],
  TRAILS = [
    ["none", "No trail", 0, 1],
    ["comet", "Comet", 100, 2],
    ["fire", "Fire", 200, 3],
    ["ice", "Ice", 200, 4],
    ["gold", "Gold dust", 350, 5],
    ["rainbow", "Rainbow", 500, 7],
  ];
const TRO = {
  first: "First round",
  five: "5 rounds",
  ace: "Hole in one",
  birdie: "Birdie",
  eagle: "Eagle",
  winner: "Won a multiplayer round",
};
const lvl = (xp) => Math.floor(Math.sqrt(xp / 100)) + 1;
function pg() {
  const U = ls("bg_users", {}),
    u = U[me];
  if (!u) return null;
  u.prog = Object.assign(
    { xp: 0, coins: 0, own: ["classic", "none"], sk: "classic", tr: "none", tro: {} },
    u.prog || {},
  );
  return { U, u, p: u.prog };
}
const prog = () => {
  const r = pg();
  return r ? r.p : { xp: 0, coins: 0, sk: "classic", tr: "none", tro: {} };
};
const trophyList = () => {
  const t = prog().tro,
    k = Object.keys(TRO).filter((x) => t[x]);
  return k.length ? k.map((x) => esc(TRO[x])).join(", ") : "none yet";
};
function awardRound() {
  const r = pg(),
    m = r && P.find((q) => q.acct === me);
  if (!m) return "";
  const { U, u, p } = r;
  let xp = 0;
  const got = new Set();
  m.sc.forEach((s, h) => {
    if (s == null) return;
    const d = s - mkHole(h).par;
    xp += 20 + (s == 1 ? 100 : d <= -2 ? 40 : d == -1 ? 15 : d == 0 ? 5 : 0);
    if (s == 1) got.add("ace");
    else if (d <= -2) got.add("eagle");
    else if (d == -1) got.add("birdie");
  });
  const S = stand(P);
  if (P.length > 1 && S.v[P.indexOf(m)] === (S.hi ? Math.max(...S.v) : Math.min(...S.v))) {
    xp += 30;
    got.add("winner");
  }
  if (MODE == "daily") xp += 25;
  if (u.rounds <= 1) got.add("first");
  if (u.rounds >= 5) got.add("five");
  const l0 = lvl(p.xp);
  let coins = Math.round(xp / 2);
  const nt = [...got].filter((x) => !p.tro[x]);
  nt.forEach((x) => {
    p.tro[x] = 1;
    coins += 50;
  });
  p.xp += xp;
  p.coins += coins;
  sv("bg_users", U);
  cloudProg(p);
  const l1 = lvl(p.xp);
  return (
    `<p>+${xp} XP · +${coins} coins${l1 > l0 ? ` · <b style="color:var(--acc)">LEVEL UP! Level ${l1}</b>` : ""}</p>` +
    (nt.length ? `<p>New trophies: ${nt.map((x) => esc(TRO[x])).join(", ")} (+50 coins each)</p>` : "")
  );
}
function shop() {
  const r = pg();
  if (!r) return;
  const { p } = r,
    L = lvl(p.xp),
    btn = 'style="width:auto;margin:0;padding:6px 12px"';
  const row = (k, list) =>
    list
      .map(([id, nm, pr, ml]) => {
        const own = p.own.includes(id);
        return `<div class="pl"><span style="flex:1">${nm}${own ? "" : ` · ${pr} coins · L${ml}`}</span>${p[k] == id ? "<b>Equipped</b>" : own ? `<button data-a="eq" data-k="${k}" data-i="${id}" ${btn}>Equip</button>` : L < ml ? "<span>Locked</span>" : `<button data-a="buy" data-k="${k}" data-i="${id}" ${btn}>Buy</button>`}</div>`;
      })
      .join("");
  panel(
    `<h2>Shop</h2><p>Level <b>${L}</b> · ${p.xp} XP · <b>${p.coins}</b> coins. Earn XP and coins by finishing rounds.</p><h2 style="font-size:16px;margin-top:10px">Trails</h2>${row("tr", TRAILS)}<button id="x">Close</button>`,
  );
  $("pc")
    .querySelectorAll("[data-a]")
    .forEach(
      (b) =>
        (b.onclick = () => {
          const rr = pg(),
            q = rr.p,
            k = b.dataset.k,
            it = (k == "sk" ? SKINS : TRAILS).find((x) => x[0] == b.dataset.i);
          if (!it) return;
          if (b.dataset.a == "buy") {
            if (q.coins < it[2] || lvl(q.xp) < it[3]) return toast("Not enough coins", 1200);
            q.coins -= it[2];
            q.own.push(it[0]);
          }
          if (q.own.includes(it[0])) q[k] = it[0];
          sv("bg_users", rr.U);
          cloudProg(q);
          shop();
        }),
    );
}
