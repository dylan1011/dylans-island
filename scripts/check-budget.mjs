#!/usr/bin/env node
// Fails CI when the built site gets heavier than budgets.json allows (gzip sizes).
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

const DIST = path.resolve(process.env.BUILD_OUT || 'dist');
const budgets = JSON.parse(fs.readFileSync('budgets.json', 'utf8'));
const gz = (file) => zlib.gzipSync(fs.readFileSync(file), { level: 9 }).length / 1024;

if (!fs.existsSync(DIST)) {
  console.error('[budget] dist/ not found. Run "npm run build" first.');
  process.exit(1);
}
const files = fs.readdirSync(path.join(DIST, 'assets')).map((f) => path.join(DIST, 'assets', f));
const js = files.filter((f) => f.endsWith('.js')).reduce((n, f) => n + gz(f), 0);
const css = files.filter((f) => f.endsWith('.css')).reduce((n, f) => n + gz(f), 0);
const html = gz(path.join(DIST, 'index.html'));

const rows = [
  ['JS (gzip)', js, budgets.totalJsGzipKB],
  ['CSS (gzip)', css, budgets.totalCssGzipKB],
  ['HTML (gzip)', html, budgets.htmlGzipKB],
];
let failed = false;
for (const [name, size, max] of rows) {
  const ok = size <= max;
  if (!ok) failed = true;
  console.log(`[budget] ${ok ? 'ok  ' : 'OVER'} ${name.padEnd(12)} ${size.toFixed(1).padStart(7)} KB / ${max} KB`);
}
if (failed) {
  console.error('[budget] Over budget. Trim the code or raise the limit in budgets.json on purpose.');
  process.exit(1);
}
