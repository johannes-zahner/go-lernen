# Go

Go spielen und lernen, im Browser auf Laptop, iPad und iPhone.

- **Spielen:** gegen den Computer (vier Stufen) oder zu zweit an einem Gerät, auf 9×9, 13×13 oder 19×19, mit oder ohne Vorgabe. Dazu Tipps mit Begründung, „Wer führt?“, Züge zurücknehmen, automatische Zählung mit einer Erklärung zu jeder Fläche und Nachspielen der Partie.
- **Go lernen:** 13 Lektionen mit 64 Schritten, jede Lektion und jeder Schritt einzeln anwählbar. Der Fortschritt bleibt auf dem Gerät gespeichert.
- **Offline:** Nach dem ersten Öffnen liegt das ganze Spiel auf dem Gerät und läuft ohne Internet.

## Lokal starten

`index.html` doppelklicken genügt. Um auf iPad oder iPhone im selben WLAN zu testen, im Terminal in diesem Ordner:

    python3 -m http.server 8080

und dort `http://<Name-oder-IP-des-Macs>:8080` öffnen.

## Auf GitHub veröffentlichen

Es muss nichts gebaut werden. Alle Dateien ins Repository legen, dann Settings → Pages → Deploy from a branch → main → / (root). Über „Zum Home-Bildschirm“ wird daraus auf iPad und iPhone eine App, die auch offline läuft.

## Aufbau

| Datei | Inhalt |
| --- | --- |
| `js/core.js` | Regeln, Ko, Zählen |
| `js/ai.js` | Computergegner (Monte-Carlo-Baumsuche), läuft im Hintergrund |
| `js/why.js` | Begründungen: warum ein Tipp gut ist, warum eine Fläche wem gehört |
| `js/lessons.js` | alle Lektionen als Diagramme und Texte |
| `js/learn.js` | Ablauf des Tutorials |
| `js/mini.js` | Treppen- und Netzrechner, Gegner beim Fang-Go |
| `js/app.js`, `js/board.js`, `js/art.js` | Oberfläche, Brett, Zeichnungen |
| `sw.js` | Offline-Kopie. Kommt eine neue Datei dazu, dort in `FILES` eintragen |

## Tests

    node tests/core.test.js
    node tests/lessons.test.js
    node tests/ai.test.js
    node tests/why.test.js

`lessons.test.js` spielt jede Aufgabe nach. Nach Änderungen an Lektionen immer laufen lassen.
