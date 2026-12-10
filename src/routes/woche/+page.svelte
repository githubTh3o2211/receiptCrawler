<script lang="ts">
	import { action, inPlace } from '#lib/action.ts';
	import Cover from '#lib/Cover.svelte';
	import Plate from '#lib/Plate.svelte';
	import { dayAndMonth, weekdayLong } from '#lib/dates.ts';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	const left = $derived(data.shopping.filter((item) => !item.checked).length);
</script>

<svelte:head>
	<title>Woche {data.week} – Küchenbon</title>
</svelte:head>

<Cover>
	<div class="heading">
		<h1>Woche {data.week}</h1>
		<p>{data.range}</p>
		<div class="jump no-print">
			<a href="?ab={data.previous}">Woche davor</a>
			<a href="?ab={data.next}">Woche danach</a>
		</div>
	</div>
</Cover>

<main>
	<!-- Die Tafel: pro Tag ein Platz. -->
	<section class="band no-print" aria-label="Wochenplan">
		<div>
			<ol class="table">
				{#each data.days as { day, entries } (day)}
					<li class:today={day === data.today} class:past={day < data.today}>
						<div class="day">
							<h2>{weekdayLong(day)}</h2>
							<p>{day === data.today ? 'heute' : dayAndMonth(day)}</p>
						</div>
						<div class="dishes">
							{#each entries as { id, servings, recipe } (id)}
								<article>
									<div class="plate"><Plate title={recipe.title} ingredients={recipe.ingredients} /></div>
									<div>
										<h3><a href="/rezept/{recipe.id}">{recipe.title}</a></h3>
										{#if servings ?? recipe.servings}<p>{servings ?? recipe.servings} Portionen</p>{/if}
										<form method="post" action={action('unplan')} use:inPlace>
											<input type="hidden" name="plan" value={id} />
											<button class="link" aria-label="{recipe.title} am {weekdayLong(day)} abräumen">
												Abräumen
											</button>
										</form>
									</div>
								</article>
							{:else}
								{#if day < data.today}
									<span class="plate seat"></span>
								{:else}
									<a class="plate seat" href="/" aria-label="Rezept für {weekdayLong(day)} suchen">frei</a>
								{/if}
							{/each}
						</div>
					</li>
				{/each}
			</ol>
		</div>
	</section>

	<div class="page">
		<section class="list panel" aria-labelledby="shopping">
			<header>
				<h2 id="shopping">Einkaufszettel</h2>
				{#if data.shopping.length}
					<p aria-live="polite">
						{left ? `Noch ${left} von ${data.shopping.length}` : 'Alles im Korb'}
					</p>
					<button class="button quiet no-print" onclick={() => print()}>Drucken</button>
				{/if}
			</header>

			{#if data.shopping.length}
				<ul>
					{#each data.shopping as { key, text, recipes, checked } (key)}
						<li>
							<form method="post" action={action('check')} use:inPlace>
								<input type="hidden" name="key" value={key} />
								<button name="checked" value={String(!checked)} aria-pressed={checked}>
									<span class="box" aria-hidden="true">
										<svg viewBox="0 0 24 24"><path d="M6 12.5l4 4.5L18 8" /></svg>
									</span>
									<span class="item">{text}</span>
									<span class="for">{recipes.join(', ')}</span>
								</button>
							</form>
						</li>
					{/each}
				</ul>
			{:else}
				<p>
					Plane ein Rezept für einen Tag ein, dann stehen die Zutaten hier.
					<a href="/">Rezept suchen</a>
				</p>
			{/if}
		</section>
	</div>
</main>

<style>
	.heading {
		display: flex;
		flex-wrap: wrap;
		align-items: baseline;
		gap: 0.5rem 1.5rem;
	}

	.heading p {
		font-size: 1.375rem;
		font-weight: 600;
	}

	.jump {
		display: flex;
		flex-wrap: wrap;
		gap: 0.5rem;
		margin-left: auto;
	}

	.jump a {
		display: grid;
		align-items: center;
		min-height: 2.75rem;
		padding-inline: 1.125rem;
		border: 2px solid var(--green);
		border-radius: 1.375rem;
		background: var(--white);
		font-weight: 600;
		text-decoration: none;
	}

	.jump a:hover {
		text-decoration: underline;
	}

	.table {
		display: grid;
		grid-template-columns: repeat(7, minmax(0, 1fr));
		gap: 1.25rem;
		text-align: center;
	}

	.table h2 {
		font-size: 1.375rem;
	}

	.day {
		margin-bottom: 1rem;
	}

	.today h2 {
		text-decoration: underline 4px var(--butter);
		text-underline-offset: 0.2em;
		text-decoration-skip-ink: none;
	}

	.past .day {
		color: #a9c6b4;
	}

	.past h2 {
		font-weight: 400;
	}

	.dishes {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: 1.5rem;
	}

	.plate {
		margin-bottom: 0.625rem;
	}

	article h3 {
		font-size: 1.0625rem;
		font-weight: 600;
		hyphens: auto;
	}

	article a {
		text-decoration: none;
	}

	article a:hover {
		text-decoration: underline;
	}

	article p {
		margin-top: 0.25rem;
		font-size: 1rem;
	}

	.list {
		padding: 1.75rem clamp(1.25rem, 3vw, 2.5rem) 2.5rem;
	}

	.list header {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.5rem 1.5rem;
		margin-bottom: 1rem;
	}

	.list header .button {
		margin-left: auto;
	}

	.list ul {
		columns: 2 24rem;
		column-gap: 3.5rem;
	}

	.list li {
		break-inside: avoid;
		border-bottom: var(--rule);
	}

	.list li button {
		display: grid;
		grid-template-columns: 1.75rem minmax(0, 1fr);
		gap: 0 0.875rem;
		align-items: start;
		width: 100%;
		min-height: 3rem;
		padding-block: 0.5rem;
		text-align: left;
	}

	.box {
		width: 1.75rem;
		height: 1.75rem;
		border: 2px solid var(--green);
		border-radius: 50%;
	}

	.box svg {
		display: block;
		fill: none;
		stroke: var(--white);
		stroke-width: 3;
		stroke-linecap: round;
		stroke-linejoin: round;
		visibility: hidden;
	}

	[aria-pressed='true'] .box {
		background: var(--green);
	}

	[aria-pressed='true'] .box svg {
		visibility: visible;
	}

	li button:hover .box {
		background: #cfe6c8;
	}

	li button[aria-pressed='true']:hover .box {
		background: var(--green-light);
	}

	.for {
		grid-column: 2;
		font-size: 0.9375rem;
		line-height: 1.3;
		color: var(--green-light);
	}

	[aria-pressed='true'] .item {
		text-decoration: line-through 2px;
	}

	@media (max-width: 64rem) {
		.jump {
			margin-left: 0;
		}

		.table h2 {
			font-size: 1.1875rem;
		}

		.day p {
			font-size: 1rem;
		}

		.table {
			grid-template-columns: minmax(0, 1fr);
			gap: 1rem;
			text-align: left;
		}

		.table > li {
			display: grid;
			grid-template-columns: 6.5rem minmax(0, 1fr);
			align-items: center;
			gap: 0 1rem;
		}

		.day {
			margin: 0;
		}

		.dishes {
			gap: 0.75rem;
		}

		article {
			display: grid;
			grid-template-columns: 4rem minmax(0, 1fr);
			align-items: center;
			gap: 0.875rem;
		}

		.plate {
			width: 4rem;
			margin: 0;
		}

		article p {
			margin: 0;
		}
	}

	@media print {
		.list {
			padding: 0;
		}

		.for {
			display: none;
		}

		[aria-pressed='true'] .box {
			background: none;
		}

		.box svg {
			stroke: var(--green);
		}
	}
</style>
