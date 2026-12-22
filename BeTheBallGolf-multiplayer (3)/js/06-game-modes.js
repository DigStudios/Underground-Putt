// 06-game-modes.js - Stroke, match, skins, speed and daily scoring
let MODE = "stroke",
  SEED = 0;
const HDR = { stroke: "Tot", speed: "Score", daily: "Tot", match: "Won", skins: "Skins" },
  LBL = { stroke: "Stroke", match: "Match", skins: "Skins", speed: "Speed", daily: "Daily" };
const DESC = {
  stroke: "Lowest total strokes wins.",
  match: "Win a hole with fewer strokes than everyone else. Most holes won wins.",
  skins: "Each hole is worth a skin. A tie carries the skin to the next hole.",
  speed: "Every 10 seconds on the clock adds a stroke. Play fast.",
  daily: "Everyone gets the same 3 holes today. Beat your best.",
};
function stand(Q) {
  const n = Math.max(0, ...Q.map((q) => q.sc.length)),
    hi = MODE == "match" || MODE == "skins",
    v = Q.map((q) => q.sc.reduce((a, b) => a + (b || 0), 0));
  if (hi) {
    v.fill(0);
    let pot = 1;
    for (let h = 0; h < n; h++) {
      const sc = Q.map((q) => q.sc[h]);
      if (sc.some((x) => x == null)) continue;
      const m = Math.min(...sc),
        w = sc.flatMap((x, i) => (x == m ? [i] : []));
      if (w.length == 1) {
        v[w[0]] += MODE == "skins" ? pot : 1;
        pot = 1;
      } else if (MODE == "skins") pot++;
    }
  }
  return { v, hi };
}
const best = (S) => S.v.indexOf(S.hi ? Math.max(...S.v) : Math.min(...S.v));
/* ---- cloud save ---- */
