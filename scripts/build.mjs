// Static build: fills src/index.html from src/content.json and writes dist/.
// No dependencies, Node built-ins only.
//
//   {{path.to.value}}   escaped text from content.json (plus {{year}})
//   {{{meta}}}          canonical + Open Graph tags (built from content.seo)
//   {{{sections}}}      one <section> per entry in content.sections
//   {{{contact}}}       contact list (only the fields that are filled in)

import { readFile, writeFile, mkdir, rm, cp, access } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SRC = path.join(ROOT, 'src');
const PUBLIC = path.join(ROOT, 'public');
const OUT = path.join(ROOT, 'dist');

const escape = (value) =>
  String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

const get = (obj, keyPath) => keyPath.split('.').reduce((o, k) => (o == null ? undefined : o[k]), obj);

function validate(content) {
  const errors = [];
  if (!content.business?.name?.trim()) errors.push('business.name is required');
  if (!Array.isArray(content.sections)) errors.push('sections must be an array');
  (content.sections || []).forEach((s, i) => {
    if (!s.id || !s.heading) errors.push(`sections[${i}] needs "id" and "heading"`);
  });
  if (errors.length) throw new Error('content.json is invalid:\n  - ' + errors.join('\n  - '));
}

function renderMeta(content) {
  const { seo } = content;
  const tags = [
    `<meta property="og:type" content="website">`,
    `<meta property="og:title" content="${escape(seo.title)}">`,
    `<meta property="og:description" content="${escape(seo.description)}">`,
    `<meta name="twitter:card" content="${seo.ogImage ? 'summary_large_image' : 'summary'}">`,
  ];
  if (seo.siteUrl) {
    const url = seo.siteUrl.replace(/\/+$/, '') + '/';
    tags.unshift(`<link rel="canonical" href="${escape(url)}">`);
    tags.push(`<meta property="og:url" content="${escape(url)}">`);
  }
  if (seo.ogImage) tags.push(`<meta property="og:image" content="${escape(seo.ogImage)}">`);
  return tags.join('\n  ');
}

function renderSections(sections) {
  return sections
    .map((s) => {
      const paragraphs = String(s.body ?? '')
        .split(/\n\s*\n/)
        .filter((p) => p.trim())
        .map((p) => `<p>${escape(p.trim())}</p>`)
        .join('\n      ');
      return `<section id="${escape(s.id)}" aria-labelledby="${escape(s.id)}-title">
    <div class="container">
      <h2 id="${escape(s.id)}-title">${escape(s.heading)}</h2>
      ${paragraphs}
    </div>
  </section>`;
    })
    .join('\n    ');
}

function renderContact(contact = {}) {
  const items = [];
  if (contact.phone) items.push(`<li><a href="tel:${escape(contact.phone.replace(/[^\d+]/g, ''))}">${escape(contact.phone)}</a></li>`);
  if (contact.email) items.push(`<li><a href="mailto:${escape(contact.email)}">${escape(contact.email)}</a></li>`);
  if (contact.address) items.push(`<li>${escape(contact.address)}</li>`);
  return items.length ? `<address>\n        <ul>\n          ${items.join('\n          ')}\n        </ul>\n      </address>` : '';
}

export async function build() {
  const started = Date.now();
  const content = JSON.parse(await readFile(path.join(SRC, 'content.json'), 'utf8'));
  validate(content);

  // SEO fallbacks so an empty schema still produces valid tags.
  content.seo = { title: '', description: '', siteUrl: '', ogImage: '', ...content.seo };
  content.seo.title ||= content.business.name;
  content.seo.description ||= content.business.tagline || '';
  content.lang ||= 'en';
  content.year = new Date().getFullYear();

  const raw = {
    meta: renderMeta(content),
    sections: renderSections(content.sections),
    contact: renderContact(content.contact),
  };

  const template = await readFile(path.join(SRC, 'index.html'), 'utf8');
  const unknown = new Set();
  const html = template
    .replace(/\{\{\{\s*([\w.]+)\s*\}\}\}/g, (_, key) => {
      if (!(key in raw)) unknown.add(`{{{${key}}}}`);
      return raw[key] ?? '';
    })
    .replace(/\{\{\s*([\w.]+)\s*\}\}/g, (_, key) => {
      const value = get(content, key);
      if (value === undefined) unknown.add(`{{${key}}}`);
      return escape(value);
    });
  if (unknown.size) throw new Error('Unknown placeholders in src/index.html: ' + [...unknown].join(', '));

  await rm(OUT, { recursive: true, force: true });
  await mkdir(OUT, { recursive: true });

  // public/ is copied as-is (README notes are for developers, not visitors).
  try {
    await access(PUBLIC);
    await cp(PUBLIC, OUT, { recursive: true, filter: (src) => path.basename(src) !== 'README.md' });
  } catch { /* no public folder: nothing to copy */ }

  await cp(path.join(SRC, 'styles'), path.join(OUT, 'styles'), { recursive: true });
  await writeFile(path.join(OUT, 'index.html'), html);

  console.log(`Built dist/ in ${Date.now() - started} ms`);
}

const runDirectly = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (runDirectly) {
  build().catch((err) => {
    console.error(err.message);
    process.exit(1);
  });
}
