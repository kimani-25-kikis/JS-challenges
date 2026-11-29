const video = document.getElementById("video");
const videoWrap = document.getElementById("videoWrap");
const startBtn = document.getElementById("startBtn");
const stopBtn = document.getElementById("stopBtn");
const statusEl = document.getElementById("status");
const lastResult = document.getElementById("lastResult");
const lastCode = document.getElementById("lastCode");
const lastFormat = document.getElementById("lastFormat");
const historyList = document.getElementById("historyList");
const countEl = document.getElementById("count");
const searchBox = document.getElementById("searchBox");
const manualInput = document.getElementById("manualInput");

const DB_NAME = "barcode-scanner-db";
const STORE = "scans";
let db = null;
let stream = null;
let scanning = false;
let detector = null;
let rafId = null;

function openDB() {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = (e) => {
      const d = e.target.result;
      if (!d.objectStoreNames.contains(STORE)) {
        const store = d.createObjectStore(STORE, { keyPath: "id", autoIncrement: true });
        store.createIndex("code", "code", { unique: false });
        store.createIndex("timestamp", "timestamp", { unique: false });
      }
    };
    req.onsuccess = (e) => resolve(e.target.result);
    req.onerror = (e) => reject(e.target.error);
  });
}

function addScan(code, format) {
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, "readwrite");
    const store = tx.objectStore(STORE);
    const entry = { code, format: format || "manual", timestamp: Date.now() };
    const req = store.add(entry);
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

function deleteScan(id) {
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, "readwrite");
    const req = tx.objectStore(STORE).delete(id);
    req.onsuccess = () => resolve();
    req.onerror = () => reject(req.error);
  });
}

function clearAll() {
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, "readwrite");
    const req = tx.objectStore(STORE).clear();
    req.onsuccess = () => resolve();
    req.onerror = () => reject(req.error);
  });
}

function getAll() {
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, "readonly");
    const req = tx.objectStore(STORE).getAll();
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function refreshHistory(filter) {
  const all = await getAll();
  all.sort((a, b) => b.timestamp - a.timestamp);
  const q = (filter || "").toLowerCase();
  const filtered = q ? all.filter(s => s.code.toLowerCase().includes(q) || (s.format || "").toLowerCase().includes(q)) : all;

  countEl.textContent = all.length;

  if (filtered.length === 0) {
    historyList.innerHTML = `<div class="empty-history">${q ? "No matches." : "No scans yet."}</div>`;
    return;
  }

  historyList.innerHTML = "";
  for (const item of filtered) {
    const el = document.createElement("div");
    el.className = "history-item";
    const date = new Date(item.timestamp);
    el.innerHTML = `
      <div class="info">
        <div class="code">${escapeHtml(item.code)}</div>
        <div class="format">${escapeHtml(item.format || "")}</div>
        <div class="time">${date.toLocaleString()}</div>
      </div>
      <button class="delete">Delete</button>
    `;
    el.querySelector(".delete").addEventListener("click", async () => {
      await deleteScan(item.id);
      refreshHistory(searchBox.value);
    });
    historyList.appendChild(el);
  }
}

function escapeHtml(s) {
  return String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
}

async function handleScan(code, format) {
  if (!code) return;
  await addScan(code, format);
  lastCode.textContent = code;
  lastFormat.textContent = format || "";
  lastResult.style.display = "block";
  statusEl.className = "status ok";
  statusEl.textContent = "Scanned successfully.";
  await refreshHistory(searchBox.value);
}

async function startCamera() {
  if (!("mediaDevices" in navigator) || !navigator.mediaDevices.getUserMedia) {
    statusEl.className = "status error";
    statusEl.textContent = "Camera API not available.";
    return;
  }

  try {
    stream = await navigator.mediaDevices.getUserMedia({
      video: { facingMode: "environment", width: { ideal: 1280 }, height: { ideal: 720 } }
    });
    video.srcObject = stream;
    await video.play();
    videoWrap.classList.add("active");
    startBtn.disabled = true;
    stopBtn.disabled = false;

    if ("BarcodeDetector" in window) {
      detector = new BarcodeDetector();
      statusEl.className = "status ok";
      statusEl.textContent = "Scanning with BarcodeDetector...";
      scanning = true;
      scanLoop();
    } else {
      statusEl.className = "status";
      statusEl.textContent = "BarcodeDetector not supported in this browser. Use manual entry.";
    }
  } catch (e) {
    statusEl.className = "status error";
    statusEl.textContent = "Camera error: " + e.message;
  }
}

function stopCamera() {
  scanning = false;
  if (rafId) cancelAnimationFrame(rafId);
  if (stream) {
    stream.getTracks().forEach(t => t.stop());
    stream = null;
  }
  video.srcObject = null;
  videoWrap.classList.remove("active");
  startBtn.disabled = false;
  stopBtn.disabled = true;
  statusEl.className = "status";
  statusEl.textContent = "Camera stopped.";
}

let lastCodeSeen = null;
let lastCodeTime = 0;

async function scanLoop() {
  if (!scanning || !detector) return;
  try {
    const barcodes = await detector.detect(video);
    if (barcodes.length > 0) {
      const b = barcodes[0];
      const now = Date.now();
      if (b.rawValue !== lastCodeSeen || now - lastCodeTime > 1500) {
        lastCodeSeen = b.rawValue;
        lastCodeTime = now;
        await handleScan(b.rawValue, b.format);
      }
    }
  } catch (e) {
    console.error(e);
  }
  rafId = requestAnimationFrame(scanLoop);
}

startBtn.addEventListener("click", startCamera);
stopBtn.addEventListener("click", stopCamera);

document.getElementById("addManualBtn").addEventListener("click", async () => {
  const val = manualInput.value.trim();
  if (!val) return;
  await handleScan(val, "manual");
  manualInput.value = "";
});

manualInput.addEventListener("keydown", (e) => {
  if (e.key === "Enter") {
    document.getElementById("addManualBtn").click();
  }
});

searchBox.addEventListener("input", () => refreshHistory(searchBox.value));

document.getElementById("clearAllBtn").addEventListener("click", async () => {
  if (!confirm("Delete all scan history?")) return;
  await clearAll();
  await refreshHistory(searchBox.value);
  lastResult.style.display = "none";
});

document.getElementById("exportBtn").addEventListener("click", async () => {
  const all = await getAll();
  if (all.length === 0) {
    statusEl.className = "status error";
    statusEl.textContent = "Nothing to export.";
    return;
  }
  all.sort((a, b) => a.timestamp - b.timestamp);
  let csv = "id,code,format,timestamp,datetime\n";
  for (const item of all) {
    const dt = new Date(item.timestamp).toISOString();
    const esc = (s) => `"${String(s).replace(/"/g, '""')}"`;
    csv += `${item.id},${esc(item.code)},${esc(item.format || "")},${item.timestamp},${esc(dt)}\n`;
  }
  const blob = new Blob([csv], { type: "text/csv" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `barcode-history-${new Date().toISOString().slice(0, 10)}.csv`;
  a.click();
  URL.revokeObjectURL(url);
  statusEl.className = "status ok";
  statusEl.textContent = "Exported " + all.length + " entries.";
});

(async () => {
  try {
    db = await openDB();
    await refreshHistory("");
  } catch (e) {
    statusEl.className = "status error";
    statusEl.textContent = "IndexedDB error: " + e.message;
  }
})();