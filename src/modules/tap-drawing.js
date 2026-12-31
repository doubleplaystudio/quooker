/* =====================================================
   Tap Drawing – technische Zeichnung baut sich beim Scrollen auf

   Attribut (auf ein leeres Div):
     data-tap-drawing        → zeichnet die Armatur als SVG in das Div.
                               Sobald sie ins Bild scrollt, ziehen sich die
                               Linien einmalig auf und die Maße zählen hoch.

   Optional (auf dasselbe Element):
     data-duration="4.5"     → Dauer in Sekunden
     data-delay="0.2"        → Verzögerung in Sekunden

   So funktioniert es:
     - Linien, Flächen und Maße stehen unten als Koordinaten (Einheiten der
       Vorlage GSE0079) mit ihrem Startzeitpunkt. Daraus entsteht das SVG.
     - Linienfarbe ist currentColor, die Schrift wird geerbt. Beides also
       in Webflow auf dem Div einstellen.
     - Die Strichstärke bleibt auf jedem Breakpoint gleich, weil sie über
       --drawing-unit gegen die Skalierung gerechnet wird.
   CSS: css/tap-drawing.css
   ===================================================== */

const DURATION = 4.5;
const START = 0.7;                       // Oberkante bei 70 % der Bildschirmhöhe
const VIEW = [200, 220, 806, 1530];      // muss zum aspect-ratio in der CSS passen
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

/* ---------- Zeichnung ---------- */

// t = Startzeit, d = Dauer, jeweils in Sekunden bei DURATION
function drawing() {
  const lines = [];
  const fills = [];
  const dims = [];

  const line = (d, t, dur, type = "main") => lines.push({ d, t, dur, type });
  const fill = (d, t, tone) => fills.push({ d, t, tone });
  // Rechteck: zwei Hälften laufen gleichzeitig von oben Mitte nach unten Mitte
  const rect = (x0, y0, x1, y1, t, dur, tone) => {
    const m = (x0 + x1) / 2;
    line(`M${m} ${y0}H${x0}V${y1}H${m}`, t, dur);
    line(`M${m} ${y0}H${x1}V${y1}H${m}`, t, dur);
    if (tone) fill(`M${x0} ${y0}H${x1}V${y1}H${x0}Z`, t + dur * 0.7, tone);
  };
  const verticals = (xs, y0, y1, t, dur, type = "detail") =>
    xs.forEach((x, i) => line(`M${x} ${y0}V${y1}`, t + i * 0.03, dur, type));

  // Korpus und Hebel
  line("M797 831.7H704.5", 0, 0.7);
  line("M797 831.7H914", 0, 0.7);
  line("M759.8 831.7V599.3H796.5", 0.2, 0.75);
  line("M833.3 831.7V599.3H796.5", 0.2, 0.75);
  fill("M759.8 831.7V599.3H833.3V831.7Z", 0.8, "steel");
  line("M759.8 683.5H833.3", 0.7, 0.35);
  line("M833.3 642H944V657.3H833.3", 0.75, 0.6);
  fill("M833.3 642H944V657.3H833.3Z", 1.2, "steel");
  line("M767.4 599.3V592", 0.8, 0.2);
  line("M826.2 599.3V592", 0.8, 0.2);
  rect(759.8, 555.8, 833.3, 592, 0.85, 0.45);

  // Auslauf
  line("M817.7 555.8V375.3A83 83 0 0 0 734.7 292.3H452.5A83 83 0 0 0 369.5 375.3V430", 1.15, 1.2);
  line("M775.7 555.8V375.7A41 41 0 0 0 734.7 334.7H453.6A41 41 0 0 0 412.6 375.7V430", 1.15, 1.2);
  line("M369.5 430H412.6", 2.25, 0.2);
  line("M369.5 374.5H412.6", 2.3, 0.25);
  fill("M817.7 555.8V375.3A83 83 0 0 0 734.7 292.3H452.5A83 83 0 0 0 369.5 375.3V430H412.6V375.7"
    + "A41 41 0 0 1 453.6 334.7H734.7A41 41 0 0 1 775.7 375.7V555.8Z", 2.2, "steel");

  // Arbeitsplatte im Schnitt, links mit Aussparung für die Leitung
  line("M704.5 839.4H680.4V890H763.9V831.7", 0.6, 0.6);
  line("M829 831.7V890H914V831.7", 0.6, 0.6);
  const hatch = (x0, x1, first, n, t) => {
    for (let k = 0; k < n; k++) {
      const c = first + 17.6 * k;                       // x − y ist auf jeder Linie konstant
      let a = Math.max(x0, 831.7 + c);
      const b = Math.min(x1, 890 + c);
      if (a < 704.5) a = Math.max(a, Math.min(704.5, 839.4 + c));
      if (b - a > 1) line(`M${r(a)} ${r(a - c)}L${r(b)} ${r(b - c)}`, t + 0.035 * k, 0.35, "detail");
    }
  };
  hatch(680.4, 763.9, -221.6, 11, 0.8);
  hatch(829, 914, -45.9, 8, 0.8);

  // Leitung nach links
  line("M704.5 831.7V839.4", 0.7, 0.15);
  line("M704.5 831.7H680A19.5 19.5 0 0 0 660.5 851.2V1157A74.5 74.5 0 0 1 586 1231.5H205", 0.8, 2);
  line("M704.5 839.4H680A11.6 11.6 0 0 0 668.4 851V1157A82.4 82.4 0 0 1 586 1239.4H205", 0.8, 2);
  fill("M704.5 831.7H680A19.5 19.5 0 0 0 660.5 851.2V1157A74.5 74.5 0 0 1 586 1231.5H205V1239.4H586"
    + "A82.4 82.4 0 0 0 668.4 1157V851A11.6 11.6 0 0 1 680 839.4H704.5Z", 2.4, "steel");

  // Befestigung unter der Platte
  fill("M763.9 831.7H829V846.7H763.9Z", 0.95, "solid");
  verticals([770.4, 787.4, 808, 824.6], 846.7, 890, 1, 0.3);
  verticals([791.1, 804], 846.7, 890, 1, 0.3, "main");
  for (let k = 0; k < 11; k++) line(`M791.1 ${r(849 + k * 3.75)}L804 ${r(850.6 + k * 3.75)}`, 1.1 + k * 0.02, 0.15, "detail");
  rect(748.4, 890, 846.7, 905, 1.05, 0.4, "brass");
  line("M765.3 905V912H785V905", 1.2, 0.25);
  line("M809.3 905V912H829.3V905", 1.2, 0.25);
  verticals([772, 822.9], 905, 912, 1.3, 0.15);
  rect(787.6, 905, 807.6, 920, 1.25, 0.3, "brass");
  verticals([792.6, 802.6], 905, 920, 1.35, 0.2);
  line("M795.7 905V908.7H799.4V905", 1.4, 0.2, "detail");
  verticals([789, 806.1], 920, 962.5, 1.35, 0.3, "main");
  fill("M789 920H806.1V962.5H789Z", 1.55, "brass");
  rect(787.6, 962.5, 807.6, 978, 1.5, 0.3, "brass");
  verticals([792.6, 802.6], 962.5, 978, 1.6, 0.2);
  line("M795.7 978V974.3H799.4V978", 1.65, 0.2, "detail");
  line("M768.5 912V952.5H787.6", 1.35, 0.3);
  line("M826.7 912V952.5H807.6", 1.35, 0.3);
  line("M768.5 922H787.6", 1.4, 0.25);
  line("M826.7 922H807.6", 1.4, 0.25);
  verticals([771.1, 778.6, 816, 823.6], 922, 952.5, 1.45, 0.25);
  fill("M768.5 912H787.6V952.5H768.5Z", 1.7, "steel");
  fill("M807.6 912H826.7V952.5H807.6Z", 1.7, "steel");

  // Schläuche und Signalkabel
  line("M767.3 846.7V890", 1, 0.2, "cable");
  line("M767.3 905V1659", 1.4, 1.35, "cable");
  verticals([771, 786.7, 808.5, 824.6], 952.5, 1563.4, 1.5, 1.05, "main");
  verticals([789.7, 805], 978, 1603.2, 1.55, 1.05, "main");
  verticals([789.7, 805], 1628.5, 1649.5, 2.65, 0.15, "main");
  [[771, 786.7, 952.5, 1563.4], [808.5, 824.6, 952.5, 1563.4], [789.7, 805, 978, 1603.2], [789.7, 805, 1628.5, 1649.5]]
    .forEach(([x0, x1, y0, y1]) => fill(`M${x0} ${y0}H${x1}V${y1}H${x0}Z`, 2.4, "hose"));

  // Anschlüsse
  rect(768.3, 1563.4, 788.6, 1593.3, 2.45, 0.35, "steel");
  rect(806.4, 1563.4, 827.1, 1593.3, 2.45, 0.35, "steel");
  verticals([771.3, 779, 786.4, 809, 816.4, 823.6], 1563.4, 1593.3, 2.5, 0.25);
  verticals([768.3, 788.6, 806.4, 827.1], 1593.3, 1603.2, 2.6, 0.12, "main");
  rect(756.1, 1603.2, 839.3, 1628.5, 2.6, 0.4, "steel");
  verticals([790.6, 793.6, 805, 828], 1603.2, 1628.5, 2.75, 0.2);
  rect(787, 1649.5, 808, 1680.3, 2.75, 0.3, "steel");
  verticals([790, 797.4, 805], 1649.5, 1680.3, 2.8, 0.25);
  verticals([787, 808], 1680.3, 1690.4, 2.95, 0.12, "main");
  rect(783.3, 1690.4, 811.4, 1704.4, 3, 0.3, "steel");
  verticals([790, 805], 1690.4, 1704.4, 3.1, 0.15);
  for (let k = 0; k < 7; k++) {
    const w = 2.9 + k * 0.33;
    const y = 1660 + k * 4.45;
    fill(`M${r(767.1 - w)} ${r(y)}H${r(767.1 + w)}V${r(y + 3)}H${r(767.1 - w)}Z`, 2.7 + k * 0.03, "solid");
  }
  fill("M762.3 1691.2H771.7V1721H762.3Z", 2.95, "solid");
  rect(764.5, 1721, 769.6, 1744.5, 3, 0.25);
  [1726, 1730.4, 1735.5].forEach((y, i) => line(`M764.5 ${y}H769.6`, 3.1 + i * 0.03, 0.12, "detail"));

  // Maße. Bemaßungslinien laufen von außen zur Zahl.
  const dim = (d, t, dur = 0.45) => line(d, t, dur, "dim");
  const tick = (x0, y0, x1, y1, t) => {                  // Endstrich wächst aus der Mitte
    const mx = r((x0 + x1) / 2), my = r((y0 + y1) / 2);
    dim(`M${mx} ${my}L${x0} ${y0}`, t, 0.3);
    dim(`M${mx} ${my}L${x1} ${y1}`, t, 0.3);
  };
  const horizontal = (x0, x1, y, gap0, gap1, tops, bottom, t, label) => {
    tick(x0, tops[0], x0, bottom, t);
    tick(x1, tops[1], x1, bottom, t);
    dim(`M${x0} ${y}H${gap0}`, t + 0.12);
    dim(`M${x1} ${y}H${gap1}`, t + 0.12);
    dims.push({ x: (gap0 + gap1) / 2, y: y + 0.8, t: t + 0.15, ...label });
  };
  const vertical = (y0, y1, x, gap0, gap1, t, label, first = true) => {
    if (first) tick(x - 20.5, y0, x + 26.5, y0, t);
    tick(x - 20.5, y1, x + 26.5, y1, t);
    dim(`M${x} ${y0}V${gap0}`, t + 0.12);
    dim(`M${x} ${y1}V${gap1}`, t + 0.12);
    dims.push({ x: x + 0.8, y: (gap0 + gap1) / 2, t: t + 0.15, turn: true, ...label });
  };
  horizontal(369.5, 817.3, 246, 551, 627, [226, 226], 273, 2.3, { value: 251.5, digits: 1 });
  vertical(291.5, 429.5, 311, 331, 383, 2.42, { value: 77 });
  vertical(429.5, 830.5, 311, 589, 659, 2.52, { value: 214 }, false);
  vertical(291.5, 830.5, 227.5, 521, 591, 2.62, { value: 291 });
  horizontal(391, 797, 476.5, 561, 627, [400, 456], 503, 2.72, { value: 220 });
  dim("M795 430H844", 2.82, 0.3);
  dims.push({ x: 851, y: 432, t: 2.9, anchor: "start", before: "Ø", value: 23 });
  horizontal(660.5, 797.5, 757, 698, 759, [738, 738], 785, 2.92, { before: "±", value: 70 });
  dim("M804 799H854", 3, 0.3);
  dims.push({ x: 861, y: 801, t: 3.05, anchor: "start", before: "Ø", value: 40 });
  dim("M763.9 861H596", 3.08, 0.4);
  dims.push({ x: 588, y: 863, t: 3.2, anchor: "end", before: "Loch Ø", value: 35 });
  dim("M751 897L626 951", 3.18, 0.4);
  dims.push({ x: 618, y: 953, t: 3.3, anchor: "end", before: "Ø", value: 50 });
  dim("M877 848L976 795V624", 3.26, 0.5);
  dims.push({ x: 977, y: 608, t: 3.45, turn: true, anchor: "start", before: "max. Stärke ", value: 50 });
  vertical(831, 1627, 974.5, 1193, 1268, 3.3, { value: 500 });

  return { lines, fills, dims };
}

const r = (v) => Math.round(v * 100) / 100;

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
  new ResizeObserver(measure).observe(el);

  return { lines, fills, dims, window_, pattern, led };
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
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  const tl = gsap.timeline({ paused: true });

  lines.forEach(({ node, t, dur }) => {
    node.style.visibility = "hidden";                      // sonst zeigt Safari am Startpunkt einen Punkt
    node.style.strokeDasharray = "1 1";
    node.style.strokeDashoffset = "1";
    tl.set(node, { visibility: "visible" }, t);
    tl.to(node, {
      strokeDashoffset: 0,
      duration: dur,
      ease: "power2.inOut",
      onComplete: () => { node.style.strokeDasharray = "none"; },
    }, t);
  });
  fills.forEach(({ node, t }) => tl.from(node, { opacity: 0, duration: 0.5, ease: "power1.out" }, t));

  // Rändelring dreht sich ein, danach leuchtet der LED-Ring auf
  tl.from(window_, { attr: { width: 0 }, duration: 0.5, ease: "power2.inOut" }, 1);
  tl.from(pattern, { x: -48.8, duration: 1.5, ease: "power3.out" }, 1);
  tl.from(led, { attr: { x: 796.8, width: 0 }, duration: 0.45, ease: "power3.out" }, 1.6);

  dims.forEach((item) => {
    const state = { p: 0 };
    write(item, 0);
    tl.from(item.node, { opacity: 0, duration: 0.25, ease: "none" }, item.t);
    tl.to(state, { p: 1, duration: 0.9, ease: "power3.out", onUpdate: () => write(item, state.p) }, item.t);
  });

  tl.timeScale(tl.duration() / Math.max(0.1, num(el, "data-duration", DURATION)));

  const play = () => gsap.delayedCall(num(el, "data-delay", 0), () => tl.play());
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
