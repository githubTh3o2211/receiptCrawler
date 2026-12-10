/**
 * Startet die gebaute App: npm run build && npm start
 *
 * Die App hat kein Login, deshalb ist sie ab Werk nur auf diesem Rechner erreichbar. Fürs Heimnetz:
 *   HOST=0.0.0.0  ORIGIN=http://<Adresse dieses Rechners>:3000
 * ORIGIN muss zur Adresse im Browser passen, sonst lehnt der CSRF-Schutz jedes Formular ab.
 */
process.env.HOST ??= '127.0.0.1';
process.env.PORT ??= '3000';
process.env.ORIGIN ??= `http://localhost:${process.env.PORT}`;

const server = new URL('../build/index.js', import.meta.url).href;
await import(server);
console.log(`Küchenbon läuft: ${process.env.ORIGIN}`);
