<script lang="ts">
	import { onMount } from 'svelte';
	import { enhance } from '$app/forms';
	import { action } from '#lib/action.ts';
	import { goto } from '$app/navigation';
	import Cover from '#lib/Cover.svelte';
	import Plate from '#lib/Plate.svelte';
	import RecipeCard from '#lib/RecipeCard.svelte';
	import { today, weekdayLong } from '#lib/dates.ts';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();

	// svelte-ignore state_referenced_locally
	let query = $state(data.query);
	let timer: ReturnType<typeof setTimeout>;
	let field: HTMLInputElement;

	// Gleich lostippen können. Am Handy nicht, dort ginge sonst sofort die Tastatur auf.
	onMount(() => {
		if (!query && matchMedia('(pointer: fine)').matches) field.focus({ preventScroll: true });
	});

	/** Sucht, sobald kurz nichts mehr getippt wird. */
	function typed() {
		clearTimeout(timer);
		timer = setTimeout(() => {
			const q = query.trim();
			if (q === data.query) return;
			const target = q ? `/?q=${encodeURIComponent(q)}` : '/';
			// Nur der erste Suchschritt kommt in den Verlauf, nicht jeder Buchstabe.
			goto(target, { reset: false, replace: data.query !== '' });
		}, 450);
	}

	// Zurück-Taste und Beispiel-Links ändern die Adresse ohne Tippen.
	$effect(() => {
		query = data.query;
	});

	/*
	 * Was gerade eben gespeichert wurde, bleibt an seinem Platz und bekommt nur Besteck.
	 * Erst die nächste Suche sortiert neu.
	 */
	let touched = $state.raw<{ query: string; ids: Set<number> }>({ query: '', ids: new Set() });
	const pinned = $derived(touched.query === data.query ? touched.ids : new Set<number>());

	function touch(id: number) {
		touched = { query: data.query, ids: new Set([...pinned, id]) };
	}

	const collection = $derived(data.online ? data.collection.filter((r) => !pinned.has(r.id)) : data.collection);
	const planned = $derived(data.week.some((d) => d.dishes.length));
	const examples = [
		{ query: 'Kürbis', title: 'Kürbissuppe', ingredients: ['Sahne', 'Petersilie'] },
		{ query: 'Linsen', title: 'Linseneintopf', ingredients: ['Möhren', 'Kartoffeln', 'Speck'] },
		{ query: 'Nudeln', title: 'Nudeln mit Tomaten', ingredients: ['Basilikum', 'Parmesan'] },
		{ query: 'Äpfel', title: 'Apfelkuchen', ingredients: ['Rosinen', 'Mandeln'] }
	];
</script>

<svelte:head>
	<title>{data.query ? `${data.query} – Küchenbon` : 'Küchenbon'}</title>
</svelte:head>

<Cover>
	<h1>Was kommt auf den Tisch?</h1>
	<form class="search no-print" method="get" action="/" role="search" onsubmit={() => clearTimeout(timer)}>
		<label class="visually-hidden" for="q">Zutat, Gericht oder Link zu einem Rezept</label>
		<input
			id="q"
			bind:this={field}
			name="q"
			type="search"
			placeholder="Zutat, Gericht oder Link"
			autocomplete="off"
			spellcheck="false"
			enterkeyhint="search"
			maxlength="500"
			class:long={query.length > 24}
			bind:value={query}
			oninput={typed}
		/>
		<button>Suchen</button>
	</form>
</Cover>

<main>
	<div class="page results">
		{#if data.link}
			<section>
				<h2>Rezept von {URL.parse(data.link)?.hostname.replace(/^www\./, '') ?? 'diesem Link'}</h2>
				{#if form?.message && form.link === data.link}
					<p class="notice" role="alert">{form.message}</p>
				{/if}
				<form class="import panel" method="post" action={action('import')} use:enhance>
					<input type="hidden" name="link" value={data.link} />
					<p>{data.link}</p>
					<button class="button">Holen und speichern</button>
				</form>
			</section>
		{:else}
			{#if collection.length}
				<section>
					<h2>{data.query ? 'In deiner Sammlung' : 'Deine Sammlung'}</h2>
					<ul class="dishes">
						{#each collection as recipe (recipe.id)}
							<RecipeCard {recipe} terms={data.terms} onchange={data.online ? touch : undefined} />
						{/each}
					</ul>
				</section>
			{/if}

			{#if data.online}
				<section>
					{#await data.online}
						<h2 aria-live="polite">Suche läuft…</h2>
						<ul class="dishes" aria-hidden="true">
							{#each { length: 3 }}<li class="waiting"><span class="seat"></span></li>{/each}
						</ul>
					{:then { recipes, error }}
						{@const found = recipes.filter((r) => !r.saved || pinned.has(r.id))}
						<h2>
							{#if error || !found.length}
								Im Wikibooks-Kochbuch
							{:else}
								{found.length === 1 ? 'Ein Gericht' : `${found.length} Gerichte`} aus dem Wikibooks-Kochbuch
							{/if}
						</h2>
						{#if error}
							<p class="notice" role="alert">{error} Deine Sammlung funktioniert weiter.</p>
						{:else if found.length}
							<ul class="dishes">
								{#each found as recipe (recipe.id)}
									<RecipeCard {recipe} terms={data.terms} onchange={touch} />
								{/each}
							</ul>
						{:else if recipes.length}
							<p>Alles, was dort zu „{data.query}“ steht, hast du schon gespeichert.</p>
						{:else}
							<p>
								Nichts zu „{data.query}“. Versuch es mit weniger Zutaten oder füge oben den Link zu
								einem Rezept ein.
							</p>
						{/if}
					{/await}
				</section>
			{:else if data.query && !collection.length}
				<p>Noch ein Buchstabe, dann geht die Suche los.</p>
			{:else if !collection.length}
				<section>
					<h2>Noch nichts gespeichert</h2>
					<p>Tipp oben ein, was du im Haus hast, zum Beispiel:</p>
					<ul class="examples">
						{#each examples as { query, title, ingredients } (query)}
							<li>
								<a href="/?q={encodeURIComponent(query)}">
									<Plate {title} {ingredients} />
									{query}
								</a>
							</li>
						{/each}
					</ul>
				</section>
			{/if}
		{/if}
	</div>
</main>

<aside class="band" aria-labelledby="week">
	<div>
		<div class="heading">
			<h2 id="week">Diese Woche</h2>
			<a class="button" href="/woche">{planned ? 'Zum Einkaufszettel' : 'Woche ansehen'}</a>
		</div>
		<ol>
			{#each data.week as { day, dishes } (day)}
				<li class:today={day === today()}>
					{#if dishes[0]}
						<span class="mini"><Plate title={dishes[0].title} ingredients={dishes[0].ingredients} /></span>
					{:else}
						<span class="mini seat"></span>
					{/if}
					<span class="day">
						<span>{weekdayLong(day)}</span>
						{#each dishes as { id, title } (id)}
							<a href="/rezept/{id}">{title}</a>
						{:else}
							<span class="visually-hidden">frei</span>
						{/each}
					</span>
				</li>
			{/each}
		</ol>
	</div>
</aside>

<style>
	.search {
		display: flex;
		flex-wrap: wrap;
		gap: 0.75rem;
		max-width: 51rem;
		margin-top: 1.5rem;
	}

	.search input {
		flex: 1 1 20rem;
		min-width: 0;
		height: 4.5rem;
		padding: 0 2rem;
		border: 3px solid var(--green);
		border-radius: 2.25rem;
		background: var(--white);
		font-size: 1.75rem;
		font-weight: 600;
		appearance: none;
	}

	.search input.long {
		font-size: 1.125rem;
	}

	.search input::placeholder {
		color: #4d6b58;
		opacity: 1;
		font-weight: 400;
	}

	.search input:focus {
		outline: 3px solid var(--green);
		outline-offset: 0;
	}

	.search input::-webkit-search-cancel-button {
		appearance: none;
	}

	.search button {
		height: 4.5rem;
		padding: 0 2.25rem;
		border-radius: 2.25rem;
		background: var(--orange);
		color: #2b0f00;
		font-size: 1.5rem;
		font-weight: 700;
	}

	.search button:hover {
		background: #f37a33;
	}

	.results {
		display: grid;
		gap: 4rem;
	}

	section {
		display: grid;
		gap: 1.5rem;
	}

	.dishes {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(min(100%, 18.75rem), 1fr));
		gap: 2.75rem 2rem;
	}

	.waiting {
		display: grid;
		place-items: center;
		height: 15.625rem;
	}

	.waiting span {
		width: 14.5rem;
	}

	.import {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: space-between;
		gap: 1rem;
		padding: 1.25rem 1.75rem;
	}

	.import p {
		min-width: 0;
		overflow-wrap: anywhere;
	}

	.examples {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(8.5rem, 12rem));
		gap: 1.5rem;
	}

	.examples a {
		display: grid;
		gap: 0.5rem;
		font-size: 1.375rem;
		font-weight: 600;
		text-align: center;
		text-decoration: none;
	}

	.examples a:hover {
		text-decoration: underline;
	}

	.heading {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: space-between;
		gap: 0.75rem 1.5rem;
		margin-bottom: 1.5rem;
	}

	ol {
		display: grid;
		grid-template-columns: repeat(7, minmax(0, 1fr));
		gap: 1rem;
	}

	ol li {
		display: grid;
		justify-items: center;
		align-content: start;
		gap: 0.5rem;
		text-align: center;
	}

	.mini {
		width: 6.25rem;
	}

	.day {
		display: grid;
		line-height: 1.25;
	}

	.day a {
		padding-block: 0.25rem;
		font-weight: 600;
		overflow-wrap: anywhere;
		hyphens: auto;
	}

	.today .day > span:first-child {
		font-weight: 800;
		text-decoration: underline 3px var(--butter);
		text-underline-offset: 0.25em;
	}

	@media (max-width: 52rem) {
		ol {
			grid-template-columns: minmax(0, 1fr);
			gap: 0.5rem;
		}

		ol li {
			grid-template-columns: 3.5rem minmax(0, 1fr);
			align-items: center;
			text-align: left;
		}

		.mini {
			width: 3.5rem;
		}

		.day {
			justify-self: start;
		}
	}

	@media (max-width: 40rem) {
		.search input,
		.search button {
			height: 4rem;
		}

		.search {
			gap: 0.5rem;
		}

		.search input {
			flex-basis: 10rem;
			padding-inline: 1.25rem;
			font-size: 1.25rem;
		}

		.search button {
			padding-inline: 1.25rem;
			font-size: 1.125rem;
		}

		.dishes {
			gap: 2rem;
		}
	}
</style>
