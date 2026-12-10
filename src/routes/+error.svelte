<script lang="ts">
	import { page } from '$app/state';
	import Cover from '#lib/Cover.svelte';
</script>

<svelte:head>
	<title>Fehler – Küchenbon</title>
</svelte:head>

<Cover>
	<h1>{page.status === 404 ? 'Hier ist nicht gedeckt' : 'Das ging schief'}</h1>
</Cover>

<main class="page">
	<p>
		{page.status === 404
			? 'Unter dieser Adresse liegt nichts.'
			: `Fehler ${page.status}. Lade die Seite neu; bleibt es dabei, steht die Ursache im Terminal.`}
		<a href="/">Zu den Rezepten</a>
	</p>
</main>
