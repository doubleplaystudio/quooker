/* =====================================================
   Fullscreen Number – Zahl füllt die Breite und zählt hoch

   Attribut (auf das Text-Element, Inhalt z. B. „100°“):
     fullscreen          → Text läuft über 100 % der Inhaltsbreite des
                           Elternelements und zählt beim Scrollen von 0
                           bis zur Zahl im Text hoch

   Optional (auf dasselbe Element):
     data-duration="2.4" → Dauer in Sekunden
     data-delay="0.2"    → Verzögerung in Sekunden
     data-accent         → Zeichen hinter der Zahl (°) wird beim Erreichen
                           des Zielwerts rot (--fullscreen-accent)

   So funktioniert es:
     - Die Schriftgröße richtet sich immer nach dem Zielwert („100°“),
       nicht nach dem Zwischenstand. Sonst wäre „7°“ riesig und das
       Layout würde bei 10 und 100 springen.
     - Das Zeichen hinter der Zahl bleibt am rechten Rand stehen, die
       Ziffern wachsen nach links. Beim Zielwert ist die Breite voll.
     - Gemessen wird bis zur sichtbaren Kante der Buchstaben, der Leerraum
       der Schrift links und rechts zählt nicht mit.
     - Text ohne Zahl wird nur skaliert.

   Warum nicht data-fit-text + counter aus Baseline: Fit Text misst den
   aktuellen Text, der Counter ersetzt ihn beim Start durch „0“.
   CSS: css/fullscreen-number.css
   ===================================================== */

const DURATION = 2.4;
const START = "top 75%";

export function initFullscreenNumber() {
  const elements = Array.from(document.querySelectorAll("[fullscreen]"));
  if (!elements.length) return;

  const items = elements.map(prepare).filter(Boolean);
  const fitAll = () => items.reduce((changed, item) => fit(item) || changed, false);
  fitAll();

  // Nach dem Laden der Webfonts neu messen, danach stimmen die Scroll-Startpunkte nicht mehr
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(() => {
      if (fitAll() && typeof ScrollTrigger !== "undefined") ScrollTrigger.refresh();
    });
  }

  // Bei neuer Breite des Elternelements neu messen
  let frame = 0;
  const observer = new ResizeObserver(() => {
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(fitAll);
  });
  items.forEach((item) => observer.observe(item.el.parentElement));

  items.forEach(count);
}

// Text in Zahl und Rest zerlegen, damit nur die Zahl wechselt
function prepare(el) {
  if (!el.parentElement) return null;
  const text = el.textContent.trim();
  if (!text) return null;
  const match = text.match(/^(\D*)(\d+)([\s\S]*)$/);

  const span = (content, name) => {
    const s = document.createElement("span");
    s.textContent = content;
    s.setAttribute("data-fullscreen-part", name);
    s.setAttribute("aria-hidden", "true");
    return s;
  };

  // Screenreader und Suchmaschinen bekommen den fertigen Text statt der Zwischenstände
  el.setAttribute("role", "img");
  el.setAttribute("aria-label", text);
  el.textContent = "";

  const before = span(match ? match[1] : text, "before");
  const number = span(match ? match[2] : "", "number");
  const after = span(match ? match[3] : "", "after");
  const measure = span(text, "measure");           // unsichtbar, enthält immer den Zielwert
  el.append(before, number, after, measure);

  return { el, text, before, number, after, measure, target: match ? parseInt(match[2], 10) : null, width: 0 };
}

const canvas = document.createElement("canvas").getContext("2d");

// Leerraum der Schrift vor dem ersten und nach dem letzten Zeichen.
// Bei fester Größe gemessen und hochgerechnet: über ca. 250 px werden
// die Zeichenkanten im Canvas ungenau
const REF = 200;
function bearings(el, text) {
  const cs = getComputedStyle(el);
  canvas.font = [cs.fontStyle, cs.fontWeight, REF + "px", cs.fontFamily].join(" ");
  const scale = parseFloat(cs.fontSize) / REF;
  const chars = Array.from(text);
  const first = canvas.measureText(chars[0]);
  const last = canvas.measureText(chars[chars.length - 1]);
  return {
    left: -first.actualBoundingBoxLeft * scale,
    right: (last.width - last.actualBoundingBoxRight) * scale + (parseFloat(cs.letterSpacing) || 0),
  };
}

function fit(item) {
  const { el, text, measure } = item;
  const parent = el.parentElement;
  const cs = getComputedStyle(parent);
  const target = parent.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
  if (target <= 0) return false;

  const before = el.style.fontSize;
  let size = 100;
  el.style.fontSize = size + "px";
  // Zwei Durchgänge: Buchstabenabstand in px skaliert nicht mit
  for (let i = 0; i < 2; i++) {
    const b = bearings(el, text);
    const ink = measure.getBoundingClientRect().width - b.left - b.right;
    if (ink <= 0) { el.style.fontSize = before; return false; }
    size *= target / ink;
    el.style.fontSize = size.toFixed(2) + "px";
  }
  size *= 0.9995; // Rundung: kein Überstand, der die Zeile verschiebt
  el.style.fontSize = size.toFixed(2) + "px";
  // Leerraum der Schrift an beiden Rändern ausgleichen
  const b = bearings(el, text);
  el.style.setProperty("--fullscreen-shift-left", b.left.toFixed(2) + "px");
  el.style.setProperty("--fullscreen-shift", b.right.toFixed(2) + "px");
  return el.style.fontSize !== before;
}

function count(item) {
  const { el, number, target } = item;
  const done = () => el.setAttribute("data-fullscreen-done", "");
  if (target === null || typeof gsap === "undefined" || typeof ScrollTrigger === "undefined") return done();
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return done();

  const attr = (name, fallback) => {
    const v = parseFloat(el.getAttribute(name));
    return isNaN(v) ? fallback : v;
  };
  const state = { value: 0 };
  number.textContent = "0";

  gsap.to(state, {
    value: target,
    duration: attr("data-duration", DURATION),
    delay: attr("data-delay", 0),
    ease: "power2.inOut",
    onUpdate: () => {
      const v = String(Math.round(state.value));
      if (number.textContent !== v) number.textContent = v;
    },
    onComplete: done,
    scrollTrigger: { trigger: el, start: START, once: true },
  });
}
