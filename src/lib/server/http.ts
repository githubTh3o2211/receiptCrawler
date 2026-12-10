import { lookup } from 'node:dns';
import http from 'node:http';
import https from 'node:https';
import { BlockList, isIP, type LookupFunction } from 'node:net';
import { brotliDecompressSync, gunzipSync, inflateSync } from 'node:zlib';

export const USER_AGENT = process.env.KUECHENBON_USER_AGENT ?? 'kuechenbon/1.0';

const TIMEOUT = 10_000;
const MAX_BYTES = 4 * 1024 * 1024;
const MAX_REDIRECTS = 4;

/** Fehler mit einer Meldung, die so in der Oberfläche stehen darf. */
export class FetchError extends Error {}

/*
 * Links kommen vom Benutzer, abgerufen werden sie vom Server. Ohne Sperre ließe sich die App
 * damit auf den Router oder andere Geräte im Heimnetz ansetzen (SSRF).
 */
const blocked = new BlockList();
for (const [net, prefix] of [
	['0.0.0.0', 8], ['10.0.0.0', 8], ['100.64.0.0', 10], ['127.0.0.0', 8], ['169.254.0.0', 16],
	['172.16.0.0', 12], ['192.0.0.0', 24], ['192.168.0.0', 16], ['198.18.0.0', 15],
	['224.0.0.0', 4], ['240.0.0.0', 4]
] as const) {
	blocked.addSubnet(net, prefix, 'ipv4');
}

export function isPublicAddress(ip: string): boolean {
	const family = isIP(ip);
	if (family === 4) return !blocked.check(ip, 'ipv4');
	// Bei IPv6 nur der öffentliche Bereich 2000::/3, ohne die Tunnelnetze, in denen eine IPv4 steckt.
	if (family === 6) return /^[23][0-9a-f]{3}:/i.test(ip) && !/^(2002:|2001:0{0,4}:)/i.test(ip);
	return false;
}

const NOT_PUBLIC = 'Diese Adresse liegt nicht im öffentlichen Internet.';

/** Prüft die Adresse beim Verbindungsaufbau, damit sie zwischen Prüfung und Abruf nicht wechseln kann. */
const guardedLookup: LookupFunction = (hostname, options, callback) => {
	lookup(hostname, { ...options, all: true }, (error, addresses) => {
		if (error) return callback(error, '', 0);
		if (!addresses.length || addresses.some(({ address }) => !isPublicAddress(address))) {
			return callback(new FetchError(NOT_PUBLIC), '', 0);
		}
		if (options.all) callback(null, addresses);
		else callback(null, addresses[0]!.address, addresses[0]!.family);
	});
};

export function checkUrl(url: URL): void {
	if (url.protocol !== 'http:' && url.protocol !== 'https:') {
		throw new FetchError('Nur Links, die mit http:// oder https:// beginnen, können geholt werden.');
	}
	if (url.port || url.username || url.password) {
		throw new FetchError('Links mit Port oder Zugangsdaten werden nicht geholt.');
	}
	const host = url.hostname.replace(/^\[|\]$/g, '');
	if (isIP(host) && !isPublicAddress(host)) throw new FetchError(NOT_PUBLIC);
}

function decompress(body: Buffer, encoding: string | undefined): Buffer {
	const limit = { maxOutputLength: MAX_BYTES };
	if (encoding === 'gzip') return gunzipSync(body, limit);
	if (encoding === 'deflate') return inflateSync(body, limit);
	if (encoding === 'br') return brotliDecompressSync(body, limit);
	return body;
}

function charsetOf(contentType: string, body: Buffer): string {
	return (
		contentType.match(/charset=["']?([\w-]+)/i)?.[1] ??
		body.subarray(0, 2048).toString('latin1').match(/<meta[^>]+charset=["']?([\w-]+)/i)?.[1] ??
		'utf-8'
	);
}

function request(url: URL): Promise<{ redirect: string } | { html: string }> {
	return new Promise((resolve, reject) => {
		const client = url.protocol === 'https:' ? https : http;
		const req = client.get(
			url,
			{
				lookup: guardedLookup,
				signal: AbortSignal.timeout(TIMEOUT),
				headers: { 'user-agent': USER_AGENT, accept: 'text/html', 'accept-encoding': 'gzip, br' }
			},
			(res) => {
				const refuse = (message: string) => {
					reject(new FetchError(message));
					res.destroy();
				};
				const status = res.statusCode ?? 0;
				const type = res.headers['content-type'] ?? '';

				if (status >= 300 && status < 400 && res.headers.location) {
					resolve({ redirect: res.headers.location });
					res.destroy();
					return;
				}
				if (status !== 200) return refuse(`${url.hostname} antwortet mit Fehler ${status}.`);
				if (!/html/i.test(type)) return refuse('Hinter dem Link liegt keine Webseite.');

				const chunks: Buffer[] = [];
				let size = 0;
				res.on('data', (chunk: Buffer) => {
					size += chunk.length;
					if (size > MAX_BYTES) refuse('Die Seite ist zu groß.');
					else chunks.push(chunk);
				});
				res.on('error', reject);
				res.on('end', () => {
					try {
						const body = decompress(Buffer.concat(chunks), res.headers['content-encoding']);
						resolve({ html: new TextDecoder(charsetOf(type, body)).decode(body) });
					} catch {
						reject(new FetchError('Die Seite konnte nicht gelesen werden.'));
					}
				});
			}
		);
		req.on('error', reject);
	});
}

/** Holt eine Webseite aus dem öffentlichen Internet und folgt dabei Weiterleitungen. */
export async function fetchPage(address: string): Promise<{ html: string; url: string }> {
	let url: URL;
	try {
		url = new URL(address);
	} catch {
		throw new FetchError('Das ist kein gültiger Link.');
	}

	for (let hop = 0; hop <= MAX_REDIRECTS; hop++) {
		checkUrl(url);
		let result;
		try {
			result = await request(url);
		} catch (error) {
			if (error instanceof FetchError) throw error;
			throw new FetchError(`${url.hostname} ist nicht erreichbar.`, { cause: error });
		}
		if ('html' in result) return { html: result.html, url: url.href };
		url = new URL(result.redirect, url);
	}
	throw new FetchError('Der Link leitet zu oft weiter.');
}
