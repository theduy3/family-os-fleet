#!/usr/bin/env node
import { mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { extname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
// Stamps a build-time brand (brands/<slug>/) onto the source tree before the web build.
// Source strings stay "FamilyOS"; the brand packet only overrides them in the image.
// Usage: node scripts/brand-stamp.mjs <slug>   (or BRAND=<slug> with no argument)
import { deflateSync } from 'node:zlib';

const root = process.env.FAMOS_BRAND_ROOT || join(fileURLToPath(import.meta.url), '..', '..');
const slug = process.argv[2] || process.env.BRAND;
if (!slug) {
	console.error('usage: brand-stamp.mjs <brand-slug>');
	process.exit(1);
}
const brandDir = join(root, 'brands', slug);
let brand;
try {
	brand = JSON.parse(readFileSync(join(brandDir, 'brand.json'), 'utf8'));
} catch {
	console.error(`no brand packet at brands/${slug}/brand.json`);
	process.exit(1);
}
if (typeof brand.name !== 'string' || !brand.name.trim()) {
	console.error(`brands/${slug}/brand.json: "name" must be a non-empty string`);
	process.exit(1);
}

const name = brand.name.trim();

// ---------------------------------------------------------------------------
// Letter-tile icon: a flat rounded tile with the brand letter as a pixel-glyph
// mark. Glyphs are 11-wide x 15-tall bitmaps; A-Z and 0-9 are defined.
// ---------------------------------------------------------------------------
const GLYPHS = {
	A: [
		'00001111000',
		'00011111100',
		'00111001110',
		'00111001110',
		'01110000111',
		'01110000111',
		'11100000011',
		'11111111111',
		'11111111111',
		'11100000011',
		'11100000011',
		'11100000011',
		'11100000011',
		'11100000011',
		'11100000011',
	],
	B: [
		'11111111100',
		'11111111110',
		'11100000111',
		'11100000111',
		'11100000111',
		'11111111110',
		'11111111110',
		'11100000111',
		'11100000111',
		'11100000111',
		'11100000111',
		'11100000111',
		'11111111110',
		'11111111100',
		'00000000000',
	],
	C: [
		'00011111100',
		'00111111110',
		'01110000111',
		'11100000111',
		'11100000000',
		'11100000000',
		'11100000000',
		'11100000000',
		'11100000000',
		'11100000000',
		'11100000111',
		'01110000111',
		'00111111110',
		'00011111100',
		'00000000000',
	],
	D: [
		'11111111000',
		'11111111100',
		'11100011110',
		'11100001111',
		'11100000111',
		'11100000111',
		'11100000111',
		'11100000111',
		'11100000111',
		'11100000111',
		'11100001111',
		'11100011110',
		'11111111100',
		'11111111000',
		'00000000000',
	],
	E: [
		'11111111111',
		'11111111111',
		'11100000000',
		'11100000000',
		'11100000000',
		'11111111110',
		'11111111110',
		'11100000000',
		'11100000000',
		'11100000000',
		'11100000000',
		'11100000000',
		'11111111111',
		'11111111111',
		'00000000000',
	],
	F: [
		'11111111111',
		'11111111111',
		'11100000000',
		'11100000000',
		'11100000000',
		'11111111110',
		'11111111110',
		'11100000000',
		'11100000000',
		'11100000000',
		'11100000000',
		'11100000000',
		'11100000000',
		'11100000000',
		'00000000000',
	],
	G: [
		'00011111100',
		'00111111110',
		'01110000111',
		'11100000111',
		'11100000000',
		'11100000000',
		'11100011111',
		'11100011111',
		'11100000111',
		'11100000111',
		'11100000111',
		'01110000111',
		'00111111110',
		'00011111100',
		'00000000000',
	],
	H: [
		'11100000111',
		'11100000111',
		'11100000111',
		'11100000111',
		'11100000111',
		'11111111111',
		'11111111111',
		'11100000111',
		'11100000111',
		'11100000111',
		'11100000111',
		'11100000111',
		'11100000111',
		'11100000111',
		'00000000000',
	],
	I: [
		'01111111110',
		'01111111110',
		'00000111000',
		'00000111000',
		'00000111000',
		'00000111000',
		'00000111000',
		'00000111000',
		'00000111000',
		'00000111000',
		'00000111000',
		'00000111000',
		'01111111110',
		'01111111110',
		'00000000000',
	],
	J: [
		'00000111111',
		'00000111111',
		'00000001110',
		'00000001110',
		'00000001110',
		'00000001110',
		'00000001110',
		'00000001110',
		'00000001110',
		'11100001110',
		'11100001110',
		'11100001110',
		'01111111100',
		'00111111000',
		'00000000000',
	],
	K: [
		'11100000111',
		'11100001110',
		'11100011100',
		'11100111000',
		'11101110000',
		'11111100000',
		'11111100000',
		'11101110000',
		'11100111000',
		'11100011100',
		'11100001110',
		'11100001110',
		'11100000111',
		'11100000111',
		'00000000000',
	],
	L: [
		'11100000000',
		'11100000000',
		'11100000000',
		'11100000000',
		'11100000000',
		'11100000000',
		'11100000000',
		'11100000000',
		'11100000000',
		'11100000000',
		'11100000000',
		'11100000000',
		'11111111111',
		'11111111111',
		'00000000000',
	],
	M: [
		'11000000011',
		'11100000111',
		'11110001111',
		'11111011111',
		'11111111111',
		'11111111111',
		'11101110111',
		'11101110111',
		'11100000111',
		'11100000111',
		'11100000111',
		'11100000111',
		'11100000111',
		'11100000111',
		'00000000000',
	],
	N: [
		'11100000111',
		'11100000111',
		'11110000111',
		'11110000111',
		'11111000111',
		'11111000111',
		'11101110111',
		'11100111111',
		'11100011111',
		'11100001111',
		'11100001111',
		'11100000111',
		'11100000111',
		'11100000111',
		'00000000000',
	],
	O: [
		'00011111100',
		'00111111110',
		'01110000111',
		'11100000111',
		'11100000111',
		'11100000111',
		'11100000111',
		'11100000111',
		'11100000111',
		'11100000111',
		'11100000111',
		'01110000111',
		'00111111110',
		'00011111100',
		'00000000000',
	],
	P: [
		'11111111100',
		'11111111110',
		'11100000111',
		'11100000111',
		'11100000111',
		'11100000111',
		'11111111110',
		'11111111100',
		'11100000000',
		'11100000000',
		'11100000000',
		'11100000000',
		'11100000000',
		'11100000000',
		'00000000000',
	],
	Q: [
		'00011111100',
		'00111111110',
		'01110000111',
		'11100000111',
		'11100000111',
		'11100000111',
		'11100000111',
		'11100000111',
		'11100000111',
		'11100111111',
		'11100011110',
		'01110011100',
		'00111111011',
		'00011111001',
		'00000000000',
	],
	R: [
		'11111111100',
		'11111111110',
		'11100000111',
		'11100000111',
		'11100000111',
		'11111111110',
		'11111111100',
		'11100011100',
		'11100001110',
		'11100001110',
		'11100000111',
		'11100000111',
		'11100000111',
		'11100000111',
		'00000000000',
	],
	S: [
		'00011111110',
		'00111111111',
		'01110000000',
		'11100000000',
		'11100000000',
		'01111000000',
		'00111111100',
		'00001111110',
		'00000001110',
		'00000000111',
		'00000000111',
		'11100000111',
		'11111111110',
		'01111111100',
		'00000000000',
	],
	T: [
		'11111111111',
		'11111111111',
		'00000111000',
		'00000111000',
		'00000111000',
		'00000111000',
		'00000111000',
		'00000111000',
		'00000111000',
		'00000111000',
		'00000111000',
		'00000111000',
		'00000111000',
		'00000111000',
		'00000000000',
	],
	U: [
		'11100000111',
		'11100000111',
		'11100000111',
		'11100000111',
		'11100000111',
		'11100000111',
		'11100000111',
		'11100000111',
		'11100000111',
		'11100000111',
		'11100000111',
		'11100000111',
		'01111111110',
		'00111111100',
		'00000000000',
	],
	V: [
		'11100000111',
		'11100000111',
		'11100000111',
		'11100000111',
		'11100000111',
		'01110001110',
		'01110001110',
		'01110001110',
		'00111011100',
		'00111011100',
		'00011111000',
		'00011111000',
		'00001110000',
		'00001110000',
		'00000000000',
	],
	W: [
		'11100000111',
		'11100000111',
		'11100000111',
		'11100000111',
		'11100000111',
		'11100000111',
		'11101110111',
		'11101110111',
		'11101110111',
		'01111111110',
		'01111111110',
		'01111111110',
		'00111001100',
		'00111001100',
		'00000000000',
	],
	X: [
		'11100000111',
		'11100000111',
		'01110001110',
		'00111011100',
		'00011111000',
		'00001110000',
		'00001110000',
		'00011111000',
		'00111011100',
		'01110001110',
		'11100000111',
		'11100000111',
		'11100000111',
		'11100000111',
		'00000000000',
	],
	Y: [
		'11100000111',
		'11100000111',
		'01110001110',
		'00111011100',
		'00011111000',
		'00001110000',
		'00001110000',
		'00001110000',
		'00001110000',
		'00001110000',
		'00001110000',
		'00001110000',
		'00001110000',
		'00001110000',
		'00000000000',
	],
	Z: [
		'11111111111',
		'11111111111',
		'00000000111',
		'00000001110',
		'00000011100',
		'00000111000',
		'00001110000',
		'00011100000',
		'00111000000',
		'01110000000',
		'11100000000',
		'11100000000',
		'11111111111',
		'11111111111',
		'00000000000',
	],
};

const letter = (brand.letter || name[0] || '?').toUpperCase();
const glyph = GLYPHS[letter];
if (!glyph) {
	console.error(`brands/${slug}: no glyph for letter "${letter}"`);
	process.exit(1);
}
const icon = brand.icon || {};
const tile = icon.tile || '#1d1c1a';
const ink = icon.ink || '#f5f1e8';
const radius = icon.radius ?? 0.24; // fraction of the tile size

// Coverage of the letter at (u, v) in [0,1] tile coordinates. The letter box is
// centred, 56% of the tile height; glyphs are 11x15 bitmaps sampled SSxSS.
function letterCoverage(u, v, SS) {
	const gw = 11,
		gh = 15;
	const box = 0.56;
	const bw = (box * gw) / gh;
	const gx = (u - (1 - bw) / 2) / bw;
	const gy = (v - (1 - box) / 2) / box;
	if (gx < 0 || gx >= 1 || gy < 0 || gy >= 1) return 0;
	let cov = 0;
	for (let sy = 0; sy < SS; sy++) {
		for (let sx = 0; sx < SS; sx++) {
			const c = Math.floor(gx * gw + (sx + 0.5) / SS - 0.5);
			const r = Math.floor(gy * gh + (sy + 0.5) / SS - 0.5);
			if (r >= 0 && r < gh && c >= 0 && c < gw && glyph[r][c] === '1') cov++;
		}
	}
	return cov / (SS * SS);
}
const CRC_TABLE = (() => {
	const t = new Uint32Array(256);
	for (let n = 0; n < 256; n++) {
		let c = n;
		for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
		t[n] = c >>> 0;
	}
	return t;
})();
function crc32(buf) {
	let c = 0xffffffff;
	for (const b of buf) c = CRC_TABLE[(c ^ b) & 0xff] ^ (c >>> 8);
	return (c ^ 0xffffffff) >>> 0;
}
function chunk(type, data) {
	const len = Buffer.alloc(4);
	len.writeUInt32BE(data.length);
	const body = Buffer.concat([Buffer.from(type, 'ascii'), data]);
	const crc = Buffer.alloc(4);
	crc.writeUInt32BE(crc32(body));
	return Buffer.concat([len, body, crc]);
}
function pngEncode(rgba, w, h) {
	const raw = Buffer.alloc((w * 4 + 1) * h);
	for (let y = 0; y < h; y++) {
		raw[y * (w * 4 + 1)] = 0;
		rgba.copy(raw, y * (w * 4 + 1) + 1, y * w * 4, (y + 1) * w * 4);
	}
	const ihdr = Buffer.alloc(13);
	ihdr.writeUInt32BE(w, 0);
	ihdr.writeUInt32BE(h, 4);
	ihdr[8] = 8; // bit depth
	ihdr[9] = 6; // RGBA
	return Buffer.concat([
		Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
		chunk('IHDR', ihdr),
		chunk('IDAT', deflateSync(raw, { level: 9 })),
		chunk('IEND', Buffer.alloc(0)),
	]);
}

function hexRgb(hex) {
	const m = /^#?([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(hex);
	if (!m) throw new Error(`bad color ${hex}`);
	return [parseInt(m[1], 16), parseInt(m[2], 16), parseInt(m[3], 16)];
}
// Rounded-rect signed distance in tile coords; positive inside.
function tileInside(u, v, half, r) {
	const px = Math.abs(u - 0.5) - (half - r);
	const py = Math.abs(v - 0.5) - (half - r);
	const ax = Math.max(px, 0);
	const ay = Math.max(py, 0);
	const outside = Math.hypot(ax, ay);
	const inside = Math.min(Math.max(px, py), 0);
	return inside + outside - r; // <=0 inside
}

function renderIcon(size, { fullBleed }) {
	const [tr, tg, tb] = hexRgb(tile);
	const [ir, ig, ib] = hexRgb(ink);
	const rgba = Buffer.alloc(size * size * 4);
	const half = 0.5; // tile fills the canvas; the launcher mask crops maskable icons
	const r = radius;
	const SS = 8;
	for (let y = 0; y < size; y++) {
		for (let x = 0; x < size; x++) {
			const u = (x + 0.5) / size;
			const v = (y + 0.5) / size;
			const d = tileInside(u, v, half, r);
			const aa = Math.min(Math.max(-d * size, 0), 1); // 0 outside..1 inside over ~1px
			// For full-bleed (maskable) the whole canvas is tile.
			const a = fullBleed ? 1 : aa;
			if (a <= 0) continue;
			const cov = letterCoverage(u, v, SS);
			const o = (y * size + x) * 4;
			rgba[o] = Math.round(tr + (ir - tr) * cov);
			rgba[o + 1] = Math.round(tg + (ig - tg) * cov);
			rgba[o + 2] = Math.round(tb + (ib - tb) * cov);
			rgba[o + 3] = Math.round(255 * a);
		}
	}
	return rgba;
}

function downscale(src, from, to) {
	const out = Buffer.alloc(to * to * 4);
	const ratio = from / to;
	for (let y = 0; y < to; y++) {
		for (let x = 0; x < to; x++) {
			const x0 = Math.floor(x * ratio);
			const x1 = Math.min(Math.floor((x + 1) * ratio), from);
			const y0 = Math.floor(y * ratio);
			const y1 = Math.min(Math.floor((y + 1) * ratio), from);
			let r = 0,
				g = 0,
				b = 0,
				a = 0;
			for (let yy = y0; yy < y1; yy++) {
				for (let xx = x0; xx < x1; xx++) {
					const o = (yy * from + xx) * 4;
					r += src[o];
					g += src[o + 1];
					b += src[o + 2];
					a += src[o + 3];
				}
			}
			const n = (x1 - x0) * (y1 - y0);
			const o = (y * to + x) * 4;
			out[o] = Math.round(r / n);
			out[o + 1] = Math.round(g / n);
			out[o + 2] = Math.round(b / n);
			out[o + 3] = Math.round(a / n);
		}
	}
	return out;
}

// SVG favicon: the letter rendered as filled rects matching the PNG pixels.
function iconSvg() {
	const N = 64; // raster grid inside the svg
	const cells = [];
	for (let r = 0; r < 15; r++) {
		for (let c = 0; c < 11; c++) {
			if (glyph[r][c] !== '1') continue;
			// glyph box metrics must match letterCoverage
			const box = 0.56 * N;
			const bw = (box * 11) / 15;
			const x0 = (N - bw) / 2;
			const y0 = (N - box) / 2;
			const w = bw / 11;
			const h = box / 15;
			cells.push(
				`<rect x="${(x0 + c * w).toFixed(2)}" y="${(y0 + r * h).toFixed(2)}" width="${w.toFixed(2)}" height="${h.toFixed(2)}" fill="${ink}"/>`,
			);
		}
	}
	const rx = (radius * N).toFixed(1);
	return (
		`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${N} ${N}"><title>${name}</title>` +
		`<rect width="${N}" height="${N}" rx="${rx}" fill="${tile}"/>` +
		cells.join('') +
		`</svg>`
	);
}

// ---------------------------------------------------------------------------
// Apply icons.
// ---------------------------------------------------------------------------
const staticDir = join(root, 'apps/web/static');
mkdirSync(staticDir, { recursive: true });
const big = renderIcon(512, { fullBleed: false });
writeFileSync(join(staticDir, 'icon-512.png'), pngEncode(big, 512, 512));
writeFileSync(join(staticDir, 'icon-192.png'), pngEncode(downscale(big, 512, 192), 192, 192));
writeFileSync(
	join(staticDir, 'icon-maskable-512.png'),
	pngEncode(renderIcon(512, { fullBleed: true }), 512, 512),
);
writeFileSync(
	join(staticDir, 'apple-touch-icon.png'),
	pngEncode(downscale(big, 512, 180), 180, 180),
);
writeFileSync(join(staticDir, 'favicon.svg'), iconSvg());
console.log(`icons: letter-tile "${letter}" stamped into apps/web/static`);

// ---------------------------------------------------------------------------
// Apply the name. Whole-word literal swap of "FamilyOS" in:
//  - every *.json under apps/, packages/, extensions/, languages/ (catalogs,
//    openapi.json, manifests)
//  - *.ts under apps/server/src, packages/*/src, extensions/*/src
//  - apps/web/src/app.html
// Skipped: .git, node_modules, apps/e2e (uses "FamilyOS" as a code
// identifier, not a string), docs (prose describes the open-source project).
// ---------------------------------------------------------------------------
const skipDirs = new Set(['.git', 'node_modules', 'dist', 'build', '.svelte-kit']);
const jsonRoots = ['apps', 'packages', 'extensions', 'languages'];
const codeRoots = [
	join('apps/server/src'),
	join('apps/web/src'),
	...listDirs('packages').map((d) => join(d, 'src')),
	...listDirs('extensions').map((d) => join(d, 'src')),
];

function listDirs(dir) {
	try {
		return readdirSync(join(root, dir))
			.filter((f) => statSync(join(root, dir, f)).isDirectory() && !f.startsWith('.'))
			.map((f) => join(dir, f));
	} catch {
		return [];
	}
}

const nameRe = /\bFamilyOS\b/g;
let touched = 0;
function stampFile(path) {
	const text = readFileSync(path, 'utf8');
	if (!nameRe.test(text)) return;
	nameRe.lastIndex = 0;
	writeFileSync(path, text.replace(nameRe, name));
	touched++;
}
function walk(dir, exts) {
	for (const entry of readdirSync(join(root, dir), { withFileTypes: true })) {
		const rel = join(dir, entry.name);
		if (entry.isDirectory()) {
			if (!skipDirs.has(entry.name)) walk(rel, exts);
			continue;
		}
		if (rel.startsWith('apps/e2e/')) continue;
		if (exts.has(extname(entry.name))) stampFile(join(root, rel));
	}
}
for (const dir of jsonRoots) {
	if (!statSync(join(root, dir), { throwIfNoEntry: false })?.isDirectory()) continue;
	walk(dir, new Set(['.json']));
}
for (const dir of codeRoots) {
	if (!statSync(join(root, dir), { throwIfNoEntry: false })?.isDirectory()) continue;
	walk(dir, new Set(['.ts', '.svelte']));
}
for (const cssRoot of [join('apps/web/src'), join('packages/ui/src')]) {
	if (!statSync(join(root, cssRoot), { throwIfNoEntry: false })?.isDirectory()) continue;
	walk(cssRoot, new Set(['.css']));
}
stampFile(join(root, 'apps/web/src/app.html'));
stampFile(join(root, 'apps/web/static/manifest.webmanifest'));
// app.html <title> and manifest already covered by the literal swap.
console.log(`name: stamped "${name}" over ${touched} files`);
console.log(`brand "${slug}" (${name}) applied`);
