const headingFonts = [
  "Playfair Display", "Merriweather", "Oswald", "Lora", "Poppins",
  "Raleway", "Montserrat", "Crimson Text", "Josefin Sans", "Archivo",
  "Libre Baskerville", "Work Sans", "DM Serif Display", "Space Grotesk",
  "Bebas Neue", "Cormorant Garamond"
];

const bodyFonts = [
  "Open Sans", "Roboto", "Inter", "Source Sans 3", "Nunito",
  "Karla", "Lato", "Work Sans", "IBM Plex Sans", "PT Sans",
  "Manrope", "Rubik", "Barlow", "Noto Sans", "Mulish", "Public Sans"
];

let lockedHeading = null;
let lockedBody = null;

function loadFont(family) {
  const id = "font-" + family.replace(/\s+/g, "-");
  if (document.getElementById(id)) return Promise.resolve();
  return new Promise((resolve) => {
    const link = document.createElement("link");
    link.id = id;
    link.rel = "stylesheet";
    link.href = `https://fonts.googleapis.com/css2?family=${encodeURIComponent(family).replace(/%20/g, "+")}:wght@400;700&display=swap`;
    link.onload = resolve;
    link.onerror = resolve;
    document.head.appendChild(link);
    setTimeout(resolve, 2000);
  });
}

function pickRandom(arr, exclude) {
  const pool = arr.filter(f => f !== exclude);
  return pool[Math.floor(Math.random() * pool.length)];
}

async function render(headingFont, bodyFont) {
  await Promise.all([loadFont(headingFont), loadFont(bodyFont)]);
  document.getElementById("heading").style.fontFamily = `'${headingFont}', serif`;
  document.getElementById("body").style.fontFamily = `'${bodyFont}', sans-serif`;
  document.getElementById("headingName").textContent = headingFont;
  document.getElementById("bodyName").textContent = bodyFont;
}

async function shuffleAll() {
  const h = lockedHeading || pickRandom(headingFonts);
  let b = lockedBody || pickRandom(bodyFonts);
  if (b === h) b = pickRandom(bodyFonts, h);
  await render(h, b);
}

document.getElementById("shuffleAll").addEventListener("click", shuffleAll);

document.getElementById("lockHeading").addEventListener("click", (e) => {
  if (lockedHeading) {
    lockedHeading = null;
    e.target.classList.remove("locked");
    e.target.textContent = "Lock Heading";
  } else {
    lockedHeading = document.getElementById("headingName").textContent;
    e.target.classList.add("locked");
    e.target.textContent = "Unlock Heading (" + lockedHeading + ")";
  }
});

document.getElementById("lockBody").addEventListener("click", (e) => {
  if (lockedBody) {
    lockedBody = null;
    e.target.classList.remove("locked");
    e.target.textContent = "Lock Body";
  } else {
    lockedBody = document.getElementById("bodyName").textContent;
    e.target.classList.add("locked");
    e.target.textContent = "Unlock Body (" + lockedBody + ")";
  }
});

document.getElementById("applyText").addEventListener("click", () => {
  const val = document.getElementById("customText").value.trim();
  if (!val) return;
  const parts = val.split("\n\n");
  document.getElementById("heading").textContent = parts[0];
  document.getElementById("body").textContent = parts.slice(1).join("\n\n") || document.getElementById("body").textContent;
});

document.getElementById("resetText").addEventListener("click", () => {
  document.getElementById("customText").value = "";
  document.getElementById("heading").textContent = "The quick brown fox jumps over the lazy dog";
  document.getElementById("body").textContent = "Typography is the craft of endowing human language with a durable visual form. Good font pairing creates harmony, contrast, and rhythm. This generator picks from a curated list of Google Fonts to help you explore combinations you might not have tried.";
});

shuffleAll();