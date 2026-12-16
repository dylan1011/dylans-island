// Content rules. These protect facts that must stay exactly right on a public resume site.
import test from 'node:test';
import assert from 'node:assert/strict';
import { loadContent, validateContent, allStrings } from '../scripts/lib/content.mjs';

const c = loadContent();
const byId = (id) => c.projects.find((p) => p.id === id);

test('content.js has the expected shape', () => {
  assert.deepEqual(validateContent(c), []);
});

test('contact details are real and use https links', () => {
  assert.equal(c.person.email, 'dylanbutelho@gmail.com');
  assert.match(c.person.linkedin, /^https:\/\/(www\.)?linkedin\.com\/in\//);
  assert.equal(c.person.github, 'https://github.com/dylan1011');
});

test('job titles and dates match the resume', () => {
  const ic = c.jobs.find((j) => j.org === 'iConsult Collaborative');
  const vv = c.jobs.find((j) => j.org === 'Vervali Systems');
  assert.ok(ic && vv, 'both jobs exist');
  for (const j of c.jobs) assert.equal(j.role, 'Software Engineer');
  assert.deepEqual([ic.from, ic.to], ['Jan 2026', 'Jul 2026']);
  assert.deepEqual([vv.from, vv.to], ['Jan 2024', 'Jul 2024']);
  assert.ok(!allStrings(c.jobs).some((s) => /\bPresent\b/.test(s)), 'no "Present" end dates');
});

test('project status rules', () => {
  assert.equal(byId('ledgerbull').st, 'prog', 'LedgerBull is always In progress');
  assert.equal(byId('orangebot').link, undefined, 'OrangeBot GitHub link is never shown');
});

test('AWS Developer Associate is shown as In Progress', () => {
  const aws = c.education.find((e) => e.t === 'AWS Developer Associate');
  assert.ok(aws);
  assert.equal(aws.st, 'prog');
  assert.match(aws.when, /In Progress/);
});

test('wording rules', () => {
  const text = allStrings(c).join('\n');
  assert.doesNotMatch(text, /reconcil/i, 'use "compare job" or "cross-checks" instead');
  assert.doesNotMatch(text, /founding engineer/i);
  assert.doesNotMatch(text, /your\.email@domain\.com/, 'no placeholder email');
});

test('no raw HTML in content (everything is escaped, but keep the source clean)', () => {
  for (const s of allStrings(c)) assert.doesNotMatch(s, /<\s*(script|iframe|img|a)\b/i);
});
