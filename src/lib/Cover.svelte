<script lang="ts">
	import type { Snippet } from 'svelte';
	import { page } from '$app/state';

	let { children }: { children: Snippet } = $props();

	const links = [
		{ href: '/', label: 'Rezepte' },
		{ href: '/woche', label: 'Woche' }
	];
</script>

<!-- Das Tischtuch. -->
<header>
	<div class="inner">
		<nav aria-label="Hauptmenü">
			<a class="brand" href="/">Küchenbon</a>
			{#each links as { href, label } (href)}
				<a class="place" {href} aria-current={page.url.pathname === href ? 'page' : undefined}>{label}</a>
			{/each}
		</nav>
		{@render children()}
	</div>
</header>

<style>
	header {
		background:
			linear-gradient(90deg, var(--check) 50%, transparent 50%) 0 0 / 4.5rem 4.5rem,
			linear-gradient(var(--check) 50%, transparent 50%) 0 0 / 4.5rem 4.5rem,
			var(--white);
	}

	.inner {
		max-width: var(--width);
		margin-inline: auto;
		padding: 1.25rem var(--gutter) 3.5rem;
	}

	nav {
		display: flex;
		align-items: center;
		gap: 0.5rem;
		margin-bottom: clamp(1.75rem, 4vw, 3rem);
	}

	nav a {
		display: grid;
		place-items: center;
		min-height: 2.75rem;
		font-weight: 600;
		text-decoration: none;
	}

	nav a:hover {
		text-decoration: underline;
	}

	.brand {
		margin-right: auto;
		font-size: 1.75rem;
		font-weight: 800;
	}

	.place {
		padding-inline: 1.125rem;
		border: 2px solid var(--green);
		border-radius: 1.375rem;
		background: var(--white);
	}

	.place[aria-current='page'] {
		background: var(--green);
		color: var(--white);
	}

	@media print {
		header {
			background: none;
		}

		.inner {
			padding: 0 0 1.5rem;
		}
	}
</style>
