const levels = [
  {
    name: "Beginner",
    size: 3,
    across: ["A+", "[BC]+", "D*"],
    down: ["[AB]+", "C+", "D*"],
    solution: [
      ["A", "A", "B"],
      ["B", "C", "B"],
      ["D", "C", "D"]
    ]
  },
  {
    name: "Easy",
    size: 4,
    across: ["[AB]+", "C+", "[CD]+", "[A-D]*"],
    down: ["A+", "[BD]+", "C+", "[A-C]+"],
    solution: [
      ["A", "A", "A", "B"],
      ["B", "B", "C", "B"],
      ["C", "D", "C", "C"],
      ["A", "D", "A", "A"]
    ]
  },
  {
    name: "Medium",
    size: 4,
    across: ["[ABCD]+", "A+C+", "[BD]+D", "[A-D]{4}"],
    down: ["[AB]+", "[CD]+", "[A-D]+", "D+B+"],
    solution: [
      ["A", "B", "C", "D"],
      ["A", "A", "C", "C"],
      ["B", "D", "C", "D"],
      ["A", "D", "B", "B"]
    ]
  }
];

const gridEl = document.getElementById("grid");
const acrossEl = document.getElementById("acrossClues");
const downEl = document.getElementById("downClues");
const messageEl = document.getElementById("message");
const levelSelect = document.getElementById("levelSelect");

let currentLevel = 0;
let puzzle = null;
let cells = [];

function loadLevel(index) {
  currentLevel = index;
  puzzle = levels[index];
  render();
}

function render() {
  const { size, across, down } = puzzle;
  gridEl.innerHTML = "";
  gridEl.style.gridTemplateColumns = `repeat(${size}, 40px)`;
  cells = [];

  for (let y = 0; y < size; y++) {
    cells[y] = [];
    for (let x = 0; x < size; x++) {
      const input = document.createElement("div");
      input.className = "cell empty";
      input.contentEditable = "true";
      input.maxLength = 1;
      input.dataset.x = x;
      input.dataset.y = y;

      input.addEventListener("input", (e) => {
        let val = e.target.textContent.trim().toUpperCase();
        if (val.length > 1) val = val.slice(-1);
        e.target.textContent = val;
        if (val && val.length === 1) {
          focusNext(x, y);
        }
        clearStatus();
      });

      input.addEventListener("keydown", (e) => {
        if (e.key === "Backspace" && !e.target.textContent) {
          e.preventDefault();
          focusPrev(x, y);
        } else if (e.key === "ArrowRight") { e.preventDefault(); focusCell(x + 1, y); }
        else if (e.key === "ArrowLeft") { e.preventDefault(); focusCell(x - 1, y); }
        else if (e.key === "ArrowDown") { e.preventDefault(); focusCell(x, y + 1); }
        else if (e.key === "ArrowUp") { e.preventDefault(); focusCell(x, y - 1); }
      });

      gridEl.appendChild(input);
      cells[y][x] = input;
    }
  }

  renderClues();
  messageEl.textContent = "";
  messageEl.className = "message";
}

function renderClues() {
  acrossEl.innerHTML = "";
  downEl.innerHTML = "";
  puzzle.across.forEach((regex, i) => {
    const el = document.createElement("div");
    el.className = "clue";
    el.dataset.type = "across";
    el.dataset.index = i;
    el.innerHTML = `<span class="clue-num">${i + 1}.</span> <span class="clue-regex">/${regex}/</span>`;
    acrossEl.appendChild(el);
  });
  puzzle.down.forEach((regex, i) => {
    const el = document.createElement("div");
    el.className = "clue";
    el.dataset.type = "down";
    el.dataset.index = i;
    el.innerHTML = `<span class="clue-num">${i + 1}.</span> <span class="clue-regex">/${regex}/</span>`;
    downEl.appendChild(el);
  });
}

function focusNext(x, y) {
  if (x + 1 < puzzle.size) focusCell(x + 1, y);
  else if (y + 1 < puzzle.size) focusCell(0, y + 1);
}

function focusPrev(x, y) {
  if (x - 1 >= 0) focusCell(x - 1, y);
  else if (y - 1 >= 0) focusCell(puzzle.size - 1, y - 1);
}

function focusCell(x, y) {
  if (x < 0 || y < 0 || x >= puzzle.size || y >= puzzle.size) return;
  cells[y][x].focus();
}

function clearStatus() {
  messageEl.textContent = "";
  messageEl.className = "message";
  cells.flat().forEach(c => {
    c.classList.remove("correct", "wrong");
    if (c.textContent) c.classList.remove("empty");
    else c.classList.add("empty");
  });
  document.querySelectorAll(".clue.solved").forEach(el => el.classList.remove("solved"));
}

function getGrid() {
  return cells.map(row => row.map(c => c.textContent.trim().toUpperCase() || ""));
}

function check() {
  const grid = getGrid();
  const { size, across, down } = puzzle;
  let allFilled = true;
  let allCorrect = true;
  let acrossSolved = [];
  let downSolved = [];

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const cell = cells[y][x];
      const val = grid[y][x];
      cell.classList.remove("correct", "wrong");
      if (!val) {
        allFilled = false;
        cell.classList.add("wrong");
        continue;
      }
      if (val === puzzle.solution[y][x]) {
        cell.classList.add("correct");
      } else {
        cell.classList.add("wrong");
        allCorrect = false;
      }
    }
  }

  for (let i = 0; i < across.length; i++) {
    const row = grid[i].join("");
    let ok = false;
    try { ok = new RegExp("^" + across[i] + "$").test(row); } catch (e) { ok = false; }
    acrossSolved.push(ok);
    const clueEl = acrossEl.children[i];
    clueEl.classList.toggle("solved", ok);
    if (!ok) allCorrect = false;
  }

  for (let i = 0; i < down.length; i++) {
    const col = grid.map(r => r[i]).join("");
    let ok = false;
    try { ok = new RegExp("^" + down[i] + "$").test(col); } catch (e) { ok = false; }
    downSolved.push(ok);
    const clueEl = downEl.children[i];
    clueEl.classList.toggle("solved", ok);
    if (!ok) allCorrect = false;
  }

  if (!allFilled) {
    messageEl.textContent = "Some cells are empty.";
    messageEl.className = "message";
  } else if (allCorrect && acrossSolved.every(Boolean) && downSolved.every(Boolean)) {
    messageEl.textContent = "Solved! Every row and column matches its regex.";
    messageEl.className = "message win";
  } else {
    messageEl.textContent = "Not quite. Check the red cells and unsolved clues.";
    messageEl.className = "message";
  }
}

document.getElementById("checkBtn").addEventListener("click", check);

document.getElementById("clearBtn").addEventListener("click", () => {
  cells.flat().forEach(c => {
    c.textContent = "";
    c.classList.remove("correct", "wrong");
    c.classList.add("empty");
  });
  clearStatus();
});

document.getElementById("revealBtn").addEventListener("click", () => {
  for (let y = 0; y < puzzle.size; y++) {
    for (let x = 0; x < puzzle.size; x++) {
      cells[y][x].textContent = puzzle.solution[y][x];
      cells[y][x].classList.remove("empty", "wrong");
      cells[y][x].classList.add("correct");
    }
  }
  messageEl.textContent = "Revealed. The solution satisfies all regex clues.";
  messageEl.className = "message";
});

levels.forEach((lvl, i) => {
  const opt = document.createElement("option");
  opt.value = i;
  opt.textContent = `${lvl.name} (${lvl.size}×${lvl.size})`;
  levelSelect.appendChild(opt);
});

levelSelect.addEventListener("change", (e) => {
  loadLevel(parseInt(e.target.value));
});

loadLevel(0);