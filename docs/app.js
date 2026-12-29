import { drawCharts } from './charts.js';

const $ = (s, root = document) => root.querySelector(s);
const $$ = (s, root = document) => [...root.querySelectorAll(s)];
const el = (tag, props = {}, ...kids) => {
  const n = Object.assign(document.createElement(tag), props);
  n.append(...kids);
  return n;
};

const PARTS = { H: 'Hypothesis', O: 'Operationalization', C: 'Context', E: 'Evidence' };
const VERDICT = { support: 'Partly supports', neutral: 'Neutral', against: 'Does not support' };
const KINDS = {
  Measurement: 'the same idea, counted with a different ruler',
  Context: 'different places, scales or conditions',
  Meaning: 'a different question under the same name',
};
const KIND_LABEL = { Measurement: 'Counted differently', Context: 'Different conditions', Meaning: 'Asked differently' };
const KIND_SAYS = {
  Measurement: ['Counted differently.', 'Same idea, different ruler. If they counted the same way, this difference would go away.', 'Gone. With one shared ruler the studies would agree on what is counted.'],
  Context: ['Different conditions.', 'Each study looked at a different place or scale, so a result may not carry over to another.', 'Still here. Counting the same way would not change where or how large each study looked.'],
  Meaning: ['Asked differently.', 'Even if they counted the same way, they would still be answering different questions.', 'Still here. Counting the same way would not make these the same question.'],
};
const TONES = { support: ['Supports', '✓'], neutral: ['Neutral', '~'], against: ['Contradicts', '✕'] };
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');

const res = await fetch('data.json');
if (!res.ok) throw new Error(`data.json: ${res.status}`);
const { studies, differences, charts } = await res.json();
const byId = Object.fromEntries(studies.map(s => [s.id, s]));
const shared = new URLSearchParams(location.search);   // read before apply() rewrites the URL
const sharedPdf = shared.get('pdf'), sharedPage = Number(shared.get('page')) || 1;
const kindsOfPart = Object.fromEntries(Object.keys(PARTS).map(p =>
  [p, [...new Set(differences.filter(d => d.part === p).map(d => d.kind))]]));

/* ---------- state (kept in the URL, so a view can be shared) ---------- */
const defaults = () => ({
  studies: new Set(studies.map(s => s.id)),
  parts: new Set(Object.keys(PARTS)),
  kinds: new Set(),
  tones: new Set(Object.keys(TONES)),
  q: '',
});
const state = defaults();
{
  const p = new URLSearchParams(location.search);
  const set = (key, all, target) => {
    const v = p.get(key)?.split(',').filter(x => all.includes(x));
    if (v?.length) target.clear(), v.forEach(x => target.add(x));
  };
  set('s', studies.map(s => s.id), state.studies);
  set('r', Object.keys(PARTS), state.parts);
  set('k', Object.keys(KINDS), state.kinds);
  set('t', Object.keys(TONES), state.tones);
  state.q = (p.get('q') ?? '').slice(0, 80);
}

/* ---------- charts ---------- */
const dimCharts = drawCharts($('#charts'), charts, Object.fromEntries(studies.map(s => [s.id, s])));

/* ---------- study cards ---------- */
/* how the evidence passages of one study split into Supports / Neutral / Contradicts; a button shows just those */
function tally(s) {
  const ev = s.quotes.filter(q => q.tone);
  const counts = Object.fromEntries(Object.keys(TONES).map(k => [k, ev.filter(q => q.tone === k).length]));
  const bar = el('div', { className: 'tally-bar' },
    ...Object.entries(counts).filter(([, n]) => n).map(([k, n]) => { const i = el('i', { className: k }); i.style.flexGrow = n; return i; }));
  bar.setAttribute('aria-hidden', 'true');
  const buttons = Object.entries(TONES).map(([k, [name, icon]]) => {
    const n = counts[k];
    const b = el('button', { type: 'button', className: `tally-btn ${k}`, disabled: !n },
      el('b', { textContent: `${icon} ${n}` }), el('span', { textContent: name }));
    b.setAttribute('aria-label', `${n} ${name.toLowerCase()} passages in ${s.short}${n ? ': show them' : ''}`);
    b.onclick = () => { update(() => { state.studies = new Set([s.id]); state.tones = new Set([k]); }); showRow('E'); };
    return b;
  });
  return el('div', { className: 'tally' }, el('p', { className: 'tally-title', textContent: `Evidence passages (${ev.length})` }), bar, el('div', { className: 'tally-btns' }, ...buttons));
}

const cardBox = {};
$('#verdict-cards').append(...studies.map(s => {
  const box = el('input', { type: 'checkbox', checked: true, value: s.id });
  box.setAttribute('role', 'switch');
  cardBox[s.id] = box;
  return el('article', { className: `study ${s.tone}` },
    el('h3', { textContent: VERDICT[s.tone] }),
    el('p', { className: 'who' }, el('strong', { textContent: s.short }), el('br'), s.place),
    el('p', { textContent: s.why }),
    el('p', { className: 'expert', textContent: `Expert label: ${s.expert_label}` }),
    tally(s),
    el('label', { className: 'switch' }, box, el('span', { textContent: 'Show in comparison' })));
}));

/* ---------- filter chips ---------- */
const chip = (group, value, text, title) => {
  const box = el('input', { type: 'checkbox', name: group, value });
  return el('label', { className: 'chip', title }, box, el('span', { textContent: text }));
};
$('#f-parts').append(...Object.entries(PARTS).map(([k, n]) => chip('parts', k, n)));
$('#f-kinds').append(...Object.entries(KINDS).map(([k, d]) => chip('kinds', k, KIND_LABEL[k], `${KIND_LABEL[k]} (${k.toLowerCase()}): ${d}`)));
$('#f-tones').append(...Object.entries(TONES).map(([k, [n]]) => chip('tones', k, n)));
$('#q').value = state.q;

/* ---------- presets: one tap sets rows, highlight and evidence ---------- */
const ALL_PARTS = Object.keys(PARTS);
const PRESETS = [
  { id: 'all', label: 'Everything', parts: ALL_PARTS, kinds: [] },
  { id: 'measure', label: 'Counted differently', parts: ['O'], kinds: ['Measurement'] },
  { id: 'context', label: 'Different conditions', parts: ['C'], kinds: ['Context'] },
  { id: 'meaning', label: 'Asked differently', parts: ['H', 'E'], kinds: ['Meaning'] },
  { id: 'found', label: 'What they found', parts: ['E'], kinds: [] },
];
const sameSet = (set, arr) => set.size === arr.length && arr.every(x => set.has(x));
$('#presets').append(...PRESETS.map(p => {
  const b = el('button', { type: 'button', textContent: p.label });
  b.dataset.preset = p.id;
  b.onclick = () => update(() => {
    state.parts = new Set(p.parts);
    state.kinds = new Set(p.kinds);
    state.tones = new Set(Object.keys(TONES));
    state.q = '';
    $('#q').value = '';
  });
  return b;
}));

function kindButton(k) {
  const b = el('button', { type: 'button', className: `kind ${k.toLowerCase()}`, textContent: KIND_LABEL[k] });
  b.dataset.kind = k;
  b.title = `${KIND_LABEL[k]} (${k.toLowerCase()}): ${KINDS[k]}. Click to highlight.`;
  return b;
}

/* ---------- comparison board ---------- */
$('#board-head').append(el('span'), ...studies.map(s => {
  const h = el('strong', { className: `colhead ${s.tone}`, textContent: s.short });
  h.dataset.study = s.id;
  return h;
}));

const citation = (s, q) => `“${q.quote}” (${s.short}, ${q.where}, PDF page ${q.pdf_page}; doi:${s.doi})`;

async function copyText(text, button, done = 'Copied') {
  const old = button.textContent;
  try { await navigator.clipboard.writeText(text); button.textContent = done; }
  catch { button.textContent = 'Copy failed'; }
  setTimeout(() => { button.textContent = old; }, 1600);
}

/* A PDF link opens the in-page reader; without JavaScript it falls back to the PDF itself. */
function pdfLink(s, page, text) {
  const a = el('a', { href: `papers/${s.pdf}#page=${page}`, textContent: `PDF page ${page}` });
  a.dataset.paper = s.id;
  a.dataset.page = page;
  a._text = text;
  a.title = 'Read this page in the app';
  return a;
}
async function openReader(study, page, text) {
  const reader = await import('./reader.js');
  reader.open(study, page, text);
}
document.addEventListener('click', e => {
  const a = e.target.closest('a[data-paper]');
  if (!a || e.button || e.metaKey || e.ctrlKey || e.shiftKey) return;
  e.preventDefault();
  openReader(byId[a.dataset.paper], Number(a.dataset.page), a._text);
});

function passage(s, q) {
  const li = el('li', { className: q.tone ? `tone-${q.tone}` : '' });
  const text = el('blockquote');
  li._q = q;
  const meta = el('p', { className: 'meta' },
    el('span', { textContent: q.where }),
    pdfLink(s, q.pdf_page, q.quote));
  if (q.tone) {
    const [name, icon] = TONES[q.tone];
    meta.append(el('span', { className: `badge ${q.tone}`, textContent: `${icon} ${name}` }));
  }
  const copy = el('button', { type: 'button', className: 'link-button', textContent: 'Copy citation' });
  copy.onclick = () => copyText(citation(s, q), copy);
  meta.append(copy);
  li.append(text, meta);
  li._text = text;
  return li;
}

function figure(s, f) {
  const li = el('li', {});
  li._q = { quote: `${f.label} ${f.caption} ${f.shows}`, tone: null };
  li.append(
    el('p', { className: 'fig-title' }, el('strong', { textContent: f.label }), ` ${f.caption}`),
    el('p', { textContent: f.shows }),
    el('p', { className: 'meta' },
      pdfLink(s, f.pdf_page, f.caption)));
  return li;
}

const rowsHost = $('#rows');
for (const [part, name] of Object.entries(PARTS)) {
  const tags = el('span', { className: 'tags' }, ...kindsOfPart[part].map(kindButton));
  const row = el('section', { className: 'row' },
    el('h3', { className: 'rowh' }, el('span', { textContent: name }), tags));
  row.dataset.part = part;
  row.append(...studies.map(s => {
    const groups = [['Passages', s.quotes.filter(q => q.part === part).map(q => passage(s, q))]];
    const figs = s.figs.filter(f => f.part === part).map(f => figure(s, f));
    if (figs.length) groups.push(['Figures and tables', figs]);
    const dets = groups.map(([label, items]) => {
      const det = el('details', {}, el('summary'), el('ol', { className: 'passages' }, ...items));
      det._total = items.length;
      det._label = label;
      return det;
    });
    const cell = el('article', { className: 'cell' },
      el('h4', { className: 'cell-who', textContent: s.short }),
      el('p', { textContent: s[part] }), ...dets);
    cell.dataset.study = s.id;
    return cell;
  }));
  rowsHost.append(row);
}

/* ---------- direction of the question ---------- */
$('#flows').append(...studies.map(s => {
  const f = el('figure', { className: `flow ${s.tone}` },
    el('figcaption', { textContent: s.short }),
    el('div', {}, el('span', { textContent: s.from }),
      el('span', { className: 'link', textContent: s.link }),
      el('span', { textContent: s.to })));
  f.dataset.study = s.id;
  return f;
}));

/* ---------- differences ---------- */
const kindCount = k => differences.filter(d => d.kind === k).length;
$('#diff-sum').append(...Object.keys(KINDS).map(k => {
  const b = kindButton(k);
  b.style.flexGrow = kindCount(k);
  b.prepend(el('b', { textContent: `${kindCount(k)} ` }));
  return b;
}));

$('#diff-list').append(...differences.map(d => {
  const [head, plain, same] = KIND_SAYS[d.kind];
  const go = el('button', { type: 'button', className: 'link-button', textContent: `See it in the comparison: ${PARTS[d.part]}` });
  go.onclick = () => showRow(d.part);
  const why = el('details', { className: 'diff-src' }, el('summary', { textContent: 'Why we class it this way, and where in the papers' }),
    el('p', { className: 'diff-note', textContent: d.note }),
    el('ul', {}, ...d.refs.map(r => {
      const li = el('li', {}, el('strong', { textContent: byId[r.study].short }), ` ${r.label}: `,
        el('q', { textContent: r.text }), ' ', pdfLink(byId[r.study], r.pdf_page, r.text));
      li.dataset.study = r.study;
      return li;
    })), go);
  const a = el('article', { className: 'diff' },
    el('header', {}, kindButton(d.kind), el('h3', { textContent: d.title })),
    el('dl', { className: 'answers' }, ...d.cells.map((c, i) => {
      const row = el('div', {}, el('dt', { textContent: studies[i].short }), el('dd', { textContent: c }));
      row.dataset.study = studies[i].id;
      row.className = studies[i].tone;
      return row;
    })),
    ...(d.common ? [el('p', { className: 'diff-common' }, '✓ One shared ruler: ', el('strong', { textContent: d.common }))] : []),
    el('p', { className: 'says' }, el('strong', { textContent: `${head} ` }),
      el('span', { className: 'v-plain', textContent: plain }), el('span', { className: 'v-same', textContent: same })),
    why);
  a.dataset.kind = d.kind;
  return a;
}));

{
  const total = differences.length, gone = kindCount('Measurement');
  const setMode = same => {
    $('#diffs').classList.toggle('harmonized', same);
    $('#mode-pub').setAttribute('aria-pressed', !same);
    $('#mode-same').setAttribute('aria-pressed', same);
    $('#diff-count').textContent = same
      ? `${gone} of the ${total} differences disappear. ${total - gone} stay: the studies still differ in conditions and in what they ask.`
      : `${total} differences between the studies. Tap a count above to show one kind.`;
  };
  $('#mode-pub').onclick = () => setMode(false);
  $('#mode-same').onclick = () => setMode(true);
  setMode(false);
}

/* ---------- footer ---------- */
const sheet = el('a', { href: 'https://v2020.hi-knowledge.org/invasion-biology/', textContent: 'Hi Knowledge sheet' });
$('#foot-links').append('Papers: ',
  ...studies.flatMap(s => [el('a', { href: `https://doi.org/${s.doi}`, target: '_blank', rel: 'noopener', textContent: s.short }), ' · ']),
  'Expert labels: ', sheet);

/* ---------- apply state to the page ---------- */
const esc = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
function setQuote(li, q) {
  const t = li._q.quote;
  if (!q) { li._text.textContent = t; return; }
  const parts = t.split(new RegExp(`(${esc(q)})`, 'ig'));
  li._text.replaceChildren(...parts.map((p, i) => i % 2 ? el('mark', { textContent: p }) : p));
}

function apply() {
  const q = state.q.trim();
  const ql = q.toLowerCase();
  const shown = studies.filter(s => state.studies.has(s.id));
  $('#board').style.setProperty('--n', shown.length);
  $('#diffs').style.setProperty('--n', shown.length);
  $('#flows').style.setProperty('--n', shown.length);

  for (const n of $$('[data-study]')) n.hidden = !state.studies.has(n.dataset.study);
  dimCharts(state.studies);
  for (const [id, box] of Object.entries(cardBox)) {
    box.checked = state.studies.has(id);
    box.closest('.study').classList.toggle('off', !box.checked);
  }
  for (const box of $$('#filters input[type=checkbox]')) box.checked = state[box.name].has(box.value);

  let visible = 0, total = 0;
  for (const row of $$('.row')) {
    const part = row.dataset.part;
    row.hidden = !state.parts.has(part);
    const hit = state.kinds.size === 0 || kindsOfPart[part].some(k => state.kinds.has(k));
    row.classList.toggle('dim', !hit);
    for (const cell of $$('.cell', row)) {
      if (cell.hidden || row.hidden) continue;
      for (const det of $$('details', cell)) {
        let n = 0;
        for (const li of $$('li', det)) {
          const okTone = !li._q.tone || state.tones.has(li._q.tone);
          const okText = !ql || li._q.quote.toLowerCase().includes(ql);
          li.hidden = !(okTone && okText);
          if (!li.hidden) n++;
          if (li._text) setQuote(li, okTone && okText ? q : '');
        }
        visible += n; total += det._total;
        $('summary', det).textContent = n === det._total ? `${det._label} (${n})` : `${det._label} (${n} of ${det._total})`;
        det.classList.toggle('empty', n === 0);
        if (ql && n > 0) det.open = true;
      }
    }
  }
  for (const b of $$('button.kind')) b.setAttribute('aria-pressed', state.kinds.has(b.dataset.kind));
  const preset = state.tones.size === 3 && state.q.trim() === '' && PRESETS.find(p => sameSet(state.parts, p.parts) && sameSet(state.kinds, p.kinds));
  for (const b of $$('#presets button')) b.setAttribute('aria-pressed', preset ? b.dataset.preset === preset.id : false);
  for (const d of $$('.diff')) d.hidden = state.kinds.size > 0 && !state.kinds.has(d.dataset.kind);

  const help = $('#kind-help');
  help.hidden = state.kinds.size === 0;
  help.textContent = [...state.kinds].map(k => `${KIND_LABEL[k]}: ${KINDS[k]}.`).join(' ');

  const active = (state.studies.size < studies.length) + (state.parts.size < 4) + (state.kinds.size > 0)
    + (state.tones.size < 3) + (q !== '');
  $('#filter-state').textContent = active ? `(${active} active)` : '';
  $('#status').textContent = `${visible} of ${total} items shown`;
  $('#reset').disabled = active === 0;

  const p = new URLSearchParams();
  if (state.studies.size < studies.length) p.set('s', [...state.studies]);
  if (state.parts.size < 4) p.set('r', [...state.parts]);
  if (state.kinds.size) p.set('k', [...state.kinds]);
  if (state.tones.size < 3) p.set('t', [...state.tones]);
  if (q) p.set('q', q);
  try { history.replaceState(null, '', p.size ? `?${p}` : location.pathname); } catch { /* embedded frames may forbid it */ }
  syncToggleAll();
}

const update = fn => { fn(); apply(); };

function syncToggleAll() {
  const open = $$('.row:not([hidden]) .cell:not([hidden]) details');
  $('#toggle-all').textContent = open.length && open.every(d => d.open) ? 'Close all' : 'Open all';
}

function showRow(part) {
  update(() => state.parts.add(part));
  const row = $(`.row[data-part="${part}"]`);
  $$('details', row).forEach(d => { if (!d.classList.contains('empty')) d.open = true; });
  row.scrollIntoView({ behavior: reduceMotion.matches ? 'auto' : 'smooth', block: 'start' });
  row.classList.remove('flash');
  void row.offsetWidth;
  row.classList.add('flash');
  syncToggleAll();
}

/* ---------- events ---------- */
for (const box of Object.values(cardBox)) {
  box.onchange = () => update(() => {
    if (!box.checked && state.studies.size === 1) { box.checked = true; return; }
    box.checked ? state.studies.add(box.value) : state.studies.delete(box.value);
  });
}
$('#filters').addEventListener('change', e => {
  const box = e.target.closest('input[type=checkbox]');
  if (!box?.name) return;
  update(() => {
    const set = state[box.name];
    if (!box.checked && ['parts', 'tones'].includes(box.name) && set.size === 1) { box.checked = true; return; }
    box.checked ? set.add(box.value) : set.delete(box.value);
  });
});
for (const host of [$('#rows'), $('#diff-list'), $('#diff-sum')]) {
  host.addEventListener('click', e => {
    const b = e.target.closest('button.kind');
    if (!b) return;
    update(() => state.kinds.has(b.dataset.kind) ? state.kinds.delete(b.dataset.kind) : state.kinds.add(b.dataset.kind));
  });
}
$('#rows').addEventListener('toggle', syncToggleAll, true);
$('#q').addEventListener('input', e => { state.q = e.target.value; apply(); });
$('#toggle-all').onclick = () => {
  const ds = $$('.row:not([hidden]) .cell:not([hidden]) details');
  const open = !ds.every(d => d.open);
  ds.forEach(d => { d.open = open; });
  syncToggleAll();
};
$('#reset').onclick = () => {
  update(() => Object.assign(state, defaults()));
  $('#q').value = '';
  $$('details.empty').forEach(d => { d.open = false; });
};
$('#share').onclick = e => copyText(location.href, e.currentTarget, 'Link copied');

apply();

/* highlight the section in view in the top bar; a tap colours its button at once and holds it while the page scrolls there */
const navLinks = $$('#nav a');
const sections = navLinks.map(a => $(a.hash));
let holding = false, holdTimer = 0, frame = 0;
const mark = id => { for (const a of navLinks) a.setAttribute('aria-current', a.hash === `#${id}`); };
function sectionInView() {
  const doc = document.documentElement;
  if (innerHeight + scrollY >= doc.scrollHeight - 2) return sections.at(-1).id;   // at the very end, the last tab
  let current = sections[0].id;
  for (const s of sections) if (s.getBoundingClientRect().top <= innerHeight * 0.3) current = s.id;
  return current;
}
const release = () => { holding = false; mark(sectionInView()); };
addEventListener('scroll', () => {
  if (holding) { clearTimeout(holdTimer); holdTimer = setTimeout(release, 160); return; }
  cancelAnimationFrame(frame);
  frame = requestAnimationFrame(() => mark(sectionInView()));
}, { passive: true });
$('#nav').addEventListener('click', e => {
  const a = e.target.closest('a');
  if (!a) return;
  mark(a.hash.slice(1));
  holding = true;
  clearTimeout(holdTimer);
  holdTimer = setTimeout(release, 1200);   // covers a tap that causes no scrolling
});
mark(sectionInView());

/* "How to use this app": a modal guide; Esc, Close or a tap outside the sheet closes it */
{
  const guide = $('#guide');
  $('#guide-open').onclick = () => guide.showModal();
  $('#guide-close').onclick = () => guide.close();
  guide.addEventListener('click', e => { if (e.target === guide) guide.close(); });
  guide.addEventListener('click', e => {
    const a = e.target.closest('.guide-toc a');
    if (!a) return;
    e.preventDefault();
    $(a.hash, guide).scrollIntoView({ behavior: reduceMotion.matches ? 'auto' : 'smooth', block: 'start' });
  });
}

/* a shared link such as ?pdf=michelan&page=4 opens the reader straight away */
if (byId[sharedPdf]) openReader(byId[sharedPdf], sharedPage, null);
