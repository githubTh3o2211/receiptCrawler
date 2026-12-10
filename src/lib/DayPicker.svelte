<script lang="ts">
	import { action, inPlace } from '#lib/action.ts';
	import { addDays, dayAndMonth, today, weekdayLong, weekdayShort } from '#lib/dates.ts';
	import type { Recipe } from '#lib/types.ts';

	let {
		recipe,
		servings = null,
		onplan
	}: { recipe: Recipe; servings?: number | null; onplan?: () => void } = $props();

	// Immer die nächsten sieben Tage: am Samstag will niemand den vergangenen Montag planen.
	const days = Array.from({ length: 7 }, (_, i) => addDays(today(), i));
</script>

<form method="post" action={action('plan')} use:inPlace={onplan}>
	<input type="hidden" name="id" value={recipe.id} />
	{#if servings}<input type="hidden" name="servings" value={servings} />{/if}
	<p>Wann kochst du es?</p>
	<div class="days">
		{#each days as day, i (day)}
			<button
				name="day"
				value={day}
				class:planned={recipe.plannedDays.includes(day)}
				aria-label="Für {weekdayLong(day)}, {dayAndMonth(day)} einplanen{recipe.plannedDays.includes(day)
					? ' (schon eingeplant)'
					: ''}"
			>
				{i === 0 ? 'Heute' : weekdayShort(day)}
			</button>
		{/each}
	</div>
</form>

<style>
	p {
		margin-bottom: 0.5rem;
		font-weight: 600;
	}

	.days {
		display: flex;
		flex-wrap: wrap;
		gap: 0.375rem;
	}

	button {
		min-width: 2.75rem;
		min-height: 2.75rem;
		padding-inline: 0.5rem;
		border-radius: 1.375rem;
		background: var(--white);
		box-shadow: inset 0 0 0 2px var(--green);
		font-weight: 600;
	}

	button:hover {
		background: var(--green);
		color: var(--white);
	}

	.planned {
		background: var(--butter);
	}
</style>
