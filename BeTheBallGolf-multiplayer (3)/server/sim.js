// Runs the game's own course + physics files on the server, so there is one set of rules.
const vm = require("vm"), fs = require("fs"), path = require("path");
module.exports = function () {
  const stub = new Proxy(function () {}, {
    get: (t, k) => (k === Symbol.toPrimitive ? () => 0 : stub), set: () => true, apply: () => stub, construct: () => stub,
  });
  const c = vm.createContext({ document: stub, window: stub, THREE: stub, localStorage: stub, addEventListener() {}, setTimeout() {}, clearTimeout() {} });
  const run = (s) => vm.runInContext(s, c);
  for (const f of ["01-helpers", "03-state", "06-game-modes", "11-course-builder", "14-controls", "15-physics", "23-pro-physics", "24-course-life"])
    run(fs.readFileSync(path.join(__dirname, "../js", f + ".js"), "utf8"));
  run(`var SET={sfx:0}, cur; toast=beep=hud=function(){}; nextTurn=function(){cur.moving=false};
  function use(p){cur=p;P=[p];turn=0;vx=p.vx;vy=p.vy;vz=p.vz;shot=p.shot}
  function keep(p){p.vx=vx;p.vy=vy;p.vz=vz}
  function course(i,seed){SEED=seed;H=i;hole=mkHole(i)}
  function hitBall(p,a,power,isLob){use(p);aim=a;pw=power;lob=isLob;state="aim";charging=true;release();p.shot=shot;p.moving=true;keep(p)}
  function stepBall(p){use(p);for(let i=0;i<12&&p.moving;i++)physics(1/720);keep(p)}`);
  return { course: c.course, hit: c.hitBall, step: c.stepBall, BALL: run("BALL") };
};
