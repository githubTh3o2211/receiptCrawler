import { describe, expect, it } from 'vitest';
import { dishOf } from '../src/lib/dish.ts';

const form = (title: string, ...ingredients: string[]) => dishOf(title, ingredients).form;
const shapes = (title: string, ...ingredients: string[]) =>
	[...new Set(dishOf(title, ingredients).pieces.map((piece) => piece.shape))].sort();

describe('Gericht erkennen', () => {
	it.each([
		['Kürbiscremesuppe', 'suppe'],
		['Spaghetti Bolognese', 'nudeln'],
		['Kürbis-Ravioli mit Salbei', 'taschen'],
		['Kürbis-Risotto', 'reis'],
		['Kürbis-Kichererbsen-Curry', 'curry'],
		['Saurer Linseneintopf', 'eintopf'],
		['Rüblitorte', 'kuchen'],
		['Lachslasagne', 'auflauf'],
		['Früchtebrot', 'brot'],
		['Holunderblütensirup', 'tasse']
	])('%s', (title, expected) => {
		expect(form(title)).toBe(expected);
	});

	it('nimmt bei zusammengesetzten Wörtern das hintere', () => {
		expect(form('Pfannkuchen')).toBe('puffer');
		expect(form('Flammkuchen')).toBe('pizza');
		expect(form('Reissuppe')).toBe('suppe');
		expect(form('Bohnensalat')).toBe('salat');
	});

	it('hört auf das Gericht, nicht auf die Beilage', () => {
		expect(form('Kabeljau mit Sellerie-Apfel-Gemüse')).toBe('fisch');
		expect(form('Semmelknödel mit Pilzsoße')).toBe('kloesse');
	});

	it('lässt sich von ähnlichen Wörtern nicht täuschen', () => {
		expect(form('Preiselbeeren')).not.toBe('reis');
		expect(form('Tortellini')).toBe('taschen');
		expect(form('Topfenstrudel')).toBe('kuchen');
	});

	it('fragt die Zutaten, wenn der Titel nichts verrät', () => {
		expect(form('Omas Liebling', '250 g Mehl', '100 g Zucker')).toBe('gebaeck');
		expect(form('Schnelle Küche', '400 g Nudeln')).toBe('nudeln');
		expect(form('Geheimnis')).toBe('teller');
	});
});

describe('Anrichten', () => {
	it('legt auf den Teller, was im Rezept steht', () => {
		expect(shapes('Griechischer Salat', '1 Gurke', '4 Tomaten', '200 g Feta', 'Oliven')).toEqual([
			'coin', 'cube', 'ring', 'tomato'
		]);
	});

	it('zeigt keine Zutaten, die man nicht sieht', () => {
		expect(shapes('Gemüsesuppe', '1 l Rinderbrühe', '2 EL Olivenöl', '1 EL Tomatenmark', 'Zitronensaft')).toEqual([
			'herb'
		]);
	});

	it('färbt nach dem Hauptgericht, nicht nach der Beilage', () => {
		expect(dishOf('Vanillepudding mit Himbeeren', []).sauce).toBe(dishOf('Vanillepudding', []).sauce);
		expect(dishOf('Kürbis-Kichererbsen-Curry', []).sauce).toBe(dishOf('Kürbissuppe', []).sauce);
	});

	it('zeichnet dasselbe Rezept immer gleich', () => {
		const draw = () => dishOf('Paella', ['300 g Reis', '8 Garnelen', '100 g Erbsen']);
		expect(draw()).toEqual(draw());
	});

	it('bleibt auf dem Teller, auch bei seltsamen Angaben', () => {
		for (const title of ['', '???', '🍕', 'a'.repeat(400), 'ÄÖÜ', 'Kürbis-Risotto', 'Pizza', 'Lachs']) {
			const dish = dishOf(title, ['', '🍅', '1/0', ...'Kürbis Tomate Reis Ei Käse'.split(' ')]);
			for (const { x, y, size } of dish.pieces) {
				expect(Math.hypot(x, y)).toBeLessThan(92);
				expect(size).toBeGreaterThan(0);
			}
		}
	});
});
