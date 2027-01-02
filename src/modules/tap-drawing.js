/* =====================================================
   Tap Drawing – technische Zeichnung, die das System erklärt

   Attribute:
     data-tap-drawing          → auf ein leeres Div. Zeichnet Armatur und System
                                 als SVG hinein. Läuft einmalig ab, sobald die
                                 Hälfte zu sehen ist.
     data-tap-drawing-button   → auf ein leeres Div in derselben Section
                                 (optional). Wird zum runden Play/Pause-Button
                                 mit Fortschrittsring, am Ende startet er neu.
     data-drawing-step="2"     → auf Textelemente in derselben Section
                                 (optional). Sie leuchten auf, wenn der Schritt
                                 läuft: 2 = Speichern, 3 = Zapfen, 4 = Nachfließen,
                                 5 = Sprudeln.

   Optional (auf data-tap-drawing):
     data-duration="10"        → Dauer in Sekunden
     data-delay="0.2"          → Verzögerung in Sekunden

   Ablauf (Sekunden bei Standarddauer, siehe STEPS):
     1  Aufbau      Armatur, Arbeitsplatte und System von oben nach unten
     2  Speichern   das Reservoir füllt sich, 108 °C zählt hoch, die Maße treten zurück
     3  Zapfen      Ring dreht, LED wird rot, kochendes Wasser läuft bis in den Topf
     4  Nachfließen Kaltwasser läuft ins Reservoir nach
     5  Sprudeln    CO₂ perlt in den CUBE, LED wird blau, Sprudelwasser läuft ins Glas
     Danach bleiben beide Leitungen farbig und das Wasser bewegt sich nur noch leicht.

   So funktioniert es:
     - Linien, Flächen und Maße stehen unten als Koordinaten. Die Armatur hat die
       Einheiten der Vorlage GSE0079, das System darunter ist schematisch und
       nicht im selben Maßstab. Nur das Reservoir hat echte Proportionen (44 × 15 cm).
     - Startzeit und Dauer beim Aufbau ergeben sich aus der Höhe: SWEEP legt fest,
       wann er bei welcher y-Koordinate ankommt.
     - Linienfarbe ist currentColor, also die Textfarbe des Divs in Webflow.
     - Strichstärke und Mindestgröße der Schrift bleiben auf jedem Breakpoint
       gleich, weil sie über --drawing-unit gegen die Skalierung gerechnet werden.
     - Außerhalb des Bildschirms pausiert alles.
   CSS: css/tap-drawing.css
   ===================================================== */

const DURATION = 10;
const VIEW = [170, 215, 1150, 1450];     // muss zum aspect-ratio in der CSS passen
// [y, Sekunde]: oben und an der Arbeitsplatte langsamer, am System schneller
const SWEEP = [[226, 0], [430, 0.5], [600, 0.9], [832, 1.3], [1004, 1.65], [1640, 2.3]];
const STEPS = { store: 2.5, pour: 4, refill: 5.6, chill: 7, end: 10.2 };
const HOT = "#e6234a";                   // Fallback für --drawing-hot
const COOL = "#9fd0ff";                  // Fallback für --drawing-cool
const TANK = { x0: 346, x1: 504, y0: 1096, y1: 1624, r: 26 };       // Innenraum des Reservoirs
const POT = { x0: 325, x1: 457, y0: 716, y1: 828.7, r: 17 };        // Innenraum des Topfs
const GLASS = { x0: 354, x1: 428, y0: 722, y1: 826, r: 6 };         // Innenraum des Glases
const CUBE = { x0: 900, x1: 1140, y0: 1232, y1: 1640, r: 6 };       // Wasser im CUBE, unter der Blende
const SPOUT = { x: 390.9, y: 430 };
const NS = "http://www.w3.org/2000/svg";
const LABEL = "Schema des Systems: Unter der Arbeitsplatte hält ein vakuumisoliertes Reservoir Wasser auf 108 °C. "
  + "Beim Öffnen des Hahns kommt es mit 100 °C aus dem Auslauf, Kaltwasser fließt ins Reservoir nach. "
  + "Optional kühlt der CUBE daneben Wasser und versetzt es mit Kohlensäure aus einem CO₂-Zylinder, "
  + "dann kommt aus demselben Hahn Sprudelwasser. "
  + "Armatur: Breite 251,5 mm, Höhe 291 mm, Ausladung 220 mm.";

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
  const labels = [];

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
  // Schlauch: rechtwinkliger Verlauf mit runden Ecken, gezeichnet als zwei parallele Linien
  const pipe = (points, radius = 24, half = 7.9) => [1, -1].forEach((side) => {
    const dir = points.slice(1).map((p, i) => [Math.sign(p[0] - points[i][0]), Math.sign(p[1] - points[i][1])]);
    const off = (i) => [-dir[i][1] * side * half, dir[i][0] * side * half];
    let d = `M${r(points[0][0] + off(0)[0])} ${r(points[0][1] + off(0)[1])}`;
    for (let i = 0; i < dir.length; i++) {
      const [dx] = dir[i];
      const end = points[i + 1];
      if (i === dir.length - 1) {
        d += dx ? `H${r(end[0])}` : `V${r(end[1])}`;
        break;
      }
      const turn = Math.sign(dir[i][0] * dir[i + 1][1] - dir[i][1] * dir[i + 1][0]);        // 1 = rechts herum
      const rad = radius - turn * side * half;
      const cx = end[0] + off(i)[0] + off(i + 1)[0];
      const cy = end[1] + off(i)[1] + off(i + 1)[1];
      d += dx ? `H${r(cx - dx * rad)}` : `V${r(cy - dir[i][1] * rad)}`;
      d += `A${r(rad)} ${r(rad)} 0 0 ${turn > 0 ? 1 : 0} ${r(cx + dir[i + 1][0] * rad)} ${r(cy + dir[i + 1][1] * rad)}`;
    }
    line(d);
  });
  const verticals = (xs, y0, y1, type = "detail") => xs.forEach((x) => line(`M${x} ${y0}V${y1}`, type));

  // Auslauf, von der Mitte oben nach beiden Seiten
  line("M594.6 292.3H452.5A83 83 0 0 0 369.5 375.3V430");
  line("M592.6 292.3H734.7A83 83 0 0 1 817.7 375.3V555.8");
  line("M594.6 334.7H453.6A41 41 0 0 0 412.6 375.7V430");
  line("M592.6 334.7H734.7A41 41 0 0 1 775.7 375.7V555.8");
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

  // Arbeitsplatte im Schnitt
  line("M796.5 831.7H200V890H763.9V831.7");
  line("M796.5 831.7H1290V890H829V831.7");
  const hatch = (x0, x1) => {
    for (let c = x0 - 890 + 6; c < x1 - 831.7; c += 17.6) {          // x − y ist auf jeder Linie konstant
      const a = Math.max(x0, 831.7 + c);
      const b = Math.min(x1, 890 + c);
      if (b - a > 1) line(`M${r(a)} ${r(a - c)}L${r(b)} ${r(b - c)}`, "detail", 0.1);
    }
  };
  hatch(200, 763.9);
  hatch(829, 1290);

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

  // Leitungen: links kochend zum Reservoir, Mitte Kaltwasser, rechts gekühlt vom CUBE
  line("M767.3 846.7V890", "detail");
  pipe([[778.85, 952.5], [778.85, 1004], [425, 1004], [425, 1048]]);
  pipe([[816.55, 952.5], [816.55, 1004], [1060, 1004], [1060, 1170]]);
  line("M789.7 978V1056H455");
  line("M455 1072H789.7V1462");
  line("M805 978V1076H944A24 24 0 0 1 968 1100V1170");
  line("M805 1462V1092H944A8 8 0 0 1 952 1100V1170");
  verticals([789.7, 805], 1498, 1640, "main");
  line("M797.35 1480L776 1462H818.7L797.35 1480");
  line("M797.35 1480L776 1498H818.7L797.35 1480");

  // Reservoir: Außenwand, Vakuum, Innenraum
  rect(395, 1048, 455, 1080, "steel");
  line("M425 1080H372A42 42 0 0 0 330 1122V1598A42 42 0 0 0 372 1640H425");
  line("M425 1080H478A42 42 0 0 1 520 1122V1598A42 42 0 0 1 478 1640H425");
  line("M425 1096H372A26 26 0 0 0 346 1122V1598A26 26 0 0 0 372 1624H425", "detail");
  line("M425 1096H478A26 26 0 0 1 504 1122V1598A26 26 0 0 1 478 1624H425", "detail");
  line("M512 1180H552", "dim-line");

  // CUBE und CO₂-Zylinder
  rect(900, 1170, 1140, 1640, "steel");
  line("M900 1232H1140", "detail");
  line("M1140 1262H1221V1290", "detail");
  rect(1208, 1290, 1234, 1320, "steel");
  line("M1221 1320H1217A37 37 0 0 0 1180 1357V1603A37 37 0 0 0 1217 1640H1221");
  line("M1221 1320H1225A37 37 0 0 1 1262 1357V1603A37 37 0 0 1 1225 1640H1221");
  line("M200 1640H1290");

  // Topf unter dem Auslauf
  line("M322 716V811.7A20 20 0 0 0 342 831.7H391", "pot");
  line("M460 716V811.7A20 20 0 0 1 440 831.7H391", "pot");
  line("M322 740H300V752H322", "pot");
  line("M460 740H482V752H460", "pot");

  const label = (x, y, text, options) => labels.push({ x, y, text, t: at(y) + 0.2, ...options });
  label(600, 966, "Kochend");
  label(940, 966, "Gekühlt");
  label(562, 1182, "Vakuum", { anchor: "start", small: true });
  label(425, 1412, "Reservoir", { small: true });
  label(764, 1552, "Kaltwasser", { anchor: "end" });
  label(1020, 1412, "CUBE", { large: true });
  label(1020, 1456, "optional", { small: true });
  label(1221, 1486, "CO₂", { small: true });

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
  horizontal(369.5, 817.3, 246, 541, 647, [226, 226], 273, { value: 251.5, digits: 1 });
  vertical(291.5, 830.5, 227.5, 516, 606, { value: 291 });
  horizontal(391, 797, 476.5, 551, 637, [400, 456], 503, { value: 220 });

  // Temperaturen gehören nicht zu den Maßen: Sie zählen in ihrem Schritt hoch und bleiben stehen
  labels.push({ x: 425, y: 1362, before: "", value: 108, after: " °C", large: true, t: STEPS.store });
  labels.push({ x: 484, y: 640, before: "", value: 100, after: " °C", large: true, anchor: "start", t: STEPS.pour + 0.9, key: "hot" });
  labels.push({ x: 484, y: 640, text: "Sprudelnd", large: true, anchor: "start", t: STEPS.chill + 1.95, key: "cool" });

  return { lines, fills, dims, labels };
}

/* ---------- SVG aufbauen ---------- */

const make = (tag, attrs, parent) => {
  const node = document.createElementNS(NS, tag);
  Object.keys(attrs).forEach((key) => node.setAttribute(key, attrs[key]));
  if (parent) parent.append(node);
  return node;
};

function build(el) {
  const { lines, fills, dims, labels } = drawing();
  const id = "tap-drawing-" + ++count;
  const svg = make("svg", { viewBox: VIEW.join(" "), role: "img", "aria-label": LABEL });

  const defs = make("defs", {}, svg);
  const clipTo = (name, { x0, x1, y0, y1, r: radius }) => make("rect", {
    x: x0, y: y0 - radius, width: x1 - x0, height: y1 - y0 + radius, rx: radius,
  }, make("clipPath", { id: id + name }, defs));
  clipTo("-tank", { ...TANK, y0: TANK.y0 + TANK.r });
  clipTo("-pot", POT);
  clipTo("-glass", GLASS);
  clipTo("-cube", CUBE);

  // Wasser liegt ganz hinten: je zwei Wellen in Reservoir und Topf, der Strahl, dann die Leitungen
  const pool = (name, parent = svg, tone = "") => {
    const g = make("g", { "clip-path": `url(#${id}${name})`, "data-tone": tone }, parent);
    return ["back", "front"].map((part) => make("path", { "data-water": part }, g));
  };
  const bubbles = (n, parent) => Array.from({ length: n }, (_, i) => ({
    node: make("circle", { r: r(2.2 + ((i * 7) % 5) * 0.55), "data-bubble": "" }, parent),
    at: (i * 0.618) % 1,                                   // gleichmäßig verteilt, ohne Muster
    x: (i * 0.739 + 0.08) % 1,
    speed: 0.75 + ((i * 5) % 7) * 0.09,
  }));
  const pot = make("g", {}, svg);
  const glass = make("g", {}, svg);
  const water = {
    tank: pool("-tank"),
    pot: pool("-pot", pot),
    glass: pool("-glass", glass, "cool"),
    cube: pool("-cube", svg, "cool"),
    stream: make("path", { "data-water": "stream" }, svg),
    ripple: make("path", { "data-water": "ripple" }, svg),
    streamCool: make("path", { "data-water": "stream", "data-tone": "cool" }, svg),
    fizz: make("path", { "data-water": "fizz" }, svg),
  };
  water.cubeBubbles = bubbles(16, water.cube[0].parentNode);
  water.cubeBubbles.forEach((b) => { b.x = b.x < 0.5 ? b.x * 0.5 : 0.5 + b.x * 0.5; });      // Mitte frei für die Beschriftung
  water.glassBubbles = bubbles(9, water.glass[0].parentNode);
  water.hoseBubbles = bubbles(5, svg);
  make("path", { d: "M350 716L354 824A8 8 0 0 0 362 831.7H420A8 8 0 0 0 428 824L432 716", "data-line": "main" }, glass);
  const flow = (path, tone) => make("path", { d: path, pathLength: 1, "data-flow": tone }, svg);
  water.cold = flow("M797.35 1640V1080A16 16 0 0 0 781.35 1064H455", "cold");
  // Die Leitungen bleiben am Ende farbig. In der Armatur wechselt das Wasser, deshalb je ein eigenes Stück
  const inTap = "L796.7 846V375.3A62 62 0 0 0 734.7 313.3H452.9A62 62 0 0 0 390.9 375.3V430";
  water.hot = flow("M425 1048V1028A24 24 0 0 1 449 1004H754.85A24 24 0 0 0 778.85 980V880", "hot");
  water.hotTap = flow("M778.85 880" + inTap, "hot");
  water.cubeIn = flow("M797.35 1084H944A16 16 0 0 1 960 1100V1170", "cold");
  water.cool = flow("M1060 1170V1028A24 24 0 0 0 1036 1004H840.55A24 24 0 0 1 816.55 980V880", "cool");
  water.coolTap = flow("M816.55 880" + inTap, "cool");

  fills.forEach((item) => { item.node = make("path", { d: item.d, "data-fill": item.tone }, svg); });

  // Rändelring: Kreuzmuster hinter einer Maske, das Muster lässt sich verschieben
  const clip = make("clipPath", { id }, defs);
  const window_ = make("rect", { x: 759.8, y: 555.8, width: 73.5, height: 36.2 }, clip);
  const knurl = make("g", { "clip-path": `url(#${id})` }, svg);
  let d = "";
  for (let n = -10; n < 16; n++) {
    const x = r(759.7 + n * 9.76);
    d += `M${x} 555.8l36.2 36.2M${r(x + 7.6)} 555.8l-36.2 36.2`;
  }
  const pattern = make("path", { d, "data-line": "detail" }, knurl);

  const led = make("rect", { x: 767.4, y: 592, width: 58.8, height: 7.3, "data-fill": "led" }, svg);

  // Maße in einer eigenen Gruppe, sie treten später gemeinsam zurück
  const measures = make("g", {}, svg);
  lines.forEach((item) => {
    const isDim = item.type === "dim";
    item.node = make("path", {
      d: item.d, pathLength: 1, "data-line": { "dim-line": "dim", pot: "main" }[item.type] || item.type,
    }, isDim ? measures : item.type === "pot" ? pot : svg);
  });
  const text = (item, parent) => {
    item.node = make("text", {
      transform: `translate(${item.x} ${item.y})` + (item.turn ? " rotate(-90)" : ""),
      "text-anchor": item.anchor || "middle",
    }, parent);
    if (item.small) item.node.setAttribute("data-size", "small");
    if (item.large) item.node.setAttribute("data-size", "large");
    if (item.text) item.node.textContent = item.text;
    else write(item, 1);
  };
  dims.forEach((item) => text(item, measures));
  labels.forEach((item) => text(item, svg));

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

  return { lines, fills, dims, labels, measures, window_, pattern, led, water, pot, glass };
}

// Webflow setzt die Schrift meist auf Überschriften und Texte statt auf den Body.
// Hat das Div keine eigene, die Schrift vom ersten Text der Seite nehmen.
function inheritFont(el) {
  const font = (node) => getComputedStyle(node).fontFamily;
  const text = document.querySelector("p, h1, h2, h3");
  if (text && font(el) === font(document.body)) el.style.fontFamily = font(text);
}

function write({ node, before = "", after = "", value, digits = 0 }, part) {
  const text = before + (value * part).toFixed(digits).replace(".", ",") + after;
  if (node.textContent !== text) node.textContent = text;
}

/* ---------- Wasser ---------- */

// Fläche mit gewellter Oberkante, level 0 bis 1
function wave({ x0, x1, y0, y1 }, level, amp, length, phase) {
  if (level <= 0) return "";
  const top = y1 - (y1 - y0) * level;
  let d = `M${x0} ${y1 + 2}`;
  for (let k = 0; k <= 16; k++) {
    const x = x0 + ((x1 - x0) * k) / 16;
    const a = (x / length) * Math.PI * 2 + phase;
    d += `L${r(x)} ${r(top + amp * (0.7 * Math.sin(a) + 0.3 * Math.sin(a * 2.1 + phase)))}`;
  }
  return d + `L${x1} ${y1 + 2}Z`;
}

function paint(water, state, time) {
  const amp = 3 + 13 * state.energy;
  const pool = ([back, front], box, level, scale) => {
    const lift = level > 0 ? (amp * scale * 0.7) / (box.y1 - box.y0) : 0;
    back.setAttribute("d", wave(box, level + lift, amp * scale, 190, -time * 1.7 + 2));
    front.setAttribute("d", wave(box, level, amp * scale, 150, time * 2.3));
  };
  pool(water.tank, TANK, state.tank, 1);
  pool(water.pot, POT, state.pot, 0.5);
  pool(water.glass, GLASS, state.glass, 0.35);
  pool(water.cube, CUBE, state.cube, 0.6);

  // Strahl: oben offen, solange der Hahn läuft, danach reißt er von oben ab
  const jet = (box, level, head, tail) => {
    const end = box.y1 - (box.y1 - box.y0) * level + 2;
    const y0 = SPOUT.y + (end - SPOUT.y) * tail;
    const y1 = SPOUT.y + (end - SPOUT.y) * head;
    return (x) => (y1 - y0 > 0.5 ? `M${SPOUT.x + x} ${r(y0)}V${r(y1)}` : "");
  };
  const hot = jet(POT, state.pot, state.head, state.tail);
  water.stream.setAttribute("d", hot(0));
  water.ripple.setAttribute("d", [-7, 0, 7].map(hot).join(""));
  water.ripple.style.strokeDashoffset = r(-time * 420);
  const cool = jet(GLASS, state.glass, state.coolHead, state.coolTail);
  water.streamCool.setAttribute("d", cool(0));
  water.fizz.setAttribute("d", [-6, 1, 7].map(cool).join(""));
  water.fizz.style.strokeDashoffset = r(-time * 420);

  // Kohlensäure: steigt im Wasser auf und verschwindet an der Oberfläche
  const rise = (list, box, level, rate) => list.forEach(({ node, at: start, x, speed }) => {
    const p = (start + time * rate * speed) % 1;
    const top = box.y1 - (box.y1 - box.y0) * level + 7;
    const room = box.y1 - 8 - top;
    const on = room > 0 ? state.fizz * Math.min(1, p * 8, (1 - p) * 8) : 0;
    node.setAttribute("cx", r(box.x0 + 8 + (box.x1 - box.x0 - 16) * x + Math.sin(time * 3 + start * 9) * 2.5));
    node.setAttribute("cy", r(box.y1 - 8 - Math.max(0, room) * p));
    node.style.opacity = on.toFixed(2);
  });
  rise(water.cubeBubbles, CUBE, state.cube, 0.42);
  rise(water.glassBubbles, GLASS, state.glass, 0.7);
  // CO₂ auf dem Weg vom Zylinder in den CUBE: erst hoch, dann nach links
  water.hoseBubbles.forEach(({ node, at: start }) => {
    const way = ((start + time * 0.9) % 1) * 109;
    node.setAttribute("cx", r(way < 28 ? 1221 : 1221 - (way - 28)));
    node.setAttribute("cy", r(way < 28 ? 1290 - way : 1262));
    node.style.opacity = state.gas.toFixed(2);
  });
}

/* ---------- Animation ---------- */

const num = (el, name, fallback) => {
  const v = parseFloat(el.getAttribute(name));
  return isNaN(v) ? fallback : v;
};

function animate(el, { lines, fills, dims, labels, measures, window_, pattern, led, water, pot, glass }) {
  const full = {
    tank: 0.9, pot: 0.62, head: 1, tail: 1, energy: 0,
    cube: 0.86, glass: 0.72, coolHead: 1, coolTail: 1, fizz: 1, gas: 0,
  };
  const hot = getComputedStyle(el).getPropertyValue("--drawing-hot").trim() || HOT;
  const cool = getComputedStyle(el).getPropertyValue("--drawing-cool").trim() || COOL;
  const caption = (key) => labels.find((item) => item.key === key).node;
  if (typeof gsap === "undefined" || typeof ScrollTrigger === "undefined") {               // steht einfach fertig da
    paint(water, full, 4);
    led.style.fill = cool;
    measures.style.opacity = 0.35;
    [pot, water.hotTap, caption("hot")].forEach((node) => { node.style.opacity = 0; });
    return;
  }

  const { store, pour, refill, chill, end } = STEPS;
  const state = {};
  Object.keys(full).forEach((key) => { state[key] = 0; });
  const tl = gsap.timeline({ paused: true });
  const hide = ({ node }) => {
    node.style.visibility = "hidden";                      // sonst zeigt Safari am Startpunkt einen Punkt
    node.style.strokeDasharray = "1 1";
    node.style.strokeDashoffset = "1";
  };
  const draw = (item, t, duration, ease) => {
    const { node } = item;
    hide(item);
    tl.to(node, {
      strokeDashoffset: 0,
      duration,
      ease,
      onStart: () => { node.style.visibility = "visible"; },
      onComplete: () => { node.style.strokeDasharray = "none"; },
    }, t);
  };

  // 1 Aufbau
  lines.forEach((item) => draw(item, item.t, item.dur, "power1.inOut"));
  fills.forEach(({ node, t }) => tl.from(node, { opacity: 0, duration: 0.5, ease: "power1.out" }, t));

  // Rändelring dreht sich ein, danach leuchtet der LED-Ring auf
  const ring = at(555.8) + 0.05;
  tl.from(window_, { attr: { width: 0 }, duration: 0.4, ease: "power2.inOut" }, ring);
  tl.from(pattern, { x: -48.8, duration: 1.2, ease: "power3.out", immediateRender: false }, ring);
  tl.from(led, { attr: { x: 796.8, width: 0 }, duration: 0.4, ease: "power3.out" }, ring + 0.3);

  const numbers = dims.concat(labels.filter((item) => item.value));
  numbers.forEach((item) => {
    const count = { p: 0 };
    write(item, 0);
    tl.from(item.node, { opacity: 0, duration: 0.25, ease: "none" }, item.t);
    tl.to(count, { p: 1, duration: item.after ? 1.1 : 0.8, ease: "power3.out", onUpdate: () => write(item, count.p) }, item.t);
  });
  labels.filter((item) => item.text).forEach(({ node, t }) => tl.from(node, { opacity: 0, duration: 0.4, ease: "none" }, t));

  // 2 Speichern
  tl.to(measures, { opacity: 0.35, duration: 0.6, ease: "power1.inOut" }, store);
  tl.to(state, { tank: full.tank, duration: 1.4, ease: "sine.inOut" }, store);
  tl.to(state, { energy: 1, duration: 0.4, ease: "power2.out" }, store);
  tl.to(state, { energy: 0.25, duration: 0.9, ease: "power1.inOut" }, store + 0.7);

  // 3 Zapfen
  const flow = (key) => ({ node: water[key] });
  const flows = ["hot", "hotTap", "cold", "cubeIn", "cool", "coolTap"].map(flow);
  tl.to(pattern, { x: 39.04, duration: 0.6, ease: "power2.inOut" }, pour);
  tl.fromTo(led, { fill: getComputedStyle(led).fill }, { fill: hot, duration: 0.3, ease: "none", immediateRender: false }, pour + 0.35);
  draw(flow("hot"), pour + 0.4, 0.35, "power1.in");
  draw(flow("hotTap"), pour + 0.75, 0.4, "none");
  tl.to(state, { head: 1, duration: 0.22, ease: "power2.in" }, pour + 1.15);
  tl.to(state, { pot: full.pot, duration: chill - pour - 1.65, ease: "none" }, pour + 1.35);
  tl.to(state, { tank: 0.72, duration: refill - pour - 0.4, ease: "sine.in" }, pour + 0.4);
  tl.to(state, { energy: 0.7, duration: 0.5, ease: "power1.out" }, pour + 0.5);

  // 4 Nachfließen
  draw(flow("cold"), refill, 0.6, "power1.in");
  tl.to(state, { tank: full.tank, duration: chill - refill - 0.6, ease: "sine.inOut" }, refill + 0.6);
  tl.to(state, { tail: 1, duration: 0.22, ease: "power2.in" }, chill - 0.3);
  tl.to(state, { energy: 0.1, duration: 0.8, ease: "power1.out" }, chill - 0.8);

  // 5 Sprudeln: Topf weicht dem Glas, CO₂ perlt in den CUBE, dann läuft Sprudelwasser
  tl.to([water.hotTap, caption("hot")], { opacity: 0, duration: 0.4, ease: "none" }, chill);
  tl.to(pot, { x: -50, opacity: 0, duration: 0.5, ease: "power2.in" }, chill + 0.05);
  tl.from(glass, { x: 50, opacity: 0, duration: 0.55, ease: "power2.out" }, chill + 0.5);
  draw(flow("cubeIn"), chill, 0.35, "power1.in");
  tl.to(state, { cube: full.cube, duration: 1, ease: "sine.inOut" }, chill + 0.25);
  tl.to(state, { gas: 1, duration: 0.2, ease: "none" }, chill + 0.35);
  tl.to(state, { fizz: 1, duration: 0.5, ease: "none" }, chill + 0.7);
  tl.to(state, { energy: 0.6, duration: 0.3, ease: "power1.out" }, chill + 0.3);
  tl.to(pattern, { x: -9.76, duration: 0.6, ease: "power2.inOut" }, chill + 1.05);
  tl.to(led, { fill: cool, duration: 0.3, ease: "none" }, chill + 1.3);
  draw(flow("cool"), chill + 1.25, 0.3, "power1.in");
  draw(flow("coolTap"), chill + 1.55, 0.4, "none");
  tl.to(state, { coolHead: 1, duration: 0.22, ease: "power2.in" }, chill + 1.95);
  tl.to(state, { glass: full.glass, duration: 0.85, ease: "none" }, chill + 2.15);
  tl.to(state, { coolTail: 1, duration: 0.2, ease: "power2.in" }, end - 0.25);
  tl.to(state, { gas: 0, duration: 0.4, ease: "none" }, end - 0.5);
  tl.to(state, { energy: 0, duration: 0.6, ease: "power1.out" }, end - 0.6);

  tl.timeScale(end / Math.max(0.1, num(el, "data-duration", DURATION)));

  // Texte in der Section, die zu einem Schritt gehören
  const scope = el.closest("section, [class*='section']") || document;
  const texts = Array.from(scope.querySelectorAll("[data-drawing-step]"));
  let step = null;
  const syncStep = () => {
    if (!texts.length) return;
    const t = tl.time();
    const now = t <= 0 || t >= end ? 0 : t < store ? 1 : t < pour ? 2 : t < refill ? 3 : t < chill ? 4 : 5;
    if (now === step) return;
    step = now;
    texts.forEach((node) => {
      const active = node.getAttribute("data-drawing-step").split(/[\s,]+/).includes(String(now));
      node.toggleAttribute("data-drawing-dim", now > 1 && !active);
    });
  };

  const restart = () => {
    lines.concat(flows).forEach(hide);
    numbers.forEach((item) => write(item, 0));
    tl.restart();
  };
  const refresh = addButton(el, tl, restart);
  let time = 0;
  const update = () => { refresh(); syncStep(); };
  tl.eventCallback("onUpdate", update);
  tl.eventCallback("onComplete", update);

  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const tick = (_, delta) => {
    const done = tl.progress() >= 1;
    if (tl.progress() <= 0 || (tl.paused() && !done) || (done && reduced)) return;
    time += Math.min(delta, 50) / 1000 * (done ? 0.45 : 1);           // am Ende nur noch ganz leicht
    paint(water, state, time);
  };

  // Nur rechnen, solange die Zeichnung zu sehen ist
  let away = false;
  new IntersectionObserver(([entry]) => {
    gsap.ticker.remove(tick);
    if (entry.isIntersecting) {
      gsap.ticker.add(tick);
      if (away) { away = false; tl.play(); }
    } else if (tl.isActive()) {
      away = true;
      tl.pause();
    }
    refresh();
  }).observe(el);

  // Reduzierte Bewegung: steht fertig da, läuft nur auf Klick
  if (reduced) {
    tl.progress(1);
    paint(water, state, 4);
    update();
    return;
  }

  let used = false;                                        // Button war schneller als das Scrollen
  tl.eventCallback("onStart", () => { used = true; });
  const play = () => gsap.delayedCall(num(el, "data-delay", 0), () => { if (!used) tl.play(); });
  ScrollTrigger.create({
    trigger: el,
    // Start, wenn die Hälfte zu sehen ist. Steht die Zeichnung beim Laden schon im Bild, geht es sofort los.
    // Ganz unten auf der Seite greift das Ende des Scrollwegs, sonst würde der Start nie erreicht.
    start: () => Math.min(
      ScrollTrigger.maxScroll(window) - 2,
      el.getBoundingClientRect().top + window.scrollY + el.offsetHeight / 2 - window.innerHeight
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
  if (!slot) return () => {};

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
  button.addEventListener("click", () => {
    if (tl.progress() >= 1) restart();
    else tl.paused(!tl.paused());
    update();
  });
  update();
  return update;
}
