# Zeiterfassung (Web-Demo)

Demo einer Projektzeiterfassung für Teams: Zeiten per Timer oder manuell erfassen, nach Kunde, Projekt, Unterprojekt und Tätigkeit zuordnen und später als Leistungsnachweis und Rechnung abrechnen.

**Live-Demo:** https://wschmitza.github.io/arbeitszeiterfassung/

## Stand

| Schritt | Inhalt | Stand |
| --- | --- | --- |
| 1 | Kurzkonzept | fertig |
| 2 | Grundgerüst, Stammdaten, Timer, manuelle Einträge | fertig |
| 3 | Auswertung, PDF-Leistungsnachweis, PDF-Rechnung, CSV-Export | fertig |
| 4 | Demo-Feinschliff | offen |

## Wichtig

- Die Daten liegen nur im Browser des jeweiligen Geräts (IndexedDB). iPhone und Mac teilen keine Daten.
- Das Repository ist öffentlich. Nur fiktive Beispieldaten verwenden.
- Login gibt es nicht. Oben rechts wird die Person gewechselt (Mitarbeiter oder Abrechner).

## Auf dem iPhone wie eine App nutzen

Demo-Link in Safari öffnen, Teilen-Symbol, „Zum Home-Bildschirm“.

## Lokal starten (optional)

Voraussetzung: [Node.js](https://nodejs.org) ab Version 22.

```bash
npm install
npm run dev
```

Dann die angezeigte Adresse (meist http://localhost:5173) im Browser öffnen.

## Technik

React, TypeScript, Vite. Veröffentlichung automatisch bei jedem Push auf `main` über GitHub Actions nach GitHub Pages.
