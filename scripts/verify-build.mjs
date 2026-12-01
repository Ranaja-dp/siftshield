import { readFile, stat } from 'node:fs/promises';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../dist/', import.meta.url));
const html = await readFile(resolve(root, 'index.html'), 'utf8');

const requiredHtml = [
  'http-equiv="Content-Security-Policy"',
  "script-src 'self'",
  "connect-src 'self'",
  'https://ranaja-dp.github.io/siftshield/',
  'https://ranaja-dp.github.io/siftshield/social-preview.png',
];
for (const fragment of requiredHtml) {
  if (!html.includes(fragment)) {
    throw new Error(`Production HTML is missing required metadata or policy fragment: ${fragment}`);
  }
}

const requiredFiles = ['social-preview.png', 'social-preview.svg', 'sitemap.xml', 'robots.txt', 'sw.js', 'manifest.webmanifest'];
for (const name of requiredFiles) {
  const details = await stat(resolve(root, name));
  if (!details.isFile() || details.size === 0) {
    throw new Error(`Production asset is missing or empty: ${name}`);
  }
}

const preview = await readFile(resolve(root, 'social-preview.png'));
const pngSignature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
if (!preview.subarray(0, 8).equals(pngSignature)) {
  throw new Error('Social preview must be a valid PNG image.');
}
const width = preview.readUInt32BE(16);
const height = preview.readUInt32BE(20);
if (width !== 1200 || height !== 630) {
  throw new Error(`Social preview must be 1200 × 630; found ${width} × ${height}.`);
}

const robots = await readFile(resolve(root, 'robots.txt'), 'utf8');
if (!robots.includes('Sitemap: https://ranaja-dp.github.io/siftshield/sitemap.xml')) {
  throw new Error('robots.txt is missing the public sitemap reference.');
}

const sitemap = await readFile(resolve(root, 'sitemap.xml'), 'utf8');
if (!sitemap.includes('<loc>https://ranaja-dp.github.io/siftshield/</loc>')) {
  throw new Error('Sitemap is missing the canonical live application URL.');
}

const serviceWorker = await readFile(resolve(root, 'sw.js'), 'utf8');
if (!serviceWorker.includes('key.startsWith(CACHE_PREFIX)')) {
  throw new Error('Service-worker cache cleanup must be restricted to SiftShield cache names.');
}

console.log('Production artifact verified: CSP, canonical metadata, sitemap, PWA files and cache isolation.');
