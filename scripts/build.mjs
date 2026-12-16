#!/usr/bin/env node
// Production build. No framework, no bundler required.
//   1. Validate content and environment (fail fast with clear messages).
//   2. Verify the vendored three.js checksum (supply-chain check).
//   3. Minify (esbuild, if installed), content-hash and SRI-hash every asset.
//   4. Render index.html with the text resume, meta tags and JSON-LD.
//   5. Write robots.txt, sitemap.xml, security.txt and version.json.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { loadContent, validateContent } from './lib/content.mjs';
import { buildRuntimeConfig } from './lib/config.mjs';
import { renderStaticResume, renderJsonLd, metaDescription, esc } from './lib/render.mjs';

const ROOT = process.cwd();
const SRC = path.join(ROOT, 'src');
const OUT = path.resolve(ROOT, process.env.BUILD_OUT || 'dist');
const ASSETS = path.join(OUT, 'assets');

// three.js r128, MIT. Pinned by checksum so a changed file fails the build.
const THREE_SHA256 = '9274bbcec8d96168626c732b5d31c775aa8cfb7eaa0599bec0c175908a2c1ce2';

const log = (...a) => console.log('[build]', ...a);
function fail(msg) {
  console.error(`\n[build] FAILED: ${msg}\n`);
  process.exit(1);
}

// ---------- 1. content + config ----------
const content = loadContent(path.join(SRC, 'js/content.js'));
const contentErrors = validateContent(content);
if (contentErrors.length) fail(`content.js has problems:\n  - ${contentErrors.join('\n  - ')}`);

const { config, errors: envErrors } = buildRuntimeConfig(process.env);
if (envErrors.length) fail(`environment variables have problems:\n  - ${envErrors.join('\n  - ')}`);
log(`env=${config.env} release=${config.release} site=${config.siteUrl} realtime=${config.realtime.provider}`);

// ---------- 2. vendor check ----------
const threeBuf = fs.readFileSync(path.join(SRC, 'vendor/three.min.js'));
const threeSha = crypto.createHash('sha256').update(threeBuf).digest('hex');
if (threeSha !== THREE_SHA256) fail(`src/vendor/three.min.js checksum changed.\n  expected ${THREE_SHA256}\n  got      ${threeSha}\n  If you upgraded three.js on purpose, update THREE_SHA256 in scripts/build.mjs.`);

// ---------- 3. assets ----------
let esbuild = null;
try {
  esbuild = await import('esbuild');
} catch {
  log('esbuild not installed: assets are copied without minifying (run "npm install" for smaller files).');
}

fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(ASSETS, { recursive: true });

const configJs = `/* generated at build time: public settings only, no secrets */\nwindow.ISLAND_CONFIG=Object.freeze(${JSON.stringify(config)});\n`;

// Order matters: scripts are deferred and run in this order.
const SCRIPTS = [
  { name: 'config', ext: 'js', code: configJs, minify: false },
  { name: 'monitor', file: 'js/monitor.js' },
  { name: 'content', file: 'js/content.js', keepNames: true },
  { name: 'three-r128', file: 'vendor/three.min.js', minify: false },
  { name: 'realtime', file: 'js/realtime.js' },
  { name: 'perf', file: 'js/perf.js' },
  { name: 'app', file: 'js/app.js' },
  { name: 'shell', file: 'js/shell.js' },
];
const STYLES = [
  { name: 'island', file: 'css/island.css' },
  { name: 'shell', file: 'css/shell.css' },
];

async function emit(asset, loader) {
  let code = asset.code ?? fs.readFileSync(path.join(SRC, asset.file), 'utf8');
  if (esbuild && asset.minify !== false) {
    const r = await esbuild.transform(code, {
      loader,
      minify: true,
      minifyIdentifiers: !asset.keepNames,
      target: loader === 'css' ? ['chrome100', 'safari15', 'firefox100'] : 'es2018',
      legalComments: 'none',
      charset: 'utf8',
    });
    code = r.code;
  }
  const buf = Buffer.from(code, 'utf8');
  const hash = crypto.createHash('sha256').update(buf).digest('hex').slice(0, 10);
  const file = `${asset.name}.${hash}.${asset.ext || loader}`;
  fs.writeFileSync(path.join(ASSETS, file), buf);
  const integrity = `sha384-${crypto.createHash('sha384').update(buf).digest('base64')}`;
  return { name: asset.name, href: `/assets/${file}`, integrity, bytes: buf.length };
}

const scripts = [];
for (const s of SCRIPTS) scripts.push(await emit(s, 'js'));
const styles = [];
for (const s of STYLES) styles.push(await emit(s, 'css'));

// Vercel injects these routes when Web Analytics / Speed Insights are enabled.
const vercelScripts = process.env.VERCEL
  ? '\n<script defer src="/_vercel/insights/script.js"></script>\n<script defer src="/_vercel/speed-insights/script.js"></script>'
  : '';

// ---------- 4. html ----------
const title = `${content.person.shortName} · ${content.person.title} · Dylan's Island`;
const tpl = fs.readFileSync(path.join(SRC, 'index.html'), 'utf8');
const fill = (html) => html
  .replaceAll('{{TITLE}}', esc(title))
  .replaceAll('{{DESCRIPTION}}', esc(metaDescription(content)))
  .replaceAll('{{AUTHOR}}', esc(content.person.name))
  .replaceAll('{{SITE_URL}}', esc(config.siteUrl))
  .replace('{{JSONLD}}', () => renderJsonLd(content, config.siteUrl))
  .replace('{{STATIC_RESUME}}', () => renderStaticResume(content))
  .replace('{{STYLES}}', () => styles.map((s) => `<link rel="stylesheet" href="${s.href}" integrity="${s.integrity}">`).join('\n'))
  .replace('{{SCRIPTS}}', () => scripts.map((s) => `<script defer src="${s.href}" integrity="${s.integrity}"></script>`).join('\n') + vercelScripts);

const html = fill(tpl);
if (/\{\{[A-Z_]+\}\}/.test(html)) fail('index.html still has an unfilled {{PLACEHOLDER}}');
// CSP allows no inline scripts. JSON-LD is data, not code, so it is the only inline <script>.
const inline = html.match(/<script(?![^>]*\bsrc=)(?![^>]*application\/ld\+json)[^>]*>/g);
if (inline) fail(`index.html has inline <script> tags, which the CSP blocks: ${inline.join(', ')}`);
if (/\son[a-z]+\s*=\s*"/i.test(html.replace(/<script[\s\S]*?<\/script>/g, ''))) fail('index.html has inline event handlers (onclick=...), which the CSP blocks');
fs.writeFileSync(path.join(OUT, 'index.html'), html);

// ---------- 5. public files ----------
fs.cpSync(path.join(ROOT, 'public'), OUT, { recursive: true });
const today = new Date().toISOString().slice(0, 10);
const nextYear = new Date(Date.now() + 365 * 864e5).toISOString().replace(/\.\d+Z$/, 'Z');
fs.writeFileSync(path.join(OUT, 'robots.txt'), `User-agent: *\nAllow: /\nDisallow: /api/\n\nSitemap: ${config.siteUrl}/sitemap.xml\n`);
fs.writeFileSync(path.join(OUT, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n  <url><loc>${esc(config.siteUrl)}/</loc><lastmod>${today}</lastmod><changefreq>monthly</changefreq><priority>1.0</priority></url>\n</urlset>\n`);
fs.mkdirSync(path.join(OUT, '.well-known'), { recursive: true });
fs.writeFileSync(path.join(OUT, '.well-known/security.txt'), `Contact: mailto:${content.person.email}\nExpires: ${nextYear}\nPreferred-Languages: en\nCanonical: ${config.siteUrl}/.well-known/security.txt\nPolicy: ${content.person.github}/dylans-island/blob/main/SECURITY.md\n`);
fs.writeFileSync(path.join(OUT, 'version.json'), `${JSON.stringify({ release: config.release, env: config.env, builtAt: config.builtAt }, null, 2)}\n`);

const total = [...scripts, ...styles].reduce((n, a) => n + a.bytes, 0);
log('assets:');
[...scripts, ...styles].forEach((a) => log(`  ${a.href.padEnd(44)} ${(a.bytes / 1024).toFixed(1).padStart(7)} KB`));
log(`total ${(total / 1024).toFixed(1)} KB (before gzip/brotli) -> ${path.relative(ROOT, OUT)}/`);
