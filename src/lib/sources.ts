import type { Recipe } from './types.ts';

export function sourceLabel({ source, url }: Pick<Recipe, 'source' | 'url'>): string {
	if (source === 'wikibooks') return 'Wikibooks-Kochbuch';
	return new URL(url).hostname.replace(/^www\./, '');
}
