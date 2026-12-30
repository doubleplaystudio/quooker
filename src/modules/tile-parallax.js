/* =====================================================
   Tile Parallax – Bilder in den Kacheln mit Tiefe

   Die Kachel ist der Rahmen, das Bild darin bewegt sich etwas langsamer:
   beim Scrollen vertikal, beim Laufen und Ziehen des Marquees horizontal.

   Attribut (auf den Marquee-Wrapper [data-draggable-marquee-init]):
     data-tile-parallax       → an, Stärke 8
     data-tile-parallax="5"   → Stärke in % der Kachelgröße (0 bis 20)

   Das Bild wird dafür etwas größer skaliert (bei Stärke 8 auf 116 %),
   damit beim Verschieben kein Rand sichtbar wird.
   Der Zoom on hover (data-tile-hover) kommt obendrauf.
   CSS: css/tile-hover.css
   ===================================================== */

const STRENGTH = 8;

export function initTileParallax() {
  const wrappers = document.querySelectorAll("[data-tile-parallax]");
  if (!wrappers.length || typeof gsap === "undefined") return;
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  wrappers.forEach(setup);
}

const clamp = (v) => Math.max(-1, Math.min(1, v));

function setup(wrapper) {
  const collection = wrapper.querySelector("[data-draggable-marquee-collection]");
  if (!collection) return;

  const attr = parseFloat(wrapper.getAttribute("data-tile-parallax"));
  const amount = Math.max(0, Math.min(20, isNaN(attr) ? STRENGTH : attr)) / 100;
  if (!amount) return;
  wrapper.style.setProperty("--tile-base", (1 + 2 * amount).toFixed(3));
  wrapper.setAttribute("data-tile-parallax-on", "");

  // Positionen einmal messen, pro Bild reicht dann der Versatz des Marquees
  let tiles = [];
  const offset = () => parseFloat(gsap.getProperty(collection, "x")) || 0;
  const measure = () => {
    const base = offset();
    tiles = Array.from(wrapper.querySelectorAll("[data-draggable-marquee-list] > *")).map((tile) => {
      const media = tile.querySelector(":scope > :first-child :is(img, video)");
      const r = tile.getBoundingClientRect();
      return { media, left: r.left - base, width: r.width, height: r.height };
    }).filter((tile) => tile.media);
  };

  const tick = () => {
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const x = offset();
    const top = wrapper.getBoundingClientRect().top;
    tiles.forEach(({ media, left, width, height }) => {
      const l = left + x;
      if (l > vw || l + width < 0) return;                       // nicht zu sehen
      // −1 bis 1: Mitte der Kachel im Verhältnis zur Mitte des Bildschirms
      const px = clamp((l + width / 2 - vw / 2) / ((vw + width) / 2));
      const py = clamp((top + height / 2 - vh / 2) / ((vh + height) / 2));
      media.style.translate = (-px * amount * width).toFixed(2) + "px " + (-py * amount * height).toFixed(2) + "px";
    });
  };

  measure();
  window.addEventListener("load", measure);
  let frame = 0;
  window.addEventListener("resize", () => {
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(measure);
  });

  // Nur rechnen, solange der Slider im Bild ist
  new IntersectionObserver(([entry]) => {
    gsap.ticker.remove(tick);
    if (entry.isIntersecting) { measure(); gsap.ticker.add(tick); }
  }, { rootMargin: "10% 0px" }).observe(wrapper);
}
