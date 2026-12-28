/* ---------- camera: the view glides from where it is (G.t, th, ph, r) to its goal (V) ---------- */
const V = { x: 0, y: 0, z: 0, th: 2.28, ph: 0.86, r: 0 },
  calm = matchMedia('(prefers-reduced-motion:reduce)'),
  go = { f: 0, b: 0, l: 0, r: 0, tl: 0, tr: 0 };
let walk = false,
  ease = 9,
  tPrev = 0,
  raf = 0,
  panMode = false;
const LOW = 1.5; // past this angle the camera stays put and tilts up
const clampV = () => {
  const b = bounds();
  if (walk) {
    V.r = 1;
    V.ph = Math.min(2.9, Math.max(0.4, V.ph));
  } else {
    V.x = Math.min(b.x1 + 40, Math.max(b.x0 - 40, V.x));
    V.z = Math.min(b.z1 + 40, Math.max(b.z0 - 40, V.z));
    V.y = Math.min(270, Math.max(0, V.y));
    V.r = Math.min(5000, Math.max(130, V.r));
    V.ph = Math.min(LOW + Math.max(0.08, 0.1 + Math.atan((S.room.H - V.y - V.r * 0.07) / V.r)), Math.max(0.03, V.ph));
  }
};
function glide(o, e = 5) {
  if (!G) return;
  Object.assign(V, o);
  if (o.th !== undefined) V.th = G.th + Math.atan2(Math.sin(o.th - G.th), Math.cos(o.th - G.th));
  clampV();
  ease = calm.matches ? 1e3 : e;
  paint();
}
const fitR = (w, h) => {
  const t = Math.tan((G.cam.fov * Math.PI) / 360);
  return Math.max(h / 2 / t, w / 2 / t / (G.cam.aspect || 1));
};
function lens() {
  if (!G) return;
  G.cam.fov = walk ? (G.cam.aspect < 1 ? 72 : 60) : 38;
  G.cam.updateProjectionMatrix();
}
function setWalk(on) {
  walk = on;
  lens();
  if (G.ceil) G.ceil.visible = on;
  $('pad').hidden = !on || view !== 3;
  for (const k in go) go[k] = 0;
  hint();
}
function home(now) {
  if (!G) return;
  if (walk) setWalk(false);
  const P = pts(S.room),
    lv = liveBox(),
    a = G.cam.aspect || 1;
  if (S.room.shape !== 'steps') {
    const b = bounds(),
      size = Math.hypot(b.x1 - b.x0, b.z1 - b.z0);
    glide({
      x: (b.x0 + b.x1) / 2,
      y: S.room.H * 0.4,
      z: (b.z0 + b.z1) / 2,
      th: 2.28,
      ph: 0.86,
      r: fitR(size * 1.05, size * 0.62 + S.room.H * 0.85) * 1.2,
    });
  } else
    glide({
      x: P[7][0] * (lv ? 0.95 : 0.72),
      y: lv ? 70 : 95,
      z: P[7][1] * (lv ? 0.55 : 0.62),
      th: 2.28,
      ph: 0.86,
      r: (a < 1 ? 860 / Math.sqrt(a) : a < 1.6 ? 890 : 800) * (lv ? 1.22 : 1),
    });
  if (now === 1) {
    G.t.set(V.x, V.y, V.z);
    G.th = V.th;
    G.ph = V.ph;
    G.r = V.r;
  }
}
const free = (x, z) => {
  const P = poly(),
    e = 26;
  return (
    [
      [x - e, z - e],
      [x + e, z - e],
      [x - e, z + e],
      [x + e, z + e],
    ].every((p) => inside(...p, P)) &&
    !S.items.some((i) => {
      const b = box(i);
      return b.y0 < 150 && x > b.x0 - 16 && x < b.x1 + 16 && z > b.z0 - 16 && z < b.z1 + 16;
    })
  );
};
function stepTo(dx, dz) {
  const x = G.t.x,
    z = G.t.z;
  let nx = V.x,
    nz = V.z;
  if (free(nx + dx, nz)) nx += dx;
  if (free(nx, nz + dz)) nz += dz;
  V.x = nx;
  V.z = nz;
}
const fwd = () => [-Math.sin(V.th), -Math.cos(V.th)];
function pan(dx, dy) {
  const h = $('stage').clientHeight || 1,
    k = (2 * V.r * Math.tan((G.cam.fov * Math.PI) / 360)) / h,
    f = fwd(),
    up = Math.min(1, Math.max(0, (V.ph - 0.85) / 0.35)),
    q = ((1 - up) * dy * k) / Math.max(0.4, Math.cos(V.ph));
  V.x += f[1] * dx * k + f[0] * q;
  V.z += -f[0] * dx * k + f[1] * q;
  V.y += dy * k * up;
  clampV();
}
function turn(dx, dy) {
  const k = walk ? 0.0045 : 0.0075,
    s = walk ? 1 : -1;
  V.th += s * dx * k;
  V.ph += s * dy * k;
  clampV();
}
// floor point under a screen position, so zooming goes where the finger or pointer is
const zr = G && new T.Raycaster(),
  zp = G && new T.Plane(new T.Vector3(0, 1, 0), 0);
function spot(cx, cy) {
  const b = G.cv.getBoundingClientRect(),
    v = new T.Vector3();
  zp.constant = -V.y;
  zr.setFromCamera(new T.Vector2(((cx - b.left) / b.width) * 2 - 1, 1 - ((cy - b.top) / b.height) * 2), G.cam);
  const p = zr.ray.intersectPlane(zp, v);
  return p && p.distanceTo(G.t) < V.r * 1.2 ? p : null;
}
function zoom3(k, cx, cy) {
  if (walk) {
    const f = fwd(),
      d = Math.max(-60, Math.min(60, -Math.log(k) * 220));
    stepTo(f[0] * d, f[1] * d);
    return;
  }
  const o = V.r;
  V.r *= k;
  clampV();
  const q = V.r / o,
    p = cx === undefined ? null : spot(cx, cy);
  if (p) {
    V.x += (p.x - V.x) * (1 - q);
    V.z += (p.z - V.z) * (1 - q);
    clampV();
  }
}
function paint() {
  if (G && !raf) raf = requestAnimationFrame(frame);
}
function frame(now) {
  raf = 0;
  if (view !== 3 || !G) {
    tPrev = 0;
    return;
  }
  const dt = Math.min(0.05, tPrev ? (now - tPrev) / 1e3 : 0.016),
    e = 1 - Math.exp(-dt * ease);
  tPrev = now;
  let moving = false;
  if (walk) {
    const m = 130 * dt,
      f = fwd(),
      a = go.f - go.b,
      b = go.r - go.l,
      c = go.tl - go.tr;
    if (a || b || c) {
      moving = true;
      const q = a && b ? 0.72 : 1;
      stepTo((f[0] * a - f[1] * b) * m * q, (f[1] * a + f[0] * b) * m * q);
      V.th += c * 1.6 * dt;
    }
  } else {
    const a = go.f - go.b,
      b = go.r - go.l;
    if (a || b) {
      moving = true;
      pan(-b * 420 * dt, a * 420 * dt);
    }
    const c = go.tl - go.tr;
    if (c) {
      moving = true;
      V.th += c * 1.6 * dt;
    }
  }
  G.t.x += (V.x - G.t.x) * e;
  G.t.y += (V.y - G.t.y) * e;
  G.t.z += (V.z - G.t.z) * e;
  G.th += (V.th - G.th) * e;
  G.ph += (V.ph - G.ph) * e;
  G.r += (V.r - G.r) * e;
  if (
    Math.abs(V.x - G.t.x) + Math.abs(V.y - G.t.y) + Math.abs(V.z - G.t.z) + Math.abs(V.r - G.r) > 0.15 ||
    Math.abs(V.th - G.th) + Math.abs(V.ph - G.ph) > 0.0006
  )
    moving = true;
  const an = walk ? G.ph : Math.min(G.ph, LOW),
    q = Math.sin(an);
  G.cam.position.set(G.t.x + G.r * q * Math.sin(G.th), G.t.y + G.r * Math.cos(an), G.t.z + G.r * q * Math.cos(G.th));
  G.cam.lookAt(G.t);
  if (G.ph > an) G.cam.rotateX(G.ph - an);
  // hide the top edge of walls seen from behind, as the walls themselves are
  for (const o of G.root.children) {
    const c = o.userData.cap;
    if (c) o.visible = (G.cam.position.x - c[0]) * c[2] + (G.cam.position.z - c[1]) * c[3] > 0;
  }
  G.rn.render(G.sc, G.cam);
  if (moving) paint();
  else tPrev = 0;
}
const VIEWS = {
  home: 'Whole kitchen',
  cook: 'Cooker wall',
  sink: 'Sink',
  fridge: 'Fridge side',
  live: 'Living room',
  top: 'From above',
  unit: 'Selected unit',
  walk: 'Walk inside',
};
// the views that make sense for this room
function viewList() {
  const r = S.room,
    v = { ...VIEWS };
  if (r.shape !== 'steps') {
    v.cook = 'Bottom wall';
    v.sink = 'Left wall';
    delete v.fridge;
  }
  if (!cur()) delete v.unit;
  if (!liveBox()) delete v.live;
  const { walk: w, ...rest } = v;
  return {
    ...rest,
    ...(r.shape !== 'steps' && r.wr ? { rw: 'Right wall' } : {}),
    ...(r.shape !== 'steps' && r.wt ? { tw: 'Top wall' } : {}),
    walk: w,
  };
}
function show(k) {
  $('vmenu').hidden = true;
  $('vm').setAttribute('aria-expanded', 'false');
  if (!G) return;
  if (k === 'home') return home();
  if (k === 'walk') {
    if (walk) return home();
    const P = pts(S.room),
      own = S.room.shape === 'steps',
      X = own ? P[6][0] + 95 : (P[6][0] + P[9][0]) / 2,
      Z = S.room.a * (own ? 0.65 : 0.3);
    let best = null,
      W = bounds();
    for (let x = W.x0 + 20; x < W.x1; x += 15)
      for (let z = W.z0 + 20; z < W.z1; z += 15)
        if (free(x, z)) {
          const d = Math.hypot(x - X, z - Z);
          if (!best || d < best[2]) best = [x, z, d];
        }
    if (!best) return;
    setWalk(true);
    const a = own ? P[5] : [P[7][0] + (P[9][0] - P[7][0]) * 0.4, P[7][1]];
    return glide(
      { x: best[0], y: 160, z: best[1], r: 1, ph: 1.72 - 0.3, th: Math.atan2(best[0] - a[0], best[1] - a[1]) },
      4,
    );
  }
  if (walk) setWalk(false);
  const P = pts(S.room),
    r = S.room,
    B = bounds(),
    l = liveBox(),
    f = (w, h) => fitR(w, h) * 1.12;
  if (r.shape !== 'steps') {
    const W = P[9][0],
      Z = P[9][1],
      wide = (n) => f(Math.min(n, 420), 260);
    if (k === 'cook') glide({ x: (P[7][0] + W) / 2, y: 110, z: Z - 30, th: Math.PI, ph: 1.25, r: wide(W - P[7][0]) });
    if (k === 'sink') glide({ x: 30, y: 110, z: r.a / 2, th: Math.PI / 2, ph: 1.25, r: wide(r.a) });
    if (k === 'rw') glide({ x: W - 30, y: 110, z: Z / 2, th: -Math.PI / 2, ph: 1.25, r: wide(Z) });
    if (k === 'tw') glide({ x: W / 2, y: 110, z: 30, th: 0, ph: 1.25, r: wide(W) });
  } else if (k === 'cook') glide({ x: P[7][0] + 90, y: 110, z: P[7][1] - 30, th: Math.PI, ph: 1.25, r: f(230, 250) });
  if (r.shape === 'steps' && k === 'sink')
    glide({
      x: P[4][0] + 20,
      y: 110,
      z: (P[3][1] + P[5][1]) / 2 - 20,
      th: Math.PI / 2 + 0.25,
      ph: 1.15,
      r: f(220, 240),
    });
  if (k === 'fridge') glide({ x: 50, y: 100, z: r.a * 0.72, th: Math.PI / 2 + 0.1, ph: 1.2, r: f(250, 290) });
  if (k === 'live') {
    if (l)
      glide({
        x: (l.x0 + l.x1) / 2,
        y: 40,
        z: (l.z0 + l.z1) / 2,
        th: r.liveSide === 'right' ? 2.6 : 1.9,
        ph: 0.95,
        r: f(330, 300),
      });
  }
  if (k === 'top')
    glide({
      x: (B.x0 + B.x1) / 2,
      y: 0,
      z: (B.z0 + B.z1) / 2,
      th: 0,
      ph: 0.03,
      r: fitR(B.x1 - B.x0 + 40, B.z1 - B.z0 + 40) + r.H * 0.85,
    });
  if (k === 'unit' && cur()) look(cur());
}
function look(i) {
  const m = Math.max(i.w, i.d, i.h);
  glide({
    x: i.x,
    y: Math.min(200, i.y + i.h / 2),
    z: i.z,
    r: fitR(m * 1.7, m * 1.7) + m / 2,
    ph: Math.max(0.9, Math.min(1.25, V.ph)),
  });
}
$('vm').onclick = () => {
  const m = $('vmenu'),
    o = m.hidden;
  m.innerHTML = Object.entries(viewList())
    .map(([k, l]) => `<button data-v3="${k}">${k === 'walk' && walk ? 'Stop walking' : l}</button>`)
    .join('');
  m.hidden = !o;
  $('vm').setAttribute('aria-expanded', o);
};
$('vmenu').onclick = (e) => {
  const b = e.target.closest('[data-v3]');
  if (b) show(b.dataset.v3);
};
$('zm').onclick = () => {
  panMode = !panMode;
  $('zm').classList.toggle('on', panMode);
  $('zm').setAttribute('aria-pressed', panMode);
  note = '';
  hint();
};
for (const b of $('pad').children) {
  const k = b.dataset.go;
  b.onpointerdown = (e) => {
    e.preventDefault();
    try {
      b.setPointerCapture(e.pointerId);
    } catch {}
    go[k] = 1;
    ease = 12;
    paint();
  };
  b.onpointerup =
    b.onpointercancel =
    b.onlostpointercapture =
      () => {
        go[k] = 0;
      };
  b.oncontextmenu = (e) => e.preventDefault();
  b.onclick = (e) => {
    if (e.detail === 0) {
      const f = fwd(),
        d = { f, b: [-f[0], -f[1]], l: [f[1], -f[0]], r: [-f[1], f[0]] }[k];
      stepTo(d[0] * 25, d[1] * 25);
      ease = 9;
      paint();
    }
  };
}
function hint() {
  $('own').hidden = !isDemo();
  $('tip').textContent = note
    ? note
    : isDemo() && !sel && !walk && view === 3 && G
      ? 'This is a demo kitchen. Drag to look around, or create your own room.'
      : view === 2 || !G
        ? 'Drag a unit or mark to move it, or the empty area to look around.'
        : walk
          ? 'Drag down to look up, sideways to look around. Hold the arrows to walk.'
          : sel
            ? 'Drag the outlined unit to move it. Drag elsewhere to turn the view.'
            : panMode
              ? 'Drag to slide the view. Two fingers turn and zoom.'
              : matchMedia('(pointer:fine)').matches
                ? 'Drag to turn, scroll to zoom, right-drag to slide. Keep dragging up to look up.'
                : 'Drag to turn, pinch to zoom, two fingers to slide. Keep dragging up to look up.';
}
function size() {
  if (!G) return;
  const s = $('stage');
  G.rn.setSize(s.clientWidth, s.clientHeight, false);
  const f = !G.r;
  G.cam.aspect = s.clientWidth / s.clientHeight || 1;
  lens();
  if (f) home(1);
  paint();
}
const zoom = (k) => {
  if (view === 3 && G) {
    ease = calm.matches ? 1e3 : 8;
    zoom3(k);
    paint();
  } else {
    pz = Math.min(4, Math.max(0.6, pz / k));
    draw2();
  }
};
$('zi').onclick = () => zoom(0.8);
$('zo').onclick = () => zoom(1.25);
$('zr').onclick = () => {
  pz = 1;
  pp = [0, 0];
  home();
  draw2();
  paint();
};
if (G) {
  const c = G.cv,
    pt = new Map(),
    ray = new T.Raycaster(),
    pl = new T.Plane(new T.Vector3(0, 1, 0), 0);
  let mode = '',
    off,
    moved,
    gap,
    picked,
    pm = 0;
  const cast = (e) => {
    const r = c.getBoundingClientRect();
    ray.setFromCamera(
      new T.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, 1 - ((e.clientY - r.top) / r.height) * 2),
      G.cam,
    );
  };
  let vel = [0, 0, 0],
    tap = [0, 0, 0],
    rot = 0,
    twist = 0,
    mid = null,
    turnBtn = 0;
  c.tabIndex = 0;
  c.setAttribute('role', 'application');
  c.setAttribute(
    'aria-label',
    '3D view of the kitchen. Arrow keys turn the view, Shift and arrow keys slide it, plus and minus zoom.',
  );
  c.oncontextmenu = (e) => e.preventDefault();
  const two = () => {
      const [a, b] = [...pt.values()];
      return {
        x: (a[0] + b[0]) / 2,
        y: (a[1] + b[1]) / 2,
        d: Math.hypot(a[0] - b[0], a[1] - b[1]) || 1,
        a: Math.atan2(b[1] - a[1], b[0] - a[0]),
      };
    },
    quick = () => {
      ease = calm.matches ? 1e3 : 28;
    };
  c.onpointerdown = (e) => {
    $('vmenu').hidden = true;
    $('vm').setAttribute('aria-expanded', 'false');
    try {
      c.setPointerCapture(e.pointerId);
    } catch {}
    pt.set(e.pointerId, [e.clientX, e.clientY]);
    if (pt.size > 1) {
      if (moved && (mode === 'drag' || mode === 'mark')) {
        commit();
        panel();
      }
      mode = 'pinch';
      mid = two();
      rot = twist = 0;
      moved = 1;
      return;
    }
    // stop any glide where it is, so the view never slips under the finger
    V.x = G.t.x;
    V.z = G.t.z;
    V.th = G.th;
    V.ph = G.ph;
    if (!walk) {
      V.y = G.t.y;
      V.r = G.r;
    }
    moved = 0;
    vel = [0, 0, 0];
    turnBtn = e.button;
    cast(e);
    const H = ray.intersectObjects(G.root.children, true).filter((o) => o.object.isMesh),
      h =
        H.find((o) => o.object.userData.dot) ||
        H.find((o) => !(o.object.material.transparent && !o.object.userData.id));
    picked = (h && h.object.userData.id) || 0;
    pm = (h && h.object.userData.mk) || 0;
    mode = !walk && (e.button || e.shiftKey || panMode) ? 'pan' : 'orbit';
    if (e.button || walk) return;
    if (pm && pm === msel && tab === 'marks') {
      mode = 'mark';
      return;
    }
    if (picked && picked === sel) {
      pl.constant = -h.point.y;
      off = [h.point.x - cur().x, h.point.z - cur().z];
      mode = 'drag';
    }
  };
  // a mouse over a unit outlines it and shows its name and size
  let over = 0,
    overAt = null;
  const outline = new T.LineSegments(
    new T.EdgesGeometry(new T.BoxGeometry(1, 1, 1)),
    new T.LineBasicMaterial({ color: 0x1747c4, depthTest: false, transparent: true, opacity: 0.75 }),
  );
  outline.visible = false;
  outline.renderOrder = 8;
  G.sc.add(outline);
  const leave = () => {
    over = 0;
    overAt = null;
    $('hov').hidden = true;
    c.style.cursor = '';
    if (outline.visible) {
      outline.visible = false;
      paint();
    }
  };
  const hover = () => {
    if (!overAt || pt.size || walk || view !== 3) return leave();
    cast(overAt);
    const h = ray
        .intersectObjects(G.root.children, true)
        .find((o) => o.object.isMesh && !(o.object.material.transparent && !o.object.userData.id)),
      i = h && S.items.find((k) => k.id === h.object.userData.id);
    if (!i) return leave();
    const tip = $('hov'),
      r = $('stage').getBoundingClientRect(),
      x = overAt.clientX - r.left,
      y = overAt.clientY - r.top;
    if (over !== i.id) {
      over = i.id;
      tip.textContent = `${i.name}, ${R2(i.w)} × ${R2(i.d)} × ${R2(i.h)} cm`;
      const b = box(i);
      outline.scale.set(b.x1 - b.x0 + 2, i.h + 2, b.z1 - b.z0 + 2);
      outline.position.set(i.x, i.y + i.h / 2, i.z);
      outline.visible = i.id !== sel;
      c.style.cursor = i.id === sel ? 'move' : 'pointer';
      paint();
    }
    tip.hidden = false;
    tip.style.left = Math.max(8, Math.min(x + 14, r.width - tip.offsetWidth - 8)) + 'px';
    tip.style.top = Math.max(8, y - tip.offsetHeight - 12) + 'px';
  };
  let hoverFrame = 0;
  c.onpointerleave = leave;
  c.onpointermove = (e) => {
    if (e.pointerType === 'mouse' && !pt.size) {
      overAt = { clientX: e.clientX, clientY: e.clientY };
      if (!hoverFrame)
        hoverFrame = requestAnimationFrame(() => {
          hoverFrame = 0;
          hover();
        });
    } else if (over) leave();
    const p = pt.get(e.pointerId);
    if (!p) return;
    const dx = e.clientX - p[0],
      dy = e.clientY - p[1];
    if (mode === 'pinch') {
      pt.set(e.pointerId, [e.clientX, e.clientY]);
      if (pt.size < 2) return;
      const m = two();
      quick();
      let a = m.a - mid.a;
      a = Math.atan2(Math.sin(a), Math.cos(a));
      twist += a;
      if (rot) V.th += walk ? -a : a;
      else if (Math.abs(twist) > 0.14) rot = 1;
      if (walk) turn(m.x - mid.x, m.y - mid.y);
      else pan(m.x - mid.x, m.y - mid.y);
      zoom3(mid.d / m.d, m.x, m.y);
      mid = m;
      paint();
      return;
    }
    if (!moved && Math.hypot(dx, dy) < (e.pointerType === 'mouse' ? 4 : 8)) return;
    if (!moved) {
      moved = 1;
      pt.set(e.pointerId, [e.clientX, e.clientY]);
      if (mode !== 'drag' && mode !== 'mark') return;
    }
    pt.set(e.pointerId, [e.clientX, e.clientY]);
    if (mode === 'orbit' || mode === 'pan') {
      quick();
      mode === 'pan' ? pan(dx, dy) : turn(dx, dy);
      const w = Math.max(1, e.timeStamp - vel[2]);
      if (w < 120) {
        vel[0] = vel[0] * 0.6 + (dx / w) * 0.4;
        vel[1] = vel[1] * 0.6 + (dy / w) * 0.4;
      }
      vel[2] = e.timeStamp;
      paint();
    } else if (mode === 'mark') {
      cast(e);
      const w = ray.intersectObjects(G.root.children.filter((o) => o.userData.seg !== undefined))[0],
        m = mark();
      if (w && m) {
        stick(m, w.point.x, w.point.z);
        if (m.k !== 'door') m.y = Math.max(0, Math.round(w.point.y - m.h / 2));
        live();
      }
    } else if (mode === 'drag') {
      cast(e);
      const v = new T.Vector3();
      if (ray.ray.intersectPlane(pl, v)) {
        const i = cur();
        if (!i) return;
        i.x = Math.max(-900, Math.min(1600, v.x - off[0]));
        i.z = Math.max(-900, Math.min(1600, v.z - off[1]));
        snap(i);
        live();
      }
    }
  };
  c.onpointerup = c.onpointercancel = (e) => {
    if (!pt.delete(e.pointerId)) return;
    if (!moved && mode !== 'pinch' && e.type === 'pointerup' && !turnBtn) {
      const dbl = e.timeStamp - tap[2] < 340 && Math.hypot(e.clientX - tap[0], e.clientY - tap[1]) < 28;
      tap = dbl ? [0, 0, 0] : [e.clientX, e.clientY, e.timeStamp];
      if (dbl && !walk) {
        const i = S.items.find((k) => k.id === picked);
        if (i) look(i);
        else {
          const p = spot(e.clientX, e.clientY);
          glide({ ...(p ? { x: p.x, z: p.z } : {}), r: V.r * 0.6 });
        }
      } else if (!walk) pm ? pickM(pm) : picked !== sel || (!picked && sel) ? pick(picked) : 0;
    } else if (moved && (mode === 'drag' || mode === 'mark')) {
      commit();
      panel();
    } else if (moved && (mode === 'orbit' || mode === 'pan') && e.timeStamp - vel[2] < 60 && !calm.matches) {
      const q = (v) => Math.max(-2.2, Math.min(2.2, v)) * 110;
      ease = 6;
      mode === 'pan' ? pan(q(vel[0]), q(vel[1])) : turn(q(vel[0]), q(vel[1]));
      paint();
    }
    if (!pt.size) mode = '';
    else if (mode === 'pinch' && pt.size === 1) {
      mode = walk ? 'orbit' : panMode ? 'pan' : 'orbit';
      moved = 1;
      vel = [0, 0, 0];
    } else mid = two();
  };
  const KEY3 = { ArrowUp: 'f', ArrowDown: 'b', ArrowLeft: 'l', ArrowRight: 'r', w: 'f', s: 'b', a: 'l', d: 'r' };
  c.onkeydown = (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const k = KEY3[e.key] || KEY3[e.key.toLowerCase()];
    if (k) {
      e.preventDefault();
      ease = 12;
      const ar = e.key.startsWith('Arrow');
      if (walk) go[ar && k === 'l' ? 'tl' : ar && k === 'r' ? 'tr' : k] = 1;
      else if (e.shiftKey || !ar) go[k] = 1;
      else {
        turn(k === 'l' ? 26 : k === 'r' ? -26 : 0, k === 'f' ? 18 : k === 'b' ? -18 : 0);
      }
      paint();
    } else if (e.key === '+' || e.key === '=') zoom(0.8);
    else if (e.key === '-') zoom(1.25);
    else if (e.key === '0') home();
  };
  c.onkeyup = (e) => {
    const k = KEY3[e.key] || KEY3[e.key.toLowerCase()];
    if (k) {
      go[k] = 0;
      if (k === 'l') go.tl = 0;
      if (k === 'r') go.tr = 0;
    }
    if (e.key === 'Shift' && !walk) for (const q in go) go[q] = 0;
  };
  c.onblur = () => {
    for (const q in go) go[q] = 0;
  };
  c.addEventListener(
    'wheel',
    (e) => {
      e.preventDefault();
      const u = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? 200 : 1,
        d = Math.max(-160, Math.min(160, e.deltaY * u));
      ease = calm.matches ? 1e3 : 14;
      zoom3(Math.exp(d * (e.ctrlKey ? 0.01 : 0.0016)), e.clientX, e.clientY);
      paint();
    },
    { passive: false },
  );
}
