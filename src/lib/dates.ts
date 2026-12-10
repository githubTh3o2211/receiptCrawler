/** Tage werden überall als lokales "JJJJ-MM-TT" geführt, damit keine Zeitzone dazwischenfunkt. */

function parse(day: string): Date {
	const [y, m, d] = day.split('-').map(Number);
	return new Date(y!, m! - 1, d!, 12);
}

export function toDay(date: Date): string {
	const pad = (n: number) => String(n).padStart(2, '0');
	return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

export function today(): string {
	return toDay(new Date());
}

export function isDay(value: string): boolean {
	return /^\d{4}-\d{2}-\d{2}$/.test(value) && toDay(parse(value)) === value;
}

export function addDays(day: string, count: number): string {
	const date = parse(day);
	date.setDate(date.getDate() + count);
	return toDay(date);
}

/** Montag der Woche, in der `day` liegt. */
export function mondayOf(day: string): string {
	const weekday = (parse(day).getDay() + 6) % 7;
	return addDays(day, -weekday);
}

export function weekDays(monday: string): string[] {
	return Array.from({ length: 7 }, (_, i) => addDays(monday, i));
}

/** Kalenderwoche nach ISO 8601. */
export function isoWeek(day: string): number {
	const thursday = parse(addDays(mondayOf(day), 3));
	const firstThursday = parse(addDays(mondayOf(`${thursday.getFullYear()}-01-04`), 3));
	return 1 + Math.round((thursday.getTime() - firstThursday.getTime()) / (7 * 24 * 3600 * 1000));
}

const format = (options: Intl.DateTimeFormatOptions) => {
	const formatter = new Intl.DateTimeFormat('de-DE', options);
	return (day: string) => formatter.format(parse(day));
};

export const weekdayShort = format({ weekday: 'short' });
export const weekdayLong = format({ weekday: 'long' });
export const dayAndMonth = format({ day: 'numeric', month: 'long' });

/** "7. bis 13. Dezember" bzw. "30. November bis 6. Dezember" */
export function weekRange(monday: string): string {
	const sunday = addDays(monday, 6);
	const start =
		monday.slice(0, 7) === sunday.slice(0, 7) ? `${Number(monday.slice(8))}.` : dayAndMonth(monday);
	return `${start} bis ${dayAndMonth(sunday)}`;
}
