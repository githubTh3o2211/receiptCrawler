<script lang="ts">
	import { action, inPlace } from '#lib/action.ts';
	import DayPicker from '#lib/DayPicker.svelte';
	import Plate from '#lib/Plate.svelte';
	import { today, weekdayLong, weekdayShort } from '#lib/dates.ts';
	import { parseIngredient } from '#lib/ingredients.ts';
	import type { Recipe } from '#lib/types.ts';

	let {
		recipe,
		terms = [],
		onchange
	}: { recipe: Recipe; terms?: string[]; onchange?: (id: number) => void } = $props();

	let planning = $state(false);

	const names = $derived(
		recipe.ingredients.map((line) => (parseIngredient(line).name || line).replace(/\s*\([^)]*\)/g, ''))
	);

	const matches = $derived(terms.filter((t) => names.join('\n').toLowerCase().includes(t)).length);

	/** Zerlegt einen Text so, dass die Suchbegriffe hervorgehoben werden können. */
	function pieces(text: string): string[] {
		if (!terms.length) return [text];
		const pattern = terms.map((t) => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|');
		return text.split(new RegExp(`(${pattern})`, 'gi'));
	}

	const meta = $derived(
		[
			terms.length > 1 && `${matches} von ${terms.length} Zutaten`,
			recipe.servings && `${recipe.servings} Portionen`,
			recipe.duration
		].filter(Boolean)
	);

	const planned = $derived.by(() => {
		const [first, ...more] = recipe.plannedDays;
		if (!first) return null;
		if (more.length) return `${recipe.plannedDays.map(weekdayShort).join(', ')} geplant`;
		return `${first === today() ? 'Heute' : weekdayLong(first)} geplant`;
	});
</script>

{#snippet marked(text: string)}
	{#each pieces(text) as piece, i}{#if i % 2}<mark>{piece}</mark>{:else}{piece}{/if}{/each}
{/snippet}

<li>
	<div class="plate"><Plate title={recipe.title} ingredients={recipe.ingredients} cutlery={recipe.saved} /></div>

	<div class="text">
		<h3><a href="/rezept/{recipe.id}">{recipe.title}</a></h3>
		<p class="ingredients">{@render marked(names.join(', '))}</p>
		{#if meta.length}
			<p class="meta">
				{#each meta as entry}<span>{entry}</span>{/each}
			</p>
		{/if}

		<div class="actions">
			{#if recipe.saved}
				<button class="button" aria-expanded={planning} onclick={() => (planning = !planning)}>
					{planned ?? 'Einplanen'}
				</button>
				<form method="post" action={action('remove')} use:inPlace={() => onchange?.(recipe.id)}>
					<input type="hidden" name="id" value={recipe.id} />
					<button class="link" aria-label="{recipe.title} entfernen">Entfernen</button>
				</form>
			{:else}
				<form method="post" action={action('save')} use:inPlace={() => onchange?.(recipe.id)}>
					<input type="hidden" name="id" value={recipe.id} />
					<button class="button quiet" aria-label="{recipe.title} speichern">Speichern</button>
				</form>
			{/if}
		</div>

		{#if planning}
			<div class="picker">
				<DayPicker {recipe} onplan={() => ((planning = false), onchange?.(recipe.id))} />
			</div>
		{/if}
	</div>
</li>

<style>
	li {
		position: relative;
		display: grid;
		justify-items: center;
		align-content: start;
		gap: 0.5rem;
		text-align: center;
	}

	.plate {
		width: 100%;
		max-width: 20rem;
	}

	.text {
		display: grid;
		justify-items: center;
		width: 100%;
		min-width: 0;
	}

	h3 {
		max-width: 100%;
		hyphens: auto;
	}

	h3 a {
		text-decoration: none;
	}

	/* Auch ein Klick auf den Teller öffnet das Rezept. */
	h3 a::after {
		content: '';
		position: absolute;
		inset: 0;
	}

	h3 a:hover {
		text-decoration: underline;
		text-decoration-thickness: 3px;
	}

	.ingredients {
		display: -webkit-box;
		margin-top: 0.25rem;
		max-width: 34ch;
		overflow: hidden;
		-webkit-line-clamp: 2;
		line-clamp: 2;
		-webkit-box-orient: vertical;
	}

	.meta {
		display: flex;
		flex-wrap: wrap;
		justify-content: center;
		gap: 0 1rem;
		margin-top: 0.25rem;
		font-size: 1rem;
		color: var(--green-light);
	}

	mark {
		background: none;
		color: inherit;
		font-weight: 700;
		text-decoration: underline 2px;
		text-underline-offset: 0.18em;
	}

	.actions,
	.picker {
		position: relative;
		z-index: 1;
	}

	.actions {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: center;
		gap: 0.25rem 1rem;
		margin-top: 0.875rem;
	}

	.picker {
		margin-top: 0.75rem;
	}

	/* Am Handy steht der Teller neben dem Text, sonst nimmt die Liste kein Ende. */
	@media (max-width: 40rem) {
		li {
			grid-template-columns: 7.5rem minmax(0, 1fr);
			gap: 0.875rem;
			justify-items: start;
			text-align: left;
		}

		.text {
			justify-items: start;
		}

		h3 {
			font-size: 1.375rem;
		}

		.meta,
		.actions {
			justify-content: flex-start;
		}
	}
</style>
