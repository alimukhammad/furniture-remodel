/* ---------- marks ---------- */
function marksPanel() {
  const m = mark();
  let h = `<div class="chips">${S.marks.map((k) => `<button data-x="pickmk" data-y="${k.id}" class="${k.id === msel ? 'on' : ''}"><i class="dot" style="background:${MARK[k.k][1]}"></i>${esc(k.name || MARK[k.k][0])}</button>`).join('')}</div>`;
  if (m) {
    const p = mpos(m);
    h += `<h2>${esc(m.name || MARK[m.k][0])}</h2><p>Drag it along the walls in the picture, or type its exact place.</p><label class="b">Label${inp('mk.name', m.name, MARK[m.k][0])}</label><label class="b">Wall<select data-x="mk.s">${segs()
      .map((g, j) =>
        g.off && j !== m.s
          ? ''
          : `<option value="${j}" ${j === m.s ? 'selected' : ''}>${wallName(j)}, ${g.off ? 'no wall' : R2(g.L) + ' cm'}</option>`,
      )
      .join(
        '',
      )}</select></label><div class="f">${nx('mk.t', m.w ? 'Wall start to its middle' : 'Distance from wall start', p.t)}${nx('mk.y', m.h ? 'Bottom, above floor' : 'Height above floor', m.y)}${m.h ? nx('mk.w', 'Width', m.w) + nx('mk.h', 'Height', m.h) : ''}</div><p>The wall start is its ${m.s === 9 ? 'bottom' : m.s === 10 ? 'right' : p.g.n[0] ? 'top' : 'left'} end in Plan view.</p><div class="row"><button data-x="delmk" class="del">Remove mark</button></div>`;
  }
  return (
    h +
    `<h2>Add a mark</h2><p>Show where your pipes, power and openings are, so units don’t block them.</p><div class="row marks">${Object.entries(
      MARK,
    )
      .map(
        ([k, c]) =>
          `<button data-x="addmk" data-y="${k}"><i class="dot" style="background:${c[1]}"></i>${c[0]}</button>`,
      )
      .join('')}</div>
 <h2>Kitchen and living room zones</h2><p>One open room, like a studio. The dashed line marks where the kitchen ends.</p>${liveUI()}<h2>Extra space by the fridge</h2>${gapUI()}`
  );
}
const pickM = (id) => {
  msel = id;
  sel = 0;
  note = '';
  tab = 'marks';
  panel();
};
