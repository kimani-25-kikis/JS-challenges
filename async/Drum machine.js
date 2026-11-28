const sampleText = `kick:    x---x---x---x---
snare:   ----x-------x---
hihat:   x-x-x-x-x-x-x-x-
clap:    ------------x---
tom:     --x---x---x-----`;

const patternEl = document.getElementById("pattern");
const gridEl = document.getElementById("grid");
const statusEl = document.getElementById("status");
const playBtn = document.getElementById("playBtn");
const stopBtn = document.getElementById("stopBtn");
const bpmEl = document.getElementById("bpm");
const subdivEl = document.getElementById("subdiv");

let audioCtx = null;
let tracks = [];
let currentStep = 0;
let isPlaying = false;
let timer = null;
let stepCache = [];

patternEl.value = sampleText;

function ensureAudio() {
  if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
  if (audioCtx.state === "suspended") audioCtx.resume();
}

function parsePattern(text) {
  const lines = text.split("\n").filter(l => l.trim().length > 0);
  const result = [];
  const errors = [];
  for (const line of lines) {
    const idx = line.indexOf(":");
    if (idx === -1) { errors.push(`Missing colon: "${line}"`); continue; }
    const name = line.slice(0, idx).trim().toLowerCase();
    let pattern = line.slice(idx + 1).trim().replace(/\s+/g, "");
    if (!/^[x-]+$/.test(pattern)) { errors.push(`Invalid chars in "${name}": "${pattern}"`); continue; }
    result.push({ name, pattern });
  }
  return { result, errors };
}

function buildGrid() {
  gridEl.innerHTML = "";
  const { result, errors } = parsePattern(patternEl.value);
  tracks = result;
  if (errors.length) {
    statusEl.innerHTML = errors.map(e => `<div class="error">${e}</div>`).join("");
  } else {
    statusEl.textContent = "";
  }
  if (!tracks.length) return;

  const maxLen = Math.max(...tracks.map(t => t.pattern.length));

  for (const track of tracks) {
    const row = document.createElement("div");
    row.className = "track";
    const nameEl = document.createElement("div");
    nameEl.className = "track-name";
    nameEl.textContent = track.name;
    row.appendChild(nameEl);

    const cells = [];
    for (let i = 0; i < maxLen; i++) {
      const step = document.createElement("div");
      step.className = "step";
      const ch = track.pattern[i] || "-";
      if (ch === "x") { step.classList.add("hit"); step.textContent = "x"; }
      cells.push(step);
      row.appendChild(step);
    }
    track.cells = cells;
    gridEl.appendChild(row);
  }
  stepCache = tracks.map(t => t.pattern.split("").map(c => c === "x"));
}

function voice(name) {
  const t = audioCtx.currentTime;
  if (name.includes("kick")) {
    const o = audioCtx.createOscillator();
    const g = audioCtx.createGain();
    o.frequency.setValueAtTime(150, t);
    o.frequency.exponentialRampToValueAtTime(40, t + 0.15);
    g.gain.setValueAtTime(1, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.2);
    o.connect(g).connect(audioCtx.destination);
    o.start(t); o.stop(t + 0.2);
  } else if (name.includes("snare")) {
    const buffer = audioCtx.createBuffer(1, audioCtx.sampleRate * 0.15, audioCtx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    const src = audioCtx.createBufferSource();
    src.buffer = buffer;
    const g = audioCtx.createGain();
    g.gain.setValueAtTime(0.6, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.15);
    const hp = audioCtx.createBiquadFilter();
    hp.type = "highpass";
    hp.frequency.value = 1200;
    src.connect(hp).connect(g).connect(audioCtx.destination);
    src.start(t);
  } else if (name.includes("hihat")) {
    const buffer = audioCtx.createBuffer(1, audioCtx.sampleRate * 0.05, audioCtx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    const src = audioCtx.createBufferSource();
    src.buffer = buffer;
    const g = audioCtx.createGain();
    g.gain.setValueAtTime(0.25, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.05);
    const hp = audioCtx.createBiquadFilter();
    hp.type = "highpass";
    hp.frequency.value = 7000;
    src.connect(hp).connect(g).connect(audioCtx.destination);
    src.start(t);
  } else if (name.includes("clap")) {
    const buffer = audioCtx.createBuffer(1, audioCtx.sampleRate * 0.2, audioCtx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) {
      const env = Math.exp(-i / (audioCtx.sampleRate * 0.03));
      data[i] = (Math.random() * 2 - 1) * env;
    }
    const src = audioCtx.createBufferSource();
    src.buffer = buffer;
    const g = audioCtx.createGain();
    g.gain.value = 0.5;
    const bp = audioCtx.createBiquadFilter();
    bp.type = "bandpass";
    bp.frequency.value = 1500;
    src.connect(bp).connect(g).connect(audioCtx.destination);
    src.start(t);
  } else {
    const o = audioCtx.createOscillator();
    const g = audioCtx.createGain();
    o.type = "triangle";
    o.frequency.setValueAtTime(200, t);
    o.frequency.exponentialRampToValueAtTime(80, t + 0.1);
    g.gain.setValueAtTime(0.5, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.12);
    o.connect(g).connect(audioCtx.destination);
    o.start(t); o.stop(t + 0.12);
  }
}

function tick() {
  if (!isPlaying) return;
  const maxLen = Math.max(...stepCache.map(p => p.length));
  const idx = currentStep % maxLen;

  stepCache.forEach((steps, ti) => {
    const cell = tracks[ti].cells[idx];
    if (cell) {
      document.querySelectorAll(".step.active").forEach(el => el.classList.remove("active"));
    }
  });

  tracks.forEach((track, ti) => {
    if (stepCache[ti][idx]) voice(track.name);
    const cell = track.cells[idx];
    if (cell) cell.classList.add("active");
  });

  setTimeout(() => {
    tracks.forEach(track => {
      const cell = track.cells[idx];
      if (cell) cell.classList.remove("active");
    });
  }, 60);

  currentStep++;
  const bpm = parseInt(bpmEl.value) || 120;
  const subdiv = parseInt(subdivEl.value) || 4;
  const interval = (60000 / bpm) / subdiv;
  timer = setTimeout(tick, interval);
}

function play() {
  ensureAudio();
  buildGrid();
  if (!tracks.length) return;
  currentStep = 0;
  isPlaying = true;
  playBtn.disabled = true;
  stopBtn.disabled = false;
  tick();
}

function stop() {
  isPlaying = false;
  clearTimeout(timer);
  playBtn.disabled = false;
  stopBtn.disabled = true;
  document.querySelectorAll(".step.active").forEach(el => el.classList.remove("active"));
}

playBtn.addEventListener("click", play);
stopBtn.addEventListener("click", stop);
patternEl.addEventListener("input", buildGrid);

buildGrid();
