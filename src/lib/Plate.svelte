<script lang="ts">
	import { dishOf, type Piece } from '#lib/dish.ts';

	let {
		title,
		ingredients,
		cutlery
	}: {
		title: string;
		ingredients: string[];
		/** Besteck daneben (ja/nein). Ohne Angabe nur der Teller, ohne Platz für Besteck. */
		cutlery?: boolean;
	} = $props();

	const dish = $derived(dishOf(title, ingredients));

	const turn = (i: number, count: number, offset = 0) => offset + (360 / count) * i;
</script>

<!-- Jede Zutat ist um (0, 0) gezeichnet und rund 26 Einheiten breit. -->
{#snippet ingredient({ shape, color, x, y, turn, size }: Piece)}
	<g transform="translate({x} {y}) rotate({turn}) scale({size})">
		{#if shape === 'cube'}
			<rect x="-10" y="-10" width="20" height="20" rx="3" fill={color} />
			<path d="M-10 4V7a3 3 0 0 0 3 3H7a3 3 0 0 0 3-3V4z" class="shade" />
		{:else if shape === 'chunk'}
			<rect x="-14" y="-10" width="28" height="20" rx="8" fill={color} />
			<path d="M-14 1a8 9 0 0 0 8 9H6a8 9 0 0 0 8-9a12 6 0 0 1-8 4H-6a12 6 0 0 1-8-4z" class="shade" />
		{:else if shape === 'coin'}
			<circle r="13" fill={color} />
			<circle r="10" class="shine" />
		{:else if shape === 'tomato'}
			<circle r="15" fill={color} />
			{#each [0, 120, 240] as angle}
				<ellipse cy="-7" rx="5.5" ry="4" fill="#f7b48c" transform="rotate({angle})" />
			{/each}
		{:else if shape === 'citrus'}
			<circle r="16" fill={color} />
			<circle r="12.5" fill="#fff8dc" />
			{#each [0, 1, 2, 3, 4, 5] as i}
				<path d="M0-1.5L-4.6-9.5A10.5 10.5 0 0 1 4.6-9.5z" fill={color} transform="rotate({i * 60})" />
			{/each}
		{:else if shape === 'ring'}
			<circle r="10" fill="none" stroke={color} stroke-width="5" />
		{:else if shape === 'ball'}
			<circle r="11" fill={color} />
			<circle cx="-3.5" cy="-3.5" r="3.5" class="shine" />
		{:else if shape === 'pea'}
			<circle cx="-7" cy="-4" r="6.5" fill={color} />
			<circle cx="6" cy="-5" r="6.5" fill={color} />
			<circle cx="0" cy="7" r="6.5" fill={color} />
		{:else if shape === 'bean'}
			<path d="M-7-3C-5 5 5 5 7-3" fill="none" stroke={color} stroke-width="11" stroke-linecap="round" />
		{:else if shape === 'leaf'}
			<path d="M0-20C16-12 16 10 0 20-16 10-16-12 0-20z" fill={color} />
			<path d="M0-12V14M0-2L6-8M0-2L-6-8M0 7L6 1M0 7L-6 1" class="vein" />
		{:else if shape === 'herb'}
			<path d="M0 4C2-8 12-12 20-9 18 1 10 7 0 4zM0 4C-12 4-18-4-18-12-8-12 0-6 0 4z" fill={color} />
		{:else if shape === 'sprig'}
			<path
				d="M0-18V18M0-12L7-18M0-12L-7-18M0-3L8-9M0-3L-8-9M0 6L8 0M0 6L-8 0"
				fill="none"
				stroke={color}
				stroke-width="3.5"
				stroke-linecap="round"
			/>
		{:else if shape === 'floret'}
			<path d="M-4 2H4L3 14H-3z" fill="#cfe0a4" />
			<path d="M-14 2a8 8 0 0 1 6-11 8 8 0 0 1 16 0 8 8 0 0 1 6 11 7 7 0 0 1-9 3 8 8 0 0 1-10 0 7 7 0 0 1-9-3z" fill={color} />
		{:else if shape === 'mushroom'}
			<path d="M-4.5 2H4.5L6 13a6 4 0 0 1-12 0z" fill="#f7ecd9" />
			<path d="M-15 3A15 14 0 0 1 15 3Q0 8-15 3z" fill={color} />
		{:else if shape === 'wedge'}
			<path d="M-16-5A16 16 0 0 0 16-5Q0 6-16-5z" fill={color} />
			<path d="M-16-5A16 16 0 0 0 16-5" class="edge" />
		{:else if shape === 'strip'}
			<path d="M-14 2C-8-8-4-6 0 0S9 8 14-2" fill="none" stroke={color} stroke-width="7" stroke-linecap="round" />
		{:else if shape === 'shrimp'}
			<path d="M-9-8C6-16 16-2 9 11" fill="none" stroke={color} stroke-width="11" stroke-linecap="round" />
			<path d="M-3-14L0-6M7-11L4-5M14-2L7-1" class="vein light" />
		{:else if shape === 'egg'}
			<ellipse rx="17" ry="14" fill="#fff" />
			<circle cx="2" r="8" fill={color} />
		{:else if shape === 'shard'}
			<path d="M-11 8L-3-11 12 3z" fill={color} stroke={color} stroke-width="3" stroke-linejoin="round" />
		{:else if shape === 'nut'}
			<path d="M0-11C9-5 8 8 0 11-8 8-9-5 0-11z" fill={color} />
			<path d="M0-6V6" class="vein" />
		{:else if shape === 'seed'}
			<g fill={color}>
				<ellipse cx="-7" cy="-3" rx="5.5" ry="3" transform="rotate(30 -7 -3)" />
				<ellipse cx="5" cy="-7" rx="5.5" ry="3" transform="rotate(-40 5 -7)" />
				<ellipse cx="4" cy="6" rx="5.5" ry="3" transform="rotate(10 4 6)" />
			</g>
		{/if}
	</g>
{/snippet}

{#snippet pieces()}
	{#each dish.pieces as piece}{@render ingredient(piece)}{/each}
{/snippet}

{#snippet rice(count: number, radius: number, color: string)}
	<g fill={color}>
		{#each { length: count }, i}
			{@const angle = i * 2.4}
			{@const distance = radius * Math.sqrt((i + 0.5) / count)}
			<ellipse
				rx="7"
				ry="3"
				transform="translate({(Math.cos(angle) * distance).toFixed(1)} {(Math.sin(angle) * distance).toFixed(1)}) rotate({(i * 67) % 180})"
			/>
		{/each}
	</g>
{/snippet}

<svg viewBox={cutlery === undefined ? '40 5 240 240' : '0 0 320 250'} aria-hidden="true">
	{#if cutlery !== undefined}
		<g class="cutlery" class:laid={cutlery}>
			<path class="fork" d="M26 60v46c0 12 16 12 16 0V60M34 60v132" />
			<path class="knife" d="M292 192V60c-11 14-13 50-9 72h9" />
		</g>
	{/if}

	<g transform="translate(160 125)">
		{#if dish.form === 'auflauf'}
			<rect x="-118" y="-86" width="236" height="172" rx="46" fill="#fff" />
			<rect x="-97" y="-66" width="194" height="132" rx="32" fill={dish.sauce} />
			<g fill="#c9792c" opacity="0.55">
				<ellipse cx="-56" cy="-34" rx="24" ry="12" /><ellipse cx="46" cy="-42" rx="30" ry="11" />
				<ellipse cx="66" cy="22" rx="18" ry="15" /><ellipse cx="-30" cy="38" rx="30" ry="12" />
				<ellipse cx="4" cy="-4" rx="20" ry="11" />
			</g>
			{@render pieces()}
		{:else}
			<circle r="116" fill="#fff" />
			{#if dish.rim === 0}
				<circle r="92" class="rim" stroke="#cfe0c9" stroke-width="3" />
			{:else if dish.rim === 1}
				<circle r="106" class="rim" stroke="#7fbe7a" stroke-width="6" />
			{:else if dish.rim === 2}
				<circle r="104" class="rim" stroke="#8fb6d9" stroke-width="7" stroke-linecap="round" stroke-dasharray="0.1 16.2" />
			{:else}
				<circle r="109" class="rim" stroke="#ffd257" stroke-width="4" />
				<circle r="92" class="rim" stroke="#e9e3c6" stroke-width="3" />
			{/if}

			{#if dish.form === 'suppe'}
				<circle r="84" fill={dish.sauce} />
				{#if dish.cream}
					<path
						d="M0 0c0-10 16-10 16 2 0 18-30 18-30-2 0-28 46-28 46 2 0 36-64 34-64-4"
						fill="none"
						stroke="#fff6e2"
						stroke-width="7"
						stroke-linecap="round"
					/>
				{/if}
				{@render pieces()}
			{:else if dish.form === 'eintopf'}
				<circle r="82" fill={dish.sauce} />
				{@render pieces()}
			{:else if dish.form === 'curry'}
				<path d="M0-81a81 81 0 0 1 0 162z" fill="#fff6e0" />
				<g transform="translate(38 0)">{@render rice(16, 30, '#ecdcb0')}</g>
				<path d="M0-81a81 81 0 0 0 0 162c14-26-12-48 0-81s-12-50 0-81z" fill={dish.sauce} />
				{@render pieces()}
			{:else if dish.form === 'nudeln'}
				<circle r="76" fill="#f3d27c" />
				<g fill="none" stroke="#dcaa45" stroke-width="3.5">
					{#each [72, 60, 48, 36] as radius, i}
						<ellipse rx={radius} ry={radius - 9} transform="rotate({i * 47})" />
						<ellipse rx={radius - 4} ry={radius - 18} transform="rotate({i * 47 + 80})" />
					{/each}
				</g>
				<path d="M-44-10C-46-40-10-52 14-46S52-18 46 8 24 48-4 46-42 24-44-10z" fill={dish.sauce} />
				{@render pieces()}
			{:else if dish.form === 'taschen'}
				{#each [[-35, -30, -12], [36, -34, 14], [-26, 40, 9], [40, 34, -18]] as [x, y, angle]}
					<g transform="translate({x} {y}) rotate({angle})">
						<rect x="-28" y="-28" width="56" height="56" rx="6" fill="#f9dd92" stroke="#cf9a2b" stroke-width="3" stroke-dasharray="6 4" />
						<circle r="14" fill={dish.main} opacity="0.85" />
					</g>
				{/each}
				{@render pieces()}
			{:else if dish.form === 'kloesse'}
				<circle r="80" fill={dish.sauce} />
				{#each [[-30, -24], [32, -18], [-4, 32]] as [x, y]}
					<circle cx={x} cy={y} r="31" fill="#f1dcaa" />
					<circle cx={x! - 8} cy={y! - 9} r="12" class="shine" />
				{/each}
				{@render pieces()}
			{:else if dish.form === 'reis'}
				<circle r="78" fill={dish.sauce} />
				{@render rice(30, 72, dish.sauce === '#f7c948' ? '#fdebb0' : '#e8d8a8')}
				{@render pieces()}
			{:else if dish.form === 'kuchen'}
				<path d="M0 0V-82A82 82 0 1 0 82 0z" fill="#b8692a" />
				<path d="M0 0V-70A70 70 0 1 0 70 0z" fill={dish.sauce} />
				<g transform="translate(13 -13)">
					<path d="M0 0V-82A82 82 0 0 1 82 0z" fill="#b8692a" />
					<path d="M0 0V-70A70 70 0 0 1 70 0z" fill={dish.sauce} />
				</g>
				<path d="M0 0L-58 58M0 0H-82M0 0V82" class="cut" />
				{@render pieces()}
			{:else if dish.form === 'pizza'}
				<circle r="86" fill="#dca05a" />
				<circle r="74" fill={dish.sauce} />
				<g fill="#f8dc85">
					<circle cx="-34" cy="-30" r="17" /><circle cx="28" cy="-40" r="14" /><circle cx="44" cy="18" r="18" />
					<circle cx="-8" cy="42" r="19" /><circle cx="-48" cy="20" r="12" /><circle cx="4" cy="-4" r="13" />
				</g>
				{@render pieces()}
			{:else if dish.form === 'brot'}
				<g transform="rotate(-24)">
					<rect x="-88" y="-50" width="176" height="100" rx="50" fill="#a8682e" />
					<rect x="-82" y="-46" width="164" height="84" rx="42" fill={dish.sauce} />
					{@render pieces()}
					<path d="M-46-22L-30 16M-8-26L8 18M30-24L46 12" fill="none" stroke="#f3dcae" stroke-width="8" stroke-linecap="round" />
				</g>
			{:else if dish.form === 'gebaeck'}
				{#each { length: 7 }, i}
					{@const angle = (turn(i, 6) * Math.PI) / 180}
					<g transform="translate({i === 6 ? 0 : (Math.cos(angle) * 57).toFixed(1)} {i === 6 ? 0 : (Math.sin(angle) * 57).toFixed(1)}) rotate({i * 50})">
						<circle r="26" fill="#b57a36" />
						<circle r="22.5" fill={dish.sauce} />
						<g fill="#6b4226"><circle cx="-8" cy="-6" r="3.5" /><circle cx="8" cy="-3" r="3.5" /><circle cx="-1" cy="9" r="3.5" /></g>
					</g>
				{/each}
			{:else if dish.form === 'salat'}
				{#each { length: 13 }, i}
					<g transform="rotate({i * 137.5}) translate(0 {-Math.round(70 * Math.sqrt((i + 0.5) / 13))}) rotate({i * 40})">
						<path d="M0-32C26-22 24 16 0 32-24 16-26-22 0-32z" fill={['#6fae4e', '#8fc163', '#57974a'][i % 3]} />
						<path d="M0-22V24" class="vein" />
					</g>
				{/each}
				{@render pieces()}
			{:else if dish.form === 'fleisch'}
				<path d="M-70 10C-72-34-20-70 34-62S86-8 66 34-20 82-52 60-70 34-70 10z" fill={dish.sauce} opacity="0.35" />
				{#if dish.whole}
					<path d="M-72-6C-80-42-40-66-2-62S58-50 52-20 34 22 0 22-64 26-72-6z" fill={dish.main} />
					<path d="M-58-10C-64-36-34-52-4-50S44-40 40-20 22 8-2 9-52 12-58-10z" class="shine" />
				{:else}{#each [0, 1, 2] as i}
					<g transform="translate({-14 + i * 6} {-38 + i * 24}) rotate(-16)">
						<rect x="-54" y="-21" width="104" height="42" rx="21" fill={dish.main} />
						<rect x="-47" y="-15" width="90" height="26" rx="13" class="shine" />
					</g>
				{/each}{/if}
				{@render pieces()}
			{:else if dish.form === 'fisch'}
				<g transform="translate(-2 -18) rotate(-18) scale(0.92)">
					<path d="M-80 0C-56-36 10-40 46-6L82-30C76-10 76 10 82 30L46 6C10 40-56 36-80 0z" fill={dish.main} />
					<path d="M-48-20C-38-8-38 8-48 20" class="vein" />
					<path d="M-22-14Q-12 0-22 14M0-15Q10 0 0 15M22-12Q30 0 22 12" class="vein light" />
					<circle cx="-60" cy="-5" r="4" fill="#14432c" />
				</g>
				{@render pieces()}
			{:else if dish.form === 'puffer'}
				{#each [[-30, -22], [32, -14], [-2, 30]] as [x, y]}
					<circle cx={x} cy={y} r="45" fill="#a9692b" />
					<circle cx={x} cy={y} r="40" fill={dish.sauce} />
					<circle cx={x} cy={y} r="24" fill="#c98438" opacity="0.5" />
				{/each}
				<path d="M-20 0C-24-18-4-26 10-20S28 2 18 14-16 18-20 0z" fill="#fffaf0" />
				{@render pieces()}
			{:else if dish.form === 'ei'}
				{#each [[-30, -14, 0], [34, 18, 130]] as [x, y, angle]}
					<g transform="translate({x} {y}) rotate({angle})">
						<path d="M-44 4C-50-28-16-50 12-42S50-8 40 20 4 46-18 40-40 26-44 4z" fill="#fffdf6" stroke="#e8e0c8" stroke-width="3" />
						<circle r="18" fill="#f7b92f" />
						<circle cx="-5" cy="-6" r="5" class="shine" />
					</g>
				{/each}
				{@render pieces()}
			{:else if dish.form === 'schale' || dish.form === 'tasse'}
				{#if dish.form === 'tasse'}
					<path d="M40-40L68-68" stroke="#dfe9da" stroke-width="20" stroke-linecap="round" />
				{/if}
				<circle r="64" fill="#f4f8f1" stroke="#cfe0c9" stroke-width="4" />
				<circle r="53" fill={dish.sauce} />
				<path d="M-30-14A34 34 0 0 1 6-33" fill="none" class="gloss" />
				{@render pieces()}
			{:else}
				<path d="M-66 18C-76-28-30-72 18-66S80-18 70 24 18 78-20 72-60 52-66 18z" fill={dish.sauce} opacity="0.4" />
				{@render pieces()}
			{/if}
		{/if}
	</g>
</svg>

<style>
	svg {
		display: block;
		width: 100%;
		height: auto;
	}

	.rim {
		fill: none;
	}

	.shade {
		fill: #000;
		opacity: 0.12;
	}

	.shine {
		fill: #fff;
		opacity: 0.28;
	}

	.gloss {
		stroke: #fff;
		stroke-width: 7;
		stroke-linecap: round;
		opacity: 0.45;
	}

	.vein,
	.edge,
	.cut {
		fill: none;
		stroke: #14432c;
		stroke-width: 2;
		stroke-linecap: round;
		opacity: 0.25;
	}

	.edge {
		stroke: #c03a2b;
		stroke-width: 3;
		opacity: 0.45;
	}

	.cut {
		stroke: #7a4216;
		opacity: 0.4;
	}

	.light {
		stroke: #fff;
		opacity: 0.6;
	}

	.cutlery path {
		fill: none;
		stroke: var(--green);
		stroke-width: 5;
		stroke-linecap: round;
		stroke-linejoin: round;
		opacity: 0;
		transition:
			transform 350ms ease-out,
			opacity 250ms ease-out;
	}

	.fork {
		transform: translateY(26px);
	}

	.cutlery .knife {
		fill: var(--green);
		transform: translateY(26px);
	}

	.cutlery.laid path {
		opacity: 1;
		transform: none;
	}
</style>
