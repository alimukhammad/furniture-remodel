/* ---------- actions of the newer controls ---------- */
function setF(x, v, el) {
  const [a, b, c] = x.split('.'),
    f = parseFloat(v);
  if (a === 'cur') S.cur = v.trim().slice(0, 8);
  else if (a === 'bud') S.bud = str(v);
  else if (a === 'px') {
    const i = S.items.find((k) => k.id === +b);
    if (i) i.px = str(v);
  } else if (a === 'ln') {
    const l = S.lines[+c];
    if (l) l[b] = b === 'u' ? (UNIT[v] ? v : 'fixed') : str(v);
  } else if (a === 'q' && draft) draft[b] = str(v);
  else if (a === 'mk') {
    const m = mark();
    if (!m) return;
    if (b === 'name') m.name = str(v);
    else if (!Number.isFinite(f)) return;
    else if (b === 's') {
      m.s = Math.min(10, Math.max(0, f | 0));
      m.t = mpos({ ...m, t: 1e9 }).L / 2;
    } else if (b === 't') m.t = mpos({ ...m, t: f }).t;
    else m[b] = Math.min(b === 'y' ? S.room.H : 600, Math.max(b === 'y' ? 0 : 5, f));
  } else if (a === 'rm' && Number.isFinite(f))
    S.room[b] = b === 'gap' ? Math.min(200, Math.max(0, f)) : Math.min(900, Math.max(50, f));
}
const getF = (x) => {
  const [a, b] = x.split('.');
  return a === 'rm' ? S.room[b] : a === 'mk' && mark() ? (b === 't' ? mpos(mark()).t : mark()[b]) : 0;
};
function field(el, ev) {
  const x = el.dataset.x;
  if (x === 'dn') return;
  if (el.dataset.num) {
    if (el.value === '' || (ev === 'input' && /^(rm\.live|mk\.[wh])$/.test(x) && +el.value < 20)) return;
    setF(x, el.value);
    if (ev === 'change') el.value = R2(getF(x));
  } else setF(x, el.value);
  if (ev === 'change' && x[0] !== 'q') commit();
  if (/^ln\.u|^mk\.s/.test(x) && ev === 'change') {
    panel();
    return;
  }
  if (x[0] !== 'q') live();
}
async function act(x, y, el) {
  const re = () => {
    commit();
    panel();
    if (!$('sheet').hidden) sheet();
  };
  if (x === 'quest') return quest(0);
  if (x === 'next') return questNext();
  if (x === 'qst') {
    draft.st = y;
    return sheet();
  }
  if (x === 'newroom') return openSetup();
  if (x === 'wall') {
    S.room[y] = !S.room[y];
    if (S.room.wr && S.room.liveSide === 'right') S.room.liveSide = 'none';
    if (S.room.wt && S.room.liveSide === 'top') S.room.liveSide = 'none';
    return re();
  }
  if (x === 'gapSide' || x === 'liveSide') {
    S.room[x] = y;
    if (y === 'right' && x === 'liveSide') S.room.wr = false;
    if (y === 'top' && x === 'liveSide') S.room.wt = false;
    if (x === 'liveSide') home();
    return re();
  }
  if (x === 'step') {
    setF(y, getF(y) + +el.dataset.by);
    el.parentNode.querySelector('input').value = R2(getF(y));
    commit();
    return live();
  }
  if (x === 'addmk') {
    const c = MARK[y],
      m = {
        id: Math.max(0, ...S.marks.map((k) => k.id)) + 1,
        k: y,
        s: markWall(c[5]),
        t: 0,
        y: c[4],
        w: c[2],
        h: c[3],
        name: '',
      };
    m.t = R2(mpos(m).L / 2);
    S.marks.push(m);
    commit();
    pickM(m.id);
    P0.scrollTop = 0;
    $('tip').textContent = note = 'Now move it to its real place.';
    return;
  }
  if (x === 'pickmk') return +y === msel && tab === 'marks' ? ((msel = 0), panel()) : pickM(+y);
  if (x === 'delmk') {
    S.marks = S.marks.filter((m) => m.id !== msel);
    msel = 0;
    return re();
  }
  if (x === 'cur') {
    S.cur = y;
    return re();
  }
  if (x === 'addln') {
    S.lines.push({ n: '', u: 'fixed', q: '', r: '' });
    return re();
  }
  if (x === 'delln') {
    S.lines.splice(+y, 1);
    return re();
  }
  if (x === 'designs') {
    dz = true;
    cat = '';
    qs = -1;
    draft = null;
    dmsg = '';
    delA = '';
    return sheet(1);
  }
  if (x === 'save') return saveD(false);
  if (x === 'saveas') return saveD(true);
  if (x === 'open') {
    const d = list.find((k) => k.id === y);
    let s;
    try {
      s = JSON.parse(d.json);
    } catch {}
    if (!ok(s)) {
      dmsg = 'That design could not be opened.';
      if (!$('setup').hidden) {
        setupMsg = dmsg;
        return setupUpdate();
      }
      return sheet();
    }
    use(s);
    const o = last;
    commit();
    M = { id: d.id, name: d.name, rev: d.updated, json: last };
    keepM();
    closeSheet();
    endSetup();
    msel = 0;
    home();
    all();
    note = `${d.name} is open. Undo brings back what you had.`;
    $('tip').textContent = note;
    return;
  }
  if (x === 'deld') {
    if (delA !== y) {
      delA = y;
      return sheet();
    }
    delA = '';
    try {
      await db.doc('designs/' + y).delete();
      if (M.id === y) {
        M = { id: '', name: '', rev: '', json: '' };
        keepM();
      }
      dmsg = 'Deleted.';
    } catch {
      dmsg = 'That did not delete. Try again.';
    }
    btns();
    return sheet();
  }
  if (x === 'copyp') {
    try {
      await navigator.clipboard.writeText(
        priceRows()
          .map((r) => r.join('\t'))
          .join('\n'),
      );
      $('msg').textContent = 'Copied. You can paste it into a spreadsheet.';
    } catch {
      $('msg').textContent = 'Copy was blocked here.';
    }
    return;
  }
  if (x === 'csv') {
    $('msg').textContent = await getFile(
      'kitchen-prices.csv',
      '\ufeff' +
        priceRows()
          .map((r) =>
            r
              .map((c) => {
                c = String(c);
                if (/^[=+@]/.test(c)) c = "'" + c;
                return '"' + c.replace(/"/g, '""') + '"';
              })
              .join(','),
          )
          .join('\r\n'),
    );
    return;
  }
  if (x === 'exp') {
    const nm = str($('sb').querySelector('[data-x=dn]')?.value.trim()) || 'My kitchen';
    dmsg = await getFile(
      (nm.replace(/[^\p{L}\p{N} _-]/gu, '').trim() || 'kitchen') + '.json',
      JSON.stringify({ name: nm, design: S }),
    );
    return sheet();
  }
  if (x === 'imp') {
    const f = document.createElement('input');
    f.type = 'file';
    f.accept = '.json,application/json';
    f.id = 'impf';
    f.hidden = true;
    document.body.append(f);
    f.onchange = async () => {
      let d;
      try {
        d = JSON.parse(await f.files[0].text());
      } catch {}
      f.remove();
      const s = d && (d.design || d);
      if (!ok(s)) {
        dmsg = 'That file is not a kitchen design.';
        if (!$('setup').hidden) {
          setupMsg = dmsg;
          return setupUpdate();
        }
        return sheet();
      }
      use(s);
      commit();
      M = { id: '', name: str(d.name), rev: '', json: '' };
      keepM();
      closeSheet();
      endSetup();
      msel = 0;
      home();
      all();
      note = 'Design file opened. Undo brings back what you had.';
      hint();
    };
    f.click();
    return;
  }
  if (x === 'png' && G) {
    const c = atob(G.cv.toDataURL('image/png').split(',')[1]),
      u = new Uint8Array(c.length);
    for (let k = 0; k < c.length; k++) u[k] = c.charCodeAt(k);
    dmsg = await getFile('my-kitchen.png', new Blob([u], { type: 'image/png' }));
    return sheet();
  }
}
$('save').onclick = () => act('designs');
function sheet(top) {
  const o = !!cat || qs >= 0 || dz;
  if ($('sheet').hidden === o) {
    $('sheet').hidden = !o;
    if (o) back0 = document.activeElement;
  }
  if (!o) return;
  const y = $('sb').scrollTop;
  document.body.classList.toggle('nodl', !dl);
  if (!cat) {
    const f = $('sb').contains(document.activeElement) ? document.activeElement.dataset.x : '',
      v = $('sb').querySelector('[data-x=dn]')?.value;
    $('sback').style.display = qs > 0 ? '' : 'none';
    $('sht').textContent = dz ? 'Designs' : `Question ${qs + 1} of ${Q.length}`;
    $('sb').innerHTML = dz ? designsUI() : questUI();
    if (dz && v !== undefined && v && !top) {
      const e = $('sb').querySelector('[data-x=dn]');
      e.value = v;
      if (f === 'dn') e.focus();
    }
    $('sf').innerHTML = dz
      ? ''
      : `<button data-x="next">${qs === Q.length - 1 ? 'Finish' : draft && !draft.st ? 'Skip' : 'Next'}</button>`;
    prev();
    $('sb').scrollTop = top ? 0 : y;
    return;
  }
  const C = CATS[cat];
  $('sback').style.display = draft ? '' : 'none';
  $('sht').textContent = draft ? 'Customise' : C[0];
  if (draft) {
    $('sb').innerHTML = `<img id="prev" alt="Preview of the unit">${editor(draft, 'n')}`;
    $('sf').innerHTML = '<button data-act="addn">Add to kitchen</button>';
    prev();
  } else {
    $('sb').innerHTML = `<p>Tap a picture to customise it first, or add it as it is.</p><div class="cards big">${C[1]
      .map((v, k) => {
        const u = make(v),
          q = shot(u);
        return `<div class="card"><button data-var="${k}">${q ? `<img src="${q}" alt="">` : ''}<span>${v[0]}<small>${u.w} × ${u.d} × ${u.h} cm</small></span></button><button class="add" data-quick="${k}" aria-label="Add ${v[0]}">Add</button></div>`;
      })
      .join('')}</div>`;
    $('sf').innerHTML = '';
  }
  $('sb').scrollTop = top ? 0 : y;
}
function prev() {
  const e = $('prev');
  if (e && draft) {
    const q = shot(draft, 640, 400);
    if (q) e.src = q;
    else e.style.display = 'none';
  }
}
function closeSheet() {
  cat = '';
  draft = null;
  qs = -1;
  dz = false;
  sheet();
  if (back0 && back0.isConnected) back0.focus({ preventScroll: true });
}
function addUnit(u) {
  u = { ...u, id: n++ };
  const fit = place(u);
  S.items.push(u);
  sel = u.id;
  tab = 'units';
  closeSheet();
  commit();
  if (G) {
    const v = new T.Vector3(u.x, u.y + u.h / 2, u.z).project(G.cam);
    if (!walk && (Math.abs(v.x) > 0.7 || Math.abs(v.y) > 0.8))
      glide({ x: V.x + (u.x - V.x) * 0.6, z: V.z + (u.z - V.z) * 0.6 });
  }
  panel();
  P0.scrollTop = 0;
  note = fit
    ? `${u.name} added. Drag it where you want it.`
    : `${u.name} added, but no free space fits it. Move it or make it smaller.`;
  $('tip').textContent = note;
}
let note = '';
const TABS = ['units', 'marks', 'price', 'room', 'check'];
function panel() {
  const p = $('panel'),
    i = cur();
  let h = '';
  for (const t of TABS) $('t-' + t).classList.toggle('on', t === tab);
  document.body.classList.toggle('nodl', !dl);
  if (tab === 'marks') h = marksPanel();
  if (tab === 'price') h = pricePanel();
  if (tab === 'units') {
    h =
      (qdone() < 8
        ? `<div class="ask"><span>${qdone() ? `${qdone()} of 8 appliances answered.` : 'Tell me your real appliance sizes.'}</span><button data-x="quest">${qdone() ? 'Continue' : 'Start questions'}</button></div>`
        : '<div class="row" style="margin-top:0"><button data-x="quest">Change my appliance answers</button></div>') +
      `<div class="chips">${S.items.map((k) => `<button data-pick="${k.id}" class="${k.id === sel ? 'on' : ''}">${esc(k.name)}</button>`).join('')}</div>`;
    if (i)
      h += `<div class="row" style="margin-top:0"><button data-act="rot">Turn 90°</button><button data-act="copy">Duplicate</button><button data-act="del" class="del">Remove</button></div>${editor(i, 'i')}
  <h2>Position</h2><div class="f">${num('i-x', 'Left or right in plan', i.x)}${num('i-z', 'Up or down in plan', i.z)}</div>`;
    else
      h += S.items.length
        ? '<p>Tap a unit in the picture or above to change it, or add a new one below.</p>'
        : '<p>Your room is empty. Choose a unit below, or start with the appliance questions.</p>';
    h += `<h2 id="addh">Add a unit</h2><div class="cards">${Object.entries(CATS)
      .map(([k, c]) => {
        const q = shot(make(c[1][k === 'hood' || k === 'sink' || k === 'living' ? 0 : 1]), 160, 160);
        return `<div class="card"><button data-cat="${k}">${q ? `<img src="${q}" alt="">` : ''}<span>${c[0]}<small>${c[1].length} choices</small></span></button></div>`;
      })
      .join('')}</div>`;
  }
  if (tab === 'room') {
    const r = S.room;
    h = `<h2>Wall lengths, cm</h2><p>From the top left, going round the room. Units move with the wall they stand on.</p><div class="f">${shapeWalls()
      .map((w) => num('r-' + w[0], w[1], r[w[0]], 0.5))
      .join('')}</div>
  <h2>Other sides with a wall</h2><div class="row"><button data-x="wall" data-y="wr" class="${r.wr ? 'on' : ''}" aria-pressed="${r.wr}">Right side</button><button data-x="wall" data-y="wt" class="${r.wt ? 'on' : ''}" aria-pressed="${r.wt}">Top side</button></div>
  <button data-x="newroom">Start a new room</button>
  <h2>Ceiling and beam</h2><div class="f">${num('r-H', 'Ceiling height', r.H, 0.5)}${num('r-beamY', 'Floor to beam', r.beamY, 0.5)}${num('r-beamW', 'Beam width', r.beamW, 0.5)}${num('r-beamX', 'Left wall to beam', beamLeft(), 0.5)}</div><label class="ck"><input type="checkbox" id="r-beam" ${r.beam ? 'checked' : ''}>Show the beam and check against it</label>
  <h2>Kitchen and living room</h2>${liveUI()}<h2>Extra space by the fridge</h2>${gapUI()}<h2>Worktop: ${TOPS[S.top][0]}</h2>${sw('top', TOPS, S.top)}<h2>Floor: ${FLOORS[S.floor][0]}</h2>${sw('floor', FLOORS, S.floor)}`;
  }
  if (tab === 'check') {
    h = `<div id="iss"></div><h2>Unit list, cm</h2><table><tr><th>Unit</th><th>W × D × H</th></tr>${S.items.map((k) => `<tr><td>${esc(k.name)}</td><td>${R2(k.w)} × ${R2(k.d)} × ${R2(k.h)}</td></tr>`).join('')}</table>
  <div class="row"><button data-act="list">Copy unit list</button><button data-act="code">Copy design code</button></div><p id="msg" role="status">The design is saved in this browser. Use the code to open it on another device.</p>
  <label for="load">Paste a design code</label><textarea id="load"></textarea><div class="row"><button data-act="load">Load code</button><button data-x="newroom">Start a new room</button></div>`;
  }
  p.innerHTML = h;
  const a = p.querySelector('.chips .on');
  if (a) {
    const c = a.parentNode;
    c.scrollLeft = a.offsetLeft - c.offsetLeft - 40;
  }
  live();
}
function live() {
  const c = checks(),
    bad = new Set(c.filter((x) => x.bad).flatMap((x) => x.ids)),
    k = c.filter((x) => x.bad).length;
  $('t-check').textContent = k ? `Check (${k})` : 'Check';
  draw3(bad);
  draw2(bad);
  const i = cur();
  for (const f of ['w', 'd', 'h', 'y', 'x', 'z']) {
    const e = $('i-' + f);
    if (e && i && e !== document.activeElement) e.value = R2(i[f]);
  }
  const q = $('iss');
  if (q)
    q.innerHTML =
      `<h2>${k ? k + (k > 1 ? ' things' : ' thing') + ' to fix' : 'Everything fits'}</h2>` +
      c
        .sort((a, b) => (b.bad || 0) - (a.bad || 0))
        .map(
          (x) =>
            `<div class="issue ${x.bad ? 'bad' : ''}"><span><b>${esc(x.t)}</b> ${esc(x.m)}</span>${x.fix ? `<button data-fix="${x.ids[0]}">Fit to wall</button>` : x.mk ? `<button data-x="pickmk" data-y="${x.mk}">Show</button>` : `<button data-show="${x.ids[0]}">Show</button>`}</div>`,
        )
        .join('') +
      (qdone() < 8
        ? `<div class="issue"><span><b>Appliance sizes</b> ${8 - qdone()} of 8 are still estimates.</span><button data-x="quest">Answer</button></div>`
        : '');
  priceLive();
  const mk0 = mark();
  if (mk0 && tab === 'marks')
    document.querySelectorAll('#panel [data-num][data-x^="mk."]').forEach((e) => {
      if (e !== document.activeElement) e.value = R2(getF(e.dataset.x));
    });
  hint();
}
const pick = (id) => {
  sel = id;
  note = '';
  if (id && tab !== 'units') tab = 'units';
  panel();
};
const all = () => {
  panel();
  btns();
};
function put(id, v) {
  if (!Number.isFinite(v)) return;
  const [a, k] = id.split('-');
  if (a === 'r') {
    const lo = { H: 180, beamY: 100, beamW: 5, beamX: 0, ext: 0 }[k] ?? 1;
    setRoom(k, Math.min(1500, Math.max(lo, v)));
  } else {
    const i = a === 'n' ? draft : cur();
    if (!i) return;
    if (k in cnt) i[k] = Math.round(Math.min(k === 'sh' ? 8 : 6, Math.max(1, v)));
    else if ('wdh'.includes(k)) resize(i, k, Math.min(600, Math.max(k === 'h' ? 1 : 10, v)));
    else i[k] = Math.max(k === 'y' ? 0 : -900, Math.min(1600, v));
  }
}
const P0 = $('panel');
for (const P1 of [P0, $('sheet')]) {
  const mine = () => (P1 === P0 ? cur() : draft),
    done = () => {
      if (P1 === P0) {
        commit();
        panel();
      } else sheet();
    };
  P1.addEventListener('input', (e) => {
    if (e.target.dataset.x) return field(e.target, 'input');
    if (/-name$/.test(e.target.id)) {
      const u = mine();
      if (u) u.name = e.target.value.trim() || CAT[u.type][0];
      return;
    }
    if (e.target.type === 'number' && e.target.value !== '') {
      const v = +e.target.value,
        k = e.target.id;
      if (!(/^r-|^[in]-[wdh]$/.test(k) && v < 10)) {
        put(k, v);
        P1 === P0 ? live() : prev();
      }
    }
  });
  P1.addEventListener('change', (e) => {
    const t = e.target;
    if (t.dataset.x) return field(t, 'change');
    if (t.id === 'r-beam') S.room.beam = t.checked;
    else if (/-name$/.test(t.id)) {
      if (P1 === P0) done();
      return;
    } else if (t.type === 'number') {
      if (t.value !== '') put(t.id, +t.value);
      const [a, k] = t.id.split('-');
      t.value = R2(a === 'r' ? S.room[k] : (mine()?.[k] ?? 0));
    } else return;
    if (P1 !== P0) return prev();
    commit();
    live();
  });
  P1.addEventListener('focusin', (e) => {
    const j = DIM.findIndex((d) => 'r-' + d[0] === e.target.id);
    if (j !== hl) {
      hl = j;
      live();
    }
  });
  P1.addEventListener('focusout', () => {
    if (hl >= 0) {
      hl = -1;
      live();
    }
  });
  P1.addEventListener('click', async (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    const d = b.dataset,
      i = mine();
    if (d.x) return act(d.x, d.y, b);
    if (d.step) {
      const f = $(d.for);
      put(d.for, R2(+f.value + +d.step));
      const [a, k] = d.for.split('-');
      f.value = R2(a === 'r' ? S.room[k] : i[k]);
      if (P1 !== P0) return prev();
      commit();
      live();
      return;
    }
    if (b.id === 'sx') return closeSheet();
    if (b.id === 'sback') {
      if (qs > 0) return quest(qs - 1);
      draft = null;
      return sheet(1);
    }
    if (d.cat) {
      qs = -1;
      dz = false;
      cat = d.cat;
      draft = null;
      sheet(1);
      $('sx').focus({ preventScroll: true });
      return;
    }
    if (d.var) {
      draft = make(CATS[cat][1][+d.var]);
      return sheet(1);
    }
    if (d.quick) return addUnit(make(CATS[cat][1][+d.quick]));
    if (d.act === 'addn') return addUnit(draft);
    if (d.set) i[d.set] = d.v;
    if (d.hc) i.hc = d.hc;
    if (d.w) resize(i, 'w', +d.w);
    if (d.act === 'open') i.open = !i.open;
    if (d.pick) return pick(+d.pick === sel ? 0 : +d.pick);
    if (d.show) return pick(+d.show);
    if (d.fix) {
      const u = S.items.find((k) => k.id === +d.fix),
        w = backed(u);
      if (w) {
        u.w = R2(w.h - w.l);
        u[w.ax ? 'z' : 'x'] = R2((w.h + w.l) / 2);
      }
    }
    if (d.fin) i.fin = d.fin;
    if (d.top) {
      S.top = d.top;
      S.items.forEach((k) => delete k.top);
    }
    if (d.floor) S.floor = d.floor;
    if (d.act === 'rot') {
      i.rot = (i.rot + 90) % 360;
    }
    if (d.act === 'copy') {
      const u = { ...i, id: n++, x: i.x + 20, z: i.z - 20 };
      S.items.push(u);
      sel = u.id;
    }
    if (d.act === 'del') {
      S.items = S.items.filter((k) => k !== i);
      sel = 0;
    }
    if (d.act === 'allfin')
      S.items.forEach((k) => {
        if (CAB[k.type]) k.fin = i.fin;
      });
    if (d.act === 'load') {
      let s;
      try {
        s = JSON.parse($('load').value);
      } catch {}
      if (!ok(s)) {
        $('msg').textContent = 'That code could not be read. Copy the whole code and try again.';
        return;
      }
      use(s);
    }
    if (d.act === 'list' || d.act === 'code') {
      const t =
        d.act === 'code'
          ? JSON.stringify(S)
          : S.items
              .map(
                (k) =>
                  `${k.name}: ${R2(k.w)} x ${R2(k.d)} x ${R2(k.h)} cm,${front(k) ? ' ' + FR[front(k)].toLowerCase() + (/drawers|mix/.test(front(k)) ? ' (' + cnt.dr(k) + ' drawers)' : '') + ',' : ''} ${R2(k.y)} cm above floor, ${FIN[k.fin][0]}`,
              )
              .join('\n');
      try {
        await navigator.clipboard.writeText(t);
        $('msg').textContent = 'Copied.';
      } catch {
        $('load').value = t;
        $('load').select();
        $('msg').textContent = 'Copy was blocked. The text is in the box below, ready to copy.';
      }
      return;
    }
    done();
  });
}
addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && !$('setup').hidden) return started && endSetup();
  if (e.key === 'Escape' && !$('sheet').hidden) cat && draft ? ((draft = null), sheet(1)) : closeSheet();
});
for (const t of TABS)
  $('t-' + t).onclick = () => {
    tab = t;
    note = '';
    panel();
    P0.scrollTop = 0;
  };
const setV = (v) => {
  view = v;
  $('stage').classList.toggle('plan', v === 2);
  $('vmenu').hidden = true;
  $('pad').hidden = v !== 3 || !walk;
  $('v3').classList.toggle('on', v === 3);
  $('v2').classList.toggle('on', v === 2);
  $('plan').toggleAttribute('hidden', v === 3);
  $('plan').style.display = v === 3 ? 'none' : '';
  if (G) G.cv.style.display = v === 3 ? '' : 'none';
  live();
};
$('v3').onclick = () => setV(3);
$('v2').onclick = () => setV(2);
function start(d) {
  let s = d && d.S;
  if (!ok(s))
    try {
      s = JSON.parse(localStorage.getItem(KEY));
    } catch {}
  // no design yet: hold the planner behind the room setup
  started = ok(s);
  if (!started)
    s = emptyDesign({
      ...room0(),
      a: 300,
      b: 0,
      c: 0,
      d: 0,
      e: 0,
      f: 0,
      g: 0,
      h: 400,
      ext: 0,
      shape: 'rect',
      beam: false,
      liveSide: 'none',
    });
  use(s);
  last = JSON.stringify(S);
  if (d && d.S) {
    sel = d.sel || 0;
    tab = d.tab || 'units';
    if (CATS[d.cat]) {
      cat = d.cat;
      draft = d.draft && CAT[d.draft.type] && FIN[d.draft.fin] ? d.draft : null;
    }
  }
  size();
  new ResizeObserver(() => {
    size();
    draw2();
  }).observe($('stage'));
  if (!G) $('v3').disabled = true;
  setV(G ? 3 : 2);
  all();
  if (cat) sheet(1);
  if (!started || (d && d.setup)) {
    try {
      const saved = (d && d.setup) || JSON.parse(localStorage.getItem(SETUP_KEY));
      if (saved && SHAPES[saved.shape]) SU = { ...newSetup(), ...saved, v: { ...saved.v } };
      if (!LIV[SU.liveSide]) SU.liveSide = 'none';
    } catch {}
    openSetup(true);
  }
}
const useC = (k) =>
  Promise.race([
    Promise.resolve().then(() => (window.claude?.use ? window.claude : localPlatform).use(k)),
    new Promise((r) => setTimeout(() => r(null), 70000)),
  ]).catch(() => null);
useC('downloads').then((v) => {
  dl = v;
  document.body.classList.toggle('nodl', !v);
});
useC('db').then((v) => {
  db = v;
  dbs = v ? 'on' : 'off';
  if (v)
    try {
      v.collection('designs').onSnapshot(
        (q) => {
          list = q.docs
            .map((x) => {
              const d = x.data(),
                t = new Date(d.updated);
              return {
                id: x.id,
                name: str(d.name),
                json: String(d.json || ''),
                updated: String(d.updated || ''),
                when: isNaN(t) ? '' : t.toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' }),
              };
            })
            .sort((a, b) => (a.updated < b.updated ? 1 : -1));
          if (!$('setup').hidden) setupSaved();
          if (dz) sheet();
        },
        () => {
          dbs = 'off';
          if (dz) sheet();
        },
      );
    } catch {
      dbs = 'off';
    }
  if (dz) sheet();
});
const hot = window.claude?.hot;
hot?.snapshot?.(() => ({
  S: started ? S : null,
  sel,
  tab,
  cat,
  draft: cat ? draft : null,
  setup: $('setup').hidden ? null : SU,
}));
if (hot?.ready) hot.ready(start);
else start(hot?.data);
