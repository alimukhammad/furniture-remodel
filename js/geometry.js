/* ---------- geometry ---------- */
const box = (i) => {
  const q = i.rot % 180 !== 0,
    w = q ? i.d : i.w,
    d = q ? i.w : i.d;
  return { x0: i.x - w / 2, x1: i.x + w / 2, z0: i.z - d / 2, z1: i.z + d / 2, y0: i.y, y1: i.y + i.h };
};
const segs = () => {
  const r = S.room,
    P = pts(r),
    Q = [...P, [P[9][0], 0], [0, 0]];
  return Q.slice(1).map((b, i) => ({
    a: Q[i],
    b,
    n: [Math.sign(b[1] - Q[i][1]), -Math.sign(b[0] - Q[i][0])],
    L: Math.hypot(b[0] - Q[i][0], b[1] - Q[i][1]),
    off: (i === 9 && !r.wr) || (i === 10 && !r.wt) || Math.hypot(b[0] - Q[i][0], b[1] - Q[i][1]) < 0.1,
  }));
};
// the wall a new mark starts on: its usual one, or the longest
const markWall = (j) => {
  const g = segs();
  if (S.room.shape === 'steps' && !g[j].off) return j;
  return g.reduce((best, s, i) => (!s.off && (best < 0 || s.L > g[best].L) ? i : best), -1);
};
const kpoly = () => {
  const P = pts(S.room);
  return [...P, [P[9][0], 0]];
};
const liveBox = () => {
  const r = S.room,
    P = pts(r),
    X = P[9][0],
    Z = P[9][1];
  return r.liveSide === 'right'
    ? { x0: X, x1: X + r.live, z0: 0, z1: Z }
    : r.liveSide === 'top'
      ? { x0: 0, x1: X, z0: -r.live, z1: 0 }
      : null;
};
const poly = () => {
  const P = pts(S.room),
    l = liveBox();
  return !l
    ? [...P, [P[9][0], 0]]
    : S.room.liveSide === 'right'
      ? [...P, [l.x1, l.z1], [l.x1, 0]]
      : [...P, [l.x1, l.z0], [0, l.z0]];
};
const bounds = () => {
  const P = poly();
  return {
    x0: Math.min(...P.map((p) => p[0])),
    x1: Math.max(...P.map((p) => p[0])),
    z0: Math.min(...P.map((p) => p[1])),
    z1: Math.max(...P.map((p) => p[1])),
  };
};
// extra space kept free beside each fridge
const gapBox = (i) => {
  const g = S.room.gap,
    a = (i.rot * Math.PI) / 180,
    k = {
      right: [Math.cos(a), -Math.sin(a)],
      left: [-Math.cos(a), Math.sin(a)],
      front: [Math.sin(a), Math.cos(a)],
      back: [-Math.sin(a), -Math.cos(a)],
    }[S.room.gapSide].map(Math.round),
    b = box(i);
  return {
    x0: k[0] < 0 ? b.x0 - g : k[0] > 0 ? b.x1 : b.x0,
    x1: k[0] > 0 ? b.x1 + g : k[0] < 0 ? b.x0 : b.x1,
    z0: k[1] < 0 ? b.z0 - g : k[1] > 0 ? b.z1 : b.z0,
    z1: k[1] > 0 ? b.z1 + g : k[1] < 0 ? b.z0 : b.z1,
    y0: 0,
    y1: i.h,
  };
};
const gaps = () => (S.room.gap ? S.items.filter((i) => i.type === 'fridge').map((i) => ({ i, b: gapBox(i) })) : []);
let msel = 0;
const mark = () => S.marks.find((m) => m.id === msel);
function mpos(m) {
  const g = segs()[m.s],
    dx = Math.sign(g.b[0] - g.a[0]),
    dz = Math.sign(g.b[1] - g.a[1]),
    L = Math.hypot(g.b[0] - g.a[0], g.b[1] - g.a[1]),
    h = Math.min(L / 2, (m.w || 8) / 2),
    t = Math.min(L - h, Math.max(h, m.t)),
    x = g.a[0] + dx * t,
    z = g.a[1] + dz * t;
  return {
    g,
    L,
    t,
    x,
    z,
    h,
    b: {
      x0: Math.min(x - dx * h, x + dx * h, x + g.n[0] * 8),
      x1: Math.max(x - dx * h, x + dx * h, x + g.n[0] * 8),
      z0: Math.min(z - dz * h, z + dz * h, z + g.n[1] * 8),
      z1: Math.max(z - dz * h, z + dz * h, z + g.n[1] * 8),
      y0: m.h ? m.y : m.y - 4,
      y1: m.h ? m.y + m.h : m.y + 4,
    },
  };
}
function stick(m, x, z) {
  let d = 1e9;
  segs().forEach((g, k) => {
    if (g.off) return;
    const dx = Math.sign(g.b[0] - g.a[0]),
      dz = Math.sign(g.b[1] - g.a[1]),
      L = Math.hypot(g.b[0] - g.a[0], g.b[1] - g.a[1]),
      t = Math.min(L, Math.max(0, (x - g.a[0]) * dx + (z - g.a[1]) * dz)),
      e = Math.hypot(x - g.a[0] - dx * t, z - g.a[1] - dz * t);
    if (L > 1 && e < d - 0.01) {
      d = e;
      m.s = k;
      m.t = Math.round(t);
    }
  });
  m.t = R2(mpos(m).t);
}
const inside = (x, z, P) => {
  let c = false;
  for (let i = 0, j = P.length - 1; i < P.length; j = i++) {
    const [a, b] = P[i],
      [e, f] = P[j];
    if (b > z !== f > z && x < ((e - a) * (z - b)) / (f - b) + a) c = !c;
  }
  return c;
};
function backed(i) {
  // part of the back edge that has a wall behind it, along the wall
  const b = box(i),
    f = [Math.round(Math.sin((i.rot * Math.PI) / 180)), Math.round(Math.cos((i.rot * Math.PI) / 180))],
    ax = f[0] ? 1 : 0;
  const back = f[0] ? (f[0] > 0 ? b.x0 : b.x1) : f[1] > 0 ? b.z0 : b.z1,
    lo = ax ? b.z0 : b.x0,
    hi = ax ? b.z1 : b.x1;
  let best = null;
  for (const s of segs()) {
    if (s.off) continue;
    if (s.n[0] !== f[0] || s.n[1] !== f[1]) continue;
    const at = ax ? s.a[0] : s.a[1];
    if (Math.abs(at - back) > 3) continue;
    const l = Math.max(lo, Math.min(s.a[ax], s.b[ax])),
      h = Math.min(hi, Math.max(s.a[ax], s.b[ax]));
    if (h - l > 1 && (!best || h - l > best.h - best.l)) best = { l, h, ax };
  }
  return best;
}
const wallBad = (b, P) => {
  const e = 0.6;
  return (
    [
      [b.x0 + e, b.z0 + e],
      [b.x1 - e, b.z0 + e],
      [b.x0 + e, b.z1 - e],
      [b.x1 - e, b.z1 - e],
    ].some((p) => !inside(...p, P)) ||
    P.some((p) => p[0] > b.x0 + e && p[0] < b.x1 - e && p[1] > b.z0 + e && p[1] < b.z1 - e)
  );
};
const beamLeft = () => S.room.beamX ?? pts(S.room)[4][0];
const beamBox = () => {
  const P = pts(S.room);
  return {
    x0: beamLeft(),
    x1: beamLeft() + S.room.beamW,
    z0: 0,
    z1: S.room.shape === 'steps' ? P[5][1] : P[9][1],
    y0: S.room.beamY,
    y1: S.room.H,
  };
};
const hit = (a, b, t = 0.6) =>
  Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0) > t &&
  Math.min(a.z1, b.z1) - Math.max(a.z0, b.z0) > t &&
  Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0) > t;
function checks() {
  const out = [],
    P = poly(),
    B = S.items.map(box),
    r = S.room;
  S.items.forEach((i, k) => {
    const b = B[k],
      bad = wallBad(b, P);
    if (bad) out.push({ bad: 1, ids: [i.id], t: i.name, m: 'goes through a wall or outside the room.' });
    if (b.y1 > r.H + 0.1)
      out.push({ bad: 1, ids: [i.id], t: i.name, m: `is ${R2(b.y1 - r.H)} cm taller than the ceiling.` });
    if (r.beam && hit(b, beamBox()))
      out.push({ bad: 1, ids: [i.id], t: i.name, m: `hits the ceiling beam. Keep its top at ${r.beamY} cm or lower.` });
    for (let j = k + 1; j < B.length; j++)
      if (hit(b, B[j]) && !(FREE[i.type] && FREE[S.items[j].type] && i.type !== S.items[j].type))
        out.push({ bad: 1, ids: [i.id, S.items[j].id], t: i.name, m: `overlaps ${S.items[j].name}.` });
    if (CAT[i.type][6] && !bad) {
      const w = backed(i),
        miss = R2(i.w - (w ? w.h - w.l : 0));
      if (miss > 0.6)
        out.push({
          bad: 1,
          ids: [i.id],
          t: i.name,
          m: w ? `has no wall behind ${miss} cm of its width.` : 'is not against a wall.',
          fix: w,
        });
    }
    if (r.shape === 'steps' && i.type === 'fridge' && b.z1 <= r.a + 1) {
      const g = R2(r.b - b.x1);
      out.push(
        g >= 0
          ? { ids: [i.id], t: i.name, m: `sits in the side recess, ${g} cm behind the edge.` }
          : { bad: 1, ids: [i.id], t: i.name, m: `sticks out ${-g} cm past the recess edge.` },
      );
    }
    if (i.type === 'fridge' && r.gap) {
      const z = gapBox(i);
      if (wallBad(z, P))
        out.push({
          bad: 1,
          ids: [i.id],
          t: i.name,
          m: `does not have its ${r.gap} cm extra space: a wall is in the way.`,
        });
      S.items.forEach((o, q) => {
        if (o !== i && hit(z, B[q]))
          out.push({ bad: 1, ids: [o.id, i.id], t: o.name, m: `stands in the ${r.gap} cm extra space of ${i.name}.` });
      });
    }
    const x8 = pts(r)[8][0];
    if (r.shape === 'steps' && r.ext && b.x1 > x8 + 0.6 && b.z1 > P[7][1] - 5)
      out.push({ ids: [i.id], t: i.name, m: `runs ${R2(b.x1 - x8)} cm past your ${r.h} cm mark.` });
  });
  for (const m of S.marks) {
    const p = mpos(m),
      nm = m.name || MARK[m.k][0];
    S.items.forEach((o, q) => {
      if (!hit(p.b, B[q])) return;
      if (/window|door|switch|vent/.test(m.k)) out.push({ bad: 1, ids: [o.id], t: o.name, m: `covers ${nm}.` });
      else if (m.k === 'socket') out.push({ ids: [o.id], t: nm, m: `is behind ${o.name}.` });
    });
    if (p.g.off)
      out.push({ bad: 1, ids: [], mk: m.id, t: nm, m: 'is on a side that has no wall. Choose another wall.' });
    if (p.b.y1 > r.H + 0.1) out.push({ bad: 1, ids: [], mk: m.id, t: nm, m: 'is higher than the ceiling.' });
  }
  const near = (i, k) => {
    const d = S.marks
      .filter((m) => m.k === k)
      .map((m) => {
        const p = mpos(m);
        return Math.hypot(p.x - i.x, p.z - i.z);
      });
    return d.length ? Math.round(Math.min(...d)) : null;
  };
  for (const i of S.items)
    for (const [k, w] of i.type === 'sink'
      ? [
          ['water', 'water pipe'],
          ['drain', 'drain'],
        ]
      : /washer|dw/.test(i.type)
        ? [['water', 'water pipe']]
        : /cooker|hob/.test(i.type) && style(i) === 'gas'
          ? [['gas', 'gas pipe']]
          : []) {
      const d = near(i, k);
      if (d !== null) out.push({ ids: [i.id], t: i.name, m: `is about ${d} cm from the ${w}, in a straight line.` });
    }
  return out;
}
// find a sensible empty place for a new unit; true if it fits
function place(u) {
  const P = poly(),
    r = S.room,
    Z = gaps().filter((g) => g.i !== u),
    flat = (a, b) => hit({ ...a, y0: 0, y1: 9 }, { ...b, y0: 0, y1: 9 }),
    others = S.items.filter((o) => o !== u);
  const clear = (m) => {
    const b = box(u);
    if (
      wallBad(b, P) ||
      b.y1 > r.H ||
      (r.beam && hit(b, beamBox())) ||
      others.some((o) => hit(b, box(o))) ||
      Z.some((g) => hit(b, g.b)) ||
      S.marks.some((q) => /window|door|switch|vent/.test(q.k) && hit(b, mpos(q).b)) ||
      (u.type === 'fridge' && r.gap && (wallBad(gapBox(u), P) || others.some((o) => hit(gapBox(u), box(o)))))
    )
      return false;
    if (m && u.y < 100) {
      const f = (u.rot * Math.PI) / 180,
        x = Math.round(Math.sin(f)) * m,
        z = Math.round(Math.cos(f)) * m,
        c = {
          x0: b.x0 + Math.min(x, 0),
          x1: b.x1 + Math.max(x, 0),
          z0: b.z0 + Math.min(z, 0),
          z1: b.z1 + Math.max(z, 0),
          y0: b.y0,
          y1: b.y1,
        };
      if (others.some((o) => hit(c, box(o)))) return false;
    }
    return true;
  };
  if (ONTOP[u.type]) {
    const c = others
      .filter((o) => /^(base|drawers|dw)$/.test(o.type) && !others.some((k) => ONTOP[k.type] && flat(box(k), box(o))))
      .sort(
        (a, b) => Math.abs(a.w - u.w - 8) + (a.w < u.w ? 200 : 0) - Math.abs(b.w - u.w - 8) - (b.w < u.w ? 200 : 0),
      )[0];
    if (c) {
      u.x = c.x;
      u.z = c.z;
      u.rot = c.rot;
      u.y = c.y + c.h;
      return c.w >= u.w;
    }
  }
  if (u.type === 'hood') {
    const c = others.find(
      (o) =>
        (o.type === 'cooker' || o.type === 'hob') && !others.some((k) => k.type === 'hood' && flat(box(k), box(o))),
    );
    if (c) {
      const a = (c.rot * Math.PI) / 180,
        b = c.type === 'hob' ? 31 : c.d / 2;
      u.rot = c.rot;
      u.x = c.x - Math.sin(a) * (b - u.d / 2);
      u.z = c.z - Math.cos(a) * (b - u.d / 2);
      return clear(0);
    }
  }
  if (FREE[u.type] || u.free) {
    u.rot = u.free ? 90 : 180;
    const l = liveBox(),
      inL = l && (/sofa|tv/.test(u.type) || (u.type === 'table' && u.h < 60)),
      cx = inL ? (l.x0 + l.x1) / 2 : r.shape === 'steps' ? pts(r)[7][0] + 20 : pts(r)[9][0] / 2,
      cz = inL ? (l.z0 + l.z1) / 2 : r.a * (r.shape === 'steps' ? 0.75 : 0.45),
      q = [],
      W = bounds();
    for (let x = W.x0 + 20; x < W.x1 - 10; x += 10) for (let z = W.z0 + 20; z < W.z1 - 10; z += 10) q.push([x, z]);
    q.sort((a, b) => Math.hypot(a[0] - cx, a[1] - cz) - Math.hypot(b[0] - cx, b[1] - cz));
    for (const [x, z] of q) {
      u.x = x;
      u.z = z;
      if (clear(20)) return true;
    }
  } else {
    const g = segs();
    for (const m of [45, 0])
      for (const k of [2, 7, 8, 3, 0, 5, 1, 4, 6, 9, 10]) {
        if (g[k].off) continue;
        const s = g[k],
          ax = s.n[0] ? 1 : 0,
          lo = Math.min(s.a[ax], s.b[ax]),
          hi = Math.max(s.a[ax], s.b[ax]);
        u.rot = s.n[0] > 0 ? 90 : s.n[0] < 0 ? 270 : s.n[1] > 0 ? 0 : 180;
        for (let t = lo + u.w / 2; t <= hi - u.w / 2 + 0.01; t += 0.5) {
          if (ax) {
            u.x = s.a[0] + (s.n[0] * u.d) / 2;
            u.z = t;
          } else {
            u.x = t;
            u.z = s.a[1] + (s.n[1] * u.d) / 2;
          }
          if (clear(m)) return true;
        }
      }
  }
  u.x = pts(r)[6][0] + 60;
  u.z = r.a * 0.7;
  u.rot = 180;
  return false;
}
function snap(i, free) {
  const b = box(i),
    t = 4,
    P = pts(S.room);
  let xs = P.map((p) => p[0]),
    zs = P.map((p) => p[1]);
  for (const o of S.items)
    if (o !== i && o.type !== 'sink') {
      const c = box(o);
      xs.push(c.x0, c.x1);
      zs.push(c.z0, c.z1);
    }
  const best = (e, c) => {
    let m = t,
      r = null;
    for (const a of e)
      for (const v of c)
        if (Math.abs(v - a) < m) {
          m = Math.abs(v - a);
          r = v - a;
        }
    return r;
  };
  const dx = best([b.x0, b.x1], xs),
    dz = best([b.z0, b.z1], zs);
  i.x = dx === null ? Math.round(i.x) : R2(i.x + dx);
  i.z = dz === null ? Math.round(i.z) : R2(i.z + dz);
}
function resize(i, k, v) {
  if (k === 'h' && !ONTOP[i.type]) {
    const b = box(i);
    for (const o of S.items)
      if (ONTOP[o.type] && Math.abs(o.y - b.y1) < 0.6 && o.x > b.x0 && o.x < b.x1 && o.z > b.z0 && o.z < b.z1)
        o.y = i.y + v;
  }
  const o = i[k],
    a = (i.rot * Math.PI) / 180;
  i[k] = v;
  const d = (v - o) / 2; // depth grows from the back, width from its left end
  if (k === 'd') {
    i.x += Math.sin(a) * d;
    i.z += Math.cos(a) * d;
  }
  if (k === 'w') {
    i.x += Math.cos(a) * d;
    i.z -= Math.sin(a) * d;
  }
  i.x = Math.round(i.x * 100) / 100;
  i.z = Math.round(i.z * 100) / 100;
}
function setRoom(k, v) {
  const A = pts(S.room);
  S.room[k] = v;
  const B = pts(S.room);
  for (const i of S.items) {
    const b = box(i);
    let m = 1e9,
      q = 0;
    for (let p = 1; p < (S.room.wr ? 10 : 8); p++) {
      const d = Math.hypot(Math.max(b.x0 - A[p][0], 0, A[p][0] - b.x1), Math.max(b.z0 - A[p][1], 0, A[p][1] - b.z1));
      if (d < m - 0.01) {
        m = d;
        q = p;
      }
    }
    i.x += B[q][0] - A[q][0];
    i.z += B[q][1] - A[q][1];
  }
}
