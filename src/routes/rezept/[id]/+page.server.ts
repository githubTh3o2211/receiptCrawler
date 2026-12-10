import { error } from '@sveltejs/kit';
import { recipeActions } from '#lib/server/forms.ts';
import { store } from '#lib/server/index.ts';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = ({ params }) => {
	const recipe = /^\d{1,9}$/.test(params.id) ? store().get(Number(params.id)) : undefined;
	if (!recipe) error(404, 'Dieses Rezept gibt es nicht');
	return { recipe };
};

export const actions: Actions = recipeActions;
