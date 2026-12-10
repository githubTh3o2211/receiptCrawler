import { describe, expect, it } from 'vitest';
import { checkUrl, isPublicAddress } from '../src/lib/server/http.ts';
import { formatDuration, parseJsonLd } from '../src/lib/server/sources/jsonld.ts';
import { parseWikibooksPage } from '../src/lib/server/sources/wikibooks.ts';

describe('Wikibooks', () => {
	it('liest Infobox, mehrere Zutatenlisten und Arbeitsschritte', () => {
		const recipe = parseWikibooksPage(
			7,
			'Kochbuch/ Kürbis-Ravioli',
			`{{:Kochbuch/ Navigationsleiste}}
{{:Kochbuch/_Vorlage/_RezeptBox
|Portionen           = 4 - 6 Personen<!-- Anzahl -->
|Zubereitungszeit    = ca. 40 Minuten<!-- Arbeitszeit -->
}}
[[Datei:Ravioli.jpg|thumb|Ravioli mit [[Salbei]]]]
== Zutaten für den Teig ==
* 300 g [[w:Mehl|Mehl]] (doppelgriffig)
* <math>1/4</math> Orangenschale
=== Gewürze ===
* ''Salz''
== Geschichte ==
* kommt aus Italien
== Zutaten für die Füllung ==
* 300 g&nbsp;Kürbis
== Zubereitung ==
# Teig '''kneten'''.
Guten Appetit!
[[Kategorie:Kochbuch/ Alle Rezepte]]`
		);
		expect(recipe).toMatchObject({
			sourceId: '7',
			title: 'Kürbis-Ravioli',
			url: 'https://de.wikibooks.org/wiki/Kochbuch/_K%C3%BCrbis-Ravioli',
			servings: 4,
			duration: 'ca. 40 Minuten',
			ingredients: ['300 g Mehl (doppelgriffig)', '1/4 Orangenschale', 'Salz', '300 g Kürbis'],
			steps: ['Teig kneten.']
		});
	});

	it('liest die alte Überblickstabelle', () => {
		const recipe = parseWikibooksPage(
			1,
			'Kochbuch/ Puffer',
			'{| width="300px"\n!colspan="2"|Überblick\n|-\n|Rezeptmenge für:\n||3 Personen\n|-----\n||Zeitbedarf:\n||30 Minuten\n|}\n== Zutaten ==\n* 3 Eier'
		);
		expect(recipe).toMatchObject({ servings: 3, duration: '30 Minuten', ingredients: ['3 Eier'] });
	});

	it('findet die Personenzahl in der Überschrift, aber nicht den Durchmesser der Form', () => {
		const servings = (heading: string) =>
			parseWikibooksPage(1, 'Kochbuch/ X', `== ${heading} ==\n* 1 Ei`)?.servings;
		expect(servings('Zutaten für zwei Personen')).toBe(2);
		expect(servings('Zutaten (Form von 28 cm Ø)')).toBeNull();
	});

	it('überspringt Seiten ohne Zutaten', () => {
		expect(parseWikibooksPage(1, 'Kochbuch/ Register', '== Suppen ==\n* [[Kochbuch/ Gulasch]]')).toBeNull();
	});
});

describe('Rezept-Link (schema.org)', () => {
	const page = (...blocks: unknown[]) =>
		blocks.map((b) => `<script type="application/ld+json">${typeof b === 'string' ? b : JSON.stringify(b)}</script>`).join('');

	it('findet das Rezept in @graph, hinter kaputtem JSON und mit verschachtelten Schritten', () => {
		const html = page('{kaputt', {
			'@graph': [
				{ '@type': 'WebSite' },
				{
					'@type': ['Recipe', 'NewsArticle'],
					name: 'Käse&amp;shy;spätzle',
					recipeYield: ['4', '4 Portionen'],
					totalTime: 'PT1H30M',
					recipeIngredient: ['400 g&nbsp;Mehl', '  '],
					recipeInstructions: [
						{ '@type': 'HowToSection', itemListElement: [{ '@type': 'HowToStep', text: '<p>Teig rühren.</p>' }] },
						{ '@type': 'HowToStep', text: 'Hobeln.' }
					]
				}
			]
		});
		expect(parseJsonLd(html, 'https://example.org/r')).toMatchObject({
			source: 'link',
			servings: 4,
			duration: '1 Std. 30 Min.',
			ingredients: ['400 g Mehl'],
			steps: ['Teig rühren.', 'Hobeln.']
		});
	});

	it('teilt eine Anleitung am Stück in Absätze', () => {
		const html = page({ '@type': 'Recipe', name: 'X', recipeIngredient: ['1 Ei'], recipeInstructions: 'Eins.\nZwei.' });
		expect(parseJsonLd(html, 'https://example.org')?.steps).toEqual(['Eins.', 'Zwei.']);
	});

	it('meldet Seiten ohne Rezept', () => {
		expect(parseJsonLd(page({ '@type': 'Article' }), 'https://example.org')).toBeNull();
		expect(parseJsonLd('<p>nichts</p>', 'https://example.org')).toBeNull();
	});

	it.each([['PT45M', '45 Min.'], ['PT2H', '2 Std.'], ['P0DT0H20M', '20 Min.'], ['PT0M', null], ['bald', null], [undefined, null]])(
		'Dauer %s -> %s',
		(iso, expected) => expect(formatDuration(iso)).toBe(expected)
	);
});

describe('Schutz des Heimnetzes', () => {
	it.each(['127.0.0.1', '10.1.2.3', '172.20.0.1', '192.168.178.1', '169.254.169.254', '100.64.0.1', '0.0.0.0', '::1', 'fe80::1', 'fd00::1', '::ffff:192.168.0.1', '2002:7f00:1::', 'kein-ip'])(
		'%s ist gesperrt',
		(ip) => expect(isPublicAddress(ip)).toBe(false)
	);

	it.each(['8.8.8.8', '172.32.0.1', '2a00:1450:4001::1'])('%s ist erlaubt', (ip) => {
		expect(isPublicAddress(ip)).toBe(true);
	});

	it.each(['ftp://example.org/', 'file:///etc/passwd', 'http://127.0.0.1/', 'http://2130706433/', 'http://[::1]/', 'http://example.org:8080/', 'http://user:pw@example.org/'])(
		'%s wird abgelehnt',
		(url) => expect(() => checkUrl(new URL(url))).toThrow()
	);
});
