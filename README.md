# Quooker – Landingpage Flex Square

Custom Code für die Webflow-Landingpage, gebaut auf dem Double-Play-Framework
[Baseline](https://github.com/doubleplaystudio/baseline) (ab 1.24.0).

Staging: https://quooker.webflow.io/

## Einbau in Webflow

Der Code liegt hier, Webflow lädt ihn über jsDelivr. Beides **nach** Baseline einfügen.

| Wo | Was |
|---|---|
| Inside `<head>` tag | `webflow/head.html` |
| Before `</body>` tag | `webflow/footer.html` |

## Preloader „Wasser“

Das Logo füllt sich von unten mit Wasser. Baseline steuert weiterhin Dauer, Texte,
Fortschrittsbalken, Ausfahrt und „einmal pro Sitzung“. Das Modul ersetzt nur die Füllung
von `[data-load-logo]`. Am Markup in Webflow ändert sich nichts.

Optional auf `[data-load-wrap]`:

| Attribut | Wirkung |
|---|---|
| `data-water-wave="1"` | Wellenhöhe, z. B. `0.5` ruhiger, `1.5` kräftiger |
| `data-water="false"` | Wasser aus, normale Baseline-Füllung |

Deckkraft der hinteren Welle: CSS-Variable `--water-back-opacity` (Default `.45`).

- **Datei lädt nicht:** Es läuft die normale Baseline-Füllung.
- **Reduzierte Bewegung:** Der Pegel steigt ohne Wellen.
- **Zum Testen:** Der Loader läuft nur einmal pro Sitzung. Neuen Tab öffnen oder
  vorübergehend `data-load-always` auf `[data-load-wrap]` setzen.

## Nav-Button über der Hero

Solange die Navigation transparent ist, wird der Button weiß mit dunkler Schrift. Den Zustand
setzt Baseline Nav Theme, hier liegt nur das CSS (`src/css/nav-button.css`). Eigene Farben:
`--nav-button-bg` und `--nav-button-fg`.

## Zählwerk (Odometer)

`odometer` auf ein Text-Element setzen (z. B. „100°“). Die Zahl startet bei 000 und rollt beim
Scrollen hoch wie ein Kilometerzähler. Auf Wunsch sind darüber und darunter die Nachbarziffern als
blasse Reihen zu sehen. Schrift, Größe, Farbe und Letter Spacing kommen aus Webflow.

| Attribut | Wirkung |
|---|---|
| `data-rows="2"` | Sichtbare Reihen darüber und darunter (0 bis 4) |
| `data-duration="3"` | Dauer in Sekunden |
| `data-delay="0.2"` | Verzögerung in Sekunden |
| `data-accent` | Zeichen hinter der Zahl (°) füllt sich passend zum Zählerstand im Uhrzeigersinn rot |

CSS-Variablen auf dem Element: `--odometer-row` (Höhe einer Reihe, Default `1em`),
`--odometer-faded` (Deckkraft der Reihen, Default `.22`), `--odometer-accent`.

- **Höhe:** (2 × Reihen + 1) × Schriftgröße, bei zwei Reihen also das Fünffache.
- **Letter Spacing:** am besten in `em` angeben (z. B. `-0.04em`), dann passt es auf jedem Breakpoint.
- **Reduzierte Bewegung:** Die Zahl steht sofort auf dem Zielwert.
- Nicht zusammen mit `counter`, `data-fit-text` oder `split-letter` aus Baseline auf demselben Element nutzen.

## Water Text

`water` auf ein Span im Text setzen (oder auf das ganze Text-Element). Der Text steht erst blass da und
füllt sich beim Scrollen einmalig von unten mit Wasser, wie das Logo im Preloader. Farbe und Schrift kommen
aus Webflow. Mehrere Spans in einem Text füllen sich nacheinander.

```html
<h2 split-letter>Ein Wasserhahn. <span water>Ready</span> für euren Alltag.</h2>
```

| Attribut (auf demselben Element) | Wirkung |
|---|---|
| `data-duration="3"` | Dauer in Sekunden |
| `data-delay="0.2"` | Verzögerung in Sekunden |
| `data-water-wave="1"` | Wellenhöhe, z. B. `0.5` ruhiger, `1.5` kräftiger |

CSS-Variablen auf dem Element oder einem Parent: `--water-empty` (Deckkraft des leeren Texts, Default `.14`),
`--water-length` (Länge einer Welle, Default `3em`).

- **Mit Baseline Reveal:** Verträgt sich mit `split-letter` und `split-lines`. Erst kommen die Buchstaben, dann das Wasser.
- **In der Hero:** Läuft der Preloader, wartet die Füllung, bis er rausfährt. Kein weiteres Attribut nötig.
- **Wirkt am besten** auf großen Headlines, bei Fließtext sind die Wellen kaum zu erkennen.
- **Reduzierte Bewegung:** Der Text ist sofort voll.

## Kacheltext on hover

`data-tile-hover` auf den Marquee-Wrapper setzen (das Element mit `data-draggable-marquee-init`). Unter der
Headline steht dann nur der Hinweis „Mehr erfahren →“. Beim Hover wird er gegen den Info-Text getauscht, die
Headline fährt bei mehrzeiligen Texten mit hoch. Nur CSS (`src/css/tile-hover.css`), geklonte Kacheln laufen mit.

**Aufbau der Kachel** (Klassen sind egal, die Reihenfolge zählt):

```
Headline (H2 bis H6), allein oder in einem eigenen Div
Div direkt danach
├── Info-Text         1. Element
└── Mehr erfahren →   2. Element, optional, einzeilig
```

| CSS-Variable (auf dem Wrapper) | Wirkung |
|---|---|
| `--tile-hover-zoom` | Zoom des Bilds beim Hover, Default `1.04` (`1` = aus) |
| `--tile-hover-zoom-duration` | Dauer des Zooms, Default `1.2s` |
| `--tile-hover-duration` | Dauer des Texts, Default `.6s` |
| `--tile-hover-ease` | Easing |
| `--tile-hover-opacity` | Deckkraft des offenen Texts, Default `1` |
| `--tile-hint-height` | Höhe des Hinweises, Default `1.45em`. Nur nötig, wenn er größer als eine Textzeile ist |

- **Zoom:** Betrifft das Bild oder Video in der ersten Ebene der Kachel. Die Kachel braucht `overflow: hidden`.
- **Ohne Hinweis:** Das zweite Element weglassen, dann steht in Ruhe nur die Headline da.
- **Touch:** Dort gibt es keinen Hover. Der Text ist immer sichtbar, der Hinweis ausgeblendet.
- **Reduzierte Bewegung:** Der Tausch passiert ohne Animation.

## Kachel-Parallax

`data-tile-parallax` auf den Marquee-Wrapper setzen (das Element mit `data-draggable-marquee-init`). Die Kachel
bleibt der Rahmen, das Bild darin bewegt sich etwas langsamer: beim Scrollen vertikal, beim Laufen und Ziehen
horizontal. Lässt sich mit `data-tile-hover` kombinieren.

- **Stärke:** per Wert, z. B. `data-tile-parallax="5"` für dezenter, `"12"` für kräftiger (Default 8, höchstens 20).
- **Bildausschnitt:** Das Bild wird dafür leicht vergrößert, bei Stärke 8 auf 116 %. Wichtiges nicht ganz an den Rand legen.
- **Reduzierte Bewegung:** kein Parallax, das Bild behält seine Originalgröße.

## Technische Zeichnung (System)

`data-tap-drawing` auf ein **leeres Div** setzen. Das Modul zeichnet Armatur und System als SVG hinein und erklärt
den Ablauf, sobald die Hälfte zu sehen ist:

1. **Aufbau:** Armatur, Arbeitsplatte, Reservoir, CUBE und CO₂-Zylinder von oben nach unten.
2. **Speichern:** Das Reservoir füllt sich, 108 °C zählt hoch, die Maße treten zurück.
3. **Zapfen:** Ring dreht, LED wird rot, kochendes Wasser läuft bis in den Topf.
4. **Nachfließen:** Kaltwasser läuft ins Reservoir nach.
5. **Sprudeln:** CO₂ perlt in den CUBE, LED wird blau, Sprudelwasser läuft in ein Glas. Danach bewegt sich das Wasser
   nur noch leicht.

**In Webflow einstellen:**
- **Linienfarbe:** Textfarbe des Divs, z. B. `#f7f6f1`. Der Hintergrund kommt von der Section, z. B. `#59111e`.
- **Schrift:** kommt vom Div, ohne Angabe vom ersten Text der Seite.
- **Größe:** nur die Breite angeben, die Höhe folgt (rund 1,26 × Breite). Damit alles unter die Nav passt: `width: 66svh`
  mit `max-width: 100%`.

| Attribut | Wirkung |
|---|---|
| `data-duration="10"` | Dauer in Sekunden |
| `data-delay="0.2"` | Verzögerung in Sekunden |

| CSS-Variable (auf dem Div) | Wirkung |
|---|---|
| `--drawing-stroke` | Strichstärke in Pixeln, Default `1.25`. Bleibt auf jedem Breakpoint gleich |
| `--drawing-fill` | Tönung der Flächen, Default `1` (`0` = reine Linien) |
| `--drawing-hot` | Kochendes Wasser und LED-Ring beim Zapfen, Default `#e6234a` |
| `--drawing-cool` | Gekühlte Leitung und LED-Ring beim Sprudeln, Default `#9fd0ff` |
| `--drawing-cool-water` | Wasser in CUBE und Glas, Default `#3f7bd0` |
| `--drawing-led` | LED-Ring, bevor gezapft wird, Default Linienfarbe |

**Copy koppeln (optional):** `data-drawing-step="2"` auf Textelemente in derselben Section. Solange ein anderer Schritt
läuft, treten sie zurück. `2` = Speichern, `3` = Zapfen und Filtern, `4` = Nachfließen, `5` = Sprudeln,
mehrere mit Komma (`"3,4"`).

**Play-Button (optional):** `data-tap-drawing-button` auf ein zweites leeres Div in derselben Section setzen und nah an
der Zeichnung positionieren. Der Ring zeigt den Fortschritt, ein Klick pausiert oder setzt fort, am Ende startet die
Zeichnung neu. Die Farbe ist die Textfarbe des Divs.

| CSS-Variable (auf dem Button-Div) | Wirkung |
|---|---|
| `--drawing-button-size` | Durchmesser, Default `46px` |
| `--drawing-button-track` | Deckkraft des leeren Rings, Default `.25` |

- **Tempo:** `STEPS` und `SWEEP` in `src/modules/tap-drawing.js`.
- **Zeichnung ändern:** Alle Koordinaten und Beschriftungen stehen dort in `drawing()`, der Text für Screenreader in `LABEL`.
- **Maßstab:** Die Armatur ist maßhaltig, das System darunter schematisch.
- **Reduzierte Bewegung:** Die Zeichnung steht sofort fertig da und läuft nur auf Klick.

## Entwickeln & Releases

```
src/index.js     Einstieg, startet die Module
src/modules/     ein Modul = eine Datei
src/css/         Styles je Modul (index.css bündelt sie)
dist/            gebaute Dateien, nicht von Hand bearbeiten
webflow/         Snippets zum Kopieren
```

1. In `src/` arbeiten, `npm install` einmalig, dann `npm run build`.
2. Version in `package.json` und in `webflow/` hochzählen, Changelog ergänzen, pushen.
3. Release mit dem Tag anlegen (`1.0.1`, ohne `v`), **bevor** die neue Version aufgerufen
   wird, sonst cached jsDelivr einen 404.
4. Versionsnummer in Webflow in Head und Footer tauschen.
