/* ---------- 3D ---------- */
const T = window.THREE;
let G = null;
if (T)
  try {
    const rn = new T.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true }),
      sc = new T.Scene(),
      cam = new T.PerspectiveCamera(38, 1, 10, 6000);
    rn.setPixelRatio(Math.min(devicePixelRatio, 2));
    rn.shadowMap.enabled = true;
    rn.shadowMap.autoUpdate = false;
    rn.shadowMap.type = T.PCFSoftShadowMap;
    rn.outputEncoding = T.sRGBEncoding;
    $('stage').prepend(rn.domElement);
    sc.add(new T.HemisphereLight(0xffffff, 0xb8a898, 0.62));
    const sun = new T.DirectionalLight(0xfff4e6, 0.55);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    sun.shadow.bias = -0.0006;
    sun.shadow.normalBias = 1.5;
    Object.assign(sun.shadow.camera, { left: -450, right: 450, top: 450, bottom: -450, near: 50, far: 4000 });
    sc.add(sun, sun.target);
    G = { rn, sc, cam, sun, root: new T.Group(), mats: {}, cv: rn.domElement, th: 0, ph: 0, r: 0, t: new T.Vector3() };
    sc.add(G.root);
  } catch (e) {
    G = null;
  }
function mat(c, wood, o) {
  const k = c + (wood || '') + JSON.stringify(o || 0);
  if (G.mats[k]) return G.mats[k];
  const m = new T.MeshStandardMaterial({ color: wood ? 0xffffff : c, roughness: 0.7, ...o });
  if (wood) {
    const cv = document.createElement('canvas');
    cv.width = cv.height = 256;
    const x = cv.getContext('2d');
    x.fillStyle = c;
    x.fillRect(0, 0, 256, 256);
    let s = 7;
    const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 150; i++) {
      x.strokeStyle = rnd() < 0.55 ? 'rgba(0,0,0,.09)' : 'rgba(255,255,255,.07)';
      x.lineWidth = 0.5 + rnd() * 2.5;
      const a = rnd() * 256,
        w = rnd() * 8 - 4;
      x.beginPath();
      x.moveTo(a, 0);
      x.bezierCurveTo(a + w, 80, a - w, 170, a, 256);
      x.stroke();
    }
    if (wood === 2)
      for (let i = 0; i < 4; i++) {
        x.fillStyle = `rgba(0,0,0,${rnd() * 0.16})`;
        x.fillRect(i * 64, 0, 64, 256);
        x.fillStyle = 'rgba(0,0,0,.4)';
        x.fillRect(i * 64, 0, 1.5, 256);
        x.fillRect(i * 64, rnd() * 256, 64, 1.5);
      }
    const t = new T.CanvasTexture(cv);
    t.encoding = T.sRGBEncoding;
    t.wrapS = t.wrapT = T.RepeatWrapping;
    t.anisotropy = 4;
    if (wood === 2) {
      t.repeat.set(1 / 70, 1 / 160);
      t.rotation = Math.PI / 2;
    }
    m.map = t;
  }
  return (G.mats[k] = m);
}
function build(i) {
  const g = new T.Group(),
    { w, d, h } = i,
    F = FIN[i.fin],
    fm = mat(F[1], F[2]),
    st = mat('#b9bdc0', 0, { metalness: 0.5, roughness: 0.35 }),
    dk = mat('#26262a', 0, { roughness: 0.25 }),
    gl = mat('#c4d4d6', 0, { roughness: 0.1, transparent: true, opacity: 0.42 }),
    wh = mat('#eceae6'),
    kick = mat('#6f675f'),
    bowl = mat('#83898d', 0, { metalness: 0.4, roughness: 0.3 }),
    tp = TOPS[i.top || S.top],
    tm = mat(tp[1], tp[2], { roughness: 0.4 }),
    hm = mat((HC[i.hc] || HC.steel)[1], 0, { metalness: 0.5, roughness: 0.35 }),
    hs = HS[i.hs] ? i.hs : 'bar',
    sv = style(i),
    fr = front(i),
    t = i.type,
    f = d / 2;
  let tg = g,
    ox = 0,
    oz = 0; // current target group and offset, used for open doors and drawers
  const add = (o, x, y, z) => {
    o.position.set(x - ox, y, z - oz);
    o.castShadow = o.receiveShadow = true;
    tg.add(o);
    return o;
  };
  const b = (W, H, L, x, y, z, m) =>
    add(new T.Mesh(new T.BoxGeometry(Math.max(W, 0.1), Math.max(H, 0.1), Math.max(L, 0.1)), m), x, y + H / 2, z);
  const cyl = (r, H, x, y, z, m) => add(new T.Mesh(new T.CylinderGeometry(r, r, H, 28), m), x, y + H / 2, z);
  const knob = (x, y) => (cyl(1.5, 2.4, x, y - 1.2, f + 1, hm).rotation.x = Math.PI / 2);
  const pn = (x, y, W, H, m = fm) => b(W - 0.6, H - 0.6, 1.8, x, y + 0.3, f - 0.9, m),
    bar = (x, y, L) => (hs === 'bar' ? b(L, 1.2, 1.2, x, y, f + 1.8, hm) : hs === 'knob' && knob(x, y)),
    vb = (x, y, L) => (hs === 'bar' ? b(1.2, L, 1.2, x, y, f + 1.8, hm) : hs === 'knob' && knob(x, y + L / 2));
  const glass = (x, y, W, H) => {
    const e = Math.min(5, W * 0.2);
    b(W - 0.6, e, 1.8, x, y + 0.3, f - 0.9, fm);
    b(W - 0.6, e, 1.8, x, y + H - e - 0.3, f - 0.9, fm);
    for (const s of [-1, 1]) b(e, H - 2 * e - 0.6, 1.8, x + s * (W / 2 - e / 2 - 0.3), y + e + 0.3, f - 0.9, fm);
    b(W - 2 * e - 0.6, H - 2 * e - 0.6, 0.5, x, y + e + 0.3, f - 0.9, gl);
  };
  const swing = (x, z, ang, fn, ay) => {
    if (!i.open) return fn();
    const p = new T.Group();
    p.position.set(x, ay || 0, z);
    if (ay) p.rotation.x = ang;
    else p.rotation.y = ang;
    g.add(p);
    tg = p;
    ox = x;
    oz = z;
    const k = g.children.length;
    fn();
    if (ay) for (const c of p.children) c.position.y -= ay;
    tg = g;
    ox = oz = 0;
  };
  const doors = (y, H, hy, gs) => {
    const c = cnt.do(i),
      W = w / c;
    for (let k = 0; k < c; k++) {
      const x = -w / 2 + W * (k + 0.5),
        s = c > 1 && k % 2 === 0 ? 1 : -1;
      swing(x - (s * W) / 2, f - 1, -s * 1.75, () => {
        gs ? glass(x, y, W, H) : pn(x, y, W, H);
        if (W > 12) {
          const L = Math.min(20, H * 0.5);
          vb(x + s * (W / 2 - 3), y + (hy < 0 ? 4 : H - L - 4), L);
        }
      });
    }
  };
  const drw = (y, H) => {
    const c = cnt.dr(i),
      wt = Array(c).fill(1);
    if (i.lay !== 'eq' && c > 1) wt[0] = c === 2 ? 2 : 1.7;
    const u = H / wt.reduce((a, v) => a + v);
    let yy = y;
    wt.forEach((v, k) => {
      const D = u * v,
        out = i.open ? d * (0.62 - (0.42 * k) / Math.max(1, c - 1)) : 0;
      oz = -out;
      pn(0, yy, w, D);
      bar(0, yy + D - Math.min(6, D * 0.4), w > 24 ? w * 0.6 : w * 0.35);
      if (i.open) {
        const q = d * 0.8,
          z = f - 1.8 - q / 2,
          e = Math.max(3, D * 0.6);
        b(w - 5, 1, q, 0, yy + 2, z, wh);
        for (const s of [-1, 1]) b(1.2, e, q, s * (w / 2 - 3), yy + 2, z, wh);
        b(w - 5, e, 1.2, 0, yy + 2, z - q / 2, wh);
      }
      oz = 0;
      yy += D;
    });
  };
  const shelves = (y, H, n, z = 0) => {
    for (let k = 1; k <= n; k++)
      b(w - 3, 1.8, d - 4 - z, 0, y + (H * k) / (n + 1), -1 - z / 2, wh === fm ? wh : F[2] ? fm : wh);
  };
  const carc = (y, H, m) => {
    if (fr !== 'open' && fr !== 'glass' && !i.open) return b(w, H, d - 2, 0, y, -1, m);
    const D = fr === 'open' ? d : d - 2,
      z = fr === 'open' ? 0 : -1;
    for (const s of [-1, 1]) b(1.8, H, D, s * (w / 2 - 0.9), y, z, m);
    b(w, 1.8, D, 0, y, z, m);
    b(w, 1.8, D, 0, y + H - 1.8, z, m);
    b(w, H, 1, 0, y, -d / 2 + 0.5, m);
  };
  const fill = (y, H, hy) => {
    const n = fr === 'drawers' || t === 'under' ? 0 : cnt.sh(i);
    if (fr === 'open' || fr === 'glass' || (i.open && fr !== 'drawers')) shelves(y, H, n, 2);
    if (fr === 'drawers') drw(y, H);
    else if (fr === 'doors' || fr === 'glass') doors(y, H, hy, fr === 'glass');
    else if (fr === 'flap')
      swing(
        0,
        f - 1,
        -1.75,
        () => {
          pn(0, y, w, H);
          bar(0, y + 4, w * 0.5);
        },
        y + H,
      );
    else if (fr === 'mix') {
      const D = Math.min(H * 0.6, cnt.dr(i) * (t === 'tall' ? 22 : 17));
      if (t === 'tall') {
        drw(y, D);
        doors(y + D, H - D, -1);
      } else {
        doors(y, H - D, 1);
        drw(y + H - D, D);
      }
    }
  };
  const bs = () => {
    b(w, 9, d - 7, 0, 0, -3.5, kick);
    carc(9, h - 13, F[2] && fr !== 'open' ? wh : fr === 'open' ? fm : wh);
    b(w, 4, d, 0, h - 4, 0, tm);
  };
  const burners = (y) => {
    const gas = sv === 'gas',
      dp = t === 'hob' ? 0 : 0;
    [
      [-0.24, -0.22, 8],
      [0.24, -0.22, 10],
      [-0.24, 0.22, 10],
      [0.24, 0.22, 8],
    ].forEach(([x, z, r]) => {
      const R = Math.min(r, w * 0.15);
      if (gas) {
        cyl(R * 0.55, 1.2, x * w, y, z * d + dp, dk);
        cyl(R * 0.3, 1.8, x * w, y, z * d, st);
        b(R * 2.2, 0.9, 0.9, x * w, y + 2.2, z * d, dk);
        b(0.9, 0.9, R * 2.2, x * w, y + 2.2, z * d, dk);
      } else cyl(R, 0.3, x * w, y, z * d, mat('#55555a'));
    });
  };
  const ovenF = (y, H) => {
    b(w - 1, H, 1.8, 0, y, f - 1, t === 'cooker' ? fm : st);
    b(w - 14, H * 0.58, 0.8, 0, y + H * 0.14, f, dk);
    b(w * 0.8, 1.2, 1.2, 0, y + H - 7, f + 1.8, hm);
  };
  if (t === 'base' || t === 'drawers') {
    bs();
    fill(9, h - 13.5, 1);
  } else if (t === 'under') {
    b(w, 9, d - 7, 0, 0, -3.5, kick);
    b(w, h - 13, d - 2, 0, 9, -1, wh);
    b(w, 4, d, 0, h - 4, 0, tm);
    pn(0, 9, w, h - 13.5 - 60);
    ovenF(h - 64, 50);
    b(w - 1, 9, 1.8, 0, h - 13.5, f - 1, st);
    for (const x of [-0.3, 0.3]) cyl(2, 2.5, x * w, h - 10.5, f + 0.8, dk).rotation.x = Math.PI / 2;
  } else if (t === 'upper') {
    carc(0, h, fr === 'open' || F[2] ? fm : wh);
    fill(0, h, -1);
  } else if (t === 'dish') {
    b(w, h, d - 2, 0, 0, -1, fm);
    const H = h * 0.52;
    b(w - 0.6, H, 1.8, 0, 0.3, f - 0.9, mat('#bfb09a'));
    b(w - 9, H - 9, 0.6, 0, 4.5, f + 0.2, mat('#c9d2d2', 0, { roughness: 0.2 }));
    vb(-w / 2 + 2.5, H * 0.2, H * 0.6);
    const W = w / 2;
    for (const s of [-1, 1]) {
      pn((s * W) / 2, H, W, h - H);
      vb(s * 3, H + 4, Math.min(16, h * 0.2));
    }
  } else if (t === 'shelf') {
    b(w, h, d, 0, 0, 0, fm);
  } else if (t === 'tall') {
    b(w, 8, d - 6, 0, 0, -3, kick);
    carc(8, h - 8, fm);
    if (fr === 'doors' || fr === 'glass') {
      if (fr === 'glass' || i.open) shelves(8, h - 8, Math.max(4, cnt.sh(i)), 2);
      doors(8, h * 0.4, 1, fr === 'glass');
      doors(8 + h * 0.4, h * 0.6 - 8, -1, fr === 'glass');
    } else fill(8, h - 8, -1);
  } else if (t === 'oven') {
    b(w, 8, d - 6, 0, 0, -3, kick);
    b(w, h - 8, d - 2, 0, 8, -1, fm);
    pn(0, 8, w, 62);
    bar(0, 64, w * 0.8);
    if (sv === 'one') ovenF(71, 58);
    else {
      b(w - 1, 42, 2, 0, 70.5, f - 1, st);
      b(w - 14, 28, 0.6, -3, 76, f + 0.2, dk);
      b(w * 0.8, 1.2, 1.2, 0, 108, f + 1.8, hm);
      cyl(1.6, 1.5, w / 2 - 4, 90, f + 0.6, wh).rotation.x = Math.PI / 2;
    }
    const y = sv === 'one' ? 130 : 113;
    if (h > y + 5) {
      pn(0, y, w, h - y);
      vb(w / 2 - 4, y + 4, Math.min(20, h - y - 5));
    }
  } else if (t === 'cooker') {
    b(w, h - 1.5, d - 2, 0, 0, -1, fm);
    b(w - 1, 1.5, d - 1, 0, h - 1.5, 0, sv === 'gas' ? st : dk);
    burners(h);
    b(w - 1, 12, 1.5, 0, h - 14, f - 1, wh);
    for (let k = 0; k < 5; k++) cyl(2, 2.5, (k - 2) * w * 0.17, h - 10, f + 0.6, dk).rotation.x = Math.PI / 2;
    b(w - 2, 48, 1.5, 0, h - 64, f - 1, fm);
    b(w - 16, 28, 0.8, 0, h - 56, f, dk);
    b(w * 0.8, 1.2, 1.2, 0, h - 21, f + 1.8, hm);
  } else if (t === 'hob') {
    b(w, h, d, 0, 0, 0, sv === 'gas' ? st : dk);
    burners(h);
  } else if (t === 'micro') {
    b(w, h, d - 2, 0, 0, -1, fm);
    b(w * 0.7, h - 5, 0.8, -w * 0.11, 2.5, f - 0.8, dk);
    b(1.2, h * 0.7, 1.4, w * 0.28, h * 0.15, f, hm);
    for (const y of [0.35, 0.65]) cyl(1.7, 1.4, w * 0.39, h * y, f - 0.6, dk).rotation.x = Math.PI / 2;
  } else if (t === 'washer') {
    b(w, h, d - 2, 0, 0, -1, fm);
    const R = Math.min(20, w * 0.34),
      a = cyl(R, 2, 0, h * 0.46 - 1, f - 0.6, st),
      c = cyl(R * 0.75, 2.6, 0, h * 0.46 - 1, f - 0.4, dk);
    a.rotation.x = c.rotation.x = Math.PI / 2;
    b(w - 6, 9, 1, 0, h - 13, f - 0.8, wh);
    cyl(2.4, 1.6, w * 0.28, h - 9.5, f, st).rotation.x = Math.PI / 2;
  } else if (t === 'dw') {
    b(w, h - 4, d - 2, 0, 0, -1, wh);
    b(w, 4, d, 0, h - 4, 0, tm);
    b(w - 1, 8, 1, 0, 0, f - 5, kick);
    pn(0, 8, w, h - 13);
    bar(0, h - 14, w * 0.7);
  } else if (t === 'hood') {
    const box2 = () => b(22, Math.max(h - 14, 1), 22, 0, 14, -d / 2 + 13, fm);
    if (sv === 'slim') {
      b(w, h, d - 6, 0, 0, -3, fm);
      b(w, 3, 5, 0, 0, f - 2.5, dk);
    } else if (sv === 'angled') {
      const H = Math.min(48, h * 0.6),
        o = b(w, H, 3, 0, 4, 2, dk);
      o.rotation.x = -0.5;
      b(w, 3, d * 0.6, 0, 0, -d * 0.15, fm);
      b(24, Math.max(h - 12, 1), 18, 0, 12, -d / 2 + 9, fm);
    } else {
      b(w, 4, d, 0, 0, 0, fm);
      const s = new T.Mesh(new T.CylinderGeometry(15, w * 0.62, 10, 4, 1), fm);
      s.geometry.rotateY(Math.PI / 4);
      s.scale.z = d / w;
      add(s, 0, 9, 0);
      box2();
    }
  } else if (t === 'sink') {
    b(w, 1.4, d, 0, 0, 0, fm);
    const D = d - 13,
      bw = (x0, x1) => b(x1 - x0 - 3, 0.5, D, (x0 + x1) / 2 - w / 2, 1.2, 3, bowl);
    if (sv === 'one') bw(1, w - 1);
    else if (sv === 'double') {
      bw(1, w / 2);
      bw(w / 2, w - 1);
    } else if (sv === 'half') {
      bw(1, w * 0.6);
      bw(w * 0.6, w - 1);
    } else {
      bw(1, w * 0.55);
      for (let k = 0; k < 7; k++) b(0.9, 0.5, D - 4, w * (0.1 + 0.05 * k) + w * 0.02, 1.4, 3, bowl);
    }
    const x = sv === 'drain' ? -w * 0.22 : 0;
    cyl(1.6, 26, x, 1, -d / 2 + 4, hm);
    b(2.4, 2.4, 17, x, 25, -d / 2 + 12, hm);
    cyl(1.2, 4, x, 22, -d / 2 + 20, hm);
  } else if (t === 'fridge') {
    b(w, h, d - 5, 0, 0, -2.5, fm);
    const L = h * (sv === 'top' ? 0.72 : 0.4),
      v = (x, y, l) => b(1.4, l, 1.4, x, y, f + 1.8, hm);
    if (sv === 'side') {
      const a = w * 0.42;
      b(a - 0.4, h - 1, 5, -w / 2 + a / 2, 1, f - 2.5, fm);
      b(w - a - 0.4, h - 1, 5, a / 2, 1, f - 2.5, fm);
      v(-w / 2 + a - 4, h * 0.35, h * 0.35);
      v(-w / 2 + a + 4, h * 0.35, h * 0.35);
    } else if (sv === 'one') {
      b(w, h - 1, 5, 0, 1, f - 2.5, fm);
      v(w / 2 - 5, h * 0.45, Math.min(36, h * 0.35));
    } else {
      b(w, L - 0.5, 5, 0, 1, f - 2.5, fm);
      b(w, h - L - 1, 5, 0, L + 0.8, f - 2.5, fm);
      b(w, 0.8, 4.4, 0, L + 0.2, f - 2.6, dk);
      if (sv === 'top') {
        v(w / 2 - 5, L - 40, 34);
        v(w / 2 - 5, L + 6, Math.min(22, h - L - 10));
      } else {
        b(w * 0.8, 1.2, 1.2, 0, L - 5, f + 1.8, hm);
        v(w / 2 - 5, L + 6, 34);
      }
    }
  } else if (t === 'table') {
    if (sv === 'round') {
      const o = cyl(0.5, 3, 0, h - 3, 0, fm);
      o.scale.set(w, 1, d);
      cyl(4, h - 5, 0, 2, 0, st);
      const q = cyl(0.5, 2, 0, 0, 0, st);
      q.scale.set(w * 0.55, 1, d * 0.55);
    } else {
      b(w, 3, d, 0, h - 3, 0, fm);
      for (const x of [-1, 1]) for (const z of [-1, 1]) b(5, h - 3, 5, x * (w / 2 - 5), 0, z * (d / 2 - 5), fm);
    }
  } else if (t === 'sofa') {
    const a = Math.min(18, w * 0.18);
    b(w, h * 0.5, d - 4, 0, 6, 0, fm);
    b(w, h * 0.55, 18, 0, h * 0.45, -d / 2 + 9, fm);
    for (const x of [-1, 1]) b(a, h * 0.7, d, x * (w / 2 - a / 2), 4, 0, fm);
    const c = Math.max(1, Math.round((w - 2 * a) / 70)),
      W = (w - 2 * a) / c;
    for (let k = 0; k < c; k++) b(W - 1.5, 10, d - 22, -w / 2 + a + W * (k + 0.5), h * 0.5 + 4, 8, fm);
  } else if (t === 'tv') {
    b(w, h - 8, d, 0, 8, 0, fm);
    for (const x of [-1, 1]) b(4, 8, d - 8, x * (w / 2 - 8), 0, 0, dk);
    b(w * 0.8, w * 0.45, 4, 0, h + 6, -4, dk);
    b(24, 6, 16, 0, h, -4, dk);
  } else if (t === 'chair') {
    for (const x of [-1, 1]) for (const z of [-1, 1]) b(3, z < 0 ? h : 43, 3, x * (w / 2 - 2), 0, z * (d / 2 - 2), fm);
    b(w, 3, d, 0, 43, 0, fm);
    b(w - 4, 14, 2, 0, h - 16, -d / 2 + 2, fm);
  } else if (t === 'stool') {
    const o = cyl(0.5, 4, 0, h - 4, 0, fm);
    o.scale.set(w, 1, d);
    cyl(2, h - 5, 0, 2, 0, st);
    const q = cyl(0.5, 2, 0, 0, 0, st);
    q.scale.set(w, 1, d);
  }
  g.position.set(i.x, i.y, i.z);
  g.rotation.y = (i.rot * Math.PI) / 180;
  g.userData.id = i.id;
  g.traverse((o) => (o.userData.id = i.id));
  return g;
}
/* small pictures of one unit, drawn by a second renderer */
const shots = new Map();
function shot(u, W = 240, H = 240) {
  if (!G) return '';
  const k = JSON.stringify([{ ...u, id: 0, x: 0, z: 0, y: 0, rot: 0, name: '' }, S.top, W, H]);
  if (shots.has(k)) return shots.get(k);
  try {
    if (!G.r2) {
      G.r2 = new T.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
      G.r2.outputEncoding = T.sRGBEncoding;
      G.s2 = new T.Scene();
      G.s2.add(new T.HemisphereLight(0xffffff, 0xb8a898, 0.7));
      const l = new T.DirectionalLight(0xfff4e6, 0.5);
      l.position.set(2, 4, 5);
      G.s2.add(l);
      G.c2 = new T.PerspectiveCamera(24, 1, 5, 6000);
    }
    G.r2.setSize(W, H, false);
    const m = build({ ...u, x: 0, y: 0, z: 0, rot: 0, id: 0 });
    G.s2.add(m);
    const B = new T.Box3().setFromObject(m),
      c = B.getCenter(new T.Vector3()),
      z = B.getSize(new T.Vector3()).length() / 2,
      A = W / H;
    G.c2.aspect = A;
    G.c2.updateProjectionMatrix();
    const v = new T.Vector3(0.62, 0.5, 1)
      .normalize()
      .multiplyScalar((z / Math.sin((12 * Math.PI) / 180) / Math.min(1, A)) * 0.94);
    G.c2.position.copy(c).add(v);
    G.c2.lookAt(c);
    G.r2.render(G.s2, G.c2);
    G.s2.remove(m);
    m.traverse((o) => o.geometry && o.geometry.dispose());
    const s = G.r2.domElement.toDataURL();
    if (shots.size > 160) shots.clear();
    shots.set(k, s);
    return s;
  } catch (e) {
    return '';
  }
}
function label(t, c, k = 1) {
  if ($('stage').clientWidth < 600) k *= 1.6;
  const id = t + c + k;
  G.lb = G.lb || {};
  if (!G.lb[id]) {
    const cv = document.createElement('canvas'),
      x = cv.getContext('2d'),
      f = '600 44px Onest,sans-serif';
    x.font = f;
    cv.width = Math.ceil(x.measureText(t).width) + 44;
    cv.height = 68;
    x.font = f;
    x.fillStyle = c;
    x.beginPath();
    x.roundRect ? x.roundRect(0, 0, cv.width, 68, 20) : x.rect(0, 0, cv.width, 68);
    x.fill();
    x.fillStyle = '#fff';
    x.textBaseline = 'middle';
    x.fillText(t, 22, 36);
    const tx = new T.CanvasTexture(cv);
    tx.encoding = T.sRGBEncoding;
    tx.minFilter = T.LinearFilter;
    G.lb[id] = { m: new T.SpriteMaterial({ map: tx, depthTest: false, transparent: true }), a: cv.width / 68 };
  }
  const L = G.lb[id],
    o = new T.Sprite(L.m);
  o.scale.set(14 * k * L.a, 14 * k, 1);
  o.renderOrder = 20;
  o.raycast = () => {};
  return o;
}
function draw3(bad) {
  if (!G) return;
  const g = G.root;
  g.traverse((o) => o.geometry && o.geometry.dispose());
  g.clear();
  const r = S.room,
    P = pts(r),
    FL = FLOORS[S.floor];
  const sh = new T.Shape(poly().map((p) => new T.Vector2(p[0], p[1]))),
    lv = liveBox(),
    fl = new T.Mesh(new T.ShapeGeometry(sh), mat(FL[1], FL[2] ? 2 : 0, { side: T.DoubleSide }));
  fl.rotation.x = Math.PI / 2;
  fl.receiveShadow = true;
  fl.geometry.computeVertexNormals();
  g.add(fl);
  segs().forEach((s, k) => {
    if (s.off) return;
    const L = Math.hypot(s.b[0] - s.a[0], s.b[1] - s.a[1]);
    if (L < 0.1) return;
    const mx = (s.a[0] + s.b[0]) / 2,
      mz = (s.a[1] + s.b[1]) / 2,
      ry = Math.atan2(s.n[0], s.n[1]);
    const w = new T.Mesh(new T.PlaneGeometry(L, r.H), mat('#e4dfd8', 0, { roughness: 1 }));
    w.position.set(mx, r.H / 2, mz);
    w.rotation.y = ry;
    w.receiveShadow = true;
    w.userData.seg = k;
    g.add(w);
    const c = new T.Mesh(new T.BoxGeometry(L + 10, 5, 8), mat(k === hl ? '#1747c4' : '#66716c'));
    c.position.set(mx - s.n[0] * 4, r.H + 2.5, mz - s.n[1] * 4);
    c.rotation.y = ry;
    c.userData.cap = [mx, mz, s.n[0], s.n[1]];
    g.add(c);
    const q = new T.Mesh(new T.PlaneGeometry(L, 7), mat('#ffffff'));
    q.position.set(mx + s.n[0] * 0.4, 3.5, mz + s.n[1] * 0.4);
    q.rotation.y = ry;
    g.add(q);
  });
  if (r.beam) {
    const b = beamBox(),
      m = new T.Mesh(
        new T.BoxGeometry(b.x1 - b.x0, b.y1 - b.y0, b.z1 - b.z0),
        mat('#ffffff', 0, { transparent: true, opacity: 0.38, depthWrite: false }),
      );
    m.position.set((b.x0 + b.x1) / 2, (b.y0 + b.y1) / 2, (b.z0 + b.z1) / 2);
    g.add(m);
    const e = new T.LineSegments(new T.EdgesGeometry(m.geometry), new T.LineBasicMaterial({ color: 0x66716c }));
    e.position.copy(m.position);
    g.add(e);
  }
  for (const i of S.items) {
    g.add(build(i));
    const B = bad.has(i.id);
    if (B || i.id === sel) {
      const b = box(i),
        bg = new T.BoxGeometry(b.x1 - b.x0 + 2, i.h + 2, b.z1 - b.z0 + 2),
        e = new T.LineSegments(
          new T.EdgesGeometry(bg),
          new T.LineBasicMaterial({ color: i.id === sel ? 0x1747c4 : 0xd0261b, depthTest: i.id !== sel }),
        );
      e.position.set(i.x, i.y + i.h / 2, i.z);
      e.renderOrder = 9;
      g.add(e);
    }
  }
  if (lv) {
    const W = lv.x1 - lv.x0,
      D = lv.z1 - lv.z0,
      cx = (lv.x0 + lv.x1) / 2,
      cz = (lv.z0 + lv.z1) / 2,
      p = new T.Mesh(
        new T.PlaneGeometry(W, D),
        mat('#ffffff', 0, { transparent: true, opacity: 0.16, depthWrite: false }),
      );
    p.rotation.x = -Math.PI / 2;
    p.position.set(cx, 0.4, cz);
    g.add(p);
    const R = r.liveSide === 'right',
      ln = R ? D : W;
    for (let q = 10; q < ln; q += 30) {
      const e = new T.Mesh(new T.BoxGeometry(R ? 3 : 18, 0.6, R ? 18 : 3), mat('#ffffff'));
      e.position.set(R ? lv.x0 : q, 0.6, R ? q : 0);
      g.add(e);
    }
    const a = label('Living room', '#1747c4', 1.5);
    a.position.set(R ? lv.x0 + 55 : cx, 6, R ? cz + 40 : lv.z1 - 55);
    g.add(a);
    const c = label('Kitchen', '#1747c4', 1.5);
    r.shape === 'steps'
      ? c.position.set(P[6][0] + 75, 6, r.a + 45)
      : c.position.set((P[6][0] + P[9][0]) / 2, 6, r.a * 0.5);
    g.add(c);
  }
  for (const z of gaps()) {
    const b = z.b,
      m = new T.Mesh(
        new T.BoxGeometry(b.x1 - b.x0, b.y1, b.z1 - b.z0),
        mat('#1747c4', 0, { transparent: true, opacity: 0.2, depthWrite: false }),
      );
    m.position.set((b.x0 + b.x1) / 2, b.y1 / 2, (b.z0 + b.z1) / 2);
    g.add(m);
    const t = label(r.gap + ' cm', '#1747c4');
    t.position.set(m.position.x, b.y1 + 10, m.position.z);
    g.add(t);
  }
  for (const m of S.marks) {
    const p = mpos(m),
      M = MARK[m.k],
      n = p.g.n,
      ry = Math.atan2(n[0], n[1]),
      on = m.id === msel && tab === 'marks',
      gp = new T.Group();
    gp.position.set(p.x + n[0] * 1.2, m.y, p.z + n[1] * 1.2);
    gp.rotation.y = ry;
    const bx = (w, h, d, y, mt) => {
      const o = new T.Mesh(new T.BoxGeometry(w, h, d), mt);
      o.position.y = y + h / 2;
      gp.add(o);
      return o;
    };
    if (m.h) {
      bx(m.w, m.h, 2, 0, mat(m.k === 'window' ? '#ffffff' : M[1]));
      if (m.k === 'window') {
        bx(m.w - 10, m.h - 10, 2.6, 5, mat('#a9d3ea', 0, { roughness: 0.1 }));
        bx(3, m.h - 8, 3.4, 4, mat('#ffffff'));
      }
      if (m.k === 'door') {
        const h = bx(3, 3, 8, m.h * 0.48, mat('#b9bdc0', 0, { metalness: 0.5 }));
        h.position.x = m.w / 2 - 8;
      }
      if (m.k === 'vent') for (let q = 1; q < 5; q++) bx(m.w - 4, 1.2, 2.8, (m.h * q) / 5, mat('#dfe6e6'));
      if (on) {
        const e = new T.LineSegments(
          new T.EdgesGeometry(new T.BoxGeometry(m.w + 3, m.h + 3, 5)),
          new T.LineBasicMaterial({ color: 0x1747c4, depthTest: false }),
        );
        e.position.y = m.h / 2;
        e.renderOrder = 21;
        gp.add(e);
      }
    } else {
      const o = new T.Mesh(
        new T.CylinderGeometry(on ? 8 : 5.5, on ? 8 : 5.5, 2, 24),
        new T.MeshBasicMaterial({ color: M[1], depthTest: false, transparent: true }),
      );
      o.rotation.x = Math.PI / 2;
      o.renderOrder = 18;
      o.userData.dot = 1;
      gp.add(o);
    }
    gp.traverse((o) => (o.userData.mk = m.id));
    g.add(gp);
    if (!m.h || on) {
      const t = label(m.name || M[0], on ? '#1747c4' : m.h ? '#444' : M[1], 0.8);
      t.position.set(p.x + n[0] * 4, m.y + (m.h || 6) + 9, p.z + n[1] * 4);
      g.add(t);
    }
  }
  {
    const c = new T.Mesh(new T.ShapeGeometry(sh), mat('#f4f2ee', 0, { side: T.DoubleSide, roughness: 1 }));
    c.rotation.x = Math.PI / 2;
    c.position.y = r.H;
    c.visible = walk;
    c.raycast = () => {};
    G.ceil = c;
    g.add(c);
  }
  G.rn.shadowMap.needsUpdate = true;
  G.sun.position.set(P[8][0] + 250, 650, -50);
  G.sun.target.position.set(
    r.shape === 'steps' ? P[4][0] : P[9][0] / 2,
    60,
    r.shape === 'steps' ? P[3][1] : P[9][1] / 2,
  );
  const reach = Math.max(450, Math.hypot(P[9][0], P[9][1]) * 0.8),
    sc = G.sun.shadow.camera;
  if (sc.right !== reach) {
    Object.assign(sc, { left: -reach, right: reach, top: reach, bottom: -reach });
    sc.updateProjectionMatrix();
  }
  paint();
}
