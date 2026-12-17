# Momentum — Mein Jahr 2027

Eine persönliche, deutschsprachige Jahresvorsatz-App. Ziele und Aktivitäten werden lokal im Browser gespeichert – ohne Konto oder Server.

## Lokal starten

Voraussetzung: Node.js 20 oder neuer.

1. Im Projektordner `npm install` ausführen.
2. Mit `npm run dev` den Entwicklungsserver starten.
3. Die von Vite angezeigte lokale Adresse im Browser öffnen.

Für einen Produktionsbuild `npm run build` ausführen. Die optimierten Dateien werden in `dist/` erzeugt.

## Online über GitHub Pages

Im Repository ist ein GitHub-Actions-Workflow eingerichtet. Nach dem Push auf den Branch `main` wird die App gebaut und automatisch über GitHub Pages veröffentlicht.

1. Das Projekt in ein GitHub-Repository hochladen.
2. Unter **Settings → Pages → Build and deployment** als Quelle **GitHub Actions** auswählen.
3. Den Workflow unter **Actions** abwarten. Die veröffentlichte Adresse wird dort angezeigt.

Der Workflow unterstützt sowohl Projektseiten (`benutzername.github.io/repository`) als auch ein persönliches Repository (`benutzername.github.io`).

## Funktionen

- Vereinfachtes Dashboard mit Monatsfortschritt, wiederkehrenden Monatszielen und letzten Aktivitäten.
- Vorsätze erstellen, bearbeiten, pausieren, reaktivieren und löschen; Kategorien, Einheiten, Monatsziele, Symbole und Farben sind individuell.
- Aktivitäten mit Datum, Menge und optionaler Notiz erfassen, nachträglich bearbeiten oder löschen.
- Kalenderansicht für 2027, Statistiken und automatischer Monatsrückblick mit Vormonatsvergleich.
- JSON-Export/-Import zur Datensicherung.
- Ziele, Aktivitäten und Einstellungen werden lokal mit IndexedDB im Browser gespeichert.
- JSON-Export/-Import dient als manuelle Datensicherung und zum Übertragen zwischen Geräten.
- Als Progressive Web App installierbar und nach dem ersten Laden auch offline nutzbar.

**Wichtig:** GitHub Pages macht die Website von überall aus erreichbar. Die Daten bleiben jedoch auf dem jeweiligen Gerät und werden nicht automatisch synchronisiert. Auf dem Handy gespeicherte Einträge bleiben dort im Browser, bis Browserdaten gelöscht werden. Für den Umzug auf ein anderes Gerät kann ein JSON-Backup exportiert und dort importiert werden.

## Auf dem Handy installieren

Öffne die GitHub-Pages-Adresse auf dem Handy, nachdem die Seite mindestens einmal geladen wurde. Auf dem iPhone in Safari **Teilen → Zum Home-Bildschirm** wählen. Auf Android in Chrome das Menü öffnen und **App installieren** oder **Zum Startbildschirm hinzufügen** auswählen. Danach startet Momentum wie eine App und kann nach dem ersten Laden auch ohne Internet verwendet werden.

## Datensicherung

Unter **Einstellungen** kann ein JSON-Backup exportiert und später importiert werden. Beim Import werden die gespeicherten Vorsätze und Aktivitäten ersetzt; vor dem Import wird eine Bestätigung angezeigt.

## Technologie

React, TypeScript, Vite, Tailwind CSS v4, Dexie/IndexedDB, Recharts und Lucide React.
