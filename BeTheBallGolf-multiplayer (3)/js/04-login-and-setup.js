// 04-login-and-setup.js - Log in, create account, player setup screen
function msg(t) {
  $("lm").textContent = t;
}
async function auth(create) {
  const n = $("un").value.trim(),
    p = $("pw").value;
  if (!n || p.length < 4) return msg("Enter a name and a PIN of 4+ characters.");
  const U = ls("bg_users", {}),
    k = n.toLowerCase(),
    h = await hash(k + ":" + p);
  if (create) {
    if (U[k]) return msg("That name is taken.");
    U[k] = { name: n, h, best: null, rounds: 0, aces: 0 };
    sv("bg_users", U);
  } else if (!U[k] || U[k].h !== h) return msg("Wrong name or PIN.");
  me = k;
  sv("bg_me", k);
  msg("");
  cloudSync(k);
  $("login").hidden = true;
  setupList = [{ name: U[k].name, acct: k }];
  showSetup();
}
function showSetup() {
  state = "menu";
  began = false;
  $("lb").hidden = true;
  $("setup").hidden = false;
  $("hud").hidden = $("ctl").hidden = true;
  $("plist").innerHTML = setupList
    .map(
      (p, i) =>
        `<div class="pl"><span class="dot" style="background:${COL[i]}"></span>${p.name}${p.acct ? " (you)" : " (guest)"}</div>`,
    )
    .join("");
}
$("bl").onclick = () => auth(false);
$("bc").onclick = () => auth(true);
$("ga").onclick = () => {
  const n = $("gn").value.trim();
  if (n && setupList.length < 6) {
    setupList.push({ name: n });
    $("gn").value = "";
    showSetup();
  }
};
$("lo").onclick = () => {
  me = null;
  $("setup").hidden = true;
  $("login").hidden = false;
};
$("rm1").onclick = () => panel(roadHtml());
