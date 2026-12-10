import { error } from '@sveltejs/kit';
import { isDay, mondayOf } from '../dates.ts';
import { store } from './index.ts';

/** Formularfelder prüfen. Ungültige Werte kommen nicht aus der Oberfläche, deshalb schlicht Fehler 400. */
export function idFrom(data: FormData, field = 'id'): number {
	const id = Number(data.get(field));
	if (!Number.isSafeInteger(id) || id < 1) error(400, 'Ungültige Angabe');
	return id;
}

export function dayFrom(data: FormData): string {
	const day = String(data.get('day') ?? '');
	if (!isDay(day)) error(400, 'Ungültiger Tag');
	return day;
}

export function mondayFrom(url: URL, fallback: string): string {
	const day = url.searchParams.get('ab') ?? '';
	return mondayOf(isDay(day) ? day : fallback);
}

type Event = { request: Request };

/** Was man mit einem Rezept tun kann, gleich ob in der Liste oder auf seiner Seite. */
export const recipeActions = {
	save: async ({ request }: Event) => {
		store().save(idFrom(await request.formData()));
	},
	remove: async ({ request }: Event) => {
		store().remove(idFrom(await request.formData()));
	},
	plan: async ({ request }: Event) => {
		const data = await request.formData();
		const id = idFrom(data);
		if (!store().get(id)) error(404, 'Dieses Rezept gibt es nicht');
		const servings = Number(data.get('servings'));
		store().plan(id, dayFrom(data), servings > 0 && servings < 100 ? Math.round(servings) : null);
	}
};
