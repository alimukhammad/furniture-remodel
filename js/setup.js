/* ---------- room setup: the planner opens only once the room has been measured ---------- */
const SETUP_KEY = KEY + '-setup';
const newSetup = () => ({
  shape: 'rect',
  v: {},
  H: '',
  beam: false,
  beamX: '',
  beamY: '',
  beamW: '',
  wr: false,
  wt: false,
  liveSide: 'none',
  live: '',
});
let SU = newSetup(),
  started = false,
  setupMsg = '';
const setupNumber = (v) => {
  const t = String(v ?? '')
    .trim()
    .replace(',', '.');
  return /^\d+(\.\d+)?$/.test(t) ? +t : null;
};
// every field of the form: [path, label, lowest, highest, optional]
function setupFields() {
  const list = SHAPES[SU.shape].walls.map(([k, l], i) => [
    'v.' + k,
    `${String.fromCharCode(65 + i)}. ${l}`,
    k === 'ext' ? 0 : SU.shape === 'rect' ? 60 : 5,
    1500,
    k === 'ext',
  ]);
  list.push(['H', 'Ceiling height', 180, 600]);
  if (SU.beam)
    list.push(
      ['beamY', 'Floor to the beam', 100, 600],
      ['beamW', 'Beam width', 5, 300],
      ['beamX', 'Left wall to the beam', 0, 1500],
    );
  if (SU.liveSide !== 'none') list.push(['live', 'Living area length', 50, 900]);
  return list;
}
const setupGet = (path) => (path[1] === '.' ? SU.v[path.slice(2)] : SU[path]);
function setupState() {
  const missing = [],
    wrong = [];
  for (const [path, label, lo, hi, optional] of setupFields()) {
    const raw = String(setupGet(path) ?? '').trim(),
      v = setupNumber(raw);
    if (!raw) {
      if (!optional) missing.push(path);
    } else if (v === null || v < lo || v > hi)
      wrong.push([path, `${label.replace(/^[A-I]\. /, '')} must be between ${lo} and ${hi} cm.`]);
  }
  const H = setupNumber(SU.H),
    y = setupNumber(SU.beamY);
  if (SU.beam && H !== null && y !== null && y >= H) wrong.push(['beamY', 'The beam must be lower than the ceiling.']);
  return { missing, wrong };
}
// the drawing uses the typed sizes, and typical ones for walls that are still empty
function setupRoom(guess) {
  const r = { a: 0, b: 0, c: 0, d: 0, e: 0, f: 0, g: 0, h: 0, ext: 0 };
  for (const [k, , typical] of SHAPES[SU.shape].walls) {
    const v = setupNumber(SU.v[k]);
    r[k] = v === null ? (guess ? typical : 0) : v;
  }
  return r;
}
function setupDrawing() {
  const r = setupRoom(true),
    P = pts(r),
    X = Math.max(P[9][0], 1),
    Z = Math.max(P[9][1], 1),
    k = Math.max(X, Z) / 100,
    m = 14 * k,
    filled = new Set(SHAPES[SU.shape].walls.filter(([w]) => setupNumber(SU.v[w]) !== null).map(([w]) => w));
  let o = `<polygon points="${[...P, [X, 0]].join(' ')}" fill="var(--bg)"/>`;
  const side = (on, x1, y1, x2, y2) =>
    `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="var(--ink)" stroke-width="${(on ? 2.4 : 0.7) * k}" ${on ? '' : `stroke-dasharray="${2.5 * k}"`}/>`;
  o += side(SU.wr, X, Z, X, 0) + side(SU.wt, X, 0, 0, 0);
  SHAPES[SU.shape].walls.forEach(([w], i) => {
    const j = DIM.findIndex((d) => d[0] === w),
      a = P[j],
      b = P[j + 1],
      down = b[1] !== a[1],
      on = filled.has(w),
      cx = (a[0] + b[0]) / 2 - (down ? 7 * k : 0),
      cy = (a[1] + b[1]) / 2 + (down ? 0 : 7 * k);
    o += `<line x1="${a[0]}" y1="${a[1]}" x2="${b[0]}" y2="${b[1]}" stroke="${on ? 'var(--blue)' : 'var(--ink)'}" stroke-width="${2.4 * k}" stroke-linecap="square"/>
      <text x="${cx}" y="${cy}" style="font-size:${7.5 * k}px;fill:${on ? 'var(--blue)' : 'var(--ink)'}">${String.fromCharCode(65 + i)}</text>`;
  });
  return `<svg viewBox="${-m} ${-m / 2} ${X + 1.5 * m} ${Z + 1.7 * m}" role="img" aria-label="Your room from above">${o}</svg>`;
}
const setupInput = ([path, label, , , optional]) =>
  `<label class="b" for="su-${path}">${label}${optional ? ' (optional)' : ''}<input class="txt" id="su-${path}" data-su="${path}" inputmode="decimal" autocomplete="off" placeholder="cm" value="${esc(setupGet(path) ?? '')}"></label>`;
const setupChoice = (key, options, value) =>
  `<div class="row">${Object.entries(options)
    .map(
      ([k, l]) =>
        `<button data-sc="${key}" data-v="${k}" class="${k === value ? 'on' : ''}" aria-pressed="${k === value}">${l}</button>`,
    )
    .join('')}</div>`;
function setupRender() {
  const all = setupFields(),
    of = (f) => all.filter(f).map(setupInput).join('');
  $('su-body').innerHTML = `<div id="su-pic"></div><div>
    <h2>Which shape is closest?</h2>${setupChoice('shape', Object.fromEntries(Object.entries(SHAPES).map(([k, s]) => [k, s.name])), SU.shape)}
    <h2>Measure these, in cm</h2><p>The letters match the walls in the drawing. Measure along the wall, near the floor.</p>
    <div class="f">${of(([p]) => p[1] === '.' || p === 'H')}</div>
    <h2>Other sides with a wall</h2><p>Leave a side off if it is open to another space.</p>
    <div class="row"><button data-sc="wr" class="${SU.wr ? 'on' : ''}" aria-pressed="${SU.wr}">Right side</button><button data-sc="wt" class="${SU.wt ? 'on' : ''}" aria-pressed="${SU.wt}">Top side</button></div>
    <h2>Living room in the same space?</h2>${setupChoice('liveSide', { none: 'No', right: 'Yes, on the right', top: 'Yes, at the top' }, SU.liveSide)}<div class="f">${of(([p]) => p === 'live')}</div>
    <h2>Beam under the ceiling?</h2>${setupChoice('beam', { no: 'No', yes: 'Yes' }, SU.beam ? 'yes' : 'no')}<div class="f">${of(([p]) => p.startsWith('beam'))}</div>
    <div id="su-saved"></div></div>`;
  $('su-cancel').hidden = !started;
  setupSaved();
  setupUpdate();
}
function setupSaved() {
  const e = $('su-saved');
  if (e)
    e.innerHTML = `<h2>Already have a design?</h2><div class="row">${list.map((d) => `<button data-x="open" data-y="${esc(d.id)}">${esc(d.name || 'Untitled')}</button>`).join('')}<button data-x="imp">Open design file</button><button data-sc="example">See an example kitchen</button></div>`;
}
function setupUpdate() {
  const s = setupState(),
    left = s.missing.length;
  $('su-pic').innerHTML = setupDrawing();
  document.querySelectorAll('[data-su]').forEach((e) =>
    e.setAttribute(
      'aria-invalid',
      s.wrong.some(([p]) => p === e.dataset.su),
    ),
  );
  $('su-go').disabled = !!(left || s.wrong.length);
  $('su-msg').textContent =
    setupMsg ||
    (s.wrong.length
      ? s.wrong[0][1]
      : left
        ? `${left} ${left > 1 ? 'measurements' : 'measurement'} to go.`
        : 'All set. You can change these later.');
  try {
    localStorage.setItem(SETUP_KEY, JSON.stringify(SU));
  } catch {}
}
function openSetup(keep) {
  if (!keep) SU = newSetup();
  setupMsg = '';
  closeSheet();
  $('setup').hidden = false;
  for (const e of document.querySelectorAll('header,#wrap,aside')) e.inert = true;
  setupRender();
  $('su-body').scrollTop = 0;
}
function endSetup() {
  if ($('setup').hidden) return;
  $('setup').hidden = true;
  for (const e of document.querySelectorAll('header,#wrap,aside')) e.inert = false;
  if (!started) {
    started = true;
    U = [];
    D = [];
  }
  try {
    localStorage.removeItem(SETUP_KEY);
  } catch {}
  save();
  btns();
}
// show a new design in the planner; Undo brings back the one before it
function begin(design, message) {
  use(design);
  commit();
  M = { id: '', name: '', rev: '', json: '' };
  keepM();
  sel = msel = 0;
  tab = 'units';
  endSetup();
  home(1);
  note = message;
  all();
}
function createRoom() {
  const s = setupState();
  if (s.missing.length || s.wrong.length) return setupUpdate();
  const H = setupNumber(SU.H),
    num0r = (v, d) => setupNumber(v) ?? d;
  begin(
    emptyDesign({
      ...setupRoom(),
      H,
      shape: SU.shape,
      beam: SU.beam,
      beamX: SU.beam ? num0r(SU.beamX, 0) : 0,
      beamY: SU.beam ? num0r(SU.beamY, H) : Math.max(100, H - 40),
      beamW: SU.beam ? num0r(SU.beamW, 45) : 45,
      wr: SU.wr,
      wt: SU.wt,
      liveSide: SU.liveSide,
      live: num0r(SU.live, 250),
    }),
    'Your room is ready. Add your first unit.',
  );
}
$('setup').addEventListener('input', (e) => {
  const p = e.target.dataset.su;
  if (!p) return;
  if (p[1] === '.') SU.v[p.slice(2)] = e.target.value;
  else SU[p] = e.target.value;
  setupMsg = '';
  setupUpdate();
});
$('setup').addEventListener('click', (e) => {
  const b = e.target.closest('button');
  if (!b) return;
  const k = b.dataset.sc,
    v = b.dataset.v;
  if (b.id === 'su-go') return createRoom();
  if (b.id === 'su-cancel') return endSetup();
  if (b.dataset.x) return act(b.dataset.x, b.dataset.y, b);
  if (!k) return;
  if (k === 'example') return begin(fresh(), 'This is an example. Start your own room from the Room tab.');
  if (k === 'wr') {
    SU.wr = !SU.wr;
    if (SU.wr && SU.liveSide === 'right') SU.liveSide = 'none';
  } else if (k === 'wt') {
    SU.wt = !SU.wt;
    if (SU.wt && SU.liveSide === 'top') SU.liveSide = 'none';
  } else if (k === 'beam') SU.beam = v === 'yes';
  else SU[k] = v;
  if (SU.liveSide === 'right') SU.wr = false;
  if (SU.liveSide === 'top') SU.wt = false;
  setupMsg = '';
  setupRender();
  $('setup')
    .querySelector(`[data-sc="${k}"]${v ? `[data-v="${v}"]` : ''}`)
    ?.focus({ preventScroll: true });
});
$('setup').addEventListener('keydown', (e) => {
  if (e.key !== 'Enter' || !e.target.dataset.su) return;
  const f = [...document.querySelectorAll('[data-su]')],
    next = f[f.indexOf(e.target) + 1];
  if (next) next.focus();
  else createRoom();
});
