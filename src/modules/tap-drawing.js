/* =====================================================
   Tap Drawing – technische Zeichnung baut sich beim Scrollen auf

   Attribute:
     data-tap-drawing          → auf ein leeres Div. Zeichnet die Armatur als
                                 SVG hinein. Sobald sie ins Bild scrollt, baut
                                 sie sich einmalig von oben nach unten auf und
                                 die Maße zählen hoch.
     data-tap-drawing-button   → auf ein leeres Div in derselben Section
                                 (optional). Wird zum runden Play/Pause-Button
                                 mit Fortschrittsring, am Ende startet er neu.

   Optional (auf data-tap-drawing):
     data-duration="4.5"       → Dauer in Sekunden
     data-delay="0.2"          → Verzögerung in Sekunden

   So funktioniert es:
     - Linien, Flächen und Maße stehen unten als Koordinaten (Einheiten der
       Vorlage GSE0079). Daraus entsteht das SVG.
     - Startzeit und Dauer ergeben sich aus der Höhe: SWEEP legt fest, wann
       der Aufbau bei welcher y-Koordinate ankommt. Lange senkrechte Linien
       laufen dadurch auf gleicher Höhe mit.
     - Linienfarbe ist currentColor, also die Textfarbe des Divs in Webflow.
     - Die Strichstärke bleibt auf jedem Breakpoint gleich, weil sie über
       --drawing-unit gegen die Skalierung gerechnet wird.
   CSS: css/tap-drawing.css
   ===================================================== */

const DURATION = 4.5;
const START = 0.7;                       // Oberkante bei 70 % der Bildschirmhöhe
const VIEW = [200, 220, 806, 1530];      // muss zum aspect-ratio in der CSS passen
// [y, Sekunde]: oben und an der Arbeitsplatte langsamer, an den Schläuchen schneller
const SWEEP = [[226, 0], [430, 0.75], [600, 1.35], [832, 2.05], [980, 2.6], [1563, 3.3], [1745, 3.75]];
const NS = "http://www.w3.org/2000/svg";
const LABEL = "Technische Zeichnung Quooker Flex Square: Breite 251,5 mm, Höhe 291 mm, Ausladung 220 mm, "
  + "Auslaufhöhe 214 mm, Auslauf Ø 23 mm, Korpus Ø 40 mm, Lochbohrung Ø 35 mm, Arbeitsplatte maximal 50 mm stark, "
  + "Anschlussschläuche 500 mm.";

let count = 0;

export function initTapDrawing() {
  document.querySelectorAll("[data-tap-drawing]").forEach((el) => {
    if (el.hasAttribute("data-tap-drawing-ready")) return;
    animate(el, build(el));
  });
}

const clamp = (v, min, max) => Math.max(min, Math.min(max, v));
const r = (v) => Math.round(v * 100) / 100;

// Sekunde, in der der Aufbau auf dieser Höhe ankommt
function at(y) {
  const i = clamp(SWEEP.findIndex((stop) => stop[0] >= y), 1, SWEEP.length - 1);
  const [y0, t0] = SWEEP[i - 1];
  const [y1, t1] = SWEEP[i];
  return t0 + (t1 - t0) * clamp((y - y0) / (y1 - y0), 0, 1);
}

// Ausdehnung eines Pfads (nur die Befehle, die unten vorkommen: M L H V A)
function extent(d) {
  const xs = [], ys = [];
  d.replace(/([MLHVA])([^MLHVAZ]*)/g, (_, type, values) => {
    const n = values.trim().split(/[\s,]+/).map(Number);
    if (type !== "V") xs.push(type === "A" ? n[5] : n[0]);
    if (type !== "H") ys.push(type === "A" ? n[6] : type === "V" ? n[0] : n[1]);
  });
  return { width: Math.max(...xs) - Math.min(...xs), top: Math.min(...ys), bottom: Math.max(...ys) };
}

/* ---------- Zeichnung ---------- */

function drawing() {
  const lines = [];
  const fills = [];
  const dims = [];

  // Alle Pfade oben beginnen lassen, sie werden in Zeichenrichtung aufgezogen
  const line = (d, type = "main", wait = 0) => {
    const { width, top, bottom } = extent(d);
    lines.push({ d, type, t: at(top) + wait, dur: Math.max(at(bottom) - at(top), clamp(0.2 + width / 700, 0.2, 0.8)) });
  };
  const fill = (d, tone) => fills.push({ d, tone, t: at(extent(d).bottom) });
  // Rechteck: zwei Hälften laufen gleichzeitig von oben Mitte nach unten Mitte
  const rect = (x0, y0, x1, y1, tone) => {
    const m = (x0 + x1) / 2;
    line(`M${m} ${y0}H${x0}V${y1}H${m}`);
    line(`M${m} ${y0}H${x1}V${y1}H${m}`);
    if (tone) fill(`M${x0} ${y0}H${x1}V${y1}H${x0}Z`, tone);
  };
  const verticals = (xs, y0, y1, type = "detail") => xs.forEach((x) => line(`M${x} ${y0}V${y1}`, type));

  // Auslauf, von der Mitte oben nach beiden Seiten
  line("M593.6 292.3H452.5A83 83 0 0 0 369.5 375.3V430");
  line("M593.6 292.3H734.7A83 83 0 0 1 817.7 375.3V555.8");
  line("M593.6 334.7H453.6A41 41 0 0 0 412.6 375.7V430");
  line("M593.6 334.7H734.7A41 41 0 0 1 775.7 375.7V555.8");
  line("M369.5 374.5H412.6");
  line("M369.5 430H412.6");
  fill("M817.7 555.8V375.3A83 83 0 0 0 734.7 292.3H452.5A83 83 0 0 0 369.5 375.3V430H412.6V375.7"
    + "A41 41 0 0 1 453.6 334.7H734.7A41 41 0 0 1 775.7 375.7V555.8Z", "steel");

  // Rändelring, LED-Ring, Korpus und Hebel
  rect(759.8, 555.8, 833.3, 592);
  verticals([767.4, 826.2], 592, 599.3, "main");
  line("M796.5 599.3H759.8V831.7");
  line("M796.5 599.3H833.3V831.7");
  line("M759.8 683.5H833.3");
  fill("M759.8 831.7V599.3H833.3V831.7Z", "steel");
  line("M833.3 642H944V657.3H833.3");
  fill("M833.3 642H944V657.3H833.3Z", "steel");

  // Arbeitsplatte im Schnitt, links mit Aussparung für die Leitung
  line("M797 831.7H704.5");
  line("M797 831.7H914");
  line("M763.9 831.7V890H680.4V839.4H704.5");
  line("M829 831.7V890H914V831.7");
  const hatch = (x0, x1, first, n) => {
    for (let k = 0; k < n; k++) {
      const c = first + 17.6 * k;                       // x − y ist auf jeder Linie konstant
      let a = Math.max(x0, 831.7 + c);
      const b = Math.min(x1, 890 + c);
      if (a < 704.5) a = Math.max(a, Math.min(704.5, 839.4 + c));
      if (b - a > 1) line(`M${r(a)} ${r(a - c)}L${r(b)} ${r(b - c)}`, "detail", 0.1);
    }
  };
  hatch(680.4, 763.9, -221.6, 11);
  hatch(829, 914, -45.9, 8);

  // Leitung nach links
  line("M704.5 831.7V839.4");
  line("M704.5 831.7H680A19.5 19.5 0 0 0 660.5 851.2V1157A74.5 74.5 0 0 1 586 1231.5H205");
  line("M704.5 839.4H680A11.6 11.6 0 0 0 668.4 851V1157A82.4 82.4 0 0 1 586 1239.4H205");
  fill("M704.5 831.7H680A19.5 19.5 0 0 0 660.5 851.2V1157A74.5 74.5 0 0 1 586 1231.5H205V1239.4H586"
    + "A82.4 82.4 0 0 0 668.4 1157V851A11.6 11.6 0 0 1 680 839.4H704.5Z", "steel");

  // Befestigung unter der Platte
  fill("M763.9 831.7H829V846.7H763.9Z", "solid");
  verticals([770.4, 787.4, 808, 824.6], 846.7, 890);
  verticals([791.1, 804], 846.7, 890, "main");
  for (let k = 0; k < 11; k++) line(`M791.1 ${r(849 + k * 3.75)}L804 ${r(850.6 + k * 3.75)}`, "detail");
  rect(748.4, 890, 846.7, 905, "brass");
  line("M765.3 905V912H785V905");
  line("M809.3 905V912H829.3V905");
  verticals([772, 822.9], 905, 912);
  rect(787.6, 905, 807.6, 920, "brass");
  verticals([792.6, 802.6], 905, 920);
  line("M795.7 905V908.7H799.4V905", "detail");
  verticals([789, 806.1], 920, 962.5, "main");
  fill("M789 920H806.1V962.5H789Z", "brass");
  rect(787.6, 962.5, 807.6, 978, "brass");
  verticals([792.6, 802.6], 962.5, 978);
  line("M795.7 978V974.3H799.4V978", "detail");
  line("M768.5 912V952.5H787.6");
  line("M826.7 912V952.5H807.6");
  line("M768.5 922H787.6");
  line("M826.7 922H807.6");
  verticals([771.1, 778.6, 816, 823.6], 922, 952.5);
  fill("M768.5 912H787.6V952.5H768.5Z", "steel");
  fill("M807.6 912H826.7V952.5H807.6Z", "steel");

  // Schläuche und Signalkabel
  line("M767.3 846.7V890", "cable");
  line("M767.3 905V1659", "cable");
  verticals([771, 786.7, 808.5, 824.6], 952.5, 1563.4, "main");
  verticals([789.7, 805], 978, 1603.2, "main");
  verticals([789.7, 805], 1628.5, 1649.5, "main");
  [[771, 786.7, 952.5, 1563.4], [808.5, 824.6, 952.5, 1563.4], [789.7, 805, 978, 1603.2], [789.7, 805, 1628.5, 1649.5]]
    .forEach(([x0, x1, y0, y1]) => fill(`M${x0} ${y0}H${x1}V${y1}H${x0}Z`, "hose"));

  // Anschlüsse
  rect(768.3, 1563.4, 788.6, 1593.3, "steel");
  rect(806.4, 1563.4, 827.1, 1593.3, "steel");
  verticals([771.3, 779, 786.4, 809, 816.4, 823.6], 1563.4, 1593.3);
  verticals([768.3, 788.6, 806.4, 827.1], 1593.3, 1603.2, "main");
  rect(756.1, 1603.2, 839.3, 1628.5, "steel");
  verticals([790.6, 793.6, 805, 828], 1603.2, 1628.5);
  rect(787, 1649.5, 808, 1680.3, "steel");
  verticals([790, 797.4, 805], 1649.5, 1680.3);
  verticals([787, 808], 1680.3, 1690.4, "main");
  rect(783.3, 1690.4, 811.4, 1704.4, "steel");
  verticals([790, 805], 1690.4, 1704.4);
  for (let k = 0; k < 7; k++) {
    const w = 2.9 + k * 0.33;
    const y = 1660 + k * 4.45;
    fill(`M${r(767.1 - w)} ${r(y)}H${r(767.1 + w)}V${r(y + 3)}H${r(767.1 - w)}Z`, "solid");
  }
  fill("M762.3 1691.2H771.7V1721H762.3Z", "solid");
  rect(764.5, 1721, 769.6, 1744.5);
  [1726, 1730.4, 1735.5].forEach((y) => line(`M764.5 ${y}H769.6`, "detail"));

  // Maße: waagerecht von außen zur Zahl, senkrecht von oben nach unten
  const dim = (d, wait) => line(d, "dim", wait);
  const number = (x, y, t, options) => dims.push({ x, y, t, ...options });
  const horizontal = (x0, x1, y, gap0, gap1, tops, bottom, options) => {
    dim(`M${x0} ${tops[0]}V${bottom}`);
    dim(`M${x1} ${tops[1]}V${bottom}`);
    dim(`M${x0} ${y}H${gap0}`);
    dim(`M${x1} ${y}H${gap1}`);
    number((gap0 + gap1) / 2, y + 0.8, at(y) + 0.1, options);
  };
  const vertical = (y0, y1, x, gap0, gap1, options, first = true) => {
    if (first) dim(`M${x - 20.5} ${y0}H${x + 26.5}`);
    dim(`M${x} ${y0}V${gap0}`);
    dim(`M${x} ${gap1}V${y1}`);
    dim(`M${x - 20.5} ${y1}H${x + 26.5}`);
    number(x + 0.8, (gap0 + gap1) / 2, at(gap0), { turn: true, ...options });
  };
  horizontal(369.5, 817.3, 246, 551, 627, [226, 226], 273, { value: 251.5, digits: 1 });
  vertical(291.5, 429.5, 311, 331, 383, { value: 77 });
  vertical(429.5, 830.5, 311, 589, 659, { value: 214 }, false);
  vertical(291.5, 830.5, 227.5, 521, 591, { value: 291 });
  horizontal(391, 797, 476.5, 561, 627, [400, 456], 503, { value: 220 });
  dim("M795 430H844");
  number(851, 432, at(430) + 0.15, { anchor: "start", before: "Ø", value: 23 });
  number(977, 608, at(437), { turn: true, anchor: "start", before: "max. Stärke ", value: 50 });
  dim("M976 624V795L877 848");
  horizontal(660.5, 797.5, 757, 698, 759, [738, 738], 785, { before: "±", value: 70 });
  dim("M804 799H854");
  number(861, 801, at(799) + 0.15, { anchor: "start", before: "Ø", value: 40 });
  dim("M763.9 861H596");
  number(588, 863, at(861) + 0.25, { anchor: "end", before: "Loch Ø", value: 35 });
  dim("M751 897L626 951");
  number(618, 953, at(951), { anchor: "end", before: "Ø", value: 50 });
  vertical(831, 1627, 974.5, 1193, 1268, { value: 500 });

  return { lines, fills, dims };
}

/* ---------- SVG aufbauen ---------- */

const make = (tag, attrs, parent) => {
  const node = document.createElementNS(NS, tag);
  Object.keys(attrs).forEach((key) => node.setAttribute(key, attrs[key]));
  if (parent) parent.append(node);
  return node;
};

function build(el) {
  const { lines, fills, dims } = drawing();
  const id = "tap-drawing-" + ++count;
  const svg = make("svg", { viewBox: VIEW.join(" "), role: "img", "aria-label": LABEL });

  fills.forEach((item) => { item.node = make("path", { d: item.d, "data-fill": item.tone }, svg); });

  // Rändelring: Kreuzmuster hinter einer Maske, das Muster lässt sich verschieben
  const clip = make("clipPath", { id }, make("defs", {}, svg));
  const window_ = make("rect", { x: 759.8, y: 555.8, width: 73.5, height: 36.2 }, clip);
  const knurl = make("g", { "clip-path": `url(#${id})` }, svg);
  let d = "";
  for (let n = -10; n < 16; n++) {
    const x = r(759.7 + n * 9.76);
    d += `M${x} 555.8l36.2 36.2M${r(x + 7.6)} 555.8l-36.2 36.2`;
  }
  const pattern = make("path", { d, "data-line": "detail" }, knurl);

  const led = make("rect", { x: 767.4, y: 592, width: 58.8, height: 7.3, "data-fill": "led" }, svg);

  lines.forEach((item) => { item.node = make("path", { d: item.d, pathLength: 1, "data-line": item.type }, svg); });
  dims.forEach((item) => {
    item.node = make("text", {
      transform: `translate(${item.x} ${item.y})` + (item.turn ? " rotate(-90)" : ""),
      "text-anchor": item.anchor || "middle",
    }, svg);
    write(item, 1);
  });

  el.textContent = "";
  el.append(svg);
  el.setAttribute("data-tap-drawing-ready", "");

  // 1 CSS-Pixel in Einheiten der Zeichnung, damit die Linien überall gleich stark sind
  const measure = () => {
    const scale = Math.min(el.clientWidth / VIEW[2], el.clientHeight / VIEW[3]);
    if (scale > 0) svg.style.setProperty("--drawing-unit", (1 / scale).toFixed(4));
  };
  measure();
  inheritFont(el);
  new ResizeObserver(measure).observe(el);

  return { lines, fills, dims, window_, pattern, led };
}

// Webflow setzt die Schrift meist auf Überschriften und Texte statt auf den Body.
// Hat das Div keine eigene, die Schrift vom ersten Text der Seite nehmen.
function inheritFont(el) {
  const font = (node) => getComputedStyle(node).fontFamily;
  const text = document.querySelector("p, h1, h2, h3");
  if (text && font(el) === font(document.body)) el.style.fontFamily = font(text);
}

function write({ node, before = "", value, digits = 0 }, part) {
  const text = before + (value * part).toFixed(digits).replace(".", ",");
  if (node.textContent !== text) node.textContent = text;
}

/* ---------- Animation ---------- */

const num = (el, name, fallback) => {
  const v = parseFloat(el.getAttribute(name));
  return isNaN(v) ? fallback : v;
};

function animate(el, { lines, fills, dims, window_, pattern, led }) {
  if (typeof gsap === "undefined" || typeof ScrollTrigger === "undefined") return;       // steht einfach fertig da

  const tl = gsap.timeline({ paused: true });
  const hide = ({ node }) => {
    node.style.visibility = "hidden";                      // sonst zeigt Safari am Startpunkt einen Punkt
    node.style.strokeDasharray = "1 1";
    node.style.strokeDashoffset = "1";
  };

  lines.forEach((item) => {
    const { node, t, dur } = item;
    hide(item);
    tl.to(node, {
      strokeDashoffset: 0,
      duration: dur,
      ease: "power1.inOut",
      onStart: () => { node.style.visibility = "visible"; },
      onComplete: () => { node.style.strokeDasharray = "none"; },
    }, t);
  });
  fills.forEach(({ node, t }) => tl.from(node, { opacity: 0, duration: 0.5, ease: "power1.out" }, t));

  // Rändelring dreht sich ein, danach leuchtet der LED-Ring auf
  const ring = at(555.8) + 0.05;
  tl.from(window_, { attr: { width: 0 }, duration: 0.45, ease: "power2.inOut" }, ring);
  tl.from(pattern, { x: -48.8, duration: 1.5, ease: "power3.out" }, ring);
  tl.from(led, { attr: { x: 796.8, width: 0 }, duration: 0.45, ease: "power3.out" }, ring + 0.35);

  dims.forEach((item) => {
    const state = { p: 0 };
    write(item, 0);
    tl.from(item.node, { opacity: 0, duration: 0.25, ease: "none" }, item.t);
    tl.to(state, { p: 1, duration: 0.8, ease: "power3.out", onUpdate: () => write(item, state.p) }, item.t);
  });

  tl.timeScale(tl.duration() / Math.max(0.1, num(el, "data-duration", DURATION)));

  const restart = () => {
    lines.forEach(hide);
    dims.forEach((item) => write(item, 0));
    tl.restart();
  };
  addButton(el, tl, restart);

  // Reduzierte Bewegung: steht fertig da, läuft nur auf Klick
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    tl.progress(1);
    return;
  }

  let used = false;                                        // Button war schneller als das Scrollen
  tl.eventCallback("onStart", () => { used = true; });
  const play = () => gsap.delayedCall(num(el, "data-delay", 0), () => { if (!used) tl.play(); });
  ScrollTrigger.create({
    trigger: el,
    // Steht die Zeichnung beim Laden schon im Bild, geht es sofort los.
    // Ganz unten auf der Seite greift das Ende des Scrollwegs, sonst würde der Start nie erreicht.
    start: () => Math.min(
      ScrollTrigger.maxScroll(window) - 2,
      el.getBoundingClientRect().top + window.scrollY - window.innerHeight * START
    ),
    once: true,
    onEnter: play,
  });
}

/* ---------- Play/Pause-Button ---------- */

// Der nächste gemeinsame Vorfahre entscheidet, welcher Button zu welcher Zeichnung gehört
function findButton(el) {
  for (let node = el.parentElement; node; node = node.parentElement) {
    const slot = node.querySelector("[data-tap-drawing-button]");
    if (slot) return slot;
  }
  return null;
}

function addButton(el, tl, restart) {
  const slot = findButton(el);
  if (!slot) return;

  const button = document.createElement("button");
  button.type = "button";
  const svg = make("svg", { viewBox: "0 0 46 46", "aria-hidden": "true" }, button);
  make("circle", { cx: 23, cy: 23, r: 22, "data-part": "track" }, svg);
  const ring = make("circle", { cx: 23, cy: 23, r: 22, pathLength: 1, transform: "rotate(-90 23 23)", "data-part": "ring" }, svg);
  make("path", { d: "M20 18V28M26 18V28", "data-part": "pause" }, svg);
  make("path", { d: "M20 17.5L28.5 23L20 28.5Z", "data-part": "play" }, svg);
  slot.textContent = "";
  slot.append(button);

  let last = "";
  const update = () => {
    const p = tl.progress();
    ring.style.strokeDasharray = p.toFixed(4) + " 1";
    ring.style.visibility = p > 0 ? "visible" : "hidden";
    const running = !tl.paused() && p < 1;
    const state = running ? "Animation pausieren" : p >= 1 ? "Animation neu starten" : "Animation abspielen";
    if (state === last) return;
    last = state;
    button.setAttribute("aria-label", state);
    button.setAttribute("data-state", running ? "pause" : "play");       // welches Icon zu sehen ist
  };
  tl.eventCallback("onUpdate", update);
  tl.eventCallback("onComplete", update);

  button.addEventListener("click", () => {
    if (tl.progress() >= 1) restart();
    else tl.paused(!tl.paused());
    update();
  });
  update();
}
