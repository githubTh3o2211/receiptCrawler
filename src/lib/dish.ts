import { parseIngredient } from './ingredients.ts';

/*
 * Denkt sich zu jedem Rezept einen Teller aus, den Plate.svelte zeichnet.
 * Der Titel bestimmt, was für ein Gericht es ist, die Zutaten bestimmen, was darauf liegt.
 * Gleiches Rezept, gleicher Teller: Der Zufall hängt nur am Titel.
 */

export type Form =
	| 'suppe' | 'nudeln' | 'taschen' | 'kloesse' | 'reis' | 'curry' | 'eintopf' | 'kuchen' | 'pizza' | 'brot'
	| 'gebaeck' | 'salat' | 'fleisch' | 'fisch' | 'auflauf' | 'puffer' | 'ei' | 'schale' | 'tasse' | 'teller';

export type Shape =
	| 'cube' | 'chunk' | 'coin' | 'tomato' | 'citrus' | 'ring' | 'ball' | 'pea' | 'bean' | 'leaf' | 'herb'
	| 'sprig' | 'floret' | 'mushroom' | 'wedge' | 'strip' | 'shrimp' | 'egg' | 'shard' | 'nut' | 'seed';

export interface Piece {
	shape: Shape;
	color: string;
	x: number;
	y: number;
	turn: number;
	size: number;
}

export interface Dish {
	form: Form;
	/** Hauptfarbe: Soße, Suppe, Belag. */
	sauce: string;
	/** Farbe von Fleisch oder Fisch. */
	main: string;
	/** Schnitzel, Steak, Hähnchen: ein Stück statt Scheiben. */
	whole: boolean;
	/** Sahneklecks in der Suppe. */
	cream: boolean;
	/** Welches Geschirr aus dem Schrank kommt, 0 bis 3. */
	rim: number;
	pieces: Piece[];
}

type Random = () => number;

function randomFor(text: string): Random {
	let state = 2166136261;
	for (const char of text) state = Math.imul(state ^ char.codePointAt(0)!, 16777619);
	return () => {
		state = (state + 0x6d2b79f5) | 0;
		let t = Math.imul(state ^ (state >>> 15), 1 | state);
		t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
		return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
	};
}

const fold = (text: string) => text.normalize('NFC').toLocaleLowerCase('de');

// --- Was für ein Gericht? ------------------------------------------------------

const FORMS: [Form, RegExp][] = [
	['teller', /(?:kartoffel|nudel|reis|wurst|obst|eier|fleisch|kraut|thunfisch)salat|(?:ofen|grill)gemüse|(?:ofen|brat|salz)kartoffeln/gu],
	['suppe', /suppe|brühe|bouillon|gazpacho|minestrone|borschtsch|soljanka|chowder|ramen|consommé/gu],
	['eintopf', /eintopf|topf(?!en)|gulasch|ragout|chili|pfanne|ratatouille|letscho|shakshuka|schmor\p{L}*|geschnetzeltes|frikassee|stroganoff|linsen|bohnen|gemüse|spinat|kraut|kohl/gu],
	['curry', /curry|masala|dhal|dal(?!\p{L})|korma|vindaloo|teriyaki|süßsauer/gu],
	['nudeln', /nudeln?|spaghetti|pasta|penne|tagliatelle|linguine|fettuccine|farfalle|makkaroni|rigatoni|spätzle|carbonara|bolognese/gu],
	['taschen', /ravioli|maultaschen?|teigtaschen?|taschen|tortellini|tortelloni|piroggen|pierogi|wan ?tan|empanadas?|samosas?|börek/gu],
	['kloesse', /knödel|klöße|klops\p{L}*|bällchen|frikadellen?|buletten?|köfte|falafel|gnocchi|nocken|schupfnudeln|bratlinge?|rouladen?|gefüllte/gu],
	['reis', /risotto|(?<!p)reis(?!el)|paella|pilaw|couscous|bulgur|quinoa|hirse|polenta|nasi goreng|müsli|porridge|grießbrei/gu],
	['pizza', /pizza|flammkuchen|focaccia|lahmacun|fladen(?!brot)/gu],
	['kuchen', /kuchen|torten?(?!\p{L})|tarte|quiche|(?<!\p{L})pie(?!\p{L})|brownies?|strudel|stollen|biskuit|gugelhupf/gu],
	['brot', /brote?(?!\p{L})|brötchen|baguette|ciabatta|semmeln?|toast|sandwich|burger|brezeln?|hefezopf|zopf|wecken/gu],
	['gebaeck', /plätzchen|kekse?|cookies?|muffins?|makronen|krapfen|lebkuchen|kipferl|pralinen|konfekt|gebäck|waffeln|cupcakes?|scones?|taler|berliner|schnecken/gu],
	['salat', /salat|slaw|rohkost|bowl(?!e)|caprese|carpaccio/gu],
	['auflauf', /auflauf|aufläufe|gratin|lasagne|überbacken\p{L}*|moussaka|cannelloni/gu],
	['puffer', /pfannkuchen|puffer|reibekuchen|crêpes?|crepes?|eierkuchen|palatschinken|blinis?|schmarrn|pancakes?|rösti/gu],
	['ei', /(?<!\p{L})eier?(?!\p{L})|spiegelei(er)?|rührei(er)?|omeletts?|frittata|senfeier/gu],
	['fisch', /fisch|lachs|forelle|hering|kabeljau|zander|matjes|thunfisch|scholle|karpfen|dorsch|seelachs|makrele/gu],
	['fleisch', /fleisch|braten|steaks?|schnitzel|filet|hähnchen|huhn|hühnchen|pute|(?<!\p{L})ente|gans|kotelett|rind|schwein|lamm|wurst|würstchen|leber|spieße?|schinken|hase|wild|kaninchen|haxe|rippchen/gu],
	['schale', /soße|sauce|dip(?!\p{L})|pesto|marmelade|konfitüre|gelee|chutney|aufstrich|ketchup|mayonnaise|dressing|hummus|guacamole|tsatsiki|quark|joghurt|pudding|creme|crème|mousse|panna cotta|tiramisu|grütze|kompott|mus(?!\p{L})|sorbet|parfait|beereis|vanilleeis|(?<![rp])eis(?!\p{L})|dessert|brei|püree/gu],
	['tasse', /tee(?!\p{L})|kaffee|kakao|punsch|glühwein|saft(?!\p{L})|limonade|smoothie|cocktail|bowle|sirup|likör|lassi|shake|schokolade(?!\p{L})/gu]
];

/** Im Deutschen steht das Wichtige hinten: "Nudelsalat" ist ein Salat, "Salatsoße" eine Soße. */
function formIn(text: string): Form | undefined {
	let best: { form: Form; end: number; length: number } | undefined;
	for (const [form, pattern] of FORMS) {
		for (const match of text.matchAll(pattern)) {
			const length = match[0].length;
			const end = match.index + length;
			if (!best || end > best.end || (end === best.end && length > best.length)) {
				best = { form, end, length };
			}
		}
	}
	return best?.form;
}

function formOf(title: string, names: string): Form {
	// "Kabeljau mit Gemüse" ist Fisch: erst das Hauptwort fragen, dann die Beilagen.
	for (const part of title.split(/\s(?:mit|in|im|auf|an|aus|nach|von|vom|und|für|à|al|alla)\s|[,(:–]/)) {
		const form = formIn(part);
		if (form) return form;
	}
	if (/nudeln|spaghetti/.test(names)) return 'nudeln';
	if (/fleisch|hähnchen|schwein|rinder/.test(names)) return 'fleisch';
	if (/mehl/.test(names) && /zucker/.test(names)) return 'gebaeck';
	if (/(?<!p)reis(?!el)/.test(names)) return 'reis';
	return 'teller';
}

// --- Was liegt darauf? -----------------------------------------------------------

const GREEN = '#4f9a4a';
const HERB = '#2f8a4e';

/** Reihenfolge zählt: Der erste Treffer gilt. */
const KINDS: [RegExp, Shape, string][] = [
	[/süßkartoffel/, 'chunk', '#ee8d4c'],
	[/kartoffel/, 'chunk', '#f3dd9a'],
	[/kürbiskern/, 'seed', '#5d8a3c'],
	[/kürbis|hokkaido/, 'cube', '#f07f23'],
	[/möhre|karotte|rübli/, 'coin', '#f0832b'],
	[/tomate/, 'tomato', '#e2412d'],
	[/paprika|peperoni/, 'strip', '#d8392b'],
	[/lauch|porree|frühlingszwiebel/, 'ring', '#8cbf5f'],
	[/schnittlauch/, 'seed', HERB],
	[/rote zwiebel/, 'ring', '#a5568f'],
	[/zwiebel|schalotte/, 'ring', '#e6cbdc'],
	[/rosmarin|thymian|dill/, 'sprig', HERB],
	[/petersilie|basilikum|koriander|minze|salbei|oregano|majoran|kresse|estragon|kräuter/, 'herb', HERB],
	[/brokkoli|broccoli/, 'floret', GREEN],
	[/blumenkohl/, 'floret', '#f4ecd2'],
	[/rosenkohl/, 'ball', '#86b35a'],
	[/rotkohl|rotkraut|radicchio/, 'leaf', '#8c3f78'],
	[/spinat|mangold|rucola|grünkohl|bärlauch/, 'leaf', '#3f8f4c'],
	[/(?:kopf|eisberg|feld|blatt|eichblatt)salat|endivie|chicor|wirsing|weißkohl|spitzkohl|chinakohl|kohl(?!rabi)/, 'leaf', '#8fbf5c'],
	[/kichererbse/, 'ball', '#f3d27c'],
	[/erbse/, 'pea', '#6cb24c'],
	[/rote linse|gelbe linse/, 'seed', '#f2a33a'],
	[/linse/, 'seed', '#7a5a34'],
	[/grüne bohne|prinzessbohne|brechbohne/, 'strip', '#5aa04d'],
	[/kidney|schwarze bohne/, 'bean', '#8e2b25'],
	[/bohne/, 'bean', '#e9d6b0'],
	[/mais(?!\p{L})/u, 'pea', '#f7cf3d'],
	[/champignon|pilz|pfifferling|seitling/, 'mushroom', '#d3b48c'],
	[/zucchini/, 'coin', '#7fb556'],
	[/gurke/, 'coin', '#8cc46c'],
	[/aubergine/, 'coin', '#6d3f75'],
	[/rote bete|rote beete|randen/, 'coin', '#b02a63'],
	[/spargel/, 'strip', '#b5cf82'],
	[/sellerie|fenchel|pastinake|kohlrabi|rettich|steckrübe/, 'cube', '#eee3b8'],
	[/radieschen/, 'coin', '#e0527a'],
	[/apfel|äpfel/, 'wedge', '#f1dfa0'],
	[/birne/, 'wedge', '#dfe39a'],
	[/zitrone|limette/, 'citrus', '#f5d53d'],
	[/orange|mandarine|clementine/, 'citrus', '#f39a2c'],
	[/aprikose|pfirsich|mango|nektarine/, 'wedge', '#f6a83c'],
	[/pflaume|zwetschge/, 'wedge', '#7a3d73'],
	[/banane/, 'coin', '#f6e39a'],
	[/ananas/, 'wedge', '#f7d64a'],
	[/avocado/, 'wedge', '#b9d36b'],
	[/heidelbeere|blaubeere|brombeere|holunderbeere/, 'ball', '#45477f'],
	[/preiselbeere|johannisbeere|cranberry/, 'pea', '#c22b3f'],
	[/erdbeere|himbeere|kirsche|beere/, 'ball', '#d42f4b'],
	[/traube/, 'ball', '#9fbf5a'],
	[/rosine|sultanine|feige|dattel/, 'seed', '#5a3a2c'],
	[/olive/, 'ring', '#4a4a2e'],
	[/garnele|shrimp|krabbe|scampi/, 'shrimp', '#f08a80'],
	[/lachs/, 'chunk', '#f2916f'],
	[/fisch|kabeljau|muschel/, 'chunk', '#f6e6d2'],
	[/speck|schinken|bacon/, 'strip', '#d9706a'],
	[/wurst|würstchen|cabanossi|chorizo/, 'coin', '#b5523a'],
	[/hähnchen|huhn|hühn|pute/, 'chunk', '#e3ae6a'],
	[/hackfleisch|hack(?!\p{L})/u, 'pea', '#8a4f30'],
	[/rind|schwein|(?<!f)lamm|fleisch|kalb/, 'chunk', '#94563a'],
	[/tofu|feta|schafskäse|mozzarella|halloumi/, 'cube', '#fff8e6'],
	[/käse|parmesan|gouda|emmentaler/, 'shard', '#f6cf5a'],
	[/schokolade|kuvertüre/, 'shard', '#5a3420'],
	[/nüsse|nuss|mandel|pinienkern/, 'nut', '#c98d52'],
	[/sesam|mohn|sonnenblumenkern/, 'seed', '#f1e3b8'],
	[/crouton|brotwürfel/, 'cube', '#d9a352'],
	[/streusel/, 'cube', '#f0cf86'],
	[/(?<!\p{L})eier?(?!\p{L})/u, 'egg', '#f7c22f'],
	[/ingwer/, 'seed', '#f1dc9a']
];

/** Teig, Würze und Flüssiges: steckt im Gericht, liegt aber nicht sichtbar obenauf. */
const HIDDEN =
	/\p{L}*(?:öl|essig|saft|pulver|mehl|brühe|fond|stärke|mark|likör|sirup|schnaps|wein|wasser|aroma|schale|abrieb|zucker|salz|milch|butter|margarine|ketchup|gewürz|paste|soße|sauce|pfeffer)(?!\p{L})/gu;

type Kind = { shape: Shape; color: string };

function kindsIn(title: string, names: string[], form: Form): Kind[] {
	const baked = form === 'kuchen' || form === 'gebaeck' || form === 'brot' || form === 'puffer';
	const found = new Map<string, Kind>();
	const add = (text: string) => {
		const kind = KINDS.find(([pattern]) => pattern.test(text));
		if (!kind) return;
		const [, shape, color] = kind;
		if (baked && (shape === 'egg' || shape === 'coin')) return;
		if (shape === 'egg' && !['salat', 'teller'].includes(form)) return;
		found.set(shape + color, { shape, color });
	};
	// Was im Titel steht, gehört in die Mitte der Aufmerksamkeit.
	for (const [pattern] of KINDS) {
		const word = title.match(pattern)?.[0];
		if (word) add(word);
	}
	names.forEach(add);
	return [...found.values()];
}

// --- Welche Farbe? -----------------------------------------------------------------

const COLORS: [RegExp, string][] = [
	[/schoko|kakao|brownie/, '#5f3822'],
	[/rote bete|rote beete|rotkohl|borschtsch/, '#a3265a'],
	[/spinat|brokkoli|broccoli|(?<!kicher)erbsen?(?!\p{L})|pesto|grünkohl|bärlauch|kräuter/u, '#86b556'],
	[/kürbis|hokkaido|möhre|karotte|rübli|süßkartoffel/, '#f07f23'],
	[/tomate|paprika|chili|bolognese|gazpacho|ketchup/, '#d4492f'],
	[/safran|curry|kurkuma|mango|dhal/, '#e9ab2e'],
	[/glühwein|grütze/, '#a8243f'],
	[/himbeer|erdbeer|kirsch|johannisbeer|preiselbeer/, '#e26a7c'],
	[/heidelbeer|blaubeer|holunderbeer|brombeer|pflaume|zwetschge/, '#6b3a72'],
	[/aprikose|pfirsich|orange/, '#f4ab45'],
	[/apfel|äpfel|birne|zitrone|holunder/, '#f2dc8c'],
	[/linsen|gulasch|rind|pilz|champignon|zwiebelsuppe|sojasoße|kaffee|braten/, '#9c6636'],
	[/kokos|sahne|milch|schmand|quark|joghurt|käse|kartoffel|blumenkohl|spargel|lauch|sellerie|vanille/, '#f7e3ac']
];

const DEFAULT_COLOR: Partial<Record<Form, string>> = {
	reis: '#fbf0d3', kuchen: '#e8bb6c', gebaeck: '#dca65c', brot: '#c98a44', puffer: '#e6ac52', auflauf: '#efbd58',
	salat: '#8fbf5c', fleisch: '#9c6636', fisch: '#f7e3ac', pizza: '#fbf1dc', ei: '#ffffff', tasse: '#c98a44'
};

const colorIn = (text: string) => COLORS.find(([pattern]) => pattern.test(text))?.[1];

function colorOf(form: Form, title: string, names: string): string {
	// Vanillepudding mit Himbeeren ist vanillegelb.
	const fromTitle = colorIn(title.split(' mit ')[0]!) ?? colorIn(title);
	// Teigwaren bleiben teigfarben, egal was drin ist. Nur der Titel kann sie einfärben.
	if (['brot', 'gebaeck', 'puffer', 'auflauf', 'salat', 'ei'].includes(form)) {
		return (form === 'gebaeck' && /schoko/.test(title) && fromTitle) || DEFAULT_COLOR[form]!;
	}
	if (form === 'reis') return /safran|curry|kurkuma|kürbis|tomate/.test(`${title} ${names}`) ? '#f7c948' : '#fbf0d3';
	if (form === 'pizza') return /tomate/.test(`${title} ${names}`) ? '#d4492f' : '#fbf1dc';
	if (form === 'fleisch') return '#9c6636';
	if (fromTitle) return fromTitle;
	if (form === 'kuchen') return DEFAULT_COLOR.kuchen!;
	return colorIn(names) ?? DEFAULT_COLOR[form] ?? '#eac37a';
}

/** Gerichte, bei denen die Zutaten in der Soße oder auf dem Belag liegen. */
const ON_SAUCE: Form[] = ['suppe', 'eintopf', 'curry', 'nudeln', 'reis', 'kuchen', 'pizza', 'auflauf', 'schale', 'tasse'];

function similar(a: string, b: string): boolean {
	const channels = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
	const other = channels(b);
	return channels(a).every((value, i) => Math.abs(value - other[i]!) < 26);
}

function mainColor(form: Form, title: string): string {
	if (form === 'fisch') return /lachs/.test(title) ? '#f2916f' : /forelle/.test(title) ? '#b7b48f' : '#9dbccb';
	if (/hähnchen|huhn|hühn|pute|ente|gans|schnitzel|cordon/.test(title)) return '#d99a4c';
	if (/wurst|würstchen|schinken/.test(title)) return '#c4614a';
	return '#8a4a2c';
}

// --- Anrichten ------------------------------------------------------------------------

interface Area {
	count: number;
	/** Wie viele verschiedene Zutaten zu sehen sind. */
	variety: number;
	radius: number;
	/** Innen freilassen, etwa für den Sahneklecks. */
	hole?: number;
	size?: number;
	/** Nur dieser Ausschnitt in Grad, 0 ist rechts, im Uhrzeigersinn. */
	from?: number;
	to?: number;
	x?: number;
	y?: number;
	/** Platt drücken für ovale Formen. */
	squash?: number;
}

const AREAS: Record<Form, Area> = {
	suppe: { count: 7, variety: 3, radius: 64, hole: 30, size: 0.8 },
	eintopf: { count: 14, variety: 4, radius: 64 },
	curry: { count: 8, variety: 3, radius: 62, hole: 22, from: 100, to: 260 },
	nudeln: { count: 7, variety: 3, radius: 36, size: 0.85 },
	taschen: { count: 3, variety: 1, radius: 14, size: 0.9 },
	kloesse: { count: 5, variety: 2, radius: 74, hole: 62, size: 0.65 },
	reis: { count: 10, variety: 3, radius: 58 },
	kuchen: { count: 9, variety: 2, radius: 56, hole: 24, size: 0.8, from: 20, to: 250 },
	pizza: { count: 11, variety: 4, radius: 56, size: 0.85 },
	brot: { count: 5, variety: 1, radius: 48, size: 0.5, squash: 0.4 },
	gebaeck: { count: 0, variety: 1, radius: 0 },
	salat: { count: 12, variety: 4, radius: 56 },
	fleisch: { count: 6, variety: 3, radius: 38, x: 30, y: 40, size: 0.9, squash: 0.75 },
	fisch: { count: 6, variety: 3, radius: 36, x: 22, y: 46, size: 0.85, squash: 0.6 },
	auflauf: { count: 10, variety: 3, radius: 84, squash: 0.56, size: 0.95 },
	puffer: { count: 5, variety: 2, radius: 20, size: 0.75 },
	ei: { count: 5, variety: 2, radius: 72, hole: 60, size: 0.75 },
	schale: { count: 3, variety: 1, radius: 16, size: 0.85 },
	tasse: { count: 1, variety: 1, radius: 0, size: 0.9 },
	teller: { count: 11, variety: 4, radius: 56, size: 1.15 }
};

/** Verteilt wie Kerne in der Sonnenblume: gleichmäßig, aber ohne sichtbares Raster. */
function arrange(kinds: Kind[], area: Area, random: Random): Piece[] {
	const { count, variety, radius, hole = 0, size = 1, from = 0, to = 360, x = 0, y = 0, squash = 1 } = area;
	const shown = kinds.slice(0, variety);
	if (!shown.length) return [];

	const start = random() * 360;
	const round = (n: number) => Math.round(n * 10) / 10;

	return Array.from({ length: count }, (_, i) => {
		const distance = Math.sqrt(hole ** 2 + ((i + 0.5) / count) * (radius ** 2 - hole ** 2));
		const angle = ((from + ((start + i * 137.5 + random() * 16) % 360) * ((to - from) / 360)) * Math.PI) / 180;
		return {
			...shown[i % shown.length]!,
			x: round(x + Math.cos(angle) * distance),
			y: round(y + Math.sin(angle) * distance * squash),
			turn: Math.round(random() * 360),
			size: round(size * (0.9 + random() * 0.2))
		};
	});
}

const GARNISH: Partial<Record<Form, Kind[]>> = {
	suppe: [{ shape: 'herb', color: HERB }],
	eintopf: [{ shape: 'herb', color: HERB }, { shape: 'chunk', color: '#f3dd9a' }],
	curry: [{ shape: 'herb', color: HERB }],
	nudeln: [{ shape: 'herb', color: HERB }],
	taschen: [{ shape: 'herb', color: '#5f9e5a' }],
	kloesse: [{ shape: 'herb', color: HERB }],
	reis: [{ shape: 'herb', color: HERB }],
	fleisch: [{ shape: 'chunk', color: '#f3dd9a' }, { shape: 'herb', color: HERB }],
	fisch: [{ shape: 'citrus', color: '#f5d53d' }, { shape: 'herb', color: HERB }],
	ei: [{ shape: 'herb', color: HERB }],
	salat: [{ shape: 'tomato', color: '#e2412d' }, { shape: 'ring', color: '#e6cbdc' }],
	teller: [{ shape: 'herb', color: HERB }, { shape: 'chunk', color: '#f3dd9a' }]
};

export function dishOf(title: string, ingredients: string[]): Dish {
	const name = fold(title);
	const lines = ingredients.map((line) => fold(parseIngredient(line).name).replace(/\([^)]*\)/g, ''));
	const names = lines.join('\n');
	const form = formOf(name, names);
	const random = randomFor(name);

	let kinds = kindsIn(name, lines.map((line) => line.replace(HIDDEN, '')), form);
	// Fleisch und Fisch liegen schon groß auf dem Teller, daneben nur die Beilagen.
	if (form === 'fleisch' || form === 'fisch') {
		kinds = kinds.filter(({ color }) => !['#94563a', '#e3ae6a', '#b5523a', '#f2916f', '#f6e6d2'].includes(color));
	}
	if (form === 'taschen') kinds = kinds.filter(({ shape }) => shape === 'herb' || shape === 'leaf');
	// Orange Würfel in oranger Suppe sieht niemand.
	const sauce = colorOf(form, name, names);
	if (ON_SAUCE.includes(form)) kinds = kinds.filter(({ color }) => !similar(color, sauce));
	if (kinds.length < 2) kinds = [...kinds, ...(GARNISH[form] ?? [])];

	return {
		form,
		sauce,
		main: form === 'taschen' ? (colorIn(name) ?? '#d4492f') : mainColor(form, name),
		whole: /schnitzel|steak|kotelett|filet|cordon|hähnchen|huhn|hühn|pute|ente|gans/.test(name),
		cream: /sahne|schmand|crème|creme|kokosmilch|joghurt/.test(names),
		rim: Math.floor(random() * 4),
		pieces: arrange(kinds, AREAS[form], random)
	};
}
