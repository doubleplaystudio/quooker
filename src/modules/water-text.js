/* =====================================================
   Water Text – Text füllt sich beim Scrollen mit Wasser

   Dasselbe Bild wie beim Logo im Preloader: Der Text steht erst blass
   da, dann steigt darin von unten das Wasser, mit Wellen und Schwappen.

   Attribut (auf ein Span im Text oder auf das ganze Text-Element):
     water

   Optional (auf dasselbe Element):
     data-duration="3"      → Dauer in Sekunden
     data-delay="0.2"       → Verzögerung in Sekunden
     data-water-wave="1"    → Wellenhöhe (0.5 = ruhiger, 1.5 = kräftiger)

   Start: beim Scrollen, einmalig. Läuft noch der Preloader, wartet die
   Füllung, bis er rausfährt. Mehrere Spans in einem Text füllen sich
   nacheinander.

   So funktioniert es:
     - Eine CSS-Maske zeigt den Text über dem Wasser blass, darunter voll.
       Es gibt keine Kopien des Texts, Farbe und Schrift kommen aus Webflow.
     - Verträgt sich mit split-letter und split-lines aus Baseline. SplitText
       baut die Spans bei Resize und Font-Load neu auf, deshalb hängt der
       Zustand am Text-Element und die Spans werden bei jedem Bild neu geholt.
     - Ist der Text voll, wird die Maske entfernt.
   CSS: css/water-text.css
   ===================================================== */

const DURATION = 3;
const STAGGER = 0.3;            // Abstand zwischen mehreren Spans im selben Text
const SPLIT_DELAY = 0.35;       // bei Split-Texten kurz warten, bis die Buchstaben da sind
const START = 0.75;             // Oberkante des Texts bei 75 % der Bildschirmhöhe
const PRELOADER_TIMEOUT = 8000; // Sicherheitsnetz, falls der Preloader hängt (wie Baseline)

const SPLIT = "[split-letter], [split-lines]";
const BLOCK = "h1, h2, h3, h4, h5, h6, p, li, blockquote";

export function initWaterText() {
  const all = document.querySelectorAll("[water]");
  if (!all.length || typeof gsap === "undefined" || typeof ScrollTrigger === "undefined") return;
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;     // Text bleibt einfach voll

  const signal = window.Baseline && window.Baseline.preloaderLeaving;
  const ready = signal
    ? Promise.race([signal, new Promise((resolve) => setTimeout(resolve, PRELOADER_TIMEOUT))])
    : Promise.resolve();

  const hosts = new Set();
  all.forEach((el) => hosts.add(el.closest(SPLIT) || el.closest(BLOCK) || el));
  hosts.forEach((host) => {
    host.setAttribute("data-water-text", "");                                    // ab jetzt blass (CSS)
    ScrollTrigger.create({
      trigger: host,
      // Steht der Text beim Laden schon im Bild (Hero), ist der Wert negativ und es geht sofort los.
      // Ganz unten auf der Seite greift das Ende des Scrollwegs, sonst würde er nie erreicht.
      start: () => Math.min(
        ScrollTrigger.maxScroll(window) - 2,
        host.getBoundingClientRect().top + window.scrollY - window.innerHeight * START
      ),
      once: true,
      onEnter: () => ready.then(() => fill(host)),
    });
  });
}

const num = (el, name, fallback) => {
  const v = parseFloat(el.getAttribute(name));
  return isNaN(v) ? fallback : v;
};

const targets = (host) => (host.matches("[water]") ? [host] : Array.from(host.querySelectorAll("[water]")));

function fill(host) {
  const wait = host.matches(SPLIT) ? SPLIT_DELAY : 0;
  const states = [];
  let boxes = new WeakMap();
  const forget = () => { boxes = new WeakMap(); };
  window.addEventListener("resize", forget);

  const tick = (time, delta) => {
    const dt = Math.min(delta, 50) / 1000;
    const els = targets(host);
    if (!dt || !els.length) return;

    els.forEach((el, i) => {
      if (!states[i]) states[i] = create(el, wait + i * STAGGER);
      if (!boxes.has(el)) boxes.set(el, measure(el));
      step(states[i], dt);
      paint(el, states[i], boxes.get(el));
    });

    if (els.every((_, i) => states[i].level >= 1)) {
      gsap.ticker.remove(tick);
      window.removeEventListener("resize", forget);
      host.removeAttribute("data-water-text");
      els.forEach((el) => VARS.forEach((name) => el.style.removeProperty(name)));
    }
  };
  gsap.ticker.add(tick);
}

const create = (el, wait) => ({
  duration: Math.max(0.1, num(el, "data-duration", DURATION)),
  strength: Math.max(0, num(el, "data-water-wave", 1)),
  t: -(num(el, "data-delay", 0) + wait),
  level: 0,       // 0 = leer, 1 = voll
  energy: 0,      // Unruhe der Oberfläche, folgt der Steiggeschwindigkeit
  bob: 0,         // Schwappen: Ausschlag nach oben/unten …
  bobV: 0,        // … und dessen Geschwindigkeit
});

function step(s, dt) {
  s.t += dt;
  // Sanft anlaufen und auslaufen, dazwischen gleichmäßig steigen (wie beim Logo)
  const p = Math.max(0, Math.min(1, s.t / s.duration));
  const next = p * 0.45 + (0.5 - Math.cos(p * Math.PI) / 2) * 0.55;
  const speed = ((next - s.level) / dt) * s.duration;              // unabhängig von der Dauer, im Mittel 1
  s.level = p >= 1 ? 1 : next;

  // Wellen bauen sich schnell auf und laufen langsam aus
  const target = Math.min(1, speed);
  s.energy += (target - s.energy) * (1 - Math.exp(-dt * (target > s.energy ? 9 : 1.4)));

  // Schwappen als gedämpfte Feder, angestoßen vom einlaufenden Wasser
  s.bobV += (-46 * s.bob - 3.2 * s.bobV + speed * 2.6 * s.strength * Math.sin(s.t * 5)) * dt;
  s.bob = Math.max(-0.16, Math.min(0.16, s.bob + s.bobV * dt));
}

const VARS = ["--water-y", "--water-amp", "--water-x", "--water-back-y", "--water-back-x"];

function paint(el, s, { top, height, em }) {
  const unit = Math.min(height, em);                               // Wellen bleiben auch bei mehrzeiligen Blöcken klein
  // Wellenhöhe von Tal bis Kamm. Untergrenze, damit die Kachel (18-fache Tiefe, CSS) bis unten reicht
  const amp = Math.max((height + 1.5 * em) / 18, unit * s.strength * (0.24 + 0.4 * s.energy));
  const lift = unit * s.strength * 0.2;                            // hintere Welle steht etwas höher
  // Platz für die Wellen einrechnen: bei 0 ganz unter, bei 1 ganz über dem Text
  const room = amp / 2 + Math.abs(s.bob) * unit + 1;
  const y = top + height + room + lift - s.level * (height + 2 * room + lift) + s.bob * unit;
  const time = Math.max(0, s.t);
  const px = (v) => v.toFixed(2) + "px";
  el.style.setProperty("--water-amp", px(amp));
  el.style.setProperty("--water-y", px(y - amp / 2));               // Oberkante der Welle
  el.style.setProperty("--water-back-y", px(y - lift - amp / 2));
  el.style.setProperty("--water-x", px(-time * em * 1.9));         // vordere Welle läuft nach links …
  el.style.setProperty("--water-back-x", px(time * em * 1.3));    // … die hintere nach rechts
}

const canvas = document.createElement("canvas").getContext("2d");

// Wo im Element stehen die Buchstaben wirklich? Die Box eines Spans ist höher
// als seine Schrift. Ohne Messung stiege das Wasser erst durch leeren Raum.
function measure(el) {
  const cs = getComputedStyle(el);
  const em = parseFloat(cs.fontSize) || 16;
  if (cs.display !== "inline") return { top: 0, height: el.offsetHeight || em, em };
  const text = cs.textTransform === "uppercase" ? el.textContent.toUpperCase() : el.textContent;
  canvas.font = [cs.fontStyle, cs.fontWeight, cs.fontSize, cs.fontFamily].join(" ");
  const m = canvas.measureText(text);
  const base = (parseFloat(cs.paddingTop) || 0) + m.fontBoundingBoxAscent;
  return {
    top: base - m.actualBoundingBoxAscent,
    height: m.actualBoundingBoxAscent + m.actualBoundingBoxDescent || em,
    em,
  };
}
