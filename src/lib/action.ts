import { applyAction, enhance } from '$app/forms';
import { refreshAll } from '$app/navigation';
import { page } from '$app/state';

/**
 * Adresse einer Formularaktion, die Suche oder Woche in der Adresszeile behält.
 * Ein bloßes "?/save" würde "?q=Kürbis" überschreiben, und man landete auf der leeren Startseite.
 */
export function action(name: string): string {
	const params = new URLSearchParams([...page.url.searchParams].filter(([key]) => !key.startsWith('/')));
	return `?/${name}${params.size ? `&${params}` : ''}`;
}

/**
 * Formular ohne Seitenwechsel. Anders als das übliche "update()" von SvelteKit lässt es Scrollposition
 * und Fokus, wo sie sind: Wer in der Mitte der Liste speichert, bleibt in der Mitte der Liste.
 */
export function inPlace(form: HTMLFormElement, onsubmit?: () => void) {
	return enhance(form, () => {
		const row = form.closest('li');
		onsubmit?.();
		return async ({ result }) => {
			if (result.type !== 'success') return applyAction(result);
			await refreshAll();
			// Aus "Speichern" ist ein anderer Knopf geworden: für die Tastatur dort weitermachen.
			if (document.activeElement === document.body) {
				row?.querySelector('button')?.focus({ preventScroll: true });
			}
		};
	});
}
