// ESLint flat config with no plugins, so "npm install" stays small.
// Browser files are classic scripts (not modules); server and tooling files are ES modules.
const browserGlobals = Object.fromEntries([
  'window', 'document', 'navigator', 'location', 'console', 'performance', 'crypto', 'fetch', 'Blob', 'URL', 'atob', 'Uint8Array',
  'WebSocket', 'Promise', 'setTimeout', 'clearTimeout', 'setInterval', 'clearInterval', 'requestAnimationFrame',
  'cancelAnimationFrame', 'matchMedia', 'localStorage', 'getComputedStyle', 'innerWidth', 'innerHeight',
  'devicePixelRatio', 'addEventListener', 'removeEventListener', 'AudioContext', 'Image', 'Event', 'KeyboardEvent', 'HTMLElement', 'Node', 'alert',
  'THREE', 'IslandMonitor', 'IslandRealtime', 'IslandPerf', 'IslandShell',
].map((g) => [g, 'readonly']));
const contentGlobals = Object.fromEntries(['CONTENT', 'EMAIL', 'LINKEDIN', 'LOCATION', 'SUMMARY', 'COMPETENCIES', 'DOMAINS', 'SK', 'PJ', 'JOBS', 'EDU', 'ABOUT', 'RESUME_FILES'].map((g) => [g, 'readonly']));
const nodeGlobals = Object.fromEntries(['process', 'console', 'Buffer', 'URL', 'Request', 'Response', 'Headers', 'fetch', 'AbortSignal', 'setTimeout', 'clearTimeout', 'setInterval', 'clearInterval', 'TextEncoder', 'TextDecoder', 'structuredClone', 'WebSocket', 'ReadableStream', 'crypto'].map((g) => [g, 'readonly']));

const safety = {
  'no-eval': 'error',
  'no-implied-eval': 'error',
  'no-new-func': 'error',
  'no-script-url': 'error',
  'no-undef': 'error',
  'no-unused-vars': ['warn', { args: 'none', caughtErrors: 'none' }],
  'no-dupe-keys': 'error',
  'no-unreachable': 'error',
  'no-debugger': 'error',
  'no-self-assign': 'error',
  'no-unsafe-finally': 'error',
  'valid-typeof': 'error',
  'use-isnan': 'error',
};

export default [
  { ignores: ['dist/**', 'dist-*/**', 'node_modules/**', 'src/vendor/**', 'playwright-report/**', 'test-results/**'] },
  {
    files: ['src/js/**/*.js'],
    languageOptions: { ecmaVersion: 2018, sourceType: 'script', globals: { ...browserGlobals, ...contentGlobals } },
    rules: safety,
  },
  {
    // The engine is large, generated from the artifact and already battle-tested in the browser.
    // Keep the safety rules, skip style noise.
    files: ['src/js/app.js'],
    rules: { 'no-unused-vars': 'off' },
  },
  {
    files: ['src/js/content.js'],
    rules: { 'no-unused-vars': 'off' },
  },
  {
    files: ['api/**/*.js', 'server/**/*.mjs', 'scripts/**/*.mjs', 'tests/**/*.mjs', 'playwright.config.mjs', 'eslint.config.js'],
    languageOptions: { ecmaVersion: 2023, sourceType: 'module', globals: nodeGlobals },
    rules: safety,
  },
  {
    // Playwright specs run code inside the page via page.evaluate / addInitScript.
    files: ['tests/e2e/**/*.mjs'],
    languageOptions: { globals: { window: 'readonly', document: 'readonly', localStorage: 'readonly' } },
  },
];
