const sample = `|Name|Age|City|
|-|-|-|
|Alice|30|New York|
|Bob|5|LA|
|Charlie|100|San Francisco|
|Dana|42|Chicago|`;

const inputEl = document.getElementById("input");
const outputEl = document.getElementById("output");
const statusEl = document.getElementById("status");

function splitRow(line) {
  let s = line.trim();
  if (s.startsWith("|")) s = s.slice(1);
  if (s.endsWith("|")) s = s.slice(0, -1);
  return s.split("|").map(c => c.trim());
}

function isSeparator(line) {
  const cells = splitRow(line);
  return cells.length > 0 && cells.every(c => /^:?-{1,}:?$/.test(c));
}

function normalizeAlignment(cell) {
  const left = cell.startsWith(":");
  const right = cell.endsWith(":");
  if (left && right) return ":---:";
  if (left) return ":---";
  if (right) return "---:";
  return "---";
}

function format(text) {
  const lines = text.split(/\r?\n/).filter(l => l.trim().length > 0);
  if (lines.length === 0) return { error: "Empty input." };

  const rows = lines.map(splitRow);
  const sepIndex = rows.findIndex((r, i) => i > 0 && isSeparator(lines[i]));

  let header, align, dataRows;

  if (sepIndex === -1) {
    header = rows[0];
    align = header.map(() => "---");
    dataRows = rows.slice(1);
  } else {
    header = rows[0];
    align = rows[sepIndex].map(normalizeAlignment);
    dataRows = rows.filter((_, i) => i !== 0 && i !== sepIndex);
  }

  const colCount = header.length;
  for (const row of [header, ...dataRows]) {
    while (row.length < colCount) row.push("");
    if (row.length > colCount) row.length = colCount;
  }

  const widths = header.map((h, i) => {
    let w = h.length;
    for (const row of dataRows) w = Math.max(w, (row[i] || "").length);
    const minAlign = align[i].length;
    return Math.max(w, minAlign);
  });

  function padCell(cell, width, a) {
    const len = cell.length;
    const diff = width - len;
    if (a.startsWith(":") && a.endsWith(":")) {
      const left = Math.floor(diff / 2);
      return " ".repeat(left) + cell + " ".repeat(diff - left);
    }
    if (a.endsWith(":")) return " ".repeat(diff) + cell;
    return cell + " ".repeat(diff);
  }

  function buildRow(cells, isHeader) {
    return "| " + cells.map((c, i) => padCell(c, widths[i], isHeader ? "---" : align[i])).join(" | ") + " |";
  }

  function buildSeparator() {
    return "| " + align.map((a, i) => {
      const w = widths[i];
      if (a === ":---:") return ":" + "-".repeat(Math.max(1, w - 2)) + ":";
      if (a === ":---") return ":" + "-".repeat(Math.max(1, w - 1));
      if (a === "---:") return "-".repeat(Math.max(1, w - 1)) + ":";
      return "-".repeat(w);
    }).join(" | ") + " |";
  }

  const out = [];
  out.push(buildRow(header, true));
  out.push(buildSeparator());
  for (const row of dataRows) out.push(buildRow(row, false));

  return { result: out.join("\n") };
}

function doFormat() {
  const { result, error } = format(inputEl.value);
  if (error) {
    statusEl.innerHTML = `<span class="error">${error}</span>`;
    return;
  }
  outputEl.value = result;
  statusEl.innerHTML = `<span class="ok">Formatted successfully.</span>`;
}

document.getElementById("formatBtn").addEventListener("click", doFormat);

document.getElementById("copyBtn").addEventListener("click", async () => {
  if (!outputEl.value) return;
  try {
    await navigator.clipboard.writeText(outputEl.value);
    statusEl.innerHTML = `<span class="ok">Copied to clipboard.</span>`;
  } catch (e) {
    statusEl.innerHTML = `<span class="error">Copy failed: ${e.message}</span>`;
  }
});

document.getElementById("sampleBtn").addEventListener("click", () => {
  inputEl.value = sample;
  doFormat();
});

document.getElementById("clearBtn").addEventListener("click", () => {
  inputEl.value = "";
  outputEl.value = "";
  statusEl.textContent = "";
});

inputEl.addEventListener("input", doFormat);

inputEl.value = sample;
doFormat();