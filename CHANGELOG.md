# Changelog

Release-Tags heißen genau wie die Version, ohne `v`. Neueste zuerst.

## 1.1.0 – 2026-12-30
- Fullscreen-Zahl: Ein Text mit dem Attribut `fullscreen` (z. B. „100°“) läuft über die volle Inhaltsbreite seines
  Elternelements und zählt beim Scrollen von 0 hoch. Die Größe richtet sich nach dem Zielwert, das Zeichen hinter
  der Zahl bleibt rechts stehen, das Layout springt dabei nicht.
- Optional: `data-duration`, `data-delay` und `data-accent` (° wird beim Erreichen des Zielwerts rot).

## 1.0.1 – 2026-12-29
- Nav: Der Button ist weiß mit dunkler Schrift, solange die Navigation transparent ist (`data-nav-theme="transparent"` aus Baseline).
  Danach und bei offenem Mobile-Menü gilt wieder die Farbe aus Webflow. Anpassbar über `--nav-button-bg` und `--nav-button-fg`.

## 1.0.0 – 2026-12-29
- Repo angelegt: Build, GitHub Action und Webflow-Snippets nach dem Muster der anderen Projekte.
- Preloader: Das Logo füllt sich von unten mit Wasser (zwei Wellen, Schwappen, läuft am Ende ruhig aus).
  Setzt auf den Preloader aus Baseline 1.24.0 auf, Markup und Attribute in Webflow bleiben gleich.
- Optional: `data-water="false"` (aus) und `data-water-wave` (Wellenhöhe).
