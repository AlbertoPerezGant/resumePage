// Builds the page content from data/data.json. site.js and scenes.js import this module,
// so they only start once everything is in the document.
// A text is either a plain string or { en, es }; the Spanish one goes to data-es, which site.js reads.
const response = await fetch('data/data.json?v=8');
if (!response.ok) throw new Error(`data.json: HTTP ${response.status}`);
export const data = await response.json();
export const en = (text) => text.en ?? text;

const $ = (id) => document.getElementById(id);
const put = (el, text) => { el.textContent = en(text); if (text.es) el.dataset.es = text.es; return el; };
const box = (tag, attrs = {}, ...children) => {
  const el = document.createElement(tag);
  for (const [name, value] of Object.entries(attrs)) el.setAttribute(name, value);
  el.append(...children);
  return el;
};
const say = (tag, text, attrs) => put(box(tag, attrs), text);
const icon = (id) => {
  const ns = 'http://www.w3.org/2000/svg', svg = document.createElementNS(ns, 'svg'), use = document.createElementNS(ns, 'use');
  svg.setAttribute('aria-hidden', 'true'); use.setAttribute('href', `assets/images/icons.svg#${id}`); svg.append(use);
  return svg;
};
const scene = (name, distance, attrs) => box('canvas', { ...attrs, 'data-s': name, 'data-far': distance, 'aria-hidden': 'true' });

// Hero and profile
const { hero, profile } = data;
$('hero-title').append(...hero.title.map((line) => say('span', line)));
put($('hero-text'), hero.description);
put($('greeting'), profile.greeting);
put($('about'), profile.description);
$('facts').append(...profile.facts.map(({ icon: name, parts, stacked }) => {
  const words = parts.map((part) => say('span', part));
  // On one line the parts are joined with commas, which CSS hides on phones.
  const text = parts.length == 1 ? words[0]
    : stacked ? box('span', { class: 'ln' }, ...words)
    : box('span', { class: 'ph' }, ...words.flatMap((word, i) => (i ? [say('i', ', '), word] : [word])));
  return box('li', {}, icon(name), text);
}));

// Expertise
$('areas').append(...data.expertise.map((area) => box('article', { class: 'live' },
  scene(area.scene, area.distance), say('h3', area.title), say('p', area.description),
  box('ul', {}, ...area.points.map((point) => say('li', point))))));

// Projects: the cover is the 3D scene named like the project, or an architecture diagram
const diagram = ({ images, layers }) => box('div', { class: 'arch' },
  box('div', { class: 'phones' }, ...images.map(({ src, alt }) => box('img', { loading: 'lazy', width: 585, height: 1266, alt, src }))),
  box('ol', {}, ...layers.map((layer) => box('li', {}, say('b', layer.title), say('span', layer.detail)))));
$('rail').append(...data.projects.map((project) => {
  const card = box('article', { class: project.wide ? 'live wide' : 'live', id: `p-${project.id}` },
    project.architecture ? diagram(project.architecture) : scene(project.id, 9.6, { class: 'tilt' }),
    say('h3', project.title), say('p', project.description), say('p', project.tags.join(', '), { class: 't' }));
  const links = project.links ?? (project.link ? [project.link] : []);
  if (links.length) card.append(box('p', { class: 'links' }, ...links.map(({ url, label }) => say('a', label, { href: url }))));
  return card;
}));

// Experience and education
$('experience').append(
  ...data.experience.map((job) => box('div', { class: 'job', id: `j-${job.id}` },
    box('div', {}, ...(job.logo ? [box('img', { ...job.logo, height: 48, loading: 'lazy' })] : []),
      say('h3', job.company), ...(job.unit ? [say('p', job.unit, { class: 'unit' })] : []), say('p', job.role), say('p', job.dates, { class: 'soft' })),
    box('ul', {}, ...job.points.map((point) => box('li', {}, say('b', point.title), ' ', say('span', point.detail)))))),
  box('div', { class: 'edu' }, ...data.education.map((study) => box('div', {},
    box('div', { class: 'mk' }, box('i', {}, icon(study.icon))), say('b', study.degree),
    box('p', {}, box('img', { src: study.logo, alt: study.short, width: 48, height: 40, loading: 'lazy' }), study.school)))));

// Stack
const list = (items, lang) => items.map(({ name }) => name[lang] ?? name).join(', ');
$('stacklist').append(box('tbody', {}, ...data.stack.map((group) => box('tr', {},
  say('th', group.name, { scope: 'row' }),
  say('td', { en: list(group.items, 'en'), es: list(group.items, 'es') }, { class: 'pills' })))));

// The sections were empty when the browser tried to go to the #section of the address
if (location.hash.length > 1) $(location.hash.slice(1))?.scrollIntoView({ behavior: 'instant' });
