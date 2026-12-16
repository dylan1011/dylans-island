// Build-time HTML: the text resume (no JavaScript needed), meta tags and JSON-LD.
// Everything that comes from content is escaped here.

export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (ch) => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
}[ch]));

const STATUS = { prog: 'In progress', ship: 'Shipped', arch: 'Archived' };
const li = (items) => items.map((x) => `<li>${esc(x)}</li>`).join('');
const link = (href, text) => `<a href="${esc(href)}" rel="noopener" target="_blank">${esc(text)}</a>`;
const bare = (u) => String(u).replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, '');

export function renderStaticResume(c) {
  const p = c.person;
  const contact = [
    esc(p.location),
    `<a href="mailto:${esc(p.email)}">${esc(p.email)}</a>`,
    p.linkedin ? link(p.linkedin, bare(p.linkedin)) : '',
    link(p.github, bare(p.github)),
    p.website ? link(p.website, bare(p.website)) : '',
  ].filter(Boolean).join(' <span aria-hidden="true">·</span> ');

  const skills = c.skills.map((g) => `<div class="rs-skill"><dt>${esc(g.g)}</dt><dd>${esc(g.s.join(', '))}</dd></div>`).join('');

  const jobs = c.jobs.map((j) => `
    <article class="rs-item">
      <header><h3>${esc(j.role)} <span class="rs-org">· ${esc(j.org)}</span></h3><p class="rs-meta">${esc(j.from)} – ${esc(j.to)} · ${esc(j.where)}</p></header>
      ${j.ctx ? `<p class="rs-ctx">${esc(j.ctx)}</p>` : ''}
      <ul>${li(j.pts)}</ul>
    </article>`).join('');

  const projects = c.projects.map((pj) => `
    <article class="rs-item">
      <header><h3>${esc(pj.t)} <span class="rs-badge rs-${esc(pj.st)}">${STATUS[pj.st]}</span></h3><p class="rs-meta">${esc(pj.tags.join(' · '))}</p></header>
      <p class="rs-ctx">${esc(pj.ctx || pj.text || '')}</p>
      ${pj.pts ? `<ul>${li(pj.pts)}</ul>` : ''}
      ${pj.link ? `<p>Code: ${link(pj.link, bare(pj.link))}</p>` : ''}
    </article>`).join('');

  const degrees = c.education.filter((e) => e.k === 'Degree').map((e) => `
    <article class="rs-item">
      <header><h3>${esc(e.t)} <span class="rs-org">· ${esc(e.org)}</span></h3><p class="rs-meta">${esc(e.when)}</p></header>
      ${e.cw ? `<p class="rs-ctx">Relevant coursework: ${esc(e.cw.join(', '))}.</p>` : ''}
    </article>`).join('');

  const certs = c.education.filter((e) => e.k !== 'Degree').map((e) => (
    e.st === 'prog'
      ? `<li class="rs-ip"><em>${esc(e.t)} (In Progress)</em> · ${esc(e.org)}</li>`
      : `<li>${esc(e.t)} · ${esc(e.org)}</li>`)).join('');

  return `
  <div class="rs-bar" role="note">
    <span id="rsReason">This is the text version of Dylan's Island.</span>
    <span class="rs-actions"><a class="rs-btn" href="/" id="rsIsland">🏝️ Open the 3D island</a>${c.resume ? `<a class="rs-btn" href="${esc(c.resume.pdf)}" download="${esc(c.resume.name)}">⬇️ Download PDF resume</a>` : ''}<button class="rs-btn" type="button" id="rsPrint">🖨️ Print or save as PDF</button></span>
  </div>
  <header class="rs-head">
    <h1>${esc(p.name)}</h1>
    <p class="rs-title">${esc(p.title)}</p>
    <p class="rs-contact">${contact}</p>
  </header>
  <section aria-labelledby="rs-sum"><h2 id="rs-sum">Professional summary</h2><p>${esc(c.summary)}</p></section>
  <section aria-labelledby="rs-skills"><h2 id="rs-skills">Technical skills</h2><dl class="rs-skills">${skills}</dl></section>
  <section aria-labelledby="rs-comp"><h2 id="rs-comp">Core competencies</h2><p>${esc(c.competencies.join(', '))}.</p><p><strong>Domains:</strong> ${esc(c.domains.join(', '))}.</p></section>
  <section aria-labelledby="rs-exp"><h2 id="rs-exp">Experience</h2>${jobs}</section>
  <section aria-labelledby="rs-proj"><h2 id="rs-proj">Projects</h2>${projects}</section>
  <section aria-labelledby="rs-edu"><h2 id="rs-edu">Education</h2>${degrees}</section>
  <section aria-labelledby="rs-cert"><h2 id="rs-cert">Certifications</h2><ul class="rs-certs">${certs}</ul></section>
  <footer class="rs-foot"><p>Open to ${esc(p.openTo)}. Open to relocate.</p></footer>`;
}

export function renderJsonLd(c, siteUrl) {
  const p = c.person;
  const earned = c.education.filter((e) => e.k === 'Certification' && e.st === 'done');
  const data = {
    '@context': 'https://schema.org',
    '@type': 'Person',
    name: p.name,
    alternateName: p.shortName,
    jobTitle: p.title,
    url: siteUrl,
    email: `mailto:${p.email}`,
    sameAs: [p.linkedin, p.github, p.website].filter(Boolean),
    address: { '@type': 'PostalAddress', addressCountry: 'US' },
    alumniOf: c.education.filter((e) => e.k === 'Degree').map((e) => ({ '@type': 'CollegeOrUniversity', name: e.org })),
    hasCredential: earned.map((e) => ({ '@type': 'EducationalOccupationalCredential', name: e.t, credentialCategory: 'certification', recognizedBy: { '@type': 'Organization', name: e.org } })),
    knowsAbout: [...new Set(c.skills.flatMap((g) => g.s))].slice(0, 40),
  };
  // Stop a "</script>" inside any string from closing the tag early.
  return JSON.stringify(data).replace(/</g, '\\u003c');
}

export function metaDescription(c) {
  const first = c.summary.split(/(?<=\.)\s/)[0];
  return first.length > 158 ? `${first.slice(0, 155).trimEnd()}...` : first;
}
