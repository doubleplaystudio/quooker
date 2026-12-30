/* =====================================================
   Odometer – Zahl rollt hoch wie ein Kilometerzähler

   Attribut (auf das Text-Element, Inhalt z. B. „100°“):
     odometer            → startet bei 000 und rollt beim Scrollen hoch.
                           Die Ziffern wechseln nicht, sie wandern als
                           Reihen nach oben. Mit data-rows sind über und
                           unter der Zahl die Nachbarziffern blass zu sehen.

   Optional (auf dasselbe Element):
     data-rows="2"       → sichtbare Reihen darüber und darunter (0 bis 4)
     data-duration="3"   → Dauer in Sekunden
     data-delay="0.2"    → Verzögerung in Sekunden
     data-accent         → Zeichen hinter der Zahl (°) füllt sich passend
                           zum Zählerstand im Uhrzeigersinn rot

   So funktioniert es:
     - Jede Stelle ist eine Walze mit eigenem Weg. Die letzte Stelle dreht
       am weitesten, die vorderen weniger.
     - Schnelle Stellen drehen höchstens MAX_ROWS weit statt echter 100
       Schritte, sonst flimmern die Ziffern nur noch.
     - Stellen mit nur wenigen Schritten (die 1 in 100) warten und rollen
       erst kurz vor ihrem Wechsel los. Alle Stellen laufen gemeinsam und
       ohne Zwischenstopp auf dem Zielwert aus.
     - Die Ziffern stehen so eng wie im normalen Text (keine Tabellenziffern).
       Jede Walze ist so breit wie ihre Ziffer, eine schmale 1 lässt also
       keine Lücke.
   Schrift, Größe, Farbe und Letter Spacing kommen aus Webflow.
   CSS: css/odometer.css
   ===================================================== */

const DURATION = 3;
const ROWS = 2;
const MAX_ROWS = 30;
const FEW = 3;              // bis so viele Schritte wartet eine Stelle, statt durchgehend zu drehen
const ROLL = 0.14;          // Anteil des Wegs, über den eine wartende Stelle weiterrollt
const START = "top 70%";

export function initOdometer() {
  document.querySelectorAll("[odometer]").forEach((el) => {
    const item = build(el);
    if (item) animate(item);
  });
}

const num = (el, name, fallback) => {
  const v = parseFloat(el.getAttribute(name));
  return isNaN(v) ? fallback : v;
};

const make = (tag, name, text) => {
  const node = document.createElement(tag);
  node.setAttribute("data-odometer-part", name);
  if (text !== undefined) node.textContent = text;
  return node;
};

function build(el) {
  const text = el.textContent.trim();
  const match = text.match(/^(\D*)(\d+)([\s\S]*)$/);
  if (!match) return null;

  const target = parseInt(match[2], 10);
  const rows = Math.max(0, Math.min(4, Math.round(num(el, "data-rows", ROWS))));

  // Screenreader und Suchmaschinen bekommen den fertigen Text
  el.setAttribute("role", "img");
  el.setAttribute("aria-label", text);
  el.style.setProperty("--odometer-rows", rows);
  el.textContent = "";

  if (match[1]) el.append(make("span", "text", match[1]));

  const reels = Array.from(match[2]).map((_, i, all) => {
    const place = Math.pow(10, all.length - 1 - i);
    const steps = Math.floor(target / place);
    // Volle Umdrehungen weglassen, die Endziffer bleibt dieselbe
    const total = steps > MAX_ROWS ? MAX_ROWS - 10 + (steps % 10 || 10) : steps;
    // Zeitpunkte (0 bis 1), zu denen eine wartende Stelle umspringt
    const turns = steps <= FEW ? Array.from({ length: steps }, (_, n) => ((n + 1) * place) / target) : null;

    const reel = make("span", "reel");
    const strip = make("span", "strip");
    const digits = [];
    for (let k = -rows; k <= total + rows; k++) {
      const node = make("span", "digit", String(((k % 10) + 10) % 10));
      digits.push(node);
      strip.append(node);
    }
    reel.append(strip);
    el.append(reel);
    return { reel, strip, digits, total, turns, rows, pos: 0 };
  });

  const suffix = match[3] ? make("span", "suffix", match[3]) : null;
  if (suffix) el.append(suffix);

  el.setAttribute("data-odometer-ready", "");
  const item = { el, reels, suffix, widths: [] };
  measure(item);
  watch(item);
  return item;
}

const REF = 200;
const canvas = document.createElement("canvas").getContext("2d");

// Mitte des ° in em: darum dreht sich die Füllung. Das Zeichen sitzt oben in
// seiner Textbox, die Mitte der Box wäre also falsch.
function measureSuffix(suffix) {
  const cs = getComputedStyle(suffix);
  canvas.font = [cs.fontStyle, cs.fontWeight, REF + "px", cs.fontFamily].join(" ");
  const m = canvas.measureText(suffix.textContent);
  const x = (m.actualBoundingBoxRight - m.actualBoundingBoxLeft) / 2;
  const line = (parseFloat(cs.lineHeight) / parseFloat(cs.fontSize)) * REF;
  const ascent = m.fontBoundingBoxAscent;
  const baseline = (line - ascent - m.fontBoundingBoxDescent) / 2 + ascent;
  const y = baseline - (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2;
  suffix.style.setProperty("--odometer-x", (x / REF).toFixed(4) + "em");
  suffix.style.setProperty("--odometer-y", (y / REF).toFixed(4) + "em");
}

// Breite jeder Ziffer in em, inklusive Letter Spacing aus Webflow
function measure({ el, suffix, widths }) {
  if (suffix) measureSuffix(suffix);
  const probe = make("span", "probe");
  el.append(probe);
  const size = parseFloat(getComputedStyle(el).fontSize) || 1;
  for (let d = 0; d < 10; d++) {
    probe.textContent = String(d);
    widths[d] = probe.getBoundingClientRect().width / size;
  }
  probe.remove();
}

// Neu messen, sobald die Webfonts da sind und wenn der Breakpoint wechselt
function watch(item) {
  const update = () => { measure(item); item.reels.forEach((reel) => place(item, reel, reel.pos)); };
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(update);
  let frame = 0;
  window.addEventListener("resize", () => {
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(update);
  });
}

function place({ widths }, reel, pos) {
  reel.pos = pos;
  reel.strip.style.setProperty("--odometer-pos", pos.toFixed(4));

  // Breite: von der 0 am Start zur Endziffer. Nicht jeder Ziffer folgen,
  // sonst zappelt die ganze Zahl bei schnellen Stellen.
  const part = reel.total ? Math.min(1, pos / reel.total) : 1;
  const width = widths[0] + (widths[reel.total % 10] - widths[0]) * part;
  reel.reel.style.width = width.toFixed(4) + "em";

  // Nachbarreihen blass, die Ziffer in der Mitte voll
  if (!reel.rows) return;
  reel.digits.forEach((node, i) => {
    const near = Math.max(0, Math.min(1, (1 - Math.abs(i - reel.rows - pos)) * 2));
    const value = near.toFixed(3);
    if (node.dataset.near !== value) {
      node.dataset.near = value;
      node.style.setProperty("--odometer-near", value);
    }
  });
}

function animate(item) {
  const { el, reels, suffix } = item;
  const done = () => el.setAttribute("data-odometer-done", "");
  const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (calm || typeof gsap === "undefined" || typeof ScrollTrigger === "undefined") {
    reels.forEach((reel) => place(item, reel, reel.total));
    return done();
  }

  reels.forEach((reel) => place(item, reel, 0));

  const state = { p: 0 };
  gsap.to(state, {
    p: 1,
    duration: num(el, "data-duration", DURATION),
    delay: num(el, "data-delay", 0),
    ease: "power2.inOut",
    onUpdate: () => {
      reels.forEach((reel) => place(item, reel, position(reel, state.p)));
      if (suffix) suffix.style.setProperty("--odometer-turn", (state.p * 360).toFixed(2) + "deg");
    },
    onComplete: done,
    scrollTrigger: { trigger: el, start: START, once: true },
  });
}

// Stellung einer Walze (in Reihen) beim Fortschritt p
function position({ total, turns }, p) {
  if (!turns) return total * p;
  return turns.reduce((sum, at) => sum + Math.max(0, Math.min(1, (p - at + ROLL) / ROLL)), 0);
}
