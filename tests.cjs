const assert = require("node:assert/strict"),
  vm = require("node:vm"),
  fs = require("node:fs");
const el = () => ({
  style: {},
  dataset: {},
  children: [],
  classList: { toggle() {} },
  setAttribute() {},
  append(e) {
    this.children.push(e);
  },
  setPointerCapture() {},
  click() {
    if (!this.disabled) this.onclick();
  },
});
const ui = {},
  getElementById = (id) => (ui[id] ??= el());
getElementById("ink").value = "#fa624a";
getElementById("speed").value = "1";
let time, tick;
const ctx = {
  document: {
    getElementById,
    createElement: el,
    elementFromPoint: (x) => ui.grid.children[x],
  },
  window: {},
  localStorage: {},
  setTimeout(f, t) {
    tick = f;
    time = t;
  },
  clearTimeout() {
    tick = null;
  },
};
vm.runInNewContext(fs.readFileSync("studio.js", "utf8"), ctx);
const data = () => JSON.parse(ctx.localStorage.pixelReplayV1);
const draw = (...points) => {
  ui.grid.onpointerdown({
    pointerId: 1,
    button: 0,
    target: ui.grid.children[points.shift()],
  });
  for (let x of points) ui.grid.onpointermove({ pointerId: 1, clientX: x });
  ui.grid.onpointerup({ pointerId: 1 });
};
ui.grid.children.forEach((e, i) => (e.dataset.pixel = String(i)));
draw(0, 4, 0);
assert.equal(data().undoStack[0].length, 5);
ui.undo.click();
assert(data().board.every((c) => c === "#ffffff"));
ui.redo.click();
assert.equal(data().board[4], "#fa624a");
ui.undo.click();
draw(8);
assert.equal(data().redoStack.length, 0);
ui.sample.click();
const sample = data();
ui.play.click();
assert(ui.clear.disabled);
ui.clear.click();
ui.speed.value = "4";
ui.speed.onchange();
assert.equal(time, 90);
while (tick) tick();
assert.deepEqual(data(), sample);
assert.deepEqual(
  ui.grid.children.map((c) => c.style.backgroundColor),
  sample.board,
);
console.log(
  "PASS: drag revisit, interpolation, undo, redo, branch, replay lock, speed change, final frame",
);
