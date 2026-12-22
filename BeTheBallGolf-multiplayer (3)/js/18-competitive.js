// 18-competitive.js - Phase 8: ranked ladder, monthly seasons, leaderboard, 3-round tournaments
const SEASON = new Date().toISOString().slice(0, 7);
const tier = (n) => (n >= 500 ? "Diamond" : n >= 250 ? "Gold" : n >= 100 ? "Silver" : "Bronze");
const ranks = () => ls("bg_rank", {});
const signed = (n) => (n > 0 ? "+" + n : n);
function recordRound() {
  if (online || (MODE != "stroke" && MODE != "daily")) return "";
  const all = ranks(), season = (all[SEASON] ||= {}), T = ls("bg_tour", null);
  const par = Array.from({ length: N }, (_, h) => mkHole(h).par).reduce((a, b) => a + b, 0);
  let out = "";
  P.forEach((p) => {
    const diff = p.sc.reduce((a, b) => a + (b || 0), 0) - par;
    const r = (season[p.name] ||= { pts: 0, rounds: 0, best: {} });
    r.pts = Math.max(0, r.pts + 10 - diff * 3);
    r.rounds++;
    r.best[N] = Math.min(r.best[N] ?? 999, diff);
    out += `<p>${esc(p.name)}: ${tier(r.pts)}, ${r.pts} rank points</p>`;
    if (T) T.total[p.name] = { score: (T.total[p.name]?.score || 0) + diff, played: (T.total[p.name]?.played || 0) + 1 };
  });
  sv("bg_rank", all);
  if (T) {
    T.round++;
    const table = Object.entries(T.total).filter(([, v]) => v.played == T.round).sort((a, b) => a[1].score - b[1].score);
    out += `<h3>Tournament after round ${T.round} of 3</h3>` + table.map(([n, v], i) => `<p>${i + 1}. ${esc(n)} (${signed(v.score)})</p>`).join("");
    if (T.round >= 3 && table[0]) out += `<p><b>Champion: ${esc(table[0][0])}</b></p>`;
    sv("bg_tour", T.round >= 3 ? null : T);
  }
  return out;
}
const baseAward = awardRound;
awardRound = function () { return baseAward() + recordRound(); };
function ladder() {
  const all = ranks(), T = ls("bg_tour", null);
  const rows = Object.entries(all[SEASON] || {}).sort((a, b) => b[1].pts - a[1].pts).slice(0, 10)
    .map(([n, r], i) => `<p>${i + 1}. <b>${esc(n)}</b>: ${tier(r.pts)}, ${r.pts} pts, ${r.rounds} rounds${Object.entries(r.best).map(([h, d]) => `, best ${h} holes ${signed(d)}`).join("")}</p>`);
  const past = Object.keys(all).filter((s) => s != SEASON).map((s) => {
    const top = Object.entries(all[s]).sort((a, b) => b[1].pts - a[1].pts)[0];
    return top ? `<p>${s} champion: ${esc(top[0])}</p>` : "";
  });
  panel(`<h2>Season ${SEASON}</h2>${rows.join("") || "<p>No ranked rounds yet. Finish a stroke play or daily round on this device.</p>"}${past.join("")}
    <button id="tn">${T ? `Cancel tournament (round ${T.round + 1} of 3 next)` : "Start 3-round tournament"}</button><button id="x">Close</button>`);
  $("tn").onclick = () => { sv("bg_tour", T ? null : { round: 0, total: {} }); ladder(); };
}
