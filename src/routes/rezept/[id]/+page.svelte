<script lang="ts">
	import { action, inPlace } from '#lib/action.ts';
	import Cover from '#lib/Cover.svelte';
	import DayPicker from '#lib/DayPicker.svelte';
	import Plate from '#lib/Plate.svelte';
	import { dayAndMonth, weekdayLong } from '#lib/dates.ts';
	import { scaleIngredient } from '#lib/ingredients.ts';
	import { sourceLabel } from '#lib/sources.ts';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	const recipe = $derived(data.recipe);

	// Ohne Angabe im Rezept lässt sich nur vervielfachen, nicht auf Portionen rechnen.
	const base = $derived(recipe.servings ?? 1);
	let chosen = $state<number | null>(null);
	const servings = $derived(chosen ?? base);
	const unit = $derived(recipe.servings ? (servings === 1 ? 'Portion' : 'Portionen') : '× Rezept');

	// Damit auch "Aprikosenschnetzelpfanne" in eine Zeile passt.
	const longestWord = $derived(Math.max(...recipe.title.split(/[\s-]+/).map((word) => word.length)));

	const step = (by: number) => (chosen = Math.min(50, Math.max(1, servings + by)));
</script>

<svelte:head>
	<title>{recipe.title} – Küchenbon</title>
</svelte:head>

<Cover>
	<div class="served">
		<div class="name" style:--letters={longestWord}>
			<h1>{recipe.title}</h1>
			{#if recipe.duration}<p>Dauer: {recipe.duration}</p>{/if}
		</div>
		<!-- Der Teller steht über die Tischkante hinaus. -->
		<div class="plate no-print"><Plate title={recipe.title} ingredients={recipe.ingredients} cutlery={recipe.saved} /></div>
	</div>
</Cover>

<main class="page">
	<section class="panel" aria-labelledby="ingredients">
		<h2 id="ingredients">Zutaten</h2>
		<div class="servings">
			<button aria-label="Weniger" disabled={servings <= 1} onclick={() => step(-1)}>−</button>
			<output aria-live="polite"><strong>{servings}</strong> {unit}</output>
			<button aria-label="Mehr" disabled={servings >= 50} onclick={() => step(1)}>+</button>
		</div>
		<ul>
			{#each recipe.ingredients as line}
				<li>{scaleIngredient(line, servings / base)}</li>
			{/each}
		</ul>

		<div class="actions">
			{#if recipe.plannedDays.length}
				<p class="planned">
					Eingeplant für {recipe.plannedDays
						.map((day) => `${weekdayLong(day)}, ${dayAndMonth(day)}`)
						.join(' und ')}
				</p>
			{/if}
			<DayPicker {recipe} servings={recipe.servings && chosen} />
			<form method="post" action={action(recipe.saved ? 'remove' : 'save')} use:inPlace>
				<input type="hidden" name="id" value={recipe.id} />
				{#if recipe.saved}
					<button class="link">Aus der Sammlung entfernen</button>
				{:else}
					<button class="button">Speichern</button>
				{/if}
			</form>
		</div>
	</section>

	<section class="steps" aria-labelledby="steps">
		<h2 id="steps">Zubereitung</h2>
		{#if recipe.steps.length}
			<ol>
				{#each recipe.steps as text}
					<li>{text}</li>
				{/each}
			</ol>
		{:else}
			<p>Die Zubereitung steht nur auf der Originalseite.</p>
		{/if}
		<p class="source">
			Quelle: <a href={recipe.url} rel="noreferrer">{sourceLabel(recipe)}</a>{recipe.license
				? `, Lizenz ${recipe.license}`
				: ''}
		</p>
	</section>
</main>

<style>
	.served {
		display: grid;
		grid-template-columns: minmax(0, 1fr) minmax(0, 30rem);
		align-items: center;
		gap: 1rem 2rem;
	}

	.name {
		container-type: inline-size;
	}

	h1 {
		font-size: min(clamp(2.75rem, 7vw, 5.75rem), 100cqi / var(--letters) / 0.56);
	}

	.name p {
		margin-top: 1rem;
		font-size: 1.375rem;
		font-weight: 600;
	}

	.plate {
		position: relative;
		margin-block: -2rem -6.5rem;
	}

	main {
		display: grid;
		grid-template-columns: minmax(19rem, 5fr) minmax(0, 7fr);
		gap: 2.5rem clamp(2rem, 5vw, 4rem);
		align-items: start;
		padding-top: 5rem;
	}

	.panel {
		padding: 1.75rem 2rem 2rem;
	}

	.servings {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 1rem;
		margin-block: 1rem 0.5rem;
		padding: 0.375rem;
		border-radius: 1.75rem;
		background: var(--table);
	}

	.servings button {
		width: 2.75rem;
		height: 2.75rem;
		border-radius: 50%;
		background: var(--white);
		font-size: 1.5rem;
		line-height: 1;
	}

	.servings button:hover:not(:disabled) {
		background: var(--green);
		color: var(--white);
	}

	.servings button:disabled {
		opacity: 0.4;
		cursor: default;
	}

	.servings strong {
		font-size: 1.5rem;
		font-weight: 800;
	}

	.panel li {
		padding-block: 0.5rem;
		border-bottom: var(--rule);
	}

	.actions {
		display: grid;
		gap: 1.25rem;
		margin-top: 1.75rem;
	}

	.actions .button {
		width: 100%;
	}

	.planned {
		font-weight: 600;
	}

	.steps ol {
		counter-reset: step;
		margin-top: 0.75rem;
	}

	.steps li {
		display: grid;
		grid-template-columns: 2.75rem minmax(0, 60ch);
		gap: 1.25rem;
		padding-block: 0.75rem;
		font-size: 1.25rem;
		line-height: 1.45;
		counter-increment: step;
	}

	/* Jeder Schritt ein kleiner Teller. */
	.steps li::before {
		content: counter(step);
		display: grid;
		place-items: center;
		width: 2.75rem;
		height: 2.75rem;
		margin-top: -0.375rem;
		border: 3px solid #7fbe7a;
		border-radius: 50%;
		background: var(--white);
		font-weight: 700;
	}

	.source {
		margin-top: 2rem;
	}

	@media (max-width: 52rem) {
		.served {
			grid-template-columns: minmax(0, 1fr);
		}

		.plate {
			justify-self: center;
			width: min(100%, 20rem);
			margin-top: 0;
		}

		main {
			grid-template-columns: minmax(0, 1fr);
			padding-top: 4.5rem;
		}

		.panel {
			padding: 1.5rem 1.25rem;
		}

		.steps li {
			gap: 0.875rem;
			font-size: 1.125rem;
		}
	}

	@media print {
		.served {
			display: block;
		}

		main {
			padding-top: 0;
		}

		.panel {
			padding: 0;
		}

		.actions,
		.servings button {
			display: none;
		}
	}
</style>
