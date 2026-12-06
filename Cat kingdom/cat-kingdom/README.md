# Cat Kingdom – Prototyp 0.5

Ein browserbasiertes Katzen-Rollenspiel mit mathematischen Aufgaben. Das Projekt verwendet TypeScript, Phaser 4 und Vite und ist als statische Website für GitHub Pages ausgelegt.

## Voraussetzungen

- Node.js 22 oder neuer
- npm

## Lokal starten

```bash
npm install
npm run dev
```

Vite zeigt die lokale URL im Terminal an (üblicherweise `http://localhost:5173`).

## Tests und Produktionsbuild

```bash
npm test
npm run build
npm run preview
```

Der Produktionsbuild liegt anschließend in `dist/`.

## GitHub Pages veröffentlichen

1. Erstelle ein GitHub-Repository und lade den Inhalt dieses Ordners in den Branch `main` hoch.
2. Öffne im Repository **Settings → Pages**.
3. Stelle unter **Build and deployment → Source** die Quelle **GitHub Actions** ein.
4. Der Workflow `.github/workflows/deploy.yml` testet und baut das Spiel und veröffentlicht `dist/` auf GitHub Pages.
5. Die GitHub-Pages-Adresse erscheint nach erfolgreichem Workflow unter **Settings → Pages**.

Die Vite-Konfiguration erkennt in GitHub Actions automatisch den Repository-Namen und setzt den Projektpfad passend. Bei Benutzerseiten (`owner.github.io`) wird `/` verwendet. Lokal wird unter `/` entwickelt. Für eine eigene Domain kann `VITE_BASE_PATH=/` gesetzt werden.

## Spielstand

Der Spielstand wird lokal im Browser unter dem Schlüssel `cat-kingdom-save` gespeichert. Er wird nicht an einen Server übertragen. Das Löschen der Browserdaten kann den Spielstand entfernen. Die lokale Speicherung ist nicht zwischen Browsern oder Geräten synchronisiert.

## Aktueller Umfang (0.4)

- Hauptmenü und Escape-Pausenmenü
- Eigenständiges Katzen-Comic-Artwork als lokale Spritesheets
- Katzenanimationen für Idle, Freude, Fressen und Laufen
- Animierter Namenszug über der Katze und kleine Stimmungs-Partikel
- Katze kann im Zimmer angeklickt/angetippt werden und reagiert fröhlich
- Katzenname und Auswahl von Analysis-Aufgabenpaketen
- Variable Aufgaben zu Termen, linearen und quadratischen Nullstellen, Schnittpunkten, Monotonie, Randwertverhalten und Graphen
- Freie Eingabe und Multiple Choice
- Gold, Aufgaben-Streak und Level
- Futter-Shop mit Tageswechsel
- Charakter-Upgrades
- Stadtpark-Jagd mit drei eigenständigen SVG-Mäusetypen (Feldmaus, Wiesenmaus, Kampfmaus)
- Unterschiedliches Flucht- und Angriffsverhalten, Lebensanzeigen und Trefferfeedback
- Tastatursteuerung und Tip-to-move für Touchscreens; Sprint verbraucht Ausdauer
- Unterschiedliche Goldbelohnungen und zufällige Parkfunde mit Inventar im Shop
- Zimmerwerkstatt mit Teppich, Katzenbett, Kratzbaum, Wollknäuel, Fensterliege und Katzenminze
- Anklickbare Möbel mit individuellen Katzeninteraktionen: schlafen, kratzen, spielen, Vögel beobachten und Katzenminze erschnuppern
- Die Katze läuft zu Möbeln, führt die passende Aktivität aus und kehrt anschließend an ihren Ruheplatz zurück
- Eigenständige Katzenroutine: In regelmäßigen Abständen sucht sie selbst Beschäftigung oder putzt sich und döst
- Der Berater kommentiert die Aktivitäten der Katze
- Datengetriebenes RoomActivitySystem mit Unit-Tests für spätere zusätzliche Möbel und Verhalten
- Möbel lassen sich über Parkfunde und Gold herstellen, im Zimmer platzieren, per Maus oder Finger verschieben und wieder einlagern
- Möbelpositionen werden geräte- und browserlokal gespeichert und bei Fenstergrößenänderungen beibehalten
- Automatische Migration vorhandener Spielstände von Speicherformat 1 und 2 auf 3
- Beraternachrichten (Hunger, Weihnachten, lange Spielzeit, Nacht)
- Versionierter LocalStorage-Spielstand

## Katzen- und Mäuse-Artwork

![Mäusecharaktere](artwork/mouse-characters-preview.png)


Die Katzen-Sprites liegen unter `public/assets/cat/`. Die vier PNG-Streifen enthalten jeweils vier gleich große Frames (300 × 300 Pixel) und werden direkt von Phaser geladen. Die ursprüngliche 4×4-Vorlage liegt unter `artwork/cat-spritesheet-source.png` als Referenz für spätere zusätzliche Animationen. Das Katzen-Artwork wurde eigens für dieses Projekt generiert. Die drei Mäusefiguren liegen als lokal eingebundene SVG-Dateien in `public/assets/mice/`.

## Zimmeraktivitäten (0.5)

Tippe im Zimmer auf ein aufgestelltes Möbelstück, um die passende Katzenaktion auszulösen. Die Katze besucht ihre Möbel auch gelegentlich selbstständig. Die Zuordnung von Möbel-ID, Verhalten, Text und Dauer liegt zentral in `src/systems/RoomActivitySystem.ts`; ein neues Möbelverhalten kann dort ergänzt werden. Automatische Aktivitäten laufen nur in der aktiven Zimmerszene und pausieren mit dem Spiel.

## Bewusste Grenzen des Prototyps

Die Jagd ist weiterhin ein kompakter Prototyp: Die Maus-KI unterscheidet Flucht, Zickzack-Ausweichen und Annäherungsangriffe; Treffer, Lebensanzeigen, Belohnungen und erste Sammelobjekte sind implementiert. Umfangreiche Gegner-KI, Dungeons, verwendbare Dekorationsrezepte, Cloud-Synchronisierung und weitere Mathematikgebiete sind noch nicht implementiert.

## Architektur

- `src/game/`: Phaser-Szenen und Spielobjekte
- `src/math/`: mathematische Aufgabengeneratoren und Antwortprüfung
- `src/systems/`: Speichern, Belohnung, Dekorationsherstellung, Zimmeraktivitäten und Spielfortschritt
- `src/data/`: Themen, Möbelrezepte, Gegenstände und Upgrade-Konfiguration
- `src/main.ts`: UI-Verknüpfung und Spielfluss
