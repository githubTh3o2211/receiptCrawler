import type { DatabaseSync } from 'node:sqlite';
import { addDays, today, weekDays } from '../dates.ts';
import { buildShoppingList } from '../ingredients.ts';
import type { PlanEntry, Recipe, RecipeDraft, ShoppingItem, Source } from '../types.ts';

interface Row {
	id: number;
	source: Source;
	source_id: string;
	url: string;
	title: string;
	servings: number | null;
	duration: string | null;
	license: string | null;
	ingredients: string;
	steps: string;
	saved_at: string | null;
	planned: string | null;
}

const fold = (text: string) => text.normalize('NFC').toLocaleLowerCase('de');

/** Zerlegt "Kürbis, Ingwer" in Suchbegriffe. */
export function toTerms(query: string): string[] {
	return [...new Set(fold(query).split(/[\s,;]+/).filter((term) => term.length >= 2))];
}

const toRecipe = (row: Row): Recipe => ({
	id: row.id,
	source: row.source,
	sourceId: row.source_id,
	url: row.url,
	title: row.title,
	servings: row.servings,
	duration: row.duration,
	license: row.license,
	ingredients: JSON.parse(row.ingredients),
	steps: JSON.parse(row.steps),
	saved: row.saved_at !== null,
	plannedDays: row.planned?.split(',').sort() ?? []
});

/** Der einzige Ort, an dem SQL steht. */
export class Store {
	readonly #db: DatabaseSync;

	constructor(db: DatabaseSync) {
		this.#db = db;
	}

	#recipes(where: string, params: Record<string, string | number> = {}): Recipe[] {
		const rows = this.#db
			.prepare(
				`SELECT r.*, (SELECT group_concat(day) FROM plan WHERE recipe_id = r.id AND day >= :today) AS planned
				 FROM recipe r ${where}`
			)
			.all({ today: today(), ...params });
		return (rows as unknown as Row[]).map(toRecipe);
	}

	#transaction<T>(work: () => T): T {
		this.#db.exec('BEGIN IMMEDIATE');
		try {
			const result = work();
			this.#db.exec('COMMIT');
			return result;
		} catch (error) {
			this.#db.exec('ROLLBACK');
			throw error;
		}
	}

	// --- Rezepte -------------------------------------------------------------

	get(id: number): Recipe | undefined {
		return this.#recipes('WHERE r.id = :id', { id })[0];
	}

	/** Legt gefundene Rezepte an oder frischt sie auf. Was gespeichert war, bleibt gespeichert. */
	upsert(drafts: RecipeDraft[]): number[] {
		const statement = this.#db.prepare(`
			INSERT INTO recipe (source, source_id, url, title, servings, duration, license, ingredients, steps)
			VALUES (:source, :sourceId, :url, :title, :servings, :duration, :license, :ingredients, :steps)
			ON CONFLICT (source, source_id) DO UPDATE SET
				url = excluded.url, title = excluded.title, servings = excluded.servings,
				duration = excluded.duration, license = excluded.license,
				ingredients = excluded.ingredients, steps = excluded.steps,
				fetched_at = CURRENT_TIMESTAMP
			RETURNING id
		`);
		return this.#transaction(() =>
			drafts.map((draft) => {
				const row = statement.get({
					...draft,
					ingredients: JSON.stringify(draft.ingredients),
					steps: JSON.stringify(draft.steps)
				});
				return (row as { id: number }).id;
			})
		);
	}

	save(id: number): void {
		this.#db
			.prepare('UPDATE recipe SET saved_at = coalesce(saved_at, CURRENT_TIMESTAMP) WHERE id = ?')
			.run(id);
	}

	/** Nimmt ein Rezept aus der Sammlung und aus allen kommenden Tagen. */
	remove(id: number): void {
		this.#transaction(() => {
			this.#db.prepare('UPDATE recipe SET saved_at = NULL WHERE id = ?').run(id);
			this.#db.prepare('DELETE FROM plan WHERE recipe_id = ? AND day >= ?').run(id, today());
		});
	}

	/**
	 * Die Sammlung, zuletzt gespeicherte zuerst. Mit Begriffen: beste Treffer zuerst.
	 * Gesucht wird auch mitten im Wort, damit "kürbis" den "Hokkaidokürbis" findet.
	 */
	collection(terms: string[] = []): Recipe[] {
		const saved = this.#recipes('WHERE r.saved_at IS NOT NULL ORDER BY r.saved_at DESC, r.id DESC');
		if (!terms.length) return saved;

		return saved
			.map((recipe) => {
				const title = fold(recipe.title);
				const everything = fold([recipe.title, ...recipe.ingredients].join('\n'));
				const hits = terms.filter((term) => everything.includes(term)).length;
				const inTitle = terms.filter((term) => title.includes(term)).length;
				return { recipe, hits, score: hits * 10 + inTitle };
			})
			.filter(({ hits }) => hits > 0)
			.sort((a, b) => b.score - a.score)
			.map(({ recipe }) => recipe);
	}

	// --- Zwischenspeicher der Online-Suche -------------------------------------

	cachedSearch(query: string): Recipe[] | undefined {
		const row = this.#db
			.prepare(
				`SELECT recipe_ids FROM search_cache WHERE query = ? AND fetched_at > datetime('now', '-7 days')`
			)
			.get(query) as { recipe_ids: string } | undefined;
		if (!row) return undefined;

		const ids: number[] = JSON.parse(row.recipe_ids);
		return this.#recipes('WHERE r.id IN (SELECT value FROM json_each(:ids))', {
			ids: row.recipe_ids
		}).sort((a, b) => ids.indexOf(a.id) - ids.indexOf(b.id));
	}

	cacheSearch(query: string, ids: number[]): void {
		this.#db
			.prepare('INSERT OR REPLACE INTO search_cache (query, recipe_ids) VALUES (?, ?)')
			.run(query, JSON.stringify(ids));
	}

	// --- Wochenplan ------------------------------------------------------------

	/** Was eingeplant wird, gehört automatisch zur Sammlung. */
	plan(id: number, day: string, servings: number | null = null): void {
		this.#transaction(() => {
			this.save(id);
			this.#db
				.prepare(
					`INSERT INTO plan (day, recipe_id, servings) VALUES (?, ?, ?)
					 ON CONFLICT (day, recipe_id) DO UPDATE SET servings = excluded.servings`
				)
				.run(day, id, servings);
		});
	}

	unplan(planId: number): void {
		this.#db.prepare('DELETE FROM plan WHERE id = ?').run(planId);
	}

	week(monday: string): PlanEntry[] {
		const rows = this.#db
			.prepare(
				'SELECT id, day, servings, recipe_id FROM plan WHERE day BETWEEN ? AND ? ORDER BY day, id'
			)
			.all(monday, addDays(monday, 6)) as unknown as {
			id: number;
			day: string;
			servings: number | null;
			recipe_id: number;
		}[];
		return rows.map(({ recipe_id, ...entry }) => ({ ...entry, recipe: this.get(recipe_id)! }));
	}

	/** Kurzfassung der Woche für das Band unter der Suche. */
	weekDishes(monday: string): { day: string; dishes: Pick<Recipe, 'id' | 'title' | 'ingredients'>[] }[] {
		const entries = this.week(monday);
		return weekDays(monday).map((day) => ({
			day,
			dishes: entries
				.filter((entry) => entry.day === day)
				.map(({ recipe: { id, title, ingredients } }) => ({ id, title, ingredients }))
		}));
	}

	// --- Einkaufszettel ----------------------------------------------------------

	shoppingList(monday: string): ShoppingItem[] {
		const checked = this.#db
			.prepare('SELECT key FROM shopping_check WHERE week = ?')
			.all(monday) as { key: string }[];

		return buildShoppingList(
			this.week(monday).map(({ recipe, servings }) => ({
				title: recipe.title,
				ingredients: recipe.ingredients,
				factor: servings && recipe.servings ? servings / recipe.servings : 1
			})),
			new Set(checked.map((row) => row.key))
		);
	}

	setChecked(monday: string, key: string, checked: boolean): void {
		const sql = checked
			? 'INSERT OR IGNORE INTO shopping_check (week, key) VALUES (?, ?)'
			: 'DELETE FROM shopping_check WHERE week = ? AND key = ?';
		this.#db.prepare(sql).run(monday, key);
	}
}
