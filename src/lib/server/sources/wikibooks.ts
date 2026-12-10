import type { RecipeDraft } from '../../types.ts';
import { FetchError, USER_AGENT } from '../http.ts';
import { cleanWikitext, findSection, splitSections } from './wikitext.ts';

/** Das freie Kochbuch auf de.wikibooks.org: offizielle Schnittstelle, Inhalte unter CC BY-SA 4.0. */
const API = 'https://de.wikibooks.org/w/api.php';
const LICENSE = 'CC BY-SA 4.0';
const LIMIT = 20;

const NUMBER_WORDS: Record<string, number> = {
	eine: 1, zwei: 2, drei: 3, vier: 4, fünf: 5, sechs: 6, acht: 8, zehn: 10, zwölf: 12
};

function findServings(wikitext: string, heading: string): number | null {
	const infobox = wikitext.match(/\|\s*Portionen\s*=[ \t]*([^|\n<]+)/)?.[1];
	const table = wikitext.match(/Rezeptmenge für:?[\s|-]*([^\n|]+)/)?.[1];
	for (const text of [infobox, table, heading]) {
		if (!text || /\bcm\b|Ø/.test(text)) continue;
		const digits = Number(text.match(/\d+/)?.[0]);
		if (digits > 0 && digits < 50) return digits;
		const word = text.toLowerCase().match(/\p{L}+/gu)?.find((w) => w in NUMBER_WORDS);
		if (word) return NUMBER_WORDS[word]!;
	}
	return null;
}

function findDuration(wikitext: string): string | null {
	const text = (
		wikitext.match(/\|\s*Zubereitungszeit\s*=[ \t]*([^|\n<]+)/)?.[1] ??
		wikitext.match(/Zeitbedarf:?[\s|-]*([^\n|]+)/)?.[1]
	)?.trim();
	return text && /\d/.test(text) && text.length <= 30 ? text : null;
}

const tidy = (line: string) => line.replace(/^[*#:;]+\s*/, '').replace(/\s+/g, ' ').trim();

/** Liefert null, wenn die Seite kein Rezept ist, zum Beispiel eine Übersichtsseite. */
export function parseWikibooksPage(
	pageId: number,
	pageTitle: string,
	wikitext: string
): RecipeDraft | null {
	const sections = splitSections(cleanWikitext(wikitext));
	const ingredientSection = findSection(sections, /^zutaten/i);
	const ingredients =
		ingredientSection?.lines.filter((line) => /^[*#]/.test(line)).map(tidy).filter(Boolean) ?? [];
	if (!ingredientSection || !ingredients.length) return null;

	const steps =
		findSection(sections, /^(zubereitung|herstellung|anleitung|durchführung)/i)
			?.lines.map(tidy)
			.filter((line) => line.length > 2 && !/^guten appetit\W*$/i.test(line)) ?? [];

	return {
		source: 'wikibooks',
		sourceId: String(pageId),
		url: `https://de.wikibooks.org/wiki/${encodeURI(pageTitle.replaceAll(' ', '_'))}`,
		title: pageTitle.replace(/^Kochbuch\/\s*/, ''),
		servings: findServings(wikitext, ingredientSection.heading),
		duration: findDuration(wikitext),
		license: LICENSE,
		ingredients,
		steps
	};
}

interface ApiResponse {
	error?: { info: string };
	query?: {
		pages?: {
			pageid: number;
			title: string;
			index: number;
			revisions?: { slots: { main: { content: string } } }[];
		}[];
	};
}

/** Sucht Rezepte mit allen Begriffen. Gibt es keins, reicht auch einer davon. */
export async function searchWikibooks(terms: string[]): Promise<RecipeDraft[]> {
	const all = await query(terms.join(' '));
	return all.length || terms.length < 2 ? all : query(`(${terms.join(' OR ')})`);
}

/** Eine einzige Anfrage liefert die Treffer samt Inhalt; ein Abruf pro Rezept ist nicht nötig. */
async function query(expression: string): Promise<RecipeDraft[]> {
	const params = new URLSearchParams({
		action: 'query',
		format: 'json',
		formatversion: '2',
		generator: 'search',
		gsrsearch: `${expression} Zutaten prefix:Kochbuch/`,
		gsrlimit: String(LIMIT),
		prop: 'revisions',
		rvprop: 'content',
		rvslots: 'main'
	});

	let data: ApiResponse;
	try {
		const response = await fetch(`${API}?${params}`, {
			headers: { 'user-agent': USER_AGENT },
			signal: AbortSignal.timeout(10_000)
		});
		if (!response.ok) throw new Error(`HTTP ${response.status}`);
		data = await response.json();
		if (data.error) throw new Error(data.error.info);
	} catch (cause) {
		throw new FetchError('Das Wikibooks-Kochbuch ist gerade nicht erreichbar.', { cause });
	}

	return (data.query?.pages ?? [])
		.sort((a, b) => a.index - b.index)
		.flatMap((page) => {
			const content = page.revisions?.[0]?.slots.main.content;
			return (content && parseWikibooksPage(page.pageid, page.title, content)) || [];
		});
}
