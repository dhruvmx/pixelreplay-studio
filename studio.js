const $ = (id) => document.getElementById(id),
  grid = $("grid"),
  white = "#ffffff",
  cells = [];
let undoStack = [],
  redoStack = [],
  board = Array(256).fill(white),
  mode = "Pen",
  color = $("ink").value,
  stroke = null,
  pointer = null,
  last = null,
  cursor = 0,
  playing = false,
  timer,
  index = 0;
const colors = [
  "#fa624a",
  "#ffad42",
  "#ffe477",
  "#cfef81",
  "#1cb78a",
  "#57dbe5",
  "#3975ec",
  "#6147ad",
  "#e178ce",
  "#28263d",
  "#8b899d",
  white,
];
for (let i = 0; i < 256; i++) {
  const el = document.createElement("i");
  el.dataset.pixel = i;
  cells.push(el);
  grid.append(el);
}
for (const c of colors) {
  const b = document.createElement("button");
  b.style.background = c;
  b.setAttribute("aria-label", "Ink " + c);
  b.onclick = () => pick(c);
  $("palette").append(b);
}
function pick(c) {
  color = c;
  $("ink").value = c;
  mode = "Pen";
  render();
}
$("ink").oninput = (e) => pick(e.target.value);
for (const b of $("modes").children)
  b.onclick = () => {
    mode = b.textContent;
    render();
  };
function render(pixels = board) {
  cells.forEach((el, i) => {
    el.style.backgroundColor = pixels[i];
    el.classList.toggle("cursor", i === cursor);
  });
  Array.from($("palette").children).forEach((b, i) =>
    b.setAttribute("aria-pressed", colors[i] === color),
  );
  for (const b of $("modes").children)
    b.setAttribute("aria-pressed", b.textContent === mode);
  $("step").textContent =
    (playing ? index + " / " : "") + undoStack.length + " strokes";
  $("progress").max = undoStack.length || 1;
  $("progress").value = playing ? index : undoStack.length;
  $("tools").disabled = playing;
  $("undo").disabled = playing || !undoStack.length;
  $("redo").disabled = playing || !redoStack.length;
  $("clear").disabled = playing;
  $("play").disabled = !undoStack.length;
  $("play").textContent = playing ? "■ Stop" : "▶ Replay";
}
function save() {
  try {
    localStorage.pixelReplayV1 = JSON.stringify({
      board,
      undoStack,
      redoStack,
    });
    $("status").textContent = "Saved locally";
  } catch {
    $("status").textContent = "Storage full · session only";
  }
  render();
}
function paint(i, c) {
  if (!stroke.has(i)) stroke.set(i, [i, board[i], c]);
  board[i] = c;
  cells[i].style.backgroundColor = c;
}
function finish() {
  if (!stroke) return;
  const changes = [...stroke.values()].filter(([, a, b]) => a !== b);
  stroke = null;
  pointer = last = null;
  if (changes.length) {
    undoStack.push(changes);
    redoStack = [];
    save();
  } else render();
}
function start(i) {
  stroke = new Map();
  last = i;
  if (mode !== "Fill") {
    paint(i, mode === "Erase" ? white : color);
    return;
  }
  const old = board[i],
    queue = [i];
  while (queue.length) {
    let j = queue.pop();
    if (stroke.has(j) || board[j] !== old) continue;
    paint(j, color);
    if (j % 16) queue.push(j - 1);
    if (j % 16 !== 15) queue.push(j + 1);
    if (j >= 16) queue.push(j - 16);
    if (j < 240) queue.push(j + 16);
  }
  finish();
}
grid.onpointerdown = (e) => {
  if (playing || stroke || e.button !== 0 || !e.target.dataset.pixel) return;
  grid.setPointerCapture(e.pointerId);
  pointer = e.pointerId;
  start(+e.target.dataset.pixel);
};
grid.onpointermove = (e) => {
  if (!stroke || pointer !== e.pointerId) return;
  const v = document.elementFromPoint(e.clientX, e.clientY)?.dataset.pixel;
  if (v === undefined) {
    last = null;
    return;
  }
  const i = +v,
    x = (last ?? i) % 16,
    y = (last ?? i) >> 4,
    dx = (i % 16) - x,
    dy = (i >> 4) - y,
    n = Math.max(1, Math.abs(dx), Math.abs(dy));
  for (let k = 1; k <= n; k++)
    paint(
      Math.round(x + (dx * k) / n) + 16 * Math.round(y + (dy * k) / n),
      mode === "Erase" ? white : color,
    );
  last = i;
};
grid.onpointerup =
  grid.onlostpointercapture =
  grid.onpointercancel =
    (e) => {
      if (e.pointerId === pointer) finish();
    };
window.onblur = finish;
function move(from, to, d) {
  if (playing || stroke || !from.length) return;
  let a = from.pop();
  for (const v of a) board[v[0]] = v[d];
  to.push(a);
  save();
}
$("undo").onclick = () => move(undoStack, redoStack, 1);
$("redo").onclick = () => move(redoStack, undoStack, 2);
document.onkeydown = (e) => {
  if (e.ctrlKey || e.metaKey) {
    const k = e.key.toLowerCase();
    if (["z", "y"].includes(k)) {
      e.preventDefault();
      $(k === "y" || e.shiftKey ? "redo" : "undo").click();
    }
    return;
  }
  if (e.target !== grid || playing || stroke) return;
  const dir = { ArrowUp: -16, ArrowDown: 16, ArrowLeft: -1, ArrowRight: 1 };
  if (e.key === " ") {
    e.preventDefault();
    start(cursor);
    finish();
  } else if (dir[e.key]) {
    e.preventDefault();
    cursor = Math.max(0, Math.min(255, cursor + dir[e.key]));
    render();
  }
};
function batch(fn) {
  if (playing || stroke) return;
  stroke = new Map();
  fn();
  finish();
}
$("clear").onclick = () =>
  batch(() => board.forEach((_, i) => paint(i, white)));
$("sample").onclick = () => {
  if (playing || stroke) return;
  $("clear").click();
  const sprite = [
    ".......r........",
    "......rrr.......",
    ".....rrrrr......",
    ".....wwwww......",
    "....wwwwwww.....",
    "....wwbbbww.....",
    "....wwbbbww.....",
    "....wwwwwww.....",
    "...rwwwwwwwr....",
    "..rrwwwwwwwrr...",
    "..rrrrrrrrrrr...",
    "..r..ddddd..r...",
    "......oyo.......",
    "......oyo.......",
    ".......o........",
    "................",
  ];
  for (let y = 0; y < 16; y++)
    batch(() =>
      [...sprite[y]].forEach((v, x) =>
        paint(
          y * 16 + x,
          {
            r: colors[0],
            b: colors[6],
            o: colors[1],
            y: colors[2],
            w: white,
            d: colors[10],
          }[v] || colors[9],
        ),
      ),
    );
};
let frame;
function stop() {
  clearTimeout(timer);
  playing = false;
  render();
  $("status").textContent = "Ready";
}
function schedule() {
  clearTimeout(timer);
  timer = setTimeout(
    () => {
      for (const [i, , c] of undoStack[index++]) frame[i] = c;
      render(frame);
      if (index < undoStack.length) schedule();
      else stop();
    },
    360 / Number($("speed").value),
  );
}
$("speed").onchange = () => {
  if (playing) schedule();
};
$("play").onclick = () => {
  if (playing) return stop();
  if (stroke || !undoStack.length) return;
  playing = true;
  index = 0;
  frame = Array(256).fill(white);
  $("status").textContent = "Replaying";
  render(frame);
  schedule();
};
try {
  const saved = JSON.parse(localStorage.pixelReplayV1 || "null");
  if (saved) ({ board, undoStack, redoStack } = saved);
} catch {
  $("status").textContent = "Session only";
}
render();
