import { mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { DatabaseSync } from 'node:sqlite';

/** Jeder Eintrag hebt das Schema um eine Version an. Bestehende nie ändern, nur neue anhängen. */
const MIGRATIONS = [
	`
	CREATE TABLE recipe (
		id          INTEGER PRIMARY KEY,
		source      TEXT NOT NULL,
		source_id   TEXT NOT NULL,
		url         TEXT NOT NULL,
		title       TEXT NOT NULL,
		servings    INTEGER,
		duration    TEXT,
		license     TEXT,
		ingredients TEXT NOT NULL,          -- JSON: string[]
		steps       TEXT NOT NULL,          -- JSON: string[]
		fetched_at  TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
		saved_at    TEXT,                   -- NULL = nur gefunden, nicht gespeichert
		UNIQUE (source, source_id)
	) STRICT;
	CREATE INDEX recipe_saved ON recipe (saved_at) WHERE saved_at IS NOT NULL;

	CREATE TABLE plan (
		id        INTEGER PRIMARY KEY,
		day       TEXT NOT NULL,            -- JJJJ-MM-TT
		recipe_id INTEGER NOT NULL REFERENCES recipe (id) ON DELETE CASCADE,
		servings  INTEGER,
		UNIQUE (day, recipe_id)
	) STRICT;

	CREATE TABLE shopping_check (
		week TEXT NOT NULL,                 -- Montag der Woche
		key  TEXT NOT NULL,
		PRIMARY KEY (week, key)
	) STRICT, WITHOUT ROWID;

	CREATE TABLE search_cache (
		query      TEXT PRIMARY KEY,
		recipe_ids TEXT NOT NULL,           -- JSON: number[]
		fetched_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
	) STRICT, WITHOUT ROWID;
	`
];

export function openDatabase(path: string): DatabaseSync {
	if (path !== ':memory:') mkdirSync(dirname(resolve(path)), { recursive: true });

	const db = new DatabaseSync(path);
	db.exec('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON; PRAGMA busy_timeout = 3000;');

	const { user_version } = db.prepare('PRAGMA user_version').get() as { user_version: number };
	for (let version = user_version; version < MIGRATIONS.length; version++) {
		db.exec(`BEGIN; ${MIGRATIONS[version]} PRAGMA user_version = ${version + 1}; COMMIT;`);
	}
	return db;
}

export const databasePath = () => process.env.KUECHENBON_DB ?? 'data/kuechenbon.db';
