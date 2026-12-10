import { addDays, isoWeek, today, weekDays, weekRange } from '#lib/dates.ts';
import { idFrom, mondayFrom } from '#lib/server/forms.ts';
import { store } from '#lib/server/index.ts';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = ({ url }) => {
	const monday = mondayFrom(url, today());
	const entries = store().week(monday);

	return {
		week: isoWeek(monday),
		range: weekRange(monday),
		previous: addDays(monday, -7),
		next: addDays(monday, 7),
		today: today(),
		days: weekDays(monday).map((day) => ({
			day,
			entries: entries.filter((entry) => entry.day === day)
		})),
		shopping: store().shoppingList(monday)
	};
};

export const actions: Actions = {
	unplan: async ({ request }) => {
		store().unplan(idFrom(await request.formData(), 'plan'));
	},

	check: async ({ request, url }) => {
		const data = await request.formData();
		const key = String(data.get('key') ?? '').slice(0, 500);
		store().setChecked(mondayFrom(url, today()), key, data.get('checked') === 'true');
	}
};
