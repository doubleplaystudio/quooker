/* =====================================================
   Quooker – Custom Code für die Landingpage (Webflow)
   Lädt nach Baseline (braucht GSAP und den Baseline-Preloader).
   Jedes Modul prüft selbst, ob seine Elemente auf der Seite sind.
   ===================================================== */
import { initPreloaderWater } from "./modules/preloader-water.js";
import { initOdometer } from "./modules/odometer.js";
import { initWaterText } from "./modules/water-text.js";
import { initTileParallax } from "./modules/tile-parallax.js";
import { initTapDrawing } from "./modules/tap-drawing.js";

const run = (name, fn) => {
  try { fn(); } catch (err) { console.error("[quooker] " + name, err); }
};

// Nach Baseline starten: dessen Module laufen ebenfalls bei DOM-Ready,
// und Baseline ist vorher eingebunden, also vorher an der Reihe
const boot = () => {
  run("preloader-water", initPreloaderWater);
  run("odometer", initOdometer);
  run("water-text", initWaterText);
  run("tile-parallax", initTileParallax);
  run("tap-drawing", initTapDrawing);
};
if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
else boot();

window.Quooker = { version: QUOOKER_VERSION };   // beim Build aus package.json gesetzt
