/* ---------- panel ---------- */
const num = (id, l, v, st = 1) =>
  `<label>${l}<span class="num"><button data-step="${-st}" data-for="${id}" aria-label="${l} less">−</button><input id="${id}" type="number" inputmode="decimal" step="any" value="${R2(v)}"><button data-step="${st}" data-for="${id}" aria-label="${l} more">+</button></span></label>`;
const sw = (key, o, v) =>
  `<div class="row sw">${Object.entries(o)
    .map(
      ([k, c]) =>
        `<button data-${key}="${k}" class="${k === v ? 'on' : ''}" style="background:${c[1]}" aria-label="${c[0]}" title="${c[0]}"></button>`,
    )
    .join('')}</div>`;
const cols = (o) => {
  const l = Object.values(o),
    longest = Math.max(...l.map((t) => t.length));
  return l.length === 4 && longest < 7 ? ' c4' : l.length === 3 && longest < 14 ? ' c3' : '';
};
const seg = (k, o, v) =>
  `<div class="row${cols(o)}">${Object.entries(o)
    .map(
      ([a, l]) =>
        `<button data-set="${k}" data-v="${a}" class="${a === v ? 'on' : ''}" aria-pressed="${a === v}">${l}</button>`,
    )
    .join('')}</div>`;
// the same controls edit a unit in the kitchen (p='i') and a new one before it is added (p='n')
function editor(i, p) {
  const F = front(i),
    cab = CAB[i.type] || i.type === 'dw';
  let h = `<label class="b">Name<input class="txt" id="${p}-name" maxlength="60" value="${esc(i.name)}"></label>`;
  if (F) {
    h +=
      `<h2>Front</h2>${seg('fr', Object.fromEntries(FRS[i.type].map((k) => [k, FR[k]])), F)}<div class="f">` +
      (F === 'drawers' || F === 'mix' ? num(p + '-dr', 'Number of drawers', cnt.dr(i)) : '') +
      (F === 'doors' || F === 'glass' || F === 'mix' ? num(p + '-do', 'Number of doors', cnt.do(i)) : '') +
      (F === 'open' || F === 'glass' ? num(p + '-sh', 'Number of shelves', cnt.sh(i)) : '') +
      '</div>';
    if (F === 'drawers' || F === 'mix')
      h += seg('lay', { deep: 'Deeper at bottom', eq: 'Equal heights' }, i.lay === 'eq' ? 'eq' : 'deep');
    if (F !== 'open')
      h += `<div class="row"><button data-act="open" class="${i.open ? 'on' : ''}">${i.open ? 'Close it' : 'Open it to look inside'}</button></div>`;
  }
  if (STY[i.type]) h += `<h2>Style</h2>${seg('sv', STY[i.type], style(i))}`;
  h += `<h2>Size, cm</h2>${CAB[i.type] && i.type !== 'oven' ? `<div class="row c6">${[30, 40, 45, 60, 80, 90].map((v) => `<button data-w="${v}" aria-label="Width ${v}">${v}</button>`).join('')}</div>` : ''}<div class="f">${num(p + '-w', 'Width', i.w)}${num(p + '-d', 'Depth', i.d)}${num(p + '-h', 'Height', i.h)}${ONTOP[i.type] ? '' : num(p + '-y', 'Above floor', i.y)}</div>
 <h2>Colour: ${FIN[i.fin][0]}</h2>${sw('fin', FIN, i.fin)}`;
  if (CAB[i.type] && p === 'i') h += '<button data-act="allfin">Use on all cabinets</button>';
  if ((cab || /cooker|fridge|micro|sink/.test(i.type)) && F !== 'open')
    h += `<h2>${i.type === 'sink' ? 'Tap' : 'Handles'}</h2>${cab ? seg('hs', HS, HS[i.hs] ? i.hs : 'bar') : ''}${sw('hc', HC, HC[i.hc] ? i.hc : 'steel')}`;
  h += `<div class="f"><label class="b">Price${S.cur ? ', ' + esc(S.cur) : ''}${inp(p === 'i' ? 'px.' + i.id : 'q.px', i.px, 'Optional')}</label></div>`;
  return h;
}
const commonFin = (t) => {
  const c = {};
  for (const k of S.items)
    if (
      t === 'upper' || t === 'dish'
        ? k.type === 'upper' || k.type === 'dish'
        : t === 'tall' || t === 'oven'
          ? k.type === 'tall' || k.type === 'oven'
          : /^(base|drawers|under)$/.test(k.type)
    )
      c[k.fin] = (c[k.fin] || 0) + 1;
  return Object.keys(c).sort((a, b) => c[b] - c[a])[0];
};
const make = ([name, type, o]) => {
  const u = mk(type, 0, 0, 0, { name, ...o });
  n--;
  if (CAB[type]) u.fin = commonFin(type) || u.fin;
  const c = S.items.find((k) => CAB[k.type] && (k.hs || k.hc));
  if (c && CAB[type]) {
    u.hs = c.hs;
    u.hc = c.hc;
  }
  return u;
};
let cat = '',
  draft = null,
  back0 = null,
  qs = -1,
  dz = false;
