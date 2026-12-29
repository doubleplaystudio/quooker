/* =====================================================
   Preloader – Logo füllt sich mit Wasser

   Baseline bleibt Chef: Timing, Texte, Fortschrittsbalken, Ausfahrt und
   „einmal pro Sitzung“ kommen unverändert aus modules/preloader.js.
   Dieses Modul ersetzt nur die Füllung des Logos ([data-load-logo], dort
   von links nach rechts) durch Wasser, das von unten steigt.

   So funktioniert es:
     - Zwei Kopien des Logo-Bilds (hintere Welle, vordere Welle) liegen über
       dem blassen Logo. Ein clip-path in Wellenform zeigt nur, was unter
       der Wasseroberfläche liegt.
     - Der Pegel läuft über die Dauer der Baseline-Animation, aber ruhiger
       als der Balken: dessen Easing ist in der Mitte so steil, dass man
       das Wasser sonst kaum steigen sieht.
     - Je schneller der Pegel steigt, desto höher die Wellen. Zusätzlich
       schwappt die Oberfläche und kommt am Ende zur Ruhe.

   Kein neues Attribut nötig. Lädt die Datei nicht, läuft die
   Baseline-Füllung wie bisher.

   Optional am Wrapper [data-load-wrap]:
     data-water="false"   → aus, normale Baseline-Füllung
     data-water-wave="1"  → Wellenhöhe (0.5 = ruhiger, 1.5 = kräftiger)

   CSS: css/preloader-water.css
   ===================================================== */

const POINTS = 48;          // Stützpunkte der Wasserlinie
const FULL_AT = 0.94;       // Logo ist nach 94 % der Ladezeit voll, danach kurz ruhig
const TAU = Math.PI * 2;

export function initPreloaderWater() {
  const wrap = document.querySelector("[data-load-wrap]");
  if (!wrap || typeof gsap === "undefined") return;
  if (wrap.getAttribute("data-water") === "false") return;
  if (wrap.getAttribute("data-load-mode") === "custom") return;
  if (wrap.style.display === "none") return;                    // in dieser Sitzung schon gesehen

  const logo = wrap.querySelector("[data-load-logo]");
  const bar = wrap.querySelector("[data-load-progress]");
  if (!logo || !bar) return;

  // Baselines Balken-Animation 0 → 1. Ihr progress() ist der reine Zeitverlauf ohne Easing
  const load = gsap.getTweensOf(bar).sort((a, b) => a.startTime() - b.startTime())[0];
  if (!load) return;

  const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const attr = parseFloat(wrap.getAttribute("data-water-wave"));
  const strength = calm ? 0 : (isNaN(attr) ? 1 : attr);

  const layer = (name) => {
    const el = logo.cloneNode(true);
    el.removeAttribute("data-load-logo");
    el.setAttribute("data-water-layer", name);
    el.setAttribute("aria-hidden", "true");
    el.style.clipPath = "inset(100% 0% 0% 0%)";
    el.querySelectorAll("img").forEach((img) => { img.loading = "eager"; img.alt = ""; });
    logo.parentNode.appendChild(el);
    return el;
  };
  const back = layer("back");
  const front = layer("front");
  wrap.setAttribute("data-water-on", "");                       // blendet die Baseline-Füllung aus (CSS)

  let level = 0;      // 0 = leer, 1 = voll
  let energy = 0;     // Unruhe der Oberfläche, folgt der Steiggeschwindigkeit
  let tilt = 0;       // Schwappen: Neigung links/rechts …
  let tiltV = 0;      // … und deren Geschwindigkeit
  let t = 0;

  // Alles in % der Logohöhe, passt sich damit jeder Logogröße an
  const shape = (phase, amp, lift) => {
    // Platz für die Wellen einrechnen: bei 0 ganz unter, bei 1 ganz über dem Logo
    const room = amp + Math.abs(tilt) + lift;
    const y0 = 100 + room - level * (100 + 2 * room) - lift;
    const pts = [];
    for (let i = 0; i <= POINTS; i++) {
      const x = i / POINTS;
      const y = y0
        + amp * 0.62 * Math.sin(x * TAU * 1.6 + t * 4.2 + phase)
        + amp * 0.38 * Math.sin(x * TAU * 2.9 - t * 5.6 + phase * 1.7)
        + tilt * Math.cos(x * Math.PI);
      pts.push((x * 100).toFixed(2) + "% " + y.toFixed(2) + "%");
    }
    return "polygon(" + pts.join(",") + ",100% 130%,0% 130%)";
  };

  const tick = (time, delta) => {
    if (wrap.style.display === "none") return stop();
    const dt = Math.min(delta, 50) / 1000;
    if (!dt) return;
    t += dt;

    // Sanft anlaufen und auslaufen, dazwischen gleichmäßig steigen
    const p = Math.min(1, load.progress() / FULL_AT);
    const next = Math.max(level, p * 0.45 + (0.5 - Math.cos(p * Math.PI) / 2) * 0.55);
    const speed = (next - level) / dt;
    level = next;

    // Wellen bauen sich schnell auf und laufen langsam aus
    const target = Math.min(1, speed * 1.6);
    energy += (target - energy) * (1 - Math.exp(-dt * (target > energy ? 9 : 2.2)));

    // Schwappen als gedämpfte Feder, angestoßen vom einlaufenden Wasser
    tiltV += (-46 * tilt - 3.2 * tiltV + speed * 260 * strength * Math.sin(t * 5)) * dt;
    tilt = Math.max(-16, Math.min(16, tilt + tiltV * dt));

    const amp = strength * (4 + 12 * energy);
    back.style.clipPath = shape(2.4, amp * 1.15, strength * 7);
    front.style.clipPath = level >= 0.9995 ? "none" : shape(0, amp, 0);
  };

  const stop = () => {
    gsap.ticker.remove(tick);
    back.remove();
    front.remove();
    wrap.removeAttribute("data-water-on");
  };

  gsap.ticker.add(tick);
}
