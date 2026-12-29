/* In-page PDF reader (loaded on first use). Renders one page at a time with pdf.js and marks the quoted text. */
const $ = s => document.querySelector(s);
const dlg = $('#reader');
const scroller = $('#r-scroll');
const canvas = $('#r-canvas');
const marks = $('#r-marks');
const norm = s => s.replace(/ﬁ/g, 'fi').replace(/ﬂ/g, 'fl').replace(/×/g, '6').toLowerCase().replace(/[^0-9a-zà-ÿ]/g, '');
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');

let pdfjs;
const docs = new Map();
let study, doc, markPage = 0, pageNo = 1, zoom = 1, highlight = null, showMarks = true, token = 0, task = null;

async function load() {
  if (!pdfjs) {
    pdfjs = await import('./vendor/pdfjs/pdf.min.mjs');
    pdfjs.GlobalWorkerOptions.workerSrc = new URL('./vendor/pdfjs/pdf.worker.min.mjs', import.meta.url).href;
  }
  if (!docs.has(study.id)) docs.set(study.id, pdfjs.getDocument({ url: `papers/${study.pdf}`, wasmUrl: new URL('./vendor/pdfjs/wasm/', import.meta.url).href }).promise);
  return docs.get(study.id);
}

function setStatus(text, error = false) {
  const n = $('#r-status');
  n.hidden = !text;
  n.textContent = text;
  n.classList.toggle('error', error);
}

function pageText(items) {
  let full = '';
  const spans = items.map(it => { const n = norm(it.str); const s = [full.length, full.length + n.length]; full += n; return s; });
  return { full, spans };
}

async function render() {
  const mine = ++token;
  if (!doc) return;
  pageNo = Math.min(Math.max(1, pageNo), doc.numPages);
  $('#r-pos').textContent = `Page ${pageNo} of ${doc.numPages}`;
  $('#reader-sub').textContent = `Page ${pageNo} of ${doc.numPages}`;
  $('#r-prev').disabled = pageNo <= 1;
  $('#r-next').disabled = pageNo >= doc.numPages;
  const url = new URL(location.href);
  url.searchParams.set('pdf', study.id);
  url.searchParams.set('page', pageNo);
  try { history.replaceState(history.state, '', url); } catch { /* embedded frames may forbid it */ }

  const page = await doc.getPage(pageNo);
  if (mine !== token) return;
  const base = page.getViewport({ scale: 1 });
  const fit = Math.max(200, scroller.clientWidth - 24) / base.width;
  const scale = Math.min(fit, 2.2) * zoom;
  const dpr = Math.min(devicePixelRatio || 1, 2.5);
  const css = page.getViewport({ scale });
  const dev = page.getViewport({ scale: scale * dpr });
  canvas.width = Math.floor(dev.width);
  canvas.height = Math.floor(dev.height);
  canvas.style.width = `${css.width}px`;
  canvas.style.height = `${css.height}px`;
  $('#r-page').style.width = `${css.width}px`;
  $('#r-page').style.height = `${css.height}px`;
  marks.replaceChildren();
  task?.cancel();
  task = page.render({ canvasContext: canvas.getContext('2d'), viewport: dev });
  try { await task.promise; } catch (e) { if (e?.name === 'RenderingCancelledException') return; throw e; }
  if (mine !== token) return;
  setStatus('');

  if (!highlight || pageNo !== markPage) { $('#r-mark').hidden = true; return; }
  const { items } = await page.getTextContent();
  if (mine !== token) return;
  const { full, spans } = pageText(items);
  const q = norm(highlight);
  const at = q ? full.indexOf(q) : -1;
  const hit = items.filter((it, i) => {
    const [a, b] = spans[i];
    if (b === a) return false;
    if (at >= 0) return a < at + q.length && b > at;
    return b - a >= 8 && (q.includes(full.slice(a, b)) || full.slice(a, b).includes(q.slice(0, 24)) || full.slice(a, b).includes(q.slice(-24)));
  });
  for (const it of hit) {
    const t = pdfjs.Util.transform(css.transform, it.transform);
    const h = Math.hypot(t[2], t[3]);
    const m = document.createElement('span');
    Object.assign(m.style, { left: `${t[4]}px`, top: `${t[5] - h * 0.95}px`, width: `${it.width * scale}px`, height: `${h * 1.2}px` });
    marks.append(m);
  }
  marks.hidden = !showMarks;
  $('#r-mark').hidden = hit.length === 0;
  if (hit.length && showMarks) marks.firstElementChild.scrollIntoView({ block: 'center', behavior: reduceMotion.matches ? 'auto' : 'smooth' });
}

function go(n) { pageNo = n; scroller.scrollTo({ top: 0 }); return render(); }
function setZoom(z) { zoom = Math.min(3, Math.max(0.6, z)); return render(); }

function shareUrl() {
  const u = new URL(location.href);
  u.searchParams.set('pdf', study.id);
  u.searchParams.set('page', pageNo);
  return u.href;
}

function close() { if (dlg.open) dlg.close(); }

export async function open(s, page, text) {
  study = s; pageNo = page; zoom = 1; highlight = text || null; markPage = page; showMarks = true;
  $('#reader-title').textContent = s.short;
  $('#r-download').href = `papers/${s.pdf}`;
  $('#r-download').setAttribute('download', `${s.id}.pdf`);
  $('#r-origin').href = `https://doi.org/${s.doi}`;
  $('#r-mark').setAttribute('aria-pressed', 'true');
  $('#r-mark').hidden = !highlight;
  marks.replaceChildren();
  setStatus('Loading the paper…');
  if (!dlg.open) {
    try { history.pushState({ reader: true }, ''); } catch { /* ignore */ }
    dlg.showModal();
  }
  try {
    doc = await load();
    await render();
  } catch (e) {
    console.error(e);
    setStatus('The viewer could not open this file. Use Download or Original instead.', true);
  }
}

$('#r-back').onclick = close;
dlg.addEventListener('close', () => {
  token++; task?.cancel();
  const url = new URL(location.href);
  url.searchParams.delete('pdf'); url.searchParams.delete('page');
  try {
    if (history.state?.reader) history.back(); else history.replaceState(history.state, '', url);
  } catch { /* ignore */ }
});
addEventListener('popstate', () => { if (dlg.open) dlg.close(); });
$('#r-prev').onclick = () => go(pageNo - 1);
$('#r-next').onclick = () => go(pageNo + 1);
$('#r-in').onclick = () => setZoom(zoom * 1.25);
$('#r-out').onclick = () => setZoom(zoom / 1.25);
$('#r-fit').onclick = () => setZoom(1);
$('#r-mark').onclick = e => {
  showMarks = !showMarks;
  e.currentTarget.setAttribute('aria-pressed', showMarks);
  marks.hidden = !showMarks;
};
$('#r-share').onclick = async e => {
  const b = e.currentTarget;
  const old = b.textContent;
  const data = { title: `${study.short}, page ${pageNo}`, url: shareUrl() };
  try {
    if (navigator.share) await navigator.share(data);
    else { await navigator.clipboard.writeText(data.url); b.textContent = 'Link copied'; setTimeout(() => { b.textContent = old; }, 1600); }
  } catch (err) {
    if (err?.name !== 'AbortError') { b.textContent = 'Copy failed'; setTimeout(() => { b.textContent = old; }, 1600); }
  }
};

dlg.addEventListener('keydown', e => {
  if (e.target.closest('input, textarea')) return;
  const k = { ArrowLeft: () => go(pageNo - 1), ArrowRight: () => go(pageNo + 1), '+': () => setZoom(zoom * 1.25), '=': () => setZoom(zoom * 1.25), '-': () => setZoom(zoom / 1.25), '0': () => setZoom(1) }[e.key];
  if (k) { e.preventDefault(); k(); }
});

/* swipe sideways to turn the page when the page fits the screen */
let sx = 0, sy = 0;
scroller.addEventListener('touchstart', e => { if (e.touches.length === 1) { sx = e.touches[0].clientX; sy = e.touches[0].clientY; } else sx = null; }, { passive: true });
scroller.addEventListener('touchend', e => {
  if (sx === null || zoom > 1.05) return;
  const dx = e.changedTouches[0].clientX - sx, dy = e.changedTouches[0].clientY - sy;
  if (Math.abs(dx) > 70 && Math.abs(dy) < 40) go(pageNo + (dx < 0 ? 1 : -1));
}, { passive: true });

let resizeTimer;
addEventListener('resize', () => { clearTimeout(resizeTimer); resizeTimer = setTimeout(() => { if (dlg.open && doc) render(); }, 150); });
