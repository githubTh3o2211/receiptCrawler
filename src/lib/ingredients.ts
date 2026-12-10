import type { ShoppingItem } from './types.ts';

export interface Ingredient {
	amount: number | null;
	amountMax: number | null;
	unit: string | null;
	name: string;
}

const FRACTIONS: Record<string, number> = {
	'½': 1 / 2, '⅓': 1 / 3, '⅔': 2 / 3, '¼': 1 / 4, '¾': 3 / 4, '⅛': 1 / 8
};

// Schreibweise in der Quelle (klein) -> Schreibweise in der App
const UNITS: Record<string, string> = {
	g: 'g', gr: 'g', gramm: 'g', kg: 'kg', kilo: 'kg',
	ml: 'ml', cl: 'cl', dl: 'dl', l: 'l', liter: 'l',
	el: 'EL', esslöffel: 'EL', tl: 'TL', teelöffel: 'TL', msp: 'Msp.',
	prise: 'Prise', prisen: 'Prisen', bund: 'Bund', dose: 'Dose', dosen: 'Dosen',
	becher: 'Becher', tasse: 'Tasse', tassen: 'Tassen', glas: 'Glas', gläser: 'Gläser',
	paket: 'Paket', päckchen: 'Päckchen', pck: 'Pck.', pkg: 'Pkg.', packung: 'Packung',
	stück: 'Stück', stk: 'Stück', scheibe: 'Scheibe', scheiben: 'Scheiben',
	zehe: 'Zehe', zehen: 'Zehen', zweig: 'Zweig', zweige: 'Zweige', spritzer: 'Spritzer', cm: 'cm'
};

const NUM = String.raw`(?:\d+\s+\d\/\d|\d+\/\d+|\d+(?:\.\d{3})+(?!\d)|\d+(?:[.,]\d+)?\s?[½⅓⅔¼¾⅛]?|[½⅓⅔¼¾⅛])`;
const AMOUNT = new RegExp(String.raw`^(?:ca\.?\s*|etwa\s+)?(${NUM})(?:\s*(?:-|–|bis)\s*(${NUM}))?\s*`, 'i');
const UNIT = new RegExp(String.raw`^(${Object.keys(UNITS).join('|')})\.?(?=[\s,(]|$)\s*`, 'i');

function toNumber(text: string): number {
	const t = text.trim();
	const mixed = t.match(/^(?:(\d+)\s+)?(\d+)\/(\d+)$/);
	if (mixed) return Number(mixed[1] ?? 0) + Number(mixed[2]) / Number(mixed[3]);
	const fraction = FRACTIONS[t.at(-1)!];
	if (fraction !== undefined) return Number(t.slice(0, -1).trim() || 0) + fraction;
	if (/^\d{1,3}(\.\d{3})+$/.test(t)) return Number(t.replaceAll('.', ''));
	return Number(t.replace(',', '.'));
}

export function parseIngredient(text: string): Ingredient {
	let rest = text.trim();
	const match = rest.match(AMOUNT);
	if (!match) return { amount: null, amountMax: null, unit: null, name: rest };

	const amount = toNumber(match[1]!);
	if (!Number.isFinite(amount)) return { amount: null, amountMax: null, unit: null, name: rest };

	rest = rest.slice(match[0].length);
	const unitMatch = rest.match(UNIT);
	if (unitMatch) rest = rest.slice(unitMatch[0].length);

	return {
		amount,
		amountMax: match[2] ? toNumber(match[2]) : null,
		unit: unitMatch ? UNITS[unitMatch[1]!.toLowerCase()]! : null,
		name: rest.trim()
	};
}

const decimal = new Intl.NumberFormat('de-DE', { maximumFractionDigits: 1 });

export function formatAmount(value: number): string {
	if (value >= 20) return decimal.format(Math.round(value));
	const whole = Math.floor(value + 0.02);
	const remainder = value - whole;
	if (Math.abs(remainder) < 0.03) return String(whole);
	for (const [sign, size] of Object.entries(FRACTIONS)) {
		if (Math.abs(remainder - size) < 0.03) return whole ? `${whole} ${sign}` : sign;
	}
	return new Intl.NumberFormat('de-DE', { maximumFractionDigits: value < 1 ? 2 : 1 }).format(value);
}

/** Rechnet eine Zutatenzeile um. Zeilen ohne Mengenangabe bleiben, wie sie sind. */
export function scaleIngredient(text: string, factor: number): string {
	if (factor === 1) return text;
	const { amount, amountMax, unit, name } = parseIngredient(text);
	if (amount === null) return text;
	const range = amountMax === null ? '' : ` bis ${formatAmount(amountMax * factor)}`;
	return [formatAmount(amount * factor) + range, unit, name].filter(Boolean).join(' ');
}

/** Einheiten, die sich beim Addieren ineinander umrechnen lassen. */
const BASE: Record<string, [unit: string, factor: number]> = {
	kg: ['g', 1000], l: ['ml', 1000], dl: ['ml', 100], cl: ['ml', 10]
};

/** Aufzählungen wie "Salz, Pfeffer, Muskat" sind auf dem Einkaufszettel drei Posten. */
function splitPlainList(text: string): string[] {
	if (/[\d½⅓⅔¼¾⅛()]/.test(text) || !text.includes(',')) return [text];
	const parts = text.split(/,|\bund\b/).map((p) => p.trim()).filter(Boolean);
	return parts.every((p) => p.split(/\s+/).length <= 2) ? parts : [text];
}

/** Erklärungen wie "(am besten vom Muskatkürbis)" weglassen, Mengen wie "(400 g)" behalten. */
const withoutRemarks = (text: string) => text.replace(/\s*\([^()\d]*\)/g, '').trim() || text;

export interface ShoppingSource {
	title: string;
	ingredients: string[];
	factor: number;
}

export function buildShoppingList(
	sources: ShoppingSource[],
	checkedKeys: ReadonlySet<string> = new Set()
): ShoppingItem[] {
	const items = new Map<
		string,
		{ name: string; unit: string | null; min: number | null; max: number | null; recipes: Set<string> }
	>();

	for (const source of sources) {
		for (const line of source.ingredients.map(withoutRemarks).flatMap(splitPlainList)) {
			const parsed = parseIngredient(line);
			const [unit, toBase] = BASE[parsed.unit ?? ''] ?? [parsed.unit, 1];
			const name = parsed.name || line;
			const key = `${name.toLowerCase()}|${parsed.amount === null ? '' : (unit ?? 'x')}`;
			const factor = source.factor * toBase;

			let item = items.get(key);
			if (!item) {
				item = { name, unit, min: null, max: null, recipes: new Set() };
				items.set(key, item);
			}
			if (parsed.amount !== null) {
				item.min = (item.min ?? 0) + parsed.amount * factor;
				item.max = (item.max ?? 0) + (parsed.amountMax ?? parsed.amount) * factor;
			}
			item.recipes.add(source.title);
		}
	}

	return [...items]
		.map(([key, { name, unit, min, max, recipes }]) => {
			let text = name;
			if (min !== null && max !== null) {
				const big = (unit === 'g' || unit === 'ml') && min >= 1000;
				const scale = big ? 1000 : 1;
				const shownUnit = big ? (unit === 'g' ? 'kg' : 'l') : unit;
				const range = max > min ? ` bis ${formatAmount(max / scale)}` : '';
				text = [formatAmount(min / scale) + range, shownUnit, name].filter(Boolean).join(' ');
			}
			return { key, name, text, recipes: [...recipes], checked: checkedKeys.has(key) };
		})
		.sort((a, b) => a.name.localeCompare(b.name, 'de'))
		.map(({ name: _, ...item }) => item);
}
