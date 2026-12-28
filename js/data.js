const $ = (i) => document.getElementById(i),
  KEY = 'kitchen-planner-1',
  R2 = (v) => Math.round(v * 10) / 10;
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => '&#' + c.charCodeAt(0) + ';');

/* ---------- data: all sizes in cm. Plan axes: x to the right, z down, like the paper sketch ---------- */
const FIN = {
  walnut: ['Walnut', '#4b3024', 1],
  oak: ['Oak', '#c9a36f', 1],
  brown: ['Brown wood', '#6d4426', 1],
  beige: ['Beige', '#a89a86'],
  white: ['White', '#f4f3f0'],
  grey: ['Grey', '#8b8d8f'],
  black: ['Black', '#2a2a2b'],
  sage: ['Sage', '#8a9a80'],
  blue: ['Blue', '#38557d'],
  steel: ['Steel', '#b9bdc0'],
};
const TOPS = {
  white: ['White', '#f3f2ee'],
  cream: ['Cream stone', '#dcd6c4'],
  grey: ['Grey stone', '#8d8c89'],
  black: ['Black', '#2d2c2c'],
  oak: ['Oak', '#b98f5a', 1],
};
const FLOORS = {
  dark: ['Dark wood', '#5a3420', 1],
  oak: ['Oak', '#b88d5c', 1],
  tile: ['Light tile', '#cfcac2'],
  grey: ['Grey tile', '#8c8b88'],
};
const CAT = {
  // name,w,d,h,from floor,finish,wall mounted
  base: ['Base cabinet', 60, 60, 90, 0, 'walnut'],
  drawers: ['Drawer cabinet', 60, 60, 90, 0, 'walnut'],
  upper: ['Wall cabinet', 60, 35, 75, 145, 'oak', 1],
  dish: ['Dish-drying cabinet', 55, 35, 95, 145, 'brown', 1],
  tall: ['Tall cabinet', 60, 60, 220, 0, 'beige'],
  oven: ['Tall oven unit', 60, 60, 220, 0, 'beige'],
  cooker: ['Cooker', 60, 60, 90, 0, 'white'],
  hood: ['Hood', 60, 50, 75, 165, 'steel', 1],
  sink: ['Sink', 75, 48, 2, 90, 'steel'],
  fridge: ['Fridge', 60, 65, 185, 0, 'white'],
  washer: ['Washing machine', 60, 58, 86, 0, 'white'],
  dw: ['Dishwasher', 60, 60, 90, 0, 'white'],
  under: ['Built-in oven cabinet', 60, 60, 90, 0, 'walnut'],
  hob: ['Built-in hob', 60, 52, 1.5, 90, 'black'],
  micro: ['Microwave', 50, 38, 28, 90, 'steel'],
  table: ['Table', 120, 75, 75, 0, 'oak'],
  chair: ['Chair', 42, 45, 85, 0, 'oak'],
  stool: ['Bar stool', 38, 38, 68, 0, 'oak'],
  shelf: ['Wall shelf', 80, 25, 4, 150, 'oak', 1],
  sofa: ['Sofa', 180, 85, 80, 0, 'grey'],
  tv: ['TV stand', 140, 40, 45, 0, 'oak'],
};
// one entry per category: name, then variations as [name, type, changes]
const CATS = {
  drawers: [
    'Drawers',
    [
      ['Two deep drawers', 'drawers', { w: 60, dr: 2, lay: 'eq' }],
      ['Three drawers', 'drawers', { w: 60, dr: 3, lay: 'deep' }],
      ['Four equal drawers', 'drawers', { w: 45, dr: 4, lay: 'eq' }],
      ['Wide pan drawers', 'drawers', { w: 90, dr: 2, lay: 'deep' }],
      ['Narrow drawers', 'drawers', { w: 30, dr: 4, lay: 'eq' }],
      ['Drawer over doors', 'base', { w: 80, fr: 'mix', dr: 1, do: 2 }],
    ],
  ],
  base: [
    'Base cabinets',
    [
      ['One door', 'base', { w: 45, do: 1 }],
      ['Two doors', 'base', { w: 80, do: 2 }],
      ['Open shelves', 'base', { w: 40, fr: 'open', sh: 2 }],
      ['Glass doors', 'base', { w: 80, fr: 'glass', do: 2 }],
      ['Bottle pull-out', 'drawers', { w: 20, dr: 1 }],
      ['Island with drawers', 'drawers', { w: 120, d: 80, dr: 3, free: 1 }],
    ],
  ],
  wall: [
    'Wall cabinets',
    [
      ['One door', 'upper', { w: 45, do: 1 }],
      ['Two doors', 'upper', { w: 80, do: 2 }],
      ['Glass doors', 'upper', { w: 80, fr: 'glass', do: 2 }],
      ['Lift-up door', 'upper', { w: 80, h: 40, y: 180, fr: 'flap' }],
      ['Open shelves', 'upper', { w: 60, fr: 'open', sh: 2 }],
      ['Dish-drying', 'dish', {}],
      ['Single shelf', 'shelf', {}],
    ],
  ],
  tall: [
    'Tall cabinets',
    [
      ['Larder', 'tall', { do: 1 }],
      ['Two-door larder', 'tall', { w: 80, do: 2 }],
      ['Larder with drawers', 'tall', { fr: 'mix', dr: 3, do: 1 }],
      ['Glass display', 'tall', { fr: 'glass', do: 1 }],
      ['Open shelving', 'tall', { w: 50, d: 40, fr: 'open', sh: 5 }],
    ],
  ],
  cook: [
    'Cookers and ovens',
    [
      ['Electric cooker', 'cooker', { sv: 'electric' }],
      ['Gas cooker', 'cooker', { sv: 'gas' }],
      ['Electric hob', 'hob', { sv: 'electric' }],
      ['Gas hob', 'hob', { sv: 'gas' }],
      ['Oven under worktop', 'under', {}],
      ['Tall unit, one oven', 'oven', { sv: 'one' }],
      ['Tall unit, oven and microwave', 'oven', { sv: 'two' }],
      ['Microwave', 'micro', {}],
    ],
  ],
  hood: [
    'Hoods',
    [
      ['Chimney', 'hood', { sv: 'chimney' }],
      ['Angled glass', 'hood', { sv: 'angled', d: 40 }],
      ['Slim, under a cabinet', 'hood', { sv: 'slim', h: 12 }],
    ],
  ],
  sink: [
    'Sinks',
    [
      ['Single bowl', 'sink', { sv: 'one', w: 55 }],
      ['One and a half bowls', 'sink', { sv: 'half', w: 75 }],
      ['Double bowl', 'sink', { sv: 'double', w: 80 }],
      ['Bowl with drainer', 'sink', { sv: 'drain', w: 85 }],
    ],
  ],
  fridge: [
    'Fridges',
    [
      ['Freezer below', 'fridge', { sv: 'below' }],
      ['Freezer on top', 'fridge', { sv: 'top', h: 170 }],
      ['One door', 'fridge', { sv: 'one' }],
      ['Side by side', 'fridge', { sv: 'side', w: 91, d: 70, h: 178 }],
      ['Under-counter', 'fridge', { sv: 'one', w: 55, d: 58, h: 85 }],
    ],
  ],
  wash: [
    'Washing',
    [
      ['Dishwasher 60', 'dw', {}],
      ['Slim dishwasher 45', 'dw', { w: 45 }],
      ['Washing machine', 'washer', {}],
      ['Slim washing machine', 'washer', { d: 45 }],
    ],
  ],
  seat: [
    'Table and seats',
    [
      ['Dining table', 'table', {}],
      ['Small table', 'table', { w: 80, d: 80 }],
      ['Round table', 'table', { w: 90, d: 90, sv: 'round' }],
      ['Chair', 'chair', {}],
      ['Bar stool', 'stool', {}],
    ],
  ],
  living: [
    'Living room',
    [
      ['Sofa, two seats', 'sofa', { w: 150 }],
      ['Sofa, three seats', 'sofa', { w: 210 }],
      ['Armchair', 'sofa', { w: 85 }],
      ['Coffee table', 'table', { w: 100, d: 60, h: 42 }],
      ['TV stand', 'tv', {}],
    ],
  ],
};
const FR = {
  doors: 'Doors',
  drawers: 'Drawers',
  mix: 'Drawers and doors',
  glass: 'Glass doors',
  open: 'Open shelves',
  flap: 'Lift-up door',
};
const FRS = {
  base: ['doors', 'drawers', 'mix', 'glass', 'open'],
  drawers: ['drawers', 'mix', 'doors', 'glass', 'open'],
  upper: ['doors', 'glass', 'flap', 'open'],
  tall: ['doors', 'mix', 'glass', 'open'],
};
const STY = {
  cooker: { electric: 'Electric', gas: 'Gas' },
  hob: { electric: 'Electric', gas: 'Gas' },
  oven: { two: 'Oven and microwave', one: 'One oven' },
  hood: { chimney: 'Chimney', angled: 'Angled glass', slim: 'Slim' },
  sink: { half: 'One and a half bowls', one: 'Single bowl', double: 'Double bowl', drain: 'With drainer' },
  fridge: { below: 'Freezer below', top: 'Freezer on top', one: 'One door', side: 'Side by side' },
  table: { rect: 'Rectangular', round: 'Round' },
};
const HS = { bar: 'Bars', knob: 'Knobs', none: 'No handles' },
  HC = { steel: ['Steel', '#b9bdc0'], black: ['Black', '#2a2a2b'], brass: ['Brass', '#b08a45'] };
const ONTOP = { sink: 1, hob: 1, micro: 1 },
  FREE = { table: 1, chair: 1, stool: 1, sofa: 1, tv: 1 },
  CAB = { base: 1, drawers: 1, upper: 1, tall: 1, dish: 1, oven: 1, under: 1 };
const front = (i) => (FRS[i.type] ? (FRS[i.type].includes(i.fr) ? i.fr : FRS[i.type][0]) : ''),
  style = (i) => (STY[i.type] ? (STY[i.type][i.sv] ? i.sv : Object.keys(STY[i.type])[0]) : '');
const cnt = {
  dr: (i) => i.dr || (front(i) === 'mix' ? 1 : 2),
  do: (i) => i.do || Math.max(1, Math.ceil((i.w - 1) / 60)),
  sh: (i) => i.sh || 2,
};
const DIM = [
  ['a', 'Side recess, back wall', 210],
  ['b', 'Recess depth', 108.5],
  ['c', 'Wall beside the recess', 154.5],
  ['d', 'Corner niche wall', 81],
  ['e', 'Vent box, short side', 55],
  ['f', 'Vent box, front', 68.5],
  ['g', 'Step before cooker wall', 64],
  ['h', 'Cooker wall, measured', 141],
  ['ext', 'Cooker wall, dashed part', 80],
];
// room shapes: which of the walls above are used, their names and a typical length for the drawing
const SHAPES = {
  rect: {
    name: 'Straight walls',
    walls: [
      ['a', 'Left wall', 300],
      ['h', 'Bottom wall', 400],
    ],
  },
  step: {
    name: 'One step or column',
    walls: [
      ['a', 'Left wall', 200],
      ['b', 'Step, across', 70],
      ['c', 'Step, down', 100],
      ['h', 'Bottom wall', 300],
    ],
  },
  steps: { name: 'Several steps', walls: DIM.map((d) => [d[0], d[1], d[2]]) },
};
const shapeWalls = () => SHAPES[S.room.shape].walls;
// wall number (0-10) to its name; 9 and 10 are the right and top sides
const wallName = (j) =>
  j === 9
    ? 'Right wall'
    : j === 10
      ? 'Top wall'
      : (shapeWalls().find((w) => w[0] === DIM[j][0]) || DIM[j])[1].replace(', measured', '');
const room0 = () => ({
  ...Object.fromEntries(DIM.map((d) => [d[0], d[2]])),
  H: 292.5,
  beam: true,
  beamY: 249,
  beamW: 45,
});
const MARK = {
  water: ['Water pipe', '#1f7fd1', 0, 0, 50, 4],
  drain: ['Drain', '#7a5a3c', 0, 0, 30, 4],
  gas: ['Gas pipe', '#d9a900', 0, 0, 60, 7],
  elec: ['Cooker power', '#c8321f', 0, 0, 40, 7],
  socket: ['Socket', '#2a2a2b', 0, 0, 110, 7],
  switch: ['Light switch', '#7b7f86', 0, 0, 100, 0],
  vent: ['Air vent', '#4f7780', 15, 15, 230, 3],
  window: ['Window', '#8fc3e0', 120, 130, 90, 0],
  door: ['Door', '#a9825a', 80, 205, 0, 0],
};
const SIDE = { right: 'Right side', left: 'Left side', front: 'In front', back: 'Behind' },
  LIV = { right: 'Right of the kitchen', top: 'Opposite the kitchen', none: 'No living area' };
const UNIT = {
  fixed: 'Fixed amount',
  worktop: 'Per metre of worktop',
  cabinets: 'Per metre of cabinets',
  fronts: 'Per m² of cabinet fronts',
  floor: 'Per m² of kitchen floor',
  percent: 'Percent of units total',
  own: 'My own quantity or formula',
};
const str = (v, l = 80) => (typeof v === 'string' ? v.slice(0, l) : ''),
  fin = (v, d, a, b) => (Number.isFinite(v) ? Math.min(b, Math.max(a, v)) : d);
function norm(s) {
  const r = s.room;
  if (!SHAPES[r.shape]) r.shape = 'steps';
  if (r.beamX !== undefined && !Number.isFinite(r.beamX)) delete r.beamX;
  r.gap = fin(r.gap, 22, 0, 200);
  if (!SIDE[r.gapSide]) r.gapSide = 'right';
  r.live = fin(r.live, 250, 50, 900);
  if (!LIV[r.liveSide]) r.liveSide = 'right';
  r.wr = r.wr === true && r.liveSide !== 'right';
  r.wt = r.wt === true && r.liveSide !== 'top';
  s.marks = (Array.isArray(s.marks) ? s.marks : [])
    .filter(
      (m) =>
        m &&
        MARK[m.k] &&
        Number.isInteger(m.s) &&
        m.s >= 0 &&
        m.s < 11 &&
        ['id', 't', 'y', 'w', 'h'].every((k) => Number.isFinite(m[k])),
    )
    .map((m) => ({ ...m, name: str(m.name) }));
  s.lines = (
    Array.isArray(s.lines)
      ? s.lines
      : [
          { n: 'Worktop', u: 'worktop' },
          { n: 'Delivery', u: 'fixed' },
          { n: 'Installation', u: 'percent' },
        ]
  )
    .filter((l) => l && typeof l === 'object')
    .map((l) => ({ n: str(l.n), u: UNIT[l.u] ? l.u : 'fixed', q: str(l.q), r: str(l.r) }));
  s.cur = typeof s.cur === 'string' ? s.cur.slice(0, 8) : 'UZS';
  s.bud = str(s.bud);
  if (!s.appl || typeof s.appl !== 'object' || Array.isArray(s.appl)) s.appl = {};
  for (const i of s.items) {
    i.name = str(i.name) || CAT[i.type][0];
    if (i.px !== undefined) i.px = str(i.px);
    if (i.model !== undefined) i.model = str(i.model);
  }
  return s;
}
const pts = (r) => {
  const p = [[0, 0]],
    go = (x, z) => {
      const l = p[p.length - 1];
      p.push([l[0] + x, l[1] + z]);
    };
  go(0, r.a);
  go(r.b, 0);
  go(0, r.c);
  go(r.d, 0);
  go(0, r.e);
  go(r.f, 0);
  go(0, r.g);
  go(r.h, 0);
  go(r.ext, 0);
  return p;
};
let n = 1;
const mk = (type, x, z, rot, o = {}) => {
  const c = CAT[type];
  return { id: n++, type, name: c[0], w: c[1], d: c[2], h: c[3], y: c[4], fin: c[5], x, z, rot, ...o };
};
function layout(r) {
  n = 1;
  const P = pts(r),
    nx = r.b,
    ny = P[3][1],
    sx = P[4][0],
    vz = P[5][1],
    fx = P[6][0],
    cz = P[7][1],
    iz = ny - 60;
  return [
    mk('fridge', 37.5, r.a - 35, 90),
    mk('base', nx + 30, (r.a + iz) / 2, 90, { name: 'Base in old fridge place', w: R2(iz - r.a) }),
    mk('base', nx + r.d / 2, ny - 30, 180, { name: 'Corner base', w: r.d }),
    mk('drawers', sx + r.f / 2, vz - 30, 90, { name: 'Sink drawers, wide', w: 60, d: r.f }),
    mk('drawers', sx + r.f / 2, (vz - 60 + iz) / 2, 90, { name: 'Sink drawers, narrow', w: R2(vz - 60 - iz), d: r.f }),
    mk('sink', sx + r.f / 2 + 2, vz - 62, 90),
    mk('dish', sx + 17.5, vz - 45, 90, { w: 90 }),
    mk('base', fx + 10, cz - 30, 180, { name: 'Narrow base', w: 20, fin: 'beige', top: 'cream' }),
    mk('cooker', fx + 50, cz - 30, 180),
    mk('hood', fx + 50, cz - 25, 180),
    mk('upper', fx + 10, cz - 32, 90, { name: 'Cabinet beside hood', d: 20 }),
    mk('drawers', fx + 100, cz - 30, 180, { name: 'Base by cooker', w: 40, fin: 'beige', top: 'cream' }),
    mk('oven', fx + 150, cz - 30, 180),
  ];
}
let S,
  sel = 0,
  tab = 'units',
  view = 3,
  last,
  U = [],
  D = [],
  hl = -1;
// the example kitchen
const fresh = () => {
  const room = room0();
  return { v: 1, demo: true, room, top: 'white', floor: 'dark', items: layout(room) };
};
// still the demo room, also in designs saved before the demo had its own flag
const isDemo = () => S.demo === true || (S.room.shape === 'steps' && DIM.every((d) => S.room[d[0]] === d[2]));
const emptyDesign = (room) => ({
  v: 1,
  room: { gap: 0, ...room },
  top: 'white',
  floor: 'oak',
  items: [],
  marks: [],
  cur: S && S.cur ? S.cur : 'UZS',
});
const ok = (s) =>
  s &&
  s.v === 1 &&
  s.room &&
  Array.isArray(s.items) &&
  s.items.every(
    (i) => CAT[i.type] && FIN[i.fin] && ['x', 'z', 'w', 'd', 'h', 'y', 'rot', 'id'].every((k) => Number.isFinite(i[k])),
  ) &&
  [...DIM.map((d) => d[0]), 'H', 'beamY', 'beamW'].every((k) => Number.isFinite(s.room[k])) &&
  TOPS[s.top] &&
  FLOORS[s.floor];
const use = (s) => {
  S = norm(s);
  n = Math.max(0, ...S.items.map((i) => i.id)) + 1;
  if (!S.items.some((i) => i.id === sel)) sel = 0;
};
const cur = () => S.items.find((i) => i.id === sel);
function save() {
  try {
    localStorage.setItem(KEY, last);
  } catch {}
}
function commit() {
  const j = JSON.stringify(S);
  if (j !== last) {
    U.push(last);
    if (U.length > 80) U.shift();
    D = [];
    last = j;
    save();
  }
  btns();
}
function btns() {
  $('undo').disabled = !U.length;
  $('redo').disabled = !D.length;
  $('save').textContent = saved() ? 'Saved' : 'Save';
  $('save').classList.toggle('done', !!saved());
}
const step = (a, b) => {
  if (!a.length) return;
  b.push(last);
  last = a.pop();
  use(JSON.parse(last));
  save();
  all();
};
$('undo').onclick = () => step(U, D);
$('redo').onclick = () => step(D, U);
