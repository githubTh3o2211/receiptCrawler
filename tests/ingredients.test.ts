import { describe, expect, it } from 'vitest';
import { buildShoppingList, formatAmount, parseIngredient, scaleIngredient } from '../src/lib/ingredients.ts';

describe('parseIngredient', () => {
	it.each([
		['400 g Möhren', { amount: 400, amountMax: null, unit: 'g', name: 'Möhren' }],
		['300g Kürbisfleisch', { amount: 300, amountMax: null, unit: 'g', name: 'Kürbisfleisch' }],
		['1/2 TL Kümmel', { amount: 0.5, amountMax: null, unit: 'TL', name: 'Kümmel' }],
		['1 1/2 kg Mehl', { amount: 1.5, amountMax: null, unit: 'kg', name: 'Mehl' }],
		['½ Zitrone', { amount: 0.5, amountMax: null, unit: null, name: 'Zitrone' }],
		['2½ EL Öl', { amount: 2.5, amountMax: null, unit: 'EL', name: 'Öl' }],
		['1,5 l Brühe', { amount: 1.5, amountMax: null, unit: 'l', name: 'Brühe' }],
		['1.000 ml Wasser', { amount: 1000, amountMax: null, unit: 'ml', name: 'Wasser' }],
		['700 - 800 g Kürbis', { amount: 700, amountMax: 800, unit: 'g', name: 'Kürbis' }],
		['8 bis 10 Aprikosen', { amount: 8, amountMax: 10, unit: null, name: 'Aprikosen' }],
		['ca. 1 kg Gemüse', { amount: 1, amountMax: null, unit: 'kg', name: 'Gemüse' }],
		['1 Msp. Safran', { amount: 1, amountMax: null, unit: 'Msp.', name: 'Safran' }],
		['Salz', { amount: null, amountMax: null, unit: null, name: 'Salz' }],
		// "g" und "l" dürfen nicht vom Wortanfang abgebissen werden
		['3 große Möhren', { amount: 3, amountMax: null, unit: null, name: 'große Möhren' }],
		['2 Lauchstangen', { amount: 2, amountMax: null, unit: null, name: 'Lauchstangen' }]
	])('%s', (text, expected) => {
		expect(parseIngredient(text)).toEqual(expected);
	});
});

describe('scaleIngredient', () => {
	it('rechnet Mengen um und lässt den Rest stehen', () => {
		expect(scaleIngredient('400 g Möhren', 1.5)).toBe('600 g Möhren');
		expect(scaleIngredient('1 TL Salz', 0.5)).toBe('½ TL Salz');
		expect(scaleIngredient('2-3 Schalotten', 2)).toBe('4 bis 6 Schalotten');
		expect(scaleIngredient('etwas Muskat', 3)).toBe('etwas Muskat');
	});

	it('gibt das Original zurück, wenn nichts zu rechnen ist', () => {
		expect(scaleIngredient('700 - 800 g  Kürbis', 1)).toBe('700 - 800 g  Kürbis');
	});
});

describe('formatAmount', () => {
	it.each([
		[1, '1'], [0.25, '¼'], [1 / 3, '⅓'], [1.5, '1 ½'], [2.997, '3'], [0.07, '0,07'], [333.33, '333'], [1.8, '1,8']
	])('%d -> %s', (value, expected) => {
		expect(formatAmount(value)).toBe(expected);
	});
});

describe('buildShoppingList', () => {
	const texts = (...args: Parameters<typeof buildShoppingList>) => buildShoppingList(...args).map((i) => i.text);

	it('zählt gleiche Zutaten über Rezepte und Einheiten hinweg zusammen', () => {
		expect(
			texts([
				{ title: 'A', ingredients: ['800 g Mehl', '2 Eier'], factor: 1 },
				{ title: 'B', ingredients: ['0,5 kg Mehl', '1 Eier'], factor: 1 }
			])
		).toEqual(['3 Eier', '1,3 kg Mehl']);
	});

	it('rechnet mit der eingeplanten Portionszahl', () => {
		expect(texts([{ title: 'A', ingredients: ['200 ml Sahne'], factor: 2 }])).toEqual(['400 ml Sahne']);
	});

	it('wirft Mengen mit und ohne Einheit nicht zusammen', () => {
		expect(texts([{ title: 'A', ingredients: ['2 EL Butter', '100 g Butter', 'Butter'], factor: 1 }])).toHaveLength(3);
	});

	it('trennt Aufzählungen und streicht Erklärungen', () => {
		expect(
			texts([{ title: 'A', ingredients: ['Salz, Pfeffer', '300 g Kürbis (am besten Muskat)', '2 Dosen Tomaten (400 g)'], factor: 1 }])
		).toEqual(['300 g Kürbis', 'Pfeffer', 'Salz', '2 Dosen Tomaten (400 g)']);
	});

	it('merkt sich, was schon im Korb liegt', () => {
		const [first] = buildShoppingList([{ title: 'A', ingredients: ['2 Eier'], factor: 1 }]);
		const [again] = buildShoppingList([{ title: 'A', ingredients: ['3 Eier'], factor: 1 }], new Set([first!.key]));
		expect(again).toMatchObject({ text: '3 Eier', checked: true });
	});
});
