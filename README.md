# Küchenbon (receiptCrawler)

Rezepte suchen nach dem, was im Haus ist, speichern, auf Wochentage verteilen und mit einem fertigen
Einkaufszettel losgehen. Läuft auf dem eigenen Rechner, ohne Konto und ohne Cloud.

## Starten

Nötig ist nur [Node.js](https://nodejs.org) ab Version 24. Eine Datenbank muss nicht installiert werden.

```sh
npm install
npm run build
npm start          # http://localhost:3000
```

Beim Entwickeln stattdessen `npm run dev`, dann lädt die Seite bei jeder Änderung neu.

| Befehl          | Wirkung    |
| --------------- | ---------- |
| `npm test`      | Tests      |
| `npm run check` | Typprüfung |

Alle Daten liegen in `data/kuechenbon.db`. Diese eine Datei zu kopieren ist das Backup (vorher die App beenden).

## Woher die Rezepte kommen

| Quelle                | Wie                                                                           |
| --------------------- | ----------------------------------------------------------------------------- |
| Wikibooks-Kochbuch    | Live-Suche über die offizielle Schnittstelle, Inhalte unter CC BY-SA 4.0      |
| Beliebige Rezeptseite | Link ins Suchfeld einfügen; gelesen werden die schema.org-Daten der Seite     |

Die ursprüngliche Quelle, die Rezept-Datenbank von verbraucher.org, gibt es seit dem Umbau der Seite nicht
mehr. Eine neue Quelle ist eine Datei in `src/lib/server/sources/`, die `RecipeDraft` liefert.

## Aufbau

```
src/routes/            Seiten: Suche (/), Rezept (/rezept/[id]), Woche (/woche)
src/lib/               Bausteine der Oberfläche, Mengenrechnung, Kalender
src/lib/server/        Datenbank, Abruf fremder Seiten, Quellen
src/lib/dish.ts        Denkt sich zu jedem Rezept einen Teller aus, Plate.svelte zeichnet ihn
scripts/               Start- und Testskript
tests/                 Tests
```

Technik: [SvelteKit](https://svelte.dev/docs/kit) mit TypeScript, SQLite aus Node.js.

## Im Heimnetz benutzen

Die App hat **kein Login** und ist deshalb ab Werk nur auf dem eigenen Rechner erreichbar. Für Handy und
Tablet `.env.example` nach `.env` kopieren und dort `HOST` und `ORIGIN` setzen. Nicht ins Internet stellen.

## Lizenz

GPL-3.0, siehe [LICENSE](LICENSE).
