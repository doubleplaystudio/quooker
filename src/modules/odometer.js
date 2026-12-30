/* =====================================================
   Odometer – Zahl rollt hoch wie ein Kilometerzähler

   Attribut (auf das Text-Element, Inhalt z. B. „100°“):
     odometer            → startet bei 000 und rollt beim Scrollen hoch.
                           Die Ziffern wechseln nicht, sie wandern als
                           Reihen nach oben. Über und unter der Zahl sind
                           die Nachbarziffern blass zu sehen.

   Optional (auf dasselbe Element):
     data-rows="2"       → sichtbare Reihen darüber und darunter (0 bis 4)
     data-duration="3"   → Dauer in Sekunden
     data-delay="0.2"    → Verzögerung in Sekunden
     data-accent         → Zeichen hinter der Zahl (°) wird am Ende rot

   So funktioniert es:
     - Jede Stelle ist eine Walze mit eigenem Weg. Die letzte Stelle dreht
       am weitesten, die vorderen weniger.
     - Schnelle Stellen drehen höchstens MAX_ROWS weit statt echter 100
       Schritte, sonst flimmern die Ziffern nur noch.
     - Stellen mit nur wenigen Schritten (die 1 in 100) warten und rollen
       erst kurz vor ihrem Wechsel los. Alle Stellen laufen gemeinsam und
       ohne Zwischenstopp auf dem Zielwert aus.
   Schrift, Größe und Farbe kommen aus Webflow.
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
    for (let k = -rows; k <= total + rows; k++) {
      strip.append(make("span", "digit", String(((k % 10) + 10) % 10)));
    }
    reel.append(strip);
    el.append(reel);
    return { strip, total, turns };
  });

  if (match[3]) el.append(make("span", "text", match[3]));

  // Für Schriften ohne Tabellenziffern gibt das CSS jeder Walze die Breite der breitesten Ziffer
  el.setAttribute("data-odometer-ready", "");
  return { el, reels };
}

const place = (reel, pos) => reel.strip.style.setProperty("--odometer-pos", pos.toFixed(4));

function animate({ el, reels }) {
  const done = () => el.setAttribute("data-odometer-done", "");
  const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (calm || typeof gsap === "undefined" || typeof ScrollTrigger === "undefined") {
    reels.forEach((reel) => place(reel, reel.total));
    return done();
  }

  reels.forEach((reel) => place(reel, 0));

  const state = { p: 0 };
  gsap.to(state, {
    p: 1,
    duration: num(el, "data-duration", DURATION),
    delay: num(el, "data-delay", 0),
    ease: "power2.inOut",
    onUpdate: () => reels.forEach((reel) => place(reel, position(reel, state.p))),
    onComplete: done,
    scrollTrigger: { trigger: el, start: START, once: true },
  });
}

// Stellung einer Walze (in Reihen) beim Fortschritt p
function position({ total, turns }, p) {
  if (!turns) return total * p;
  return turns.reduce((sum, at) => sum + Math.max(0, Math.min(1, (p - at + ROLL) / ROLL)), 0);
}
