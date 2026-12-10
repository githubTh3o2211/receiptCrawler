export type Source = 'wikibooks' | 'link';

/** Ein Rezept, wie es eine Quelle liefert: noch ohne Datenbank-ID. */
export interface RecipeDraft {
	source: Source;
	/** Eindeutig innerhalb der Quelle: Seiten-ID oder URL. */
	sourceId: string;
	url: string;
	title: string;
	servings: number | null;
	duration: string | null;
	license: string | null;
	ingredients: string[];
	steps: string[];
}

export interface Recipe extends RecipeDraft {
	id: number;
	saved: boolean;
	/** Tage ab heute (JJJJ-MM-TT), für die das Rezept eingeplant ist. */
	plannedDays: string[];
}

export interface PlanEntry {
	id: number;
	day: string;
	servings: number | null;
	recipe: Recipe;
}

export interface ShoppingItem {
	key: string;
	text: string;
	recipes: string[];
	checked: boolean;
}
