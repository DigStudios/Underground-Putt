// 13-rounds-and-scores.js - Turns, holes, scoreboard, stats
function begin() {
  SEED = MODE == "daily" ? Math.floor(Date.now() / 864e5) * 31 + 500 : 0;
  if (online) setupList = setupList.slice(0, 1);
  began = true;
  $("lb").hidden = !online;
  P = setupList.map((p, i) => ({
    ...p,
    col: COL[i],
    sc: [],
    th: 0,
    g: ball(COL[i], p.acct ? prog().sk : "classic"),
    tr: p.acct ? prog().tr : "none",
    h: 0,
    x: 0,
    z: 0,
    st: 0,
    done: false,
  }));
  H = 0;
  $("setup").hidden = true;
  $("hud").hidden = $("ctl").hidden = false;
  load();
}
function load() {
  hole = mkHole(H);
  build(hole);
  P.forEach((p) => {
    p.x = p.z = p.y = 0;
    p.th = 0;
    p.st = 0;
    p.done = false;
    p.h = 0;
    scene.add(p.g);
  });
  nextTurn();
}
const ang = (p) => Math.atan2(hole.cup.x - p.x, -(hole.cup.z - p.z)),
  dist = (p) => Math.hypot(hole.cup.x - p.x, hole.cup.z - p.z);
function nextTurn() {
  const w = P.filter((p) => !p.done);
  if (!w.length) return endHole();
  turn = P.indexOf(w.sort((a, b) => dist(b) - dist(a))[0]);
  aim = ang(P[turn]);
  state = "aim";
  pw = 0;
  charging = false;
  toast(P[turn].name + (P.length > 1 ? "’s shot" : ""), 1100);
  hud();
}
function hud() {
  const p = P[turn];
  $("info").innerHTML =
    `Hole <b>${H + 1}/${N}</b> · Par <b>${hole.par}</b> · ${LBL[MODE]}<br>${esc(p.name)} · strokes <b>${p.st}</b> · ${dist(p).toFixed(0)} m to go<br>${hole.ws ? `Wind <span id="wd" style="display:inline-block">↑</span> <b>${hole.ws.toFixed(1)}</b> m/s` : "Calm"}${MODE == "speed" ? '<br><span id="tm"></span>' : ""}`;
}
function endHole() {
  state = "between";
  P.forEach((p) => (p.sc[H] = p.st + (MODE == "speed" ? Math.floor(p.th / 10) : 0)));
  online && pres({ t: P[0].sc, s: 0 });
  const ace = P.find((p) => p.st == 1);
  if (ace) toast("HOLE IN ONE — " + ace.name + "!", 2500);
  setTimeout(() => scores(true), ace ? 1800 : 700);
}
function scores(auto) {
  const last = H >= N - 1,
    tot = (p) => p.sc.reduce((a, b) => a + (b || 0), 0),
    Q = online ? peerRows() : P,
    S = stand(Q);
  let h =
    `<h2>${auto && last ? "Final scores" : "Scorecard"}</h2><div style="overflow:auto"><table><tr><th></th>${Array.from({ length: N }, (_, i) => `<th>${i + 1}</th>`).join("")}<th>${HDR[MODE]}</th></tr>` +
    Q.map(
      (p, qi) =>
        `<tr><td><span class="dot" style="background:${p.col};display:inline-block"></span> ${esc(p.name)}</td>${Array.from({ length: N }, (_, i) => `<td>${p.sc[i] ?? ""}</td>`).join("")}<td><b>${S.v[qi]}</b></td></tr>`,
    ).join("") +
    "</table></div>";
  if (auto && last) {
    const win = Q[best(S)];
    h += `<p>${online ? "Standings leader" : "Winner"}: <b style="color:var(--acc)">${esc(win.name)}</b></p>`;
    if (MODE == "daily") {
      const d = ls("bg_daily", {}),
        k = String(SEED),
        t = tot(Q[0]),
        b = d.k == k ? Math.min(d.best, t) : t;
      sv("bg_daily", { k, best: b });
      h += `<p>Today’s best: <b>${b}</b></p>`;
    }
    saveStats(tot);
    h += awardRound();
  }
  panel(
    h +
      (auto
        ? `<button class="go" data-go>${last ? "Back to menu" : "Next hole"}</button>`
        : '<button id="x">Close</button>'),
    auto
      ? () => {
          if (last) {
            showSetup();
          } else {
            H++;
            load();
          }
        }
      : null,
  );
}
function saveStats(tot) {
  const U = ls("bg_users", {});
  P.forEach((p) => {
    const u = p.acct && U[p.acct];
    if (!u) return;
    u.rounds++;
    u.aces += p.sc.filter((s) => s == 1).length;
    if (N == 9 && MODE == "stroke" && (u.best == null || tot(p) < u.best)) u.best = tot(p);
    if (p.acct === me)
      cloudAdd(1, p.sc.filter((s) => s == 1).length, N == 9 && MODE == "stroke" ? tot(p) : null);
  });
  sv("bg_users", U);
}
$("sb").onclick = () => state !== "menu" && scores(false);
$("mn").onclick = () => {
  state = "menu";
  showSetup();
};
$("lf").onclick = toggleLob;
addEventListener("keydown", (e) => {
  if (e.key == "l" || e.key == "L") toggleLob();
});
function toggleLob() {
  lob = !lob;
  $("lf").textContent = "Shot: " + (lob ? "LOB (flies over hazards)" : "ROLL");
}
$("cam").onclick = () => {
  camMode = (camMode + 1) % 2;
  toast(camMode ? "Inside the ball" : "Ball chase cam", 900);
};

/* ---- shooting ---- */
