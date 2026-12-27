/* ---------- plan ---------- */
let pz = 1,
  vb,
  pp = [0, 0];
const r2b = (a) => Math.min(70, a * 0.4);
function draw2(
  bad = new Set(
    checks()
      .filter((c) => c.bad)
      .flatMap((c) => c.ids),
  ),
) {
  if (view !== 2) return;
  const s = $('plan'),
    P = poly(),
    W = s.clientWidth || 400,
    H = s.clientHeight || 300,
    E = bounds(),
    X = E.x1 - E.x0,
    Z = E.z1 - E.z0,
    m = 46,
    k = Math.max((X + 2 * m) / W, (Z + 2 * m) / (H - 24)) / pz,
    fs = 11 * k,
    Lv = liveBox();
  vb = [(E.x0 + E.x1) / 2 - (W * k) / 2 + pp[0], (E.z0 + E.z1) / 2 - (H * k) / 2 + 12 * k + pp[1], W * k, H * k];
  s.setAttribute('viewBox', vb.join(' '));
  const tx = (x, z, t, r = 0, c = '', f = fs) =>
    `<text x="${x}" y="${z}" style="font-size:${f}px;${c}" ${r ? `transform="rotate(${r} ${x} ${z})"` : ''}>${esc(t)}</text>`;
  let o = `<polygon points="${P.join(' ')}" fill="var(--soft)"/>`;
  if (Lv) {
    o +=
      `<rect x="${Lv.x0}" y="${Lv.z0}" width="${Lv.x1 - Lv.x0}" height="${Lv.z1 - Lv.z0}" fill="var(--blue)" fill-opacity=".12"/>` +
      (S.room.liveSide === 'right'
        ? `<line x1="${Lv.x0}" y1="0" x2="${Lv.x0}" y2="${Lv.z1}"`
        : `<line x1="0" y1="0" x2="${Lv.x1}" y2="0"`) +
      ` stroke="var(--blue)" stroke-width="${2 * k}" stroke-dasharray="${7 * k} ${5 * k}"/>` +
      tx((Lv.x0 + Lv.x1) / 2, (Lv.z0 + Lv.z1) / 2, 'Living room', 0, 'fill:var(--blue);font-weight:700', fs * 1.25) +
      tx(
        S.room.shape === 'steps' ? P[6][0] + 70 : (P[6][0] + P[9][0]) / 2,
        Math.max(26 * k, P[1][1] * 0.45),
        'Kitchen',
        0,
        'fill:var(--blue);font-weight:700',
        fs * 1.25,
      );
  }
  const order = [...S.items].sort((a, b) => a.y - b.y);
  for (const i of order) {
    const b = box(i),
      F = i.fin,
      a = (i.rot * Math.PI) / 180,
      w = b.x1 - b.x0,
      d = b.z1 - b.z0,
      up = i.y >= 100,
      on = i.id === sel,
      B = bad.has(i.id);
    o += `<g data-i="${i.id}" style="cursor:grab"><rect x="${b.x0}" y="${b.z0}" width="${w}" height="${d}" fill="${FIN[F][1]}" fill-opacity="${up ? 0.18 : 0.42}" stroke="${on ? 'var(--blue)' : B ? 'var(--bad)' : 'var(--ink)'}" stroke-width="${(on || B ? 2.6 : 1) * k}" ${up ? `stroke-dasharray="${5 * k} ${3 * k}"` : ''}/>`;
    const fx = Math.sin(a),
      fz = Math.cos(a),
      cx = i.x + fx * (i.d / 2 - 2),
      cz = i.z + fz * (i.d / 2 - 2);
    o += `<line x1="${cx - fz * i.w * 0.35}" y1="${cz + fx * i.w * 0.35}" x2="${cx + fz * i.w * 0.35}" y2="${cz - fx * i.w * 0.35}" stroke="var(--ink)" stroke-width="${2 * k}"/></g>`;
  }
  for (const z of gaps()) {
    const b = z.b;
    o +=
      `<rect x="${b.x0}" y="${b.z0}" width="${b.x1 - b.x0}" height="${b.z1 - b.z0}" fill="var(--blue)" fill-opacity=".25" stroke="var(--blue)" stroke-width="${k}" stroke-dasharray="${3 * k}" pointer-events="none"/>` +
      tx((b.x0 + b.x1) / 2, (b.z0 + b.z1) / 2, S.room.gap, 0, 'fill:var(--blue);font-weight:700');
  }
  if (S.room.beam) {
    const b = beamBox();
    o +=
      `<rect x="${b.x0}" y="${b.z0}" width="${b.x1 - b.x0}" height="${b.z1 - b.z0}" fill="none" stroke="var(--mute)" stroke-width="${k}" stroke-dasharray="${8 * k} ${5 * k}" pointer-events="none"/>` +
      tx((b.x0 + b.x1) / 2, r2b(S.room.a), `Beam, ${S.room.beamY} from floor`, 90, 'fill:var(--mute)');
  }
  for (const i of order)
    if (i.y < 80 || i.id === sel) {
      const b = box(i),
        v = b.z1 - b.z0 > b.x1 - b.x0;
      o += tx(
        i.x,
        i.z,
        `${CAT[i.type][0].split(' ')[0]} ${i.w}`,
        v ? -90 : 0,
        '',
        Math.min(fs, (v ? b.z1 - b.z0 : b.x1 - b.x0) / 5.5),
      );
    }
  segs().forEach((q, j) => {
    if (q.off) return;
    o += `<line x1="${q.a[0]}" y1="${q.a[1]}" x2="${q.b[0]}" y2="${q.b[1]}" stroke="${j === hl ? 'var(--blue)' : 'var(--ink)'}" stroke-width="${(j === hl ? 6 : 3.5) * k}" stroke-linecap="square" ${j === 8 ? `stroke-dasharray="${8 * k}"` : ''}/>`;
    const v = q.n[0] !== 0;
    o += tx(
      (q.a[0] + q.b[0]) / 2 - q.n[0] * 13 * k - (j === 3 || j === 5 ? 17 : 0),
      (q.a[1] + q.b[1]) / 2 - q.n[1] * 13 * k,
      R2(q.L),
      v ? -90 : 0,
      'font-weight:700' + (j === hl ? ';fill:var(--blue)' : ''),
      fs * 1.1,
    );
  });
  for (const m of S.marks) {
    const p = mpos(m),
      M = MARK[m.k],
      on = m.id === msel && tab === 'marks',
      n = p.g.n,
      v = n[0] !== 0;
    o +=
      `<g data-mk="${m.id}" style="cursor:grab">` +
      (m.h
        ? `<rect x="${v ? p.x - 3 * k : p.x - m.w / 2}" y="${v ? p.z - m.w / 2 : p.z - 3 * k}" width="${v ? 6 * k : m.w}" height="${v ? m.w : 6 * k}" fill="${M[1]}" stroke="${on ? 'var(--blue)' : 'var(--ink)'}" stroke-width="${(on ? 2.5 : 1) * k}"/>`
        : '') +
      `<circle cx="${p.x}" cy="${p.z}" r="${(on ? 9 : 7) * k}" fill="${M[1]}" stroke="${on ? 'var(--blue)' : '#fff'}" stroke-width="${2 * k}"/></g>` +
      tx(
        p.x + n[0] * 22 * k,
        p.z + n[1] * 18 * k,
        m.name || M[0],
        0,
        'paint-order:stroke;stroke:var(--bg);stroke-width:' + 3 * k + 'px;font-weight:700',
      );
  }
  if (S.room.shape === 'steps') o += tx(P[4][0] - 34 * k, P[5][1] + 26 * k, 'Vent + box', 0, 'fill:var(--mute)');
  s.innerHTML = o;
}
{
  const s = $('plan');
  let g = null,
    mv = null;
  const at = (e) => {
    const r = s.getBoundingClientRect();
    return [vb[0] + ((e.clientX - r.left) / r.width) * vb[2], vb[1] + ((e.clientY - r.top) / r.height) * vb[3]];
  };
  s.onpointerdown = (e) => {
    try {
      s.setPointerCapture(e.pointerId);
    } catch {}
    const q = e.target.closest('[data-mk]');
    if (q) {
      if (+q.dataset.mk !== msel || tab !== 'marks') pickM(+q.dataset.mk);
      mv = { m: 1 };
      return;
    }
    const t = e.target.closest('[data-i]');
    if (!t) {
      mv = { x: e.clientX, y: e.clientY, p: pp };
      return;
    }
    const id = +t.dataset.i;
    if (id !== sel) pick(id);
    const p = at(e),
      i = cur();
    g = [p[0] - i.x, p[1] - i.z, e.clientX, e.clientY, 0];
  };
  s.onpointermove = (e) => {
    if (mv) {
      if (mv.m) {
        const p = at(e),
          m = mark();
        if (m) {
          mv.d = 1;
          stick(m, ...p);
          live();
        }
      } else if (mv.d || Math.hypot(e.clientX - mv.x, e.clientY - mv.y) > 5) {
        mv.d = 1;
        const q = vb[2] / s.clientWidth;
        pp = [mv.p[0] - (e.clientX - mv.x) * q, mv.p[1] - (e.clientY - mv.y) * q];
        draw2();
      }
      return;
    }
    if (!g || (!g[4] && Math.hypot(e.clientX - g[2], e.clientY - g[3]) < 5)) return;
    g[4] = 1;
    const p = at(e),
      i = cur();
    if (!i) return;
    i.x = p[0] - g[0];
    i.z = p[1] - g[1];
    snap(i);
    live();
  };
  s.onpointerup = s.onpointercancel = () => {
    if (mv) {
      if (mv.m && mv.d) {
        commit();
        panel();
      } else if (!mv.d && !mv.m) pick(0);
      mv = null;
      return;
    }
    if (g && g[4]) {
      commit();
      panel();
    }
    g = null;
  };
}
