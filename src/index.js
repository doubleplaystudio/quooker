/* =====================================================
   Quooker – Custom Code für die Landingpage (Webflow)
   Lädt nach Baseline (braucht GSAP und den Baseline-Preloader).
   Jedes Modul prüft selbst, ob seine Elemente auf der Seite sind.
   ===================================================== */
import { initPreloaderWater } from "./modules/preloader-water.js";
import { initFullscreenNumber } from "./modules/fullscreen-number.js";

const run = (name, fn) => {
  try { fn(); } catch (err) { console.error("[quooker] " + name, err); }
};

// Nach Baseline starten: dessen Module laufen ebenfalls bei DOM-Ready,
// und Baseline ist vorher eingebunden, also vorher an der Reihe
const boot = () => {
  run("preloader-water", initPreloaderWater);
  run("fullscreen-number", initFullscreenNumber);
};
if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
else boot();

window.Quooker = { version: QUOOKER_VERSION };   // beim Build aus package.json gesetzt
