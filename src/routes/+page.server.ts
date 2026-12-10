import { fail, redirect } from '@sveltejs/kit';
import { mondayOf, today } from '#lib/dates.ts';
import { recipeActions } from '#lib/server/forms.ts';
import { FetchError } from '#lib/server/http.ts';
import { importLink, searchOnline, store, type OnlineResult } from '#lib/server/index.ts';
import { toTerms } from '#lib/server/store.ts';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = ({ url }) => {
	const query = (url.searchParams.get('q') ?? '').trim().slice(0, 500);
	const link = /^https?:\/\/\S+$/i.test(query) ? query : null;
	const terms = link ? [] : toTerms(query).slice(0, 8);
	const online: OnlineResult | Promise<OnlineResult> | null = terms.some((t) => t.length >= 3)
		? searchOnline(terms)
		: null;

	return {
		query,
		link,
		terms,
		collection: link ? [] : store().collection(terms),
		online,
		week: store().weekDishes(mondayOf(today()))
	};
};

export const actions: Actions = {
	...recipeActions,

	import: async ({ request }) => {
		const link = String((await request.formData()).get('link') ?? '');
		let id: number;
		try {
			id = await importLink(link);
		} catch (error) {
			if (error instanceof FetchError) return fail(422, { link, message: error.message });
			throw error;
		}
		redirect(303, `/rezept/${id}`);
	}
};
