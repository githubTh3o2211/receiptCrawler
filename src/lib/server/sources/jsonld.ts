import { DomUtils, parseDocument } from 'htmlparser2';
import type { RecipeDraft } from '../../types.ts';

/**
 * Fast jede Rezeptseite hinterlegt ihr Rezept maschinenlesbar nach schema.org, für Suchmaschinen.
 * Das ist stabiler als das HTML abzulesen: ein neues Seitenlayout ändert daran nichts.
 */

type Json = Record<string, unknown>;

const isObject = (value: unknown): value is Json =>
	typeof value === 'object' && value !== null && !Array.isArray(value);

const asArray = (value: unknown): unknown[] =>
	Array.isArray(value) ? value : value === undefined || value === null ? [] : [value];

/** Manche Seiten schreiben HTML in ihre JSON-Felder, gern auch doppelt kodiert ("&amp;uuml;"). */
function plain(value: unknown): string {
	if (typeof value !== 'string' && typeof value !== 'number') return '';
	let text = String(value);
	for (let i = 0; i < 2; i++) {
		text = DomUtils.textContent(parseDocument(text.replace(/<(?:br|\/p|\/li)\b[^>]*>/gi, ' ')));
	}
	return text.replace(/\s+/g, ' ').trim();
}

function findRecipe(node: unknown, depth = 0): Json | undefined {
	if (depth > 8) return undefined;
	if (Array.isArray(node)) {
		for (const child of node) {
			const found = findRecipe(child, depth + 1);
			if (found) return found;
		}
	} else if (isObject(node)) {
		if (asArray(node['@type']).includes('Recipe')) return node;
		return findRecipe(node['@graph'], depth + 1) ?? findRecipe(node['mainEntity'], depth + 1);
	}
	return undefined;
}

function toSteps(node: unknown): string[] {
	if (typeof node === 'string') {
		return node.split(/\n+|<\/(?:p|li)>/i).map(plain).filter(Boolean);
	}
	return asArray(node).flatMap((step) => {
		if (!isObject(step)) return typeof step === 'string' ? toSteps(step) : [];
		if (step.itemListElement) return toSteps(step.itemListElement);
		return plain(step.text ?? step.name) || [];
	});
}

/** ISO-8601-Dauer: aus "PT1H30M" wird "1 Std. 30 Min." */
export function formatDuration(iso: unknown): string | null {
	const match =
		typeof iso === 'string' &&
		iso.match(/^P(?:(\d+)D)?(?:T(?:(\d+)H)?(?:(\d+)M)?(?:[\d.]+S)?)?$/);
	if (!match) return null;

	const total = Number(match[1] ?? 0) * 1440 + Number(match[2] ?? 0) * 60 + Number(match[3] ?? 0);
	const hours = Math.floor(total / 60);
	const minutes = total % 60;
	return [hours && `${hours} Std.`, minutes && `${minutes} Min.`].filter(Boolean).join(' ') || null;
}

function toServings(value: unknown): number | null {
	for (const entry of asArray(value)) {
		const number = Number(String(entry).match(/\d+/)?.[0]);
		if (number > 0 && number < 100) return number;
	}
	return null;
}

export function parseJsonLd(html: string, url: string): RecipeDraft | null {
	const scripts = DomUtils.getElementsByTagName('script', parseDocument(html)).filter((el) =>
		el.attribs.type?.toLowerCase().startsWith('application/ld+json')
	);

	for (const script of scripts) {
		let data: unknown;
		try {
			data = JSON.parse(DomUtils.textContent(script));
		} catch {
			continue; // kaputtes JSON ist auf fremden Seiten normal, vielleicht passt der nächste Block
		}

		const recipe = findRecipe(data);
		if (!recipe) continue;

		const title = plain(recipe.name);
		const ingredients = asArray(recipe.recipeIngredient ?? recipe.ingredients).map(plain).filter(Boolean);
		if (!title || !ingredients.length) continue;

		return {
			source: 'link',
			sourceId: url,
			url,
			title,
			servings: toServings(recipe.recipeYield),
			duration: formatDuration(recipe.totalTime) ?? formatDuration(recipe.cookTime),
			license: null,
			ingredients,
			steps: toSteps(recipe.recipeInstructions)
		};
	}
	return null;
}
