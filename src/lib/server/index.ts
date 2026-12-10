import type { Recipe } from '../types.ts';
import { databasePath, openDatabase } from './db.ts';
import { FetchError, fetchPage } from './http.ts';
import { parseJsonLd } from './sources/jsonld.ts';
import { searchWikibooks } from './sources/wikibooks.ts';
import { Store } from './store.ts';

let instance: Store | undefined;

/** Öffnet die Datenbank erst beim ersten Zugriff, damit "npm run build" keine anlegt. */
export function store(): Store {
	return (instance ??= new Store(openDatabase(databasePath())));
}

export type OnlineResult = { recipes: Recipe[]; error?: string };

/**
 * Sucht im Wikibooks-Kochbuch. Liegt das Ergebnis schon vor, kommt es sofort (kein Promise),
 * sonst wird es nachgereicht, während die Sammlung schon auf dem Bildschirm steht.
 */
export function searchOnline(terms: string[]): OnlineResult | Promise<OnlineResult> {
	const query = [...terms].sort().join(' ');
	const cached = store().cachedSearch(query);
	if (cached) return { recipes: cached };

	return searchWikibooks(terms).then(
		(drafts) => {
			store().cacheSearch(query, store().upsert(drafts));
			return { recipes: store().cachedSearch(query) ?? [] };
		},
		(error) => {
			if (error instanceof FetchError) return { recipes: [], error: error.message };
			throw error;
		}
	);
}

/** Holt ein Rezept von einer beliebigen Webseite in die Sammlung. */
export async function importLink(address: string): Promise<number> {
	const page = await fetchPage(address);
	const draft = parseJsonLd(page.html, page.url);
	if (!draft) {
		throw new FetchError(
			`${new URL(page.url).hostname} stellt unter diesem Link kein lesbares Rezept bereit.`
		);
	}
	const id = store().upsert([draft])[0]!;
	store().save(id);
	return id;
}
