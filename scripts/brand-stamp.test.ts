import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const script = join(import.meta.dirname, 'brand-stamp.mjs');

function fixture(): string {
	const dir = mkdtempSync(join(tmpdir(), 'brand-stamp-'));
	mkdirSync(join(dir, 'brands/test'), { recursive: true });
	writeFileSync(
		join(dir, 'brands/test/brand.json'),
		JSON.stringify({
			name: 'Test Salon',
			letter: 'T',
			icon: { tile: '#112233', ink: '#ffffff', radius: 0.2 },
		}),
	);
	mkdirSync(join(dir, 'apps/web/src/messages'), { recursive: true });
	mkdirSync(join(dir, 'apps/web/static'), { recursive: true });
	writeFileSync(
		join(dir, 'apps/web/src/messages/en.json'),
		JSON.stringify({ app_name: 'FamilyOS', setup_title: 'Welcome to FamilyOS' }),
	);
	writeFileSync(
		join(dir, 'apps/web/static/manifest.webmanifest'),
		JSON.stringify({ name: 'FamilyOS', short_name: 'FamilyOS' }),
	);
	writeFileSync(
		join(dir, 'apps/web/src/app.html'),
		'<html><head><title>FamilyOS</title></head></html>',
	);
	return dir;
}

function pngSignature(path: string): boolean {
	const b = readFileSync(path);
	return b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]));
}

function pngSize(path: string): [number, number] {
	const b = readFileSync(path);
	return [b.readUInt32BE(16), b.readUInt32BE(20)];
}

describe('brand-stamp', () => {
	it('stamps the brand name into catalogs, manifest and app.html', () => {
		const dir = fixture();
		execFileSync('node', [script, 'test'], { env: { ...process.env, FAMOS_BRAND_ROOT: dir } });
		const en = JSON.parse(readFileSync(join(dir, 'apps/web/src/messages/en.json'), 'utf8'));
		expect(en.app_name).toBe('Test Salon');
		expect(en.setup_title).toBe('Welcome to Test Salon');
		const manifest = JSON.parse(
			readFileSync(join(dir, 'apps/web/static/manifest.webmanifest'), 'utf8'),
		);
		expect(manifest.name).toBe('Test Salon');
		expect(manifest.short_name).toBe('Test Salon');
		expect(readFileSync(join(dir, 'apps/web/src/app.html'), 'utf8')).toContain(
			'<title>Test Salon</title>',
		);
	});

	it('writes letter-tile icons in every slot', () => {
		const dir = fixture();
		execFileSync('node', [script, 'test'], { env: { ...process.env, FAMOS_BRAND_ROOT: dir } });
		const staticDir = join(dir, 'apps/web/static');
		expect(pngSize(join(staticDir, 'icon-512.png'))).toEqual([512, 512]);
		expect(pngSize(join(staticDir, 'icon-192.png'))).toEqual([192, 192]);
		expect(pngSize(join(staticDir, 'icon-maskable-512.png'))).toEqual([512, 512]);
		expect(pngSize(join(staticDir, 'apple-touch-icon.png'))).toEqual([180, 180]);
		expect(pngSignature(join(staticDir, 'icon-512.png'))).toBe(true);
		const svg = readFileSync(join(staticDir, 'favicon.svg'), 'utf8');
		expect(svg).toContain('<title>Test Salon</title>');
		expect(svg).toContain('#112233');
	});

	it('fails on an unknown brand', () => {
		const dir = fixture();
		expect(() =>
			execFileSync('node', [script, 'nope'], {
				env: { ...process.env, FAMOS_BRAND_ROOT: dir },
				stdio: 'pipe',
			}),
		).toThrow();
	});
});
