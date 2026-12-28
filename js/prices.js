/* ---------- prices: a small calculator, + - * / ( ) and the words below ---------- */
const area = (P) =>
  Math.abs(
    P.reduce((a, p, i) => {
      const q = P[(i + 1) % P.length];
      return a + p[0] * q[1] - q[0] * p[1];
    }, 0),
  ) / 2;
function qty() {
  const sum = (f) => S.items.filter(f).reduce((a, i) => a + i.w, 0) / 100,
    cab = (i) => CAB[i.type];
  return {
    worktop: sum((i) => /^(base|drawers|under|dw)$/.test(i.type)),
    cabinets: sum(cab),
    fronts: S.items.filter(cab).reduce((a, i) => a + i.w * i.h, 0) / 1e4,
    floor: area(kpoly()) / 1e4,
    units: S.items.length,
  };
}
function calc(x, V = {}) {
  x = String(x ?? '').trim();
  if (!x) return null;
  x = x
    .replace(/(\d)[\s,](?=\d{3}(?!\d))/g, '$1')
    .replace(/,/g, '.')
    .replace(/×/g, '*')
    .replace(/÷/g, '/')
    .toLowerCase();
  const t = x.match(/\d+\.?\d*|\.\d+|[a-z]+|[^\s]/g) || [];
  let p = 0;
  const atom = () => {
    const k = t[p++];
    if (k === '-') return -atom();
    if (k === '+') return atom();
    if (k === '(') {
      const v = ex();
      if (t[p++] !== ')') throw 0;
      return v;
    }
    if (k !== undefined && /^[\d.]/.test(k) && Number.isFinite(+k)) return +k;
    if (k !== undefined && Object.prototype.hasOwnProperty.call(V, k)) return V[k];
    throw 0;
  };
  const mul = () => {
      let v = atom();
      while (t[p] === '*' || t[p] === '/') {
        v = t[p++] === '*' ? v * atom() : v / atom();
      }
      return v;
    },
    ex = () => {
      let v = mul();
      while (t[p] === '+' || t[p] === '-') {
        v = t[p++] === '+' ? v + mul() : v - mul();
      }
      return v;
    };
  try {
    const v = ex();
    return p === t.length && Number.isFinite(v) ? v : NaN;
  } catch {
    return NaN;
  }
}
const num0 = (v) => (v === null || Number.isNaN(v) ? 0 : v),
  money = (v) => new Intl.NumberFormat(undefined, { maximumFractionDigits: 2 }).format(v) + (S.cur ? ' ' + S.cur : '');
function price() {
  const V = qty();
  V.subtotal = S.items.reduce((a, i) => a + num0(calc(i.px)), 0);
  const L = S.lines.map((l) => {
    const q = l.u === 'fixed' ? 1 : l.u === 'percent' ? V.subtotal / 100 : l.u === 'own' ? calc(l.q, V) : V[l.u],
      r = calc(l.r, V);
    return num0(q) * num0(r);
  });
  return {
    V,
    L,
    total: V.subtotal + L.reduce((a, b) => a + b, 0),
    miss: S.items.filter((i) => calc(i.px) === null || Number.isNaN(calc(i.px))).length,
    bad: [
      ...S.items.map((i) => calc(i.px)),
      ...S.lines.flatMap((l) => [calc(l.r, V), l.u === 'own' ? calc(l.q, V) : 0]),
    ].some(Number.isNaN),
  };
}
const inp = (x, v, ph = '', al = '') =>
  `<input class="txt" data-x="${x}" value="${esc(v ?? '')}" placeholder="${esc(ph)}" ${al ? `aria-label="${esc(al)}"` : ''} autocomplete="off">`;
const nx = (x, l, v) =>
  `<label>${l}<span class="num"><button data-x="step" data-y="${x}" data-by="-1" aria-label="${l} less">−</button><input data-x="${x}" data-num="1" type="number" inputmode="decimal" step="any" value="${R2(v)}"><button data-x="step" data-y="${x}" data-by="1" aria-label="${l} more">+</button></span></label>`;
const segx = (x, o, v) =>
  `<div class="row${cols(o)}">${Object.entries(o)
    .map(
      ([a, l]) =>
        `<button data-x="${x}" data-y="${a}" class="${a === v ? 'on' : ''}" aria-pressed="${a === v}">${l}</button>`,
    )
    .join('')}</div>`;
const gapUI = () =>
  `<div class="f">${nx('rm.gap', 'Extra space, cm', S.room.gap)}</div>${segx('gapSide', SIDE, S.room.gapSide)}<p>Sides are as you see them when you stand facing the fridge.</p>`;
const liveUI = () =>
  `${segx('liveSide', LIV, S.room.liveSide)}${S.room.liveSide === 'none' ? '' : `<div class="f">${nx('rm.live', 'Living area length, cm', S.room.live)}</div>`}`;
function pricePanel() {
  const p = price(),
    V = p.V;
  return `<div class="tot"><span>Total</span><b id="p-tot"></b><span id="p-sub"></span></div>
 <div class="f"><label class="b">Currency${inp('cur', S.cur, 'UZS')}</label><label class="b">Budget${inp('bud', S.bud, 'Optional')}</label></div>${segx('cur', { UZS: 'UZS', USD: 'USD', EUR: 'EUR', RUB: 'RUB' }, S.cur)}
 <h2>Price of each unit</h2><p>Type a price or a sum, such as 2*450+30.</p>${S.items.map((i) => `<div class="pr"><span>${esc(i.name)}<small>${R2(i.w)} × ${R2(i.d)} × ${R2(i.h)}${i.model ? ', ' + esc(i.model) : ''}</small></span>${inp('px.' + i.id, i.px, 'Price', 'Price of ' + i.name)}</div>`).join('')}
 <h2>Other costs</h2><p>Quantities come from your design: worktop ${R2(V.worktop)} m, cabinets ${R2(V.cabinets)} m, fronts ${R2(V.fronts)} m², kitchen floor ${R2(V.floor)} m². Use a minus for a discount.</p>
 ${S.lines
   .map(
     (l, k) =>
       `<div class="line">${inp('ln.n.' + k, l.n, 'Name of the cost', 'Name of cost ' + (k + 1))}<select data-x="ln.u.${k}" aria-label="How it is counted">${Object.entries(
         UNIT,
       )
         .map(([a, b]) => `<option value="${a}" ${a === l.u ? 'selected' : ''}>${b}</option>`)
         .join(
           '',
         )}</select>${l.u === 'own' ? `<label class="b">Quantity${inp('ln.q.' + k, l.q, 'e.g. 3 or worktop*0.6')}</label>` : ''}<label class="b">${l.u === 'percent' ? 'Percent' : l.u === 'fixed' ? 'Amount' : 'Price for one'}${inp('ln.r.' + k, l.r, '0')}</label><div class="end"><b data-lt="${k}"></b><button data-x="delln" data-y="${k}" class="del">Remove</button></div></div>`,
   )
   .join('')}
 <button data-x="addln">Add a cost</button><p>In “My own quantity or formula” you can use the words worktop, cabinets, fronts, floor, units and subtotal.</p><div class="row"><button data-x="copyp">Copy price list</button><button data-x="csv" class="dl">Download price list</button></div><p id="msg" role="status"></p>`;
}
function priceLive() {
  if (!$('p-tot')) return;
  const p = price(),
    b = calc(S.bud);
  $('p-tot').textContent = money(p.total);
  $('p-sub').textContent = [
    p.bad ? 'Fix the outlined field: that sum could not be read.' : '',
    p.miss
      ? `${p.miss} of ${S.items.length} units have no price yet.`
      : S.items.length
        ? 'All units have a price.'
        : 'No units yet.',
    b ? (b >= p.total ? `${money(b - p.total)} left in your budget.` : `${money(p.total - b)} over your budget.`) : '',
  ]
    .filter(Boolean)
    .join(' ');
  document.querySelectorAll('[data-lt]').forEach((e) => (e.textContent = money(p.L[+e.dataset.lt] || 0)));
  document
    .querySelectorAll('#panel [data-x^="px."],#panel [data-x^="ln.r"],#panel [data-x^="ln.q"],#panel [data-x=bud]')
    .forEach((e) => e.setAttribute('aria-invalid', Number.isNaN(calc(e.value, p.V))));
}
const priceRows = () => {
  const p = price();
  return [
    ['Item', 'Details', 'Amount', 'Currency'],
    ...S.items.map((i) => [
      i.name,
      `${R2(i.w)} x ${R2(i.d)} x ${R2(i.h)} cm${i.model ? ', ' + i.model : ''}`,
      i.px ? R2(num0(calc(i.px))) : '',
      S.cur,
    ]),
    ...S.lines.map((l, k) => [l.n || 'Other cost', UNIT[l.u], R2(p.L[k]), S.cur]),
    ['Total', '', R2(p.total), S.cur],
  ];
};
