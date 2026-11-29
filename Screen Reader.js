const sampleText = `Dr. Smith arrived at 3:30 p.m. on Tuesday, Nov. 5, 2024. He works at the NASA facility on 5th Ave.

The meeting covered the FBI and CIA budgets, plus the UN's role in AI regulation. We discussed e.g. the R&D roadmap and the CEO's plan.

"Hello!" she said. "Are you ready?" The response was a resounding YES.

For more info, call 555-123-4567 or visit example.com.`;

const inputEl = document.getElementById("input");
const abbrEl = document.getElementById("abbrInput");
const outputEl = document.getElementById("output");

const state = {
  punct: true,
  abbr: true,
  acronym: true,
  numbers: true,
  pauses: true,
  emphasis: false
};

function escapeHtml(s) {
  return s.replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
}

function getAbbrSet() {
  return new Set(abbrEl.value.split(",").map(a => a.trim()).filter(Boolean));
}

function getExpansion(abbr) {
  const map = {
    "Dr.": "Doctor",
    "Mr.": "Mister",
    "Mrs.": "Missus",
    "St.": "Street",
    "Ave.": "Avenue",
    "vs.": "versus",
    "etc.": "et cetera",
    "e.g.": "for example",
    "i.e.": "that is",
    "a.m.": "A M",
    "p.m.": "P M",
    "R&D": "R and D",
    "AI": "A I",
    "UN": "U N"
  };
  return map[abbr] || abbr;
}

function processText(text) {
  const abbrSet = getAbbrSet();
  let result = "";
  let i = 0;

  const punctuationNames = {
    ".": "period",
    ",": "comma",
    "!": "exclamation mark",
    "?": "question mark",
    ":": "colon",
    ";": "semicolon",
    "(": "open paren",
    ")": "close paren",
    "-": "dash",
    "/": "slash",
    "@": "at sign",
    "&": "ampersand",
    "#": "hash",
    "*": "asterisk",
    "\"": "quote",
    "'": "apostrophe"
  };

  while (i < text.length) {
    const ch = text[i];

    if (ch === "\n") {
      result += state.pauses ? ` <span class="pause">[newline]</span> ` : " ";
      i++;
      continue;
    }

    if (ch === " " || ch === "\t") {
      result += " ";
      i++;
      continue;
    }

    if (ch === '"') {
      if (state.punct) result += `<span class="punctuation">[quote]</span> `;
      i++;
      continue;
    }

    let matched = false;
    for (const abbr of abbrSet) {
      if (text.slice(i, i + abbr.length) === abbr) {
        const expansion = getExpansion(abbr);
        if (state.abbr) {
          result += `<span class="abbr">${escapeHtml(expansion)}</span> `;
        } else {
          result += `<span class="abbr">${escapeHtml(abbr)}</span> `;
        }
        i += abbr.length;
        matched = true;
        break;
      }
    }
    if (matched) continue;

    if (/[A-Z]/.test(ch)) {
      let word = "";
      let j = i;
      while (j < text.length && /[A-Z0-9]/.test(text[j])) {
        word += text[j];
        j++;
      }
      if (word.length >= 2 && word.length <= 6 && !text[j]?.match(/[a-z]/)) {
        if (state.acronym) {
          result += `<span class="acronym">${word.split("").join(" ")}</span> `;
        } else {
          result += `<span class="acronym">${escapeHtml(word)}</span> `;
        }
        i = j;
        continue;
      }
    }

    if (/\d/.test(ch)) {
      let num = "";
      let j = i;
      while (j < text.length && /[\d,.:\-]/.test(text[j])) {
        num += text[j];
        j++;
      }
      if (state.numbers && num.replace(/\D/g, "").length > 3) {
        const spoken = num.split("").map(c => c === "," ? "comma" : c === "." ? "point" : c === "-" ? "dash" : c === ":" ? "colon" : c).join(" ");
        result += `<span class="number">${escapeHtml(spoken)}</span> `;
      } else {
        result += `<span class="number">${escapeHtml(num)}</span> `;
      }
      i = j;
      continue;
    }

    if (punctuationNames[ch]) {
      if (state.punct) {
        result += `<span class="punctuation">[${punctuationNames[ch]}]</span>`;
      } else {
        result += escapeHtml(ch);
      }
      if (state.pauses && [".", ",", "!", "?", ";", ":"].includes(ch)) {
        result += ` <span class="pause">[pause]</span> `;
      }
      i++;
      continue;
    }

    result += escapeHtml(ch);
    i++;
  }

  return result.replace(/\s+/g, " ").trim();
}

function preview() {
  const text = inputEl.value;
  if (!text.trim()) {
    outputEl.textContent = "Nothing to preview.";
    return;
  }
  outputEl.innerHTML = processText(text);
}

function bindOption(id, key) {
  document.getElementById(id).addEventListener("change", (e) => {
    state[key] = e.target.checked;
    preview();
  });
}

bindOption("optPunct", "punct");
bindOption("optAbbr", "abbr");
bindOption("optAcronym", "acronym");
bindOption("optNumbers", "numbers");
bindOption("optPauses", "pauses");
bindOption("optEmphasis", "emphasis");

document.getElementById("previewBtn").addEventListener("click", preview);

document.getElementById("sampleBtn").addEventListener("click", () => {
  inputEl.value = sampleText;
  preview();
});

document.getElementById("clearBtn").addEventListener("click", () => {
  inputEl.value = "";
  outputEl.textContent = "Your announcement will appear here.";
});

inputEl.addEventListener("input", preview);
abbrEl.addEventListener("input", preview);

inputEl.value = sampleText;
preview();