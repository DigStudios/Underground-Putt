// 05-ui-panels.js - Roadmap panel and pop-up messages
function roadHtml() {
  return (
    "<h2>Roadmap to AAA</h2>" +
    ROAD.map(
      (r, i) =>
        `<div class="ph ${i < 8 ? "done" : ""}"><b>Phase ${i + 1}${i == 9 ? " · partly done" : i < 8 ? " · done" : ""}: ${r[0]}</b><p>${r[1]}</p></div>`,
    ).join("") +
    '<button id="x">Close</button>'
  );
}
function panel(h, cb) {
  $("pc").innerHTML = h;
  $("panel").hidden = false;
  $("x") &&
    ($("x").onclick = () => {
      $("panel").hidden = true;
      cb && cb();
    });
  $("pc")
    .querySelectorAll("[data-go]")
    .forEach(
      (b) =>
        (b.onclick = () => {
          $("panel").hidden = true;
          cb && cb();
        }),
    );
}
function toast(t, ms = 1600) {
  const e = $("toast");
  e.textContent = t;
  e.style.opacity = 1;
  clearTimeout(toastT);
  toastT = setTimeout(() => (e.style.opacity = 0), ms);
}
