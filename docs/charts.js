/* Two small SVG charts. Every number comes from data.json, where build.py has matched it to a PDF page. */
const NS = 'http://www.w3.org/2000/svg';
const svg = (tag, attrs = {}, ...kids) => {
  const n = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v);
  n.append(...kids);
  return n;
};
const html = (tag, props = {}, ...kids) => {
  const n = Object.assign(document.createElement(tag), props);
  n.append(...kids);
  return n;
};

const ROW = 48, PAD_L = 10, PAD_R = 16;
const tip = html('div', { id: 'chart-tip', hidden: true });
tip.setAttribute('role', 'tooltip');
document.body.append(tip);

function showTip(target, text) {
  tip.textContent = text;
  tip.hidden = false;
  const r = target.getBoundingClientRect();
  const w = tip.offsetWidth;
  tip.style.left = `${Math.min(Math.max(8, r.left + r.width / 2 - w / 2), innerWidth - w - 8)}px`;
  const below = r.bottom + 10;
  tip.style.top = `${below + tip.offsetHeight > innerHeight ? r.top - tip.offsetHeight - 10 : below}px`;
}
const hideTip = () => { tip.hidden = true; };

function plot(spec, W) {
  const H = spec.rows.length * ROW + 34;
  const lo = Math.log10(spec.min), hi = Math.log10(spec.max);
  const X = v => PAD_L + (Math.log10(v) - lo) / (hi - lo) * (W - PAD_L - PAD_R);
  const s = svg('svg', { viewBox: `0 0 ${W} ${H}`, width: W, height: H, role: 'group', 'aria-label': spec.title });
  const axis = svg('g', { class: 'axis' });
  for (const t of spec.ticks) {
    axis.append(svg('line', { class: 'grid', x1: X(t), x2: X(t), y1: 0, y2: H - 22 }),
      svg('text', { x: X(t), y: H - 6, 'text-anchor': 'middle' }, String(t)));
  }
  if (spec.limit) {
    axis.append(svg('line', { class: 'limit', x1: X(spec.limit), x2: X(spec.limit), y1: 0, y2: H - 22 }),
      svg('text', { x: X(spec.limit), y: H - 6, 'text-anchor': 'middle', style: 'font-weight:700;fill:var(--ink)' }, String(spec.limit)));
  }
  s.append(axis);

  spec.rows.forEach((r, i) => {
    const y = i * ROW + 6;
    const cy = y + 32;
    const cx = X(r.value);
    const g = svg('g', { class: r.tone, 'data-study': r.study });
    g.append(svg('text', { x: PAD_L, y: y + 12, class: 'muted' }, r.head));
    if (spec.stems) g.append(svg('line', { class: 'stem', x1: X(spec.min), x2: cx, y1: cy, y2: cy }));
    const mark = r.lt
      ? svg('polygon', { class: 'dot', points: `${cx - 7},${cy} ${cx + 6},${cy - 7} ${cx + 6},${cy + 7}` })
      : svg('circle', { class: `dot${r.light ? ' light' : ''}`, cx, cy, r: 7 });
    const right = cx < W * 0.6;
    const text = spec.stems   // lollipops: the value sits on the label line, clear of the stem
      ? svg('text', { x: W - PAD_R, y: y + 12, 'text-anchor': 'end', style: 'font-weight:600' }, r.text)
      : svg('text', { x: right ? cx + 14 : cx - 14, y: cy + 4, 'text-anchor': right ? 'start' : 'end', style: 'font-weight:600' }, r.text);
    const a = svg('a', { href: r.href, 'aria-label': r.aria });
    a.dataset.paper = r.study;
    a.dataset.page = r.page;
    a._text = null;
    a.append(svg('circle', { class: 'hit', cx, cy, r: 20 }), mark);
    a.addEventListener('pointerenter', () => showTip(a, r.tip));
    a.addEventListener('focus', () => showTip(a, r.tip));
    a.addEventListener('pointerleave', hideTip);
    a.addEventListener('blur', hideTip);
    g.append(a, text);
    s.append(g);
  });
  return s;
}

function chart(spec) {
  const host = html('div', { className: 'plot' });
  let width = 0;
  const draw = () => {
    const w = Math.round(host.clientWidth);
    if (!w || Math.abs(w - width) < 2) return;
    width = w;
    host.replaceChildren(plot(spec, w));
  };
  new ResizeObserver(draw).observe(host);
  const rows = spec.rows.map(r => html('tr', {}, ...r.cells.map(c => html('td', { textContent: c }))));
  const table = html('table', {}, html('thead', {}, html('tr', {}, ...spec.cols.map(c => html('th', { textContent: c })))), html('tbody', {}, ...rows));
  return html('figure', { className: 'chart' },
    html('h3', { textContent: spec.title }),
    html('p', { className: 'sub', textContent: spec.sub }),
    host,
    html('p', { className: 'note', textContent: spec.note }),
    html('details', {}, html('summary', { textContent: 'Show as table' }), table));
}

export function drawCharts(target, charts, byId) {
  const name = id => byId[id].short.split(' et al.')[0];
  const link = (id, page) => ({ href: `papers/${byId[id].pdf}#page=${page}`, page, study: id, tone: byId[id].tone });

  const scale = charts.scale.map(c => {
    const n = c.n.toLocaleString('en');
    return {
      ...link(c.study, c.pdf_page), value: c.n, light: c.light,
      head: `${name(c.study)} · ${c.what}`, text: `${n} ${c.unit}`,
      aria: `${name(c.study)}: ${n} ${c.unit}. Open PDF page ${c.pdf_page}`,
      tip: `${byId[c.study].short}. ${c.what}: ${n} ${c.unit}. PDF page ${c.pdf_page}.`,
      cells: [byId[c.study].short, c.what, `${n} ${c.unit}`, `PDF page ${c.pdf_page}`],
    };
  });
  const pvals = charts.pvalues.map(c => {
    const p = c.lt ? '< 0.001' : c.p.toFixed(3);
    return {
      ...link(c.study, c.pdf_page), value: c.p, lt: c.lt,
      head: `${name(c.study)} · ${c.label}`, text: `p ${c.lt ? '' : '= '}${p}`,
      aria: `${name(c.study)}, ${c.label}: p ${c.lt ? '' : '= '}${p}. Open PDF page ${c.pdf_page}`,
      tip: `${byId[c.study].short}. ${c.label}. ${c.test}: p ${c.lt ? '' : '= '}${p}. ${c.src}, PDF page ${c.pdf_page}.`,
      cells: [byId[c.study].short, `${c.label} (${c.test})`, p, `${c.src}, PDF page ${c.pdf_page}`],
    };
  });

  target.append(
    chart({
      title: 'How much each study sampled', sub: 'Number of sampling units, log scale. Filled dots are what the analysis used.',
      min: 1, max: 2000, ticks: [1, 10, 100, 1000], stems: true, rows: scale, cols: ['Study', 'Unit counted', 'Number', 'Source'],
      note: 'Trays, streams and river basins are different kinds of unit. The chart shows the scale of each design, not the strength of its evidence.',
    }),
    chart({
      title: 'What the reported tests found', sub: 'p-value of each test on native richness, log scale. Dashed line: p = 0.05.',
      min: 0.001, max: 1, ticks: [0.001, 0.01, 0.1, 1], limit: 0.05, rows: pvals, cols: ['Study', 'Test', 'p', 'Source'],
      note: 'Each test answers a different question. Michelan and Leprieur test native richness against the invader; Fernandes compares patches with and without it. A p-value does not show how large an effect is.',
    }));

  return ids => {
    for (const g of target.querySelectorAll('[data-study]')) g.classList.toggle('dim', !ids.has(g.dataset.study));
  };
}
