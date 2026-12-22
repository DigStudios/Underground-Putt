// 25-fit-invite.js - Full-screen phone sizing, quick play and one-tap invites
const INVITE_URL = "https://claude.ai/artifact/YPJCVywckAd57d1ktsBEMD";
/* ---- sizing ---- */
function fit() {
  if (!renderer) return;
  const c = $("c"), w = c.clientWidth || innerWidth, h = c.clientHeight || innerHeight;
  const phone = matchMedia("(pointer: coarse)").matches;
  renderer.setPixelRatio(SET.sharp ? Math.min(devicePixelRatio, phone ? 1.5 : 2) : 1);
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  camera.zoom = Math.max(0.7, Math.min(1, w / h / 0.8)); // see more on tall screens
  camera.updateProjectionMatrix();
}
const refit = () => [0, 150, 500].forEach((t) => setTimeout(fit, t)); // iOS reports late
addEventListener("load", refit);
["resize", "orientationchange", "fullscreenchange"].forEach((n) => addEventListener(n, refit));
window.visualViewport && visualViewport.addEventListener("resize", refit);
window.ResizeObserver && new ResizeObserver(refit).observe($("c"));
["gesturestart", "dblclick"].forEach((n) => document.addEventListener(n, (e) => e.preventDefault()));
if (!document.fullscreenEnabled) full.hidden = true; // iPhone cannot do it

/* ---- play without a PIN ---- */
const quick = document.createElement("button");
quick.className = "go";
quick.textContent = "Play now";
// sits straight under the name box
$("un").after(quick);
$("bl").className = "";
quick.onclick = () => {
  const U = ls("bg_users", {});
  let n = $("un").value.trim() || "Golfer" + Math.floor(100 + Math.random() * 900);
  if (U[n.toLowerCase()] && U[n.toLowerCase()].h) n = n.slice(0, 10) + Math.floor(10 + Math.random() * 90);
  const k = n.toLowerCase();
  U[k] = U[k] || { name: n, h: "", best: null, rounds: 0, aces: 0 };
  sv("bg_users", U);
  me = k;
  sv("bg_me", k);
  $("login").hidden = true;
  setupList = [{ name: U[k].name, acct: k }];
  showSetup();
  joinInvite();
};

/* ---- invites ---- */
let invited = (location.hash.match(/^#r-([a-z0-9]{3,8})$/) || [])[1];
function joinInvite() {
  if (!invited) return;
  goOnline(invited);
  invited = "";
}
["bl", "bc"].forEach((id) => {
  const old = $(id).onclick;
  $(id).onclick = async (e) => {
    await old(e);
    if (me) joinInvite();
  };
});
addEventListener("hashchange", () => {
  invited = (location.hash.match(/^#r-([a-z0-9]{3,8})$/) || [])[1];
  if (me && state == "menu") joinInvite();
});
const inv = document.createElement("button");
inv.id = "invite";
inv.textContent = "Invite a friend";
$("rn").before(inv);
$("rn").hidden = true;
inv.onclick = async () => {
  if (!R) await goOnline("");
  if (!R) return;
  const code = rc.toUpperCase();
  const text = "Play golf with me: " + (INVITE_URL ? INVITE_URL + "#r-" + rc : "room code " + code);
  try {
    if (navigator.share) return await navigator.share({ text });
  } catch (e) {
    if (e.name == "AbortError") return;
  }
  try {
    await navigator.clipboard.writeText(text);
    toast("Invite copied. Send it to your friend", 2600);
  } catch (e) {
    panel(`<h2>Room ${code}</h2><p style="user-select:text;-webkit-user-select:text">${esc(text)}</p><button id="x">Close</button>`);
  }
};
