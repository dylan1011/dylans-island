// Loads src/js/content.js (a plain browser script) in a sandbox and checks its shape.
// The same file feeds the 3D island in the browser and the static resume, SEO tags
// and JSON-LD at build time, so the two can never drift apart.
import fs from 'node:fs';
import vm from 'node:vm';
import path from 'node:path';

export const CONTENT_FILE = path.resolve('src/js/content.js');

export function loadContent(file = CONTENT_FILE) {
  const code = fs.readFileSync(file, 'utf8');
  const sandbox = {};
  vm.createContext(sandbox);
  vm.runInContext(`${code}\n;this.__CONTENT = CONTENT;`, sandbox, { filename: file, timeout: 1000 });
  // Round-trip through JSON so the result is a plain object owned by this realm.
  return JSON.parse(JSON.stringify(sandbox.__CONTENT));
}

const isStr = (v) => typeof v === 'string' && v.trim().length > 0;
const isHttps = (v) => isStr(v) && /^https:\/\/[^\s"'<>]+$/.test(v);

// Returns a list of human-readable problems. Empty list means the content is valid.
export function validateContent(c) {
  const errs = [];
  const need = (cond, msg) => { if (!cond) errs.push(msg); };

  need(c && typeof c === 'object', 'CONTENT must be an object');
  if (!c || typeof c !== 'object') return errs;

  const p = c.person || {};
  need(isStr(p.name), 'person.name is required');
  need(isStr(p.title), 'person.title is required');
  need(/^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i.test(p.email || ''), 'person.email must be a real email address');
  need(!p.linkedin || isHttps(p.linkedin), 'person.linkedin must be an https URL or empty');
  need(isHttps(p.github), 'person.github must be an https URL');
  need(isStr(c.summary) && c.summary.length > 80, 'summary is missing or too short');

  need(Array.isArray(c.skills) && c.skills.length > 0, 'skills must be a non-empty list');
  (c.skills || []).forEach((g, i) => {
    need(isStr(g.g), `skills[${i}].g (group name) is required`);
    need(/^#[0-9a-f]{6}$/i.test(g.c || ''), `skills[${i}].c must be a #rrggbb color`);
    need(Array.isArray(g.s) && g.s.length > 0 && g.s.every(isStr), `skills[${i}].s must be a list of names`);
  });

  const ids = new Set();
  need(Array.isArray(c.projects) && c.projects.length > 0, 'projects must be a non-empty list');
  (c.projects || []).forEach((pj, i) => {
    const at = `projects[${i}] (${pj.id || '?'})`;
    need(/^[a-z0-9-]+$/.test(pj.id || ''), `${at}.id must be lowercase letters, numbers or dashes`);
    need(!ids.has(pj.id), `${at}.id is duplicated`); ids.add(pj.id);
    need(isStr(pj.t), `${at}.t (title) is required`);
    need(['prog', 'ship', 'arch'].includes(pj.st), `${at}.st must be prog, ship or arch`);
    need(Array.isArray(pj.tags) && pj.tags.every(isStr), `${at}.tags must be a list`);
    need(!pj.link || isHttps(pj.link), `${at}.link must be an https URL`);
    need(!pj.pts || (Array.isArray(pj.pts) && pj.pts.every(isStr)), `${at}.pts must be a list of strings`);
  });

  need(Array.isArray(c.jobs) && c.jobs.length > 0, 'jobs must be a non-empty list');
  (c.jobs || []).forEach((j, i) => {
    ['org', 'role', 'where', 'from', 'to'].forEach((k) => need(isStr(j[k]), `jobs[${i}].${k} is required`));
    need(Array.isArray(j.pts) && j.pts.every(isStr), `jobs[${i}].pts must be a list of strings`);
  });

  need(Array.isArray(c.education) && c.education.length > 0, 'education must be a non-empty list');
  (c.education || []).forEach((e, i) => {
    ['t', 's', 'org', 'when'].forEach((k) => need(isStr(e[k]), `education[${i}].${k} is required`));
    need(['Degree', 'Certification'].includes(e.k), `education[${i}].k must be Degree or Certification`);
    need(['done', 'prog'].includes(e.st), `education[${i}].st must be done or prog`);
  });

  need(Array.isArray(c.about) && c.about.length > 0, 'about must be a non-empty list');
  return errs;
}

// Every string in the content, for rule checks (banned words, no raw HTML, etc.).
export function allStrings(v, out = []) {
  if (typeof v === 'string') out.push(v);
  else if (Array.isArray(v)) v.forEach((x) => allStrings(x, out));
  else if (v && typeof v === 'object') Object.values(v).forEach((x) => allStrings(x, out));
  return out;
}
