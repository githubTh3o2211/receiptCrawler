import { beforeEach, describe, expect, it } from 'vitest';
import { addDays, isDay, isoWeek, mondayOf, today, weekRange } from '../src/lib/dates.ts';
import { openDatabase } from '../src/lib/server/db.ts';
import { Store, toTerms } from '../src/lib/server/store.ts';
import type { RecipeDraft } from '../src/lib/types.ts';

const draft = (title: string, ingredients: string[], extra: Partial<RecipeDraft> = {}): RecipeDraft => ({
	source: 'wikibooks',
	sourceId: title,
	url: 'https://example.org',
	title,
	servings: 4,
	duration: null,
	license: null,
	ingredients,
	steps: [],
	...extra
});

let store: Store;
let soup: number;
let cake: number;

beforeEach(() => {
	store = new Store(openDatabase(':memory:'));
	[soup, cake] = store.upsert([
		draft('Kürbissuppe', ['1 Hokkaidokürbis', '20 g Ingwer']),
		draft('Apfelkuchen', ['4 Äpfel', '200 g Mehl'])
	]) as [number, number];
});

describe('Sammlung', () => {
	it('enthält nur Gespeichertes', () => {
		expect(store.collection()).toEqual([]);
		store.save(soup);
		expect(store.collection().map((r) => r.title)).toEqual(['Kürbissuppe']);
	});

	it('findet Begriffe mitten im Wort, mit Umlauten, beste Treffer zuerst', () => {
		store.save(soup);
		store.save(cake);
		const search = (q: string) => store.collection(toTerms(q)).map((r) => r.title);
		expect(search('KÜRBIS')).toEqual(['Kürbissuppe']);
		expect(search('äpfel')).toEqual(['Apfelkuchen']);
		expect(search('mehl, kürbis, ingwer')).toEqual(['Kürbissuppe', 'Apfelkuchen']);
		expect(search('100%')).toEqual([]);
	});

	it('bleibt gespeichert, wenn die Quelle ein Rezept neu liefert', () => {
		store.save(soup);
		const [again] = store.upsert([draft('Kürbissuppe', ['2 Hokkaidokürbisse'])]);
		expect(again).toBe(soup);
		expect(store.get(soup)).toMatchObject({ saved: true, ingredients: ['2 Hokkaidokürbisse'] });
	});

	it('nimmt beim Entfernen auch die Planung zurück', () => {
		store.plan(soup, today());
		store.remove(soup);
		expect(store.get(soup)).toMatchObject({ saved: false, plannedDays: [] });
	});
});

describe('Woche', () => {
	const monday = mondayOf(today());

	it('speichert, was eingeplant wird, und plant dasselbe nicht doppelt', () => {
		store.plan(soup, today());
		store.plan(soup, today(), 2);
		expect(store.get(soup)).toMatchObject({ saved: true, plannedDays: [today()] });
		expect(store.week(monday)).toMatchObject([{ day: today(), servings: 2, recipe: { id: soup } }]);
	});

	it('rechnet den Einkaufszettel auf die Portionen um und merkt sich Haken je Woche', () => {
		store.plan(cake, today(), 2);
		const flour = store.shoppingList(monday).find((i) => i.text.endsWith('Mehl'))!;
		expect(flour.text).toBe('100 g Mehl');

		store.setChecked(monday, flour.key, true);
		expect(store.shoppingList(monday).find((i) => i.key === flour.key)?.checked).toBe(true);
		store.plan(cake, addDays(today(), 7));
		expect(store.shoppingList(addDays(monday, 7)).find((i) => i.key === flour.key)?.checked).toBe(false);

		store.setChecked(monday, flour.key, false);
		expect(store.shoppingList(monday).some((i) => i.checked)).toBe(false);
	});

	it('hängt ein Gericht wieder ab', () => {
		store.plan(soup, today());
		store.unplan(store.week(monday)[0]!.id);
		expect(store.week(monday)).toEqual([]);
	});
});

describe('Suchspeicher', () => {
	it('liefert Treffer in der ursprünglichen Reihenfolge und unterscheidet leer von unbekannt', () => {
		expect(store.cachedSearch('x')).toBeUndefined();
		store.cacheSearch('x', [cake, soup]);
		store.cacheSearch('nichts', []);
		expect(store.cachedSearch('x')?.map((r) => r.id)).toEqual([cake, soup]);
		expect(store.cachedSearch('nichts')).toEqual([]);
	});
});

describe('Kalender', () => {
	it('kennt Wochen über Jahres- und Zeitumstellungsgrenzen', () => {
		expect(mondayOf('2026-12-10')).toBe('2026-12-07');
		expect(mondayOf('2026-12-13')).toBe('2026-12-07');
		expect(isoWeek('2026-12-10')).toBe(50);
		expect(isoWeek('2027-01-01')).toBe(53);
		expect(isoWeek('2024-12-30')).toBe(1);
		expect(addDays('2026-03-28', 2)).toBe('2026-03-30');
		expect(weekRange('2026-12-07')).toBe('7. bis 13. Dezember');
		expect(weekRange('2026-11-30')).toBe('30. November bis 6. Dezember');
	});

	it('erkennt falsche Tage', () => {
		expect(isDay('2026-02-29')).toBe(false);
		expect(isDay('2028-02-29')).toBe(true);
		expect(isDay("2026-01-01'; DROP")).toBe(false);
	});
});
