# Changelog

Release-Tags heißen genau wie die Version, ohne `v`. Neueste zuerst.

## 1.13.0 – 2027-01-02
- Technische Zeichnung: Neuer letzter Schritt „Sprudeln“. Der CUBE füllt sich, CO₂ perlt aus dem Zylinder hinein, der
  LED-Ring wird blau, und Sprudelwasser läuft in ein Glas. Ansteuerbar in der Copy mit `data-drawing-step="5"`.
- Die Animation dauert jetzt 10 statt 7 Sekunden.
- Neu: `--drawing-cool` (Leitung und LED) und `--drawing-cool-water` (Wasser in CUBE und Glas).

## 1.12.0 – 2026-12-31
- Technische Zeichnung erklärt jetzt das System: Unter der Arbeitsplatte stehen Reservoir, CUBE und CO₂-Zylinder. Nach dem
  Aufbau füllt sich das Reservoir, der LED-Ring wird rot, kochendes Wasser läuft bis in den Topf und Kaltwasser fließt nach.
- **Neues Seitenverhältnis** (1150 × 1450): Breite des Divs in Webflow anpassen, z. B. `min(100%, 66svh)`.
- Neu: `data-drawing-step` auf Textelementen lässt die Copy passend zum Schritt aufleuchten.
- Neu: `--drawing-hot` für die Farbe des kochenden Wassers.
- Start erst, wenn die halbe Zeichnung zu sehen ist. Außerhalb des Bildschirms pausiert die Animation.
- Beschriftungen werden auf kleinen Bildschirmen nicht kleiner als 12 px (Nebenangaben 10,5 px).

## 1.11.1 – 2026-12-31
- Technische Zeichnung: Angabe zur maximalen Plattenstärke entfernt.
- Fix: Feine Nahtstelle oben in der Mitte des Auslaufs geschlossen.

## 1.11.0 – 2026-12-31
- Technische Zeichnung: Der Aufbau läuft jetzt von oben nach unten.
- Neu: `data-tap-drawing-button` auf einem leeren Div in derselben Section wird zum runden Play/Pause-Button mit
  Fortschrittsring. Ist die Zeichnung fertig, startet er sie neu.
- Fix: Die Maße stehen in der Schrift der Seite, auch wenn das Div in Webflow keine eigene Schrift hat.

## 1.10.0 – 2026-12-31
- Technische Zeichnung: Mit `data-tap-drawing` auf einem leeren Div baut sich die Armatur beim Scrollen als Linienzeichnung
  auf, die Maße zählen hoch. Reines SVG, Linienfarbe und Schrift kommen aus Webflow.
- Optional: `data-duration`, `data-delay` sowie `--drawing-stroke`, `--drawing-fill` und `--drawing-led`.

## 1.9.0 – 2026-12-30
- Water Text: Wasser deutlich kräftiger. Wellen gut doppelt so hoch, stärkeres Schwappen, mehr Kontrast zum leeren Text,
  Dauer 3 statt 2,2 Sekunden. Ruhiger wie vorher: `data-water-wave="0.5"`.
- Fix: Steht der Text beim Laden schon im Bild (z. B. Hero), startet die Füllung sofort und nicht erst nach dem ersten Scrollen.

## 1.8.0 – 2026-12-30
- Kacheln: Mit `data-tile-parallax` auf dem Marquee bewegt sich das Bild in der Kachel etwas langsamer als der Rahmen,
  beim Scrollen vertikal, beim Laufen und Ziehen horizontal. Stärke per Wert, z. B. `data-tile-parallax="5"` (Default 8).

## 1.7.0 – 2026-12-30
- Kacheln: Das Bild zoomt beim Hover langsam auf 104 %. Anpassbar per `--tile-hover-zoom` (`1` = aus) und
  `--tile-hover-zoom-duration`.

## 1.6.0 – 2026-12-30
- Water Text: Mit dem Attribut `water` auf einem Span füllt sich der Text beim Scrollen mit Wasser, wie das Logo im
  Preloader. Mehrere Spans in einem Text füllen sich nacheinander. Verträgt sich mit `split-letter` und `split-lines`.
- Optional: `data-duration`, `data-delay` und `data-water-wave`.

## 1.5.0 – 2026-12-30
- Kacheln: Unter der Headline kann ein Hinweis stehen (z. B. „Mehr erfahren →“). Beim Hover rollt er nach oben weg und
  der Info-Text kommt von unten nach. Auf Touch-Geräten ist der Hinweis ausgeblendet, dort steht der Text immer da.

## 1.4.1 – 2026-12-30
- Kacheln: Der Hover-Effekt greift auch, wenn die Headline in einem eigenen Div steckt (z. B. seit den Icons).
- Kacheln: Der Text blendet beim Öffnen deutlich sichtbar ein. Deckkraft im offenen Zustand per `--tile-hover-opacity`.

## 1.4.0 – 2026-12-30
- Kacheln: Mit `data-tile-hover` auf dem Marquee ist nur die Headline zu sehen. Beim Hover fährt sie hoch und der Text
  öffnet sich darunter. Auf Touch-Geräten bleibt der Text sichtbar. Nur CSS.

## 1.3.0 – 2026-12-30
- Zählwerk: Mit `data-accent` füllt sich das ° im Uhrzeigersinn rot, gekoppelt an den Zählerstand (bei 000 leer, bei
  100 voll). Vorher wechselte es erst am Ende die Farbe.

## 1.2.1 – 2026-12-30
- Zählwerk: Ziffern stehen jetzt so eng wie im normalen Text. Vorher waren Tabellenziffern aktiv, die in Neue Montreal
  sehr breit sind und eine andere „1“ haben. Das Letter Spacing aus Webflow wird übernommen.
- Zählwerk: Verlauf oben und unten entfernt. Die Ziffern sind klar abgeschnitten, Nachbarreihen gleichmäßig blass.

## 1.2.0 – 2026-12-30
- Zählwerk: Ein Text mit dem Attribut `odometer` (z. B. „100°“) startet bei 000 und rollt beim Scrollen hoch wie ein
  Kilometerzähler, mit blassen Reihen darüber und darunter. Alle Stellen laufen ohne Zwischenstopp auf dem Zielwert aus.
- Optional: `data-rows`, `data-duration`, `data-delay` und `data-accent` (° wird am Ende rot).
- Entfernt: Fullscreen-Zahl (`fullscreen`) aus 1.1.0, ersetzt durch das Zählwerk.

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
