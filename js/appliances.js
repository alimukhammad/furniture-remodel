/* ---------- appliance questions ---------- */
const Q = [
  ['fridge', 'Your fridge'],
  ['cooker', 'Your cooker or hob'],
  ['sink', 'Your sink'],
  ['hood', 'Your hood'],
  ['oven', 'Your tall oven unit'],
  ['dw', 'Your dishwasher'],
  ['washer', 'Your washing machine'],
  ['micro', 'Your microwave'],
  ['@gap', 'Extra space by the fridge'],
  ['@live', 'Kitchen and living room'],
];
const ST = { own: 'I have it', buy: 'I will buy it', no: 'Not needed' },
  qdone = () => Q.slice(0, 8).filter((q) => S.appl[q[0]]).length;
const qfind = (t) => S.items.find((i) => i.type === t) || (t === 'cooker' ? S.items.find((i) => i.type === 'hob') : 0);
function quest(k) {
  qs = k;
  cat = '';
  dz = false;
  const t = Q[k][0];
  if (t[0] === '@') draft = null;
  else {
    const u = qfind(t);
    draft = u ? { ...u } : make([CAT[t][0], t, {}]);
    draft.st = ST[S.appl[t]] ? S.appl[t] : '';
    draft.old = u ? u.id : 0;
  }
  sheet(1);
}
function questUI() {
  const [t, l] = Q[qs];
  let h = `<div class="bar"><i style="width:${((qs + 1) / Q.length) * 100}%"></i></div><h2>${l}</h2>`;
  if (t === '@gap')
    return h + '<p>How much space must stay free by the fridge? I used the 22 cm from your sketch.</p>' + gapUI();
  if (t === '@live') return h + '<p>Where is the living area when you look at the Plan view?</p>' + liveUI();
  const D = draft;
  h += segx('qst', ST, D.st);
  if (D.st === 'no')
    return h + `<p>${D.old ? 'It will be removed from the kitchen. You can undo this.' : 'Nothing will be added.'}</p>`;
  if (!D.st) return h + '<p>Choose one, or go on to skip this question.</p>';
  return (
    h +
    `<img id="prev" alt="Preview" style="position:static;height:170px">${STY[D.type] ? seg('sv', STY[D.type], style(D)) : ''}<div class="f">${num('n-w', 'Width, cm', D.w)}${num('n-d', 'Depth, cm', D.d)}${num('n-h', 'Height, cm', D.h)}</div><p>${D.type === 'sink' ? 'Measure the outer rim. Leave the height as it is.' : 'Measure the outside, or copy the sizes from the label or product page.'}</p><label class="b">Brand and model${inp('q.model', D.model, 'Optional')}</label><label class="b">Price${S.cur ? ', ' + esc(S.cur) : ''}${inp('q.px', D.px, 'Optional')}</label>`
  );
}
function questNext() {
  const t = Q[qs][0];
  let msg = '';
  if (draft && draft.st) {
    const D = draft;
    S.appl[t] = D.st;
    const u = S.items.find((i) => i.id === D.old);
    if (D.st === 'no') {
      S.items = S.items.filter((i) => i !== u);
      if (u && sel === u.id) sel = 0;
    } else if (u) {
      for (const k of ['w', 'd', 'h']) if (u[k] !== D[k]) resize(u, k, D[k]);
      if (D.sv) u.sv = D.sv;
      u.model = D.model || '';
      u.px = D.px || '';
    } else {
      const { st, old, ...v } = D,
        x = { ...v, id: n++ };
      if (!place(x)) msg = `${x.name} was added, but no free space fits it. Move it or make it smaller.`;
      S.items.push(x);
    }
  }
  commit();
  if (qs < Q.length - 1) quest(qs + 1);
  else {
    closeSheet();
    note = 'Your answers are in the plan.';
  }
  if (msg) note = msg;
  panel();
}
