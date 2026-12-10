/** Wandelt MediaWiki-Quelltext in lesbaren Text. Nur so viel, wie Rezeptseiten brauchen. */

/** Entfernt Blöcke wie {{…}} oder {|…|}, auch ineinander verschachtelte. */
function removeNested(text: string, open: string, close: string): string {
	let out = '';
	let depth = 0;
	for (let i = 0; i < text.length; ) {
		if (text.startsWith(open, i)) {
			depth++;
			i += open.length;
		} else if (depth > 0 && text.startsWith(close, i)) {
			depth--;
			i += close.length;
		} else {
			if (depth === 0) out += text[i];
			i++;
		}
	}
	return out;
}

/** Bilder, Kategorien und Sprachlinks verschwinden, alle anderen Links werden zu ihrem Text. */
function resolveLinks(text: string): string {
	let out = text;
	let previous: string;
	// Von innen nach außen, damit auch Bildunterschriften mit Links darin sauber verschwinden.
	do {
		previous = out;
		out = out.replace(/\[\[([^[\]]*)\]\]/g, (_, body: string) => {
			const prefix = body.match(/^\s*:?([a-zäöü]+):/i)?.[1]?.toLowerCase();
			const hidden = prefix && /^(datei|file|bild|image|kategorie|category|[a-z]{2})$/.test(prefix);
			return hidden ? '' : body.split('|').at(-1)!;
		});
	} while (out !== previous);
	return out
		.replace(/\[https?:\/\/\S+\s+([^\]]+)\]/g, '$1')
		.replace(/\[https?:\/\/\S+\]/g, '');
}

const ENTITIES: Record<string, string> = {
	nbsp: ' ', '#160': ' ', amp: '&', deg: '°', frac12: '½', frac14: '¼', frac34: '¾', ndash: '–', quot: '"'
};

export function cleanWikitext(source: string): string {
	let text = source
		.replace(/<!--[\s\S]*?-->/g, '')
		.replace(/<ref[^>]*\/>|<ref[\s\S]*?<\/ref>/gi, '')
		.replace(/<gallery[\s\S]*?<\/gallery>/gi, '')
		.replace(/<br\s*\/?>/gi, ' ')
		.replace(/<math>\s*\\?t?(?:frac)?\{?(\d+)\}?\s*\/?\s*\{?(\d+)\}?\s*<\/math>/gi, '$1/$2')
		.replace(/\{\{\s*(?:Bruch|frac)\s*\|\s*(\d+)\s*\|\s*(\d+)\s*\}\}/gi, '$1/$2');
	text = removeNested(text, '{|', '|}');
	text = removeNested(text, '{{', '}}');
	return resolveLinks(text)
		.replace(/<[^>]+>/g, '')
		.replace(/'{2,}/g, '')
		.replace(/&([#\w]+);/g, (entity, name: string) => ENTITIES[name] ?? entity)
		.replace(/__[A-Z]+__/g, '');
}

export interface Section {
	level: number;
	heading: string;
	lines: string[];
}

export function splitSections(text: string): Section[] {
	const sections: Section[] = [{ level: 1, heading: '', lines: [] }];
	for (const line of text.split('\n')) {
		const match = line.match(/^(={1,6})\s*(.+?)\s*\1\s*$/);
		if (match) sections.push({ level: match[1]!.length, heading: match[2]!, lines: [] });
		else sections.at(-1)!.lines.push(line.trim());
	}
	return sections;
}

/**
 * Alle Abschnitte mit passender Überschrift samt Unterabschnitten, zu einem zusammengefasst.
 * Manche Rezepte haben zwei Zutatenlisten, etwa "Zutaten für den Teig" und "Zutaten für die Füllung".
 */
export function findSection(sections: Section[], heading: RegExp): Section | undefined {
	let found: Section | undefined;
	let level = 0; // Ebene des Abschnitts, in dem wir gerade stecken; 0 = in keinem
	for (const section of sections) {
		if (heading.test(section.heading)) {
			found ??= { ...section, lines: [] };
			if (!level || section.level < level) level = section.level;
		} else if (section.level <= level) {
			level = 0;
		}
		if (found && level) found.lines.push(...section.lines);
	}
	return found;
}
