const canvas = document.getElementById("canvas");
const ctx = canvas.getContext("2d");
const seedInput = document.getElementById("seedInput");
const sizeRange = document.getElementById("sizeRange");
const densityRange = document.getElementById("densityRange");
const symmetrySel = document.getElementById("symmetry");
const paletteEl = document.getElementById("palette");
const seedDisplay = document.getElementById("seedDisplay");
const gridInfo = document.getElementById("gridInfo");

const palettes = [
  ["#1a1a1a", "#f5e8c7", "#c98f49", "#6b3e1f", "#2e1a0f"],
  ["#0b0c10", "#45a29e", "#66fcf1", "#c5c6c7", "#1f2833"],
  ["#2b1a1a", "#e6a23c", "#f76c6c", "#f9f3e8", "#3b2c2a"],
  ["#1e1e2e", "#f5c2e7", "#89b4fa", "#a6e3a1", "#fab387"],
  ["#0f2027", "#2c5364", "#203a43", "#4e9af1", "#c6f0f7"],
  ["#1a1a1a", "#ffcb77", "#fe6e6f", "#5e548e", "#9f86c0"],
  ["#1b1b1b", "#e8e8e8", "#8a8a8a", "#ff5252", "#ffb142"],
  ["#2e1f27", "#e4b363", "#ef6461", "#5b8e7d", "#f3e9d2"]
];

let currentPalette = palettes[0];

function hashSeed(str) {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return h >>> 0;
}

function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function pickPalette(seed) {
  const rng = mulberry32(seed ^ 0x9e3779b9);
  return palettes[Math.floor(rng() * palettes.length)];
}

function renderPalette(palette) {
  paletteEl.innerHTML = "";
  palette.forEach(color => {
    const sw = document.createElement("div");
    sw.className = "swatch";
    sw.style.background = color;
    sw.title = color;
    sw.addEventListener("click", () => {
      const newSeed = seedInput.value + "-p" + color.slice(1);
      seedInput.value = newSeed;
      generate();
    });
    paletteEl.appendChild(sw);
  });
}

function generate() {
  const seedStr = seedInput.value || "default";
  const size = parseInt(sizeRange.value);
  const density = parseFloat(densityRange.value);
  const symmetry = symmetrySel.value;
  const seed = hashSeed(seedStr);

  currentPalette = pickPalette(seed);
  renderPalette(currentPalette);

  const rng = mulberry32(seed);
  const bgColor = currentPalette[0];
  const colors = currentPalette.slice(1);

  const grid = Array.from({ length: size }, () => Array(size).fill(bgColor));

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      if (rng() < density) {
        const color = colors[Math.floor(rng() * colors.length)];
        grid[y][x] = color;

        if (symmetry === "horizontal") {
          grid[y][size - 1 - x] = color;
        } else if (symmetry === "vertical") {
          grid[size - 1 - y][x] = color;
        } else if (symmetry === "quad") {
          grid[y][size - 1 - x] = color;
          grid[size - 1 - y][x] = color;
          grid[size - 1 - y][size - 1 - x] = color;
        }
      }
    }
  }

  const cell = canvas.width / size;
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      ctx.fillStyle = grid[y][x];
      ctx.fillRect(x * cell, y * cell, cell, cell);
    }
  }

  gridInfo.textContent = `Grid: ${size}×${size} | Cell: ${cell.toFixed(1)}px`;
  seedDisplay.textContent = `Seed: "${seedStr}" (hash: ${seed.toString(16)})`;
}

document.getElementById("generateBtn").addEventListener("click", generate);
document.getElementById("randomSeedBtn").addEventListener("click", () => {
  seedInput.value = Math.random().toString(36).slice(2, 10);
  generate();
});
document.getElementById("rerollBtn").addEventListener("click", () => {
  seedInput.value = Math.random().toString(36).slice(2, 10);
  generate();
});

sizeRange.addEventListener("input", () => {
  document.getElementById("sizeVal").textContent = sizeRange.value;
  generate();
});

densityRange.addEventListener("input", () => {
  document.getElementById("densityVal").textContent = densityRange.value;
  generate();
});

symmetrySel.addEventListener("change", generate);
seedInput.addEventListener("input", generate);

document.getElementById("downloadBtn").addEventListener("click", () => {
  const a = document.createElement("a");
  a.download = `pixelart-${seedInput.value || "seed"}.png`;
  a.href = canvas.toDataURL("image/png");
  a.click();
});

generate();