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

## Fullscreen-Zahl

`fullscreen` auf ein Text-Element setzen (z. B. „100°“). Der Text füllt die Inhaltsbreite des
Elternelements (ohne dessen Padding) und zählt beim Scrollen von 0 bis zur Zahl hoch.
Schriftgröße setzt der Code, Schrift, Farbe und Zeilenhöhe kommen aus Webflow.

| Attribut | Wirkung |
|---|---|
| `data-duration="2.4"` | Dauer in Sekunden |
| `data-delay="0.2"` | Verzögerung in Sekunden |
| `data-accent` | Zeichen hinter der Zahl (°) wird am Ende rot, Farbe per `--fullscreen-accent` |

- **Text ohne Zahl** wird nur auf die Breite skaliert.
- **Reduzierte Bewegung:** Die Zahl steht sofort auf dem Zielwert.
- Nicht zusammen mit `data-fit-text`, `counter` oder `split-letter` aus Baseline auf demselben Element nutzen.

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
