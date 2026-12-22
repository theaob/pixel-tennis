/**
 * Pixel-art UI skin. Draws the UI's frames, shot buttons, coins and little balls
 * as tiny pixel grids, turns them into SVG data URLs and publishes them as CSS
 * custom properties (--fr-* for 9-slice frames, --px-* for pictures).
 *
 * Frames are used with border-image: an image of (2k+1)x(2k+1) pixels whose k
 * outer rings become the border and whose centre pixel fills the inside. CSS
 * scales one art pixel to var(--u) screen pixels (see styles/theme.css), so all
 * the UI shares the chunky pixel size of the game and the app icon.
 *
 * Colours follow the icon (scripts/icon/generate.py): navy outline, court blue,
 * tennis-ball yellow.
 */

export const C = {
  ink: '#1b1530',
  paper: '#fff6dc',
  paperLo: '#e3d3a4',
  white: '#ffffff',
  shade: '#cfc6ad',
  ball: '#e4ff3a',
  ballLo: '#b0cc14',
  ballHi: '#f8ffbe',
  court: '#3a6fd6',
  navy: '#3a4480',
  navyLo: '#262d5c',
  navyHi: '#5f6bb0',
  board: '#232a52',
  boardHi: '#3b4579',
  boardLo: '#12102a',
  pink: '#ff4f8b',
  pinkLo: '#c2185b',
  pinkHi: '#ff9cbf',
  mint: '#3fe0a0',
  mintLo: '#1fae74',
  mintHi: '#a4f5d2',
  grey: '#8f8aa3',
  greyLo: '#635e78',
  greyHi: '#bdb9cc',
  cyan: '#3fd0ff',
  top: '#ff8a3d',
  slice: '#4f8bff',
  lob: '#b06bff',
  drop: '#3fe0a0',
};

/* ---------- pixel grids -> SVG ---------- */

/** Pixel grid (array of rows of colour strings or null) -> SVG markup, one rect per horizontal run. */
export function gridSvg(grid) {
  const h = grid.length;
  const w = grid[0].length;
  let rects = '';
  for (let y = 0; y < h; y++) {
    let x = 0;
    while (x < w) {
      const c = grid[y][x];
      let n = 1;
      while (x + n < w && grid[y][x + n] === c) n++;
      if (c) rects += `<rect x="${x}" y="${y}" width="${n}" height="1" fill="${c}"/>`;
      x += n;
    }
  }
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" ` +
    `shape-rendering="crispEdges">${rects}</svg>`
  );
}

export const svgUrl = (svg) => `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;

const blank = (w, h) => Array.from({ length: h }, () => Array(w).fill(null));

/* ---------- 9-slice frames ---------- */

/**
 * A frame for border-image. rings[i] is the colour of the i-th ring from the outside:
 * a colour string, or { t, b, l, r } for bevels (missing sides fall back to `c`).
 * `notch` cuts the corners diagonally (pixel-rounded), `fill` paints the centre
 * (null leaves it transparent). Returns the grid; its slice width is rings.length.
 */
export function frameGrid({ rings, notch = 1, fill = null }) {
  const k = rings.length;
  const n = 2 * k + 1;
  const g = blank(n, n);
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      const dx = Math.min(x, n - 1 - x);
      const dy = Math.min(y, n - 1 - y);
      if (dx + dy < notch) continue;
      const depth = Math.min(dx, dy, dx + dy - notch);
      if (depth >= k) {
        g[y][x] = fill;
        continue;
      }
      const ring = rings[depth];
      if (typeof ring === 'string') {
        g[y][x] = ring;
        continue;
      }
      // nearest edge decides the bevel side; ties go top, then bottom
      const d = { t: y, b: n - 1 - y, l: x, r: n - 1 - x };
      const m = Math.min(d.t, d.b, d.l, d.r);
      const side = ['t', 'b', 'l', 'r'].find((s) => d[s] === m);
      g[y][x] = ring[side] ?? ring.c ?? null;
    }
  }
  return g;
}

/** Raised key: outline, light top-left edge, thick dark bottom. */
const key = (fill, hi, lo) => ({
  rings: [C.ink, { t: hi, l: hi, b: lo, r: lo }, { c: fill, b: lo }],
  fill,
});
/** The same key pressed in: dark top-left edge, no thick bottom. */
const keyDown = (fill, lo) => ({
  rings: [C.ink, { t: lo, l: lo, c: fill }, fill],
  fill,
});
/** Flat plate with a soft bevel. */
const plate = (fill, hi, lo) => ({ rings: [C.ink, { t: hi, l: hi, b: lo, r: lo }], fill });
/** Outline-free tile with a dark bottom edge, for content on the dark menu ground. */
const tile = (fill, lo) => ({ rings: [{ c: fill, b: lo }], fill });

export const FRAMES = {
  btn: key(C.paper, C.white, C.paperLo),
  'btn-down': keyDown(C.paper, C.paperLo),
  // secondary buttons: navy keys, so the one yellow button on a screen stands out
  alt: key(C.navy, C.navyHi, C.navyLo),
  'alt-down': keyDown(C.navy, C.navyLo),
  big: key(C.ball, C.ballHi, C.ballLo),
  'big-down': keyDown(C.ball, C.ballLo),
  off: key(C.grey, C.greyHi, C.greyLo),
  mint: key(C.mint, C.mintHi, C.mintLo),
  'mint-down': keyDown(C.mint, C.mintLo),
  // pop-up card: paper with one bold outline; its title band takes the court colour
  card: { rings: [C.ink], notch: 1, fill: C.paper },
  tile: tile(C.paper, C.paperLo),
  'tile-on': tile(C.ball, C.ballLo),
  'tile-off': tile('#c9c6d6', '#a09cb4'),
  'tile-dark': tile(C.navy, C.navyLo),
  plate: plate(C.paper, C.white, C.paperLo),
  // stadium scoreboard
  board: plate(C.board, C.boardHi, C.boardLo),
  pink: plate(C.pink, C.pinkHi, C.pinkLo),
  // coach line: a white court line around a dark plate
  line: { rings: [C.ink, C.white], fill: 'rgba(27,21,48,0.88)' },
  eagle: { rings: [C.ink, C.cyan], fill: C.ink },
  cell: plate(C.white, C.white, C.shade),
  // outline only, for meters and progress dots whose colour comes from the CSS background
  outline: { rings: [C.ink] },
};

/* ---------- round things: balls, coins, rings ---------- */

/**
 * A d x d pixel ball with navy outline, shading and highlight; seam adds the two
 * tennis-ball arcs (same maths as the app icon's ball).
 */
export function ballGrid(d, { fill, lo, hi, seam = null, outline = C.ink }) {
  const g = blank(d, d);
  const r = d / 2 - 1;
  const cx = d / 2;
  const inside = (x, y) => (x + 0.5 - cx) ** 2 + (y + 0.5 - cx) ** 2 <= r * r;
  for (let y = 0; y < d; y++) {
    for (let x = 0; x < d; x++) {
      if (!inside(x, y)) {
        const edge = [
          [1, 0],
          [-1, 0],
          [0, 1],
          [0, -1],
        ].some(([i, j]) => inside(x + i, y + j));
        if (edge) g[y][x] = outline;
        continue;
      }
      const u = (x + 0.5 - cx) / r;
      const v = (y + 0.5 - cx) / r;
      let c = fill;
      if (u * 0.6 + v * 0.8 > 0.55) c = lo;
      if ((u + 0.45) ** 2 + (v + 0.45) ** 2 < 0.06) c = hi;
      if (seam) {
        const s1 = Math.abs(Math.hypot(u + 1.05, v - 1.05) - 0.95) < 0.11;
        const s2 = Math.abs(Math.hypot(u - 1.05, v + 1.05) - 0.95) < 0.11;
        if (s1 || s2) c = seam;
      }
      g[y][x] = c;
    }
  }
  return g;
}

/** A pixel ring (circle outline `w` pixels thick) for glow and "try me" marks; dashed skips every other arc. */
export function ringGrid(d, colour, { w = 2, dashed = false } = {}) {
  const g = blank(d, d);
  const c = d / 2;
  const R = d / 2;
  for (let y = 0; y < d; y++) {
    for (let x = 0; x < d; x++) {
      const dist = Math.hypot(x + 0.5 - c, y + 0.5 - c);
      if (dist > R || dist < R - w) continue;
      if (dashed) {
        const a = Math.atan2(y + 0.5 - c, x + 0.5 - c);
        if (Math.floor(((a + Math.PI) / (2 * Math.PI)) * 16) % 2) continue;
      }
      g[y][x] = colour;
    }
  }
  return g;
}

const BALLS = {
  top: { fill: C.top, lo: '#d35f14', hi: '#ffc39a' },
  slice: { fill: C.slice, lo: '#2f62d0', hi: '#a9c6ff' },
  lob: { fill: C.lob, lo: '#7f3fd4', hi: '#dcbcff' },
  drop: { fill: C.drop, lo: C.mintLo, hi: C.mintHi },
  super: { fill: C.pink, lo: C.pinkLo, hi: C.pinkHi },
  'super-off': { fill: '#6b6680', lo: '#4c4760', hi: '#8f8aa3' },
};

/** Mix two #rrggbb colours, t = 0..1 towards b. */
export function mix(a, b, t) {
  const p = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
  const [x, y] = [p(a), p(b)];
  return (
    '#' +
    x
      .map((v, i) =>
        Math.round(v + (y[i] - v) * t)
          .toString(16)
          .padStart(2, '0'),
      )
      .join('')
  );
}

/** Every skin image as CSS custom property name -> url(...) value. */
export function skinVars() {
  const v = {};
  for (const [name, spec] of Object.entries(FRAMES)) v['--fr-' + name] = svgUrl(gridSvg(frameGrid(spec)));
  // shot pad: coloured tennis balls with a faint seam
  for (const [name, s] of Object.entries(BALLS))
    v['--px-sb-' + name] = svgUrl(gridSvg(ballGrid(22, { ...s, seam: mix(s.fill, C.white, 0.5) })));
  const ball = { fill: C.ball, lo: C.ballLo, hi: C.ballHi, seam: C.white };
  // tiny counters have no room for a seam; icons and the stick knob do
  v['--px-ball'] = svgUrl(gridSvg(ballGrid(8, { ...ball, seam: null })));
  v['--px-ball-icon'] = svgUrl(gridSvg(ballGrid(12, ball)));
  v['--px-ball-big'] = svgUrl(gridSvg(ballGrid(22, ball)));
  v['--px-ball-off'] = svgUrl(gridSvg(ballGrid(8, { fill: '#d9d2bd', lo: '#aaa08a', hi: C.white })));
  v['--px-coin'] = svgUrl(gridSvg(ballGrid(8, { fill: '#ffc21a', lo: '#d68a00', hi: '#fff0a0' })));
  // glow rings around shot buttons: 26 art pixels = button + 2 pixels each side
  v['--px-ring-hot'] = svgUrl(gridSvg(ringGrid(26, C.ball, { w: 1 })));
  v['--px-ring-armed'] = svgUrl(gridSvg(ringGrid(26, C.white, { w: 1 })));
  v['--px-ring-try'] = svgUrl(gridSvg(ringGrid(26, C.white, { w: 1, dashed: true })));
  v['--px-stick'] = svgUrl(gridSvg(ringGrid(22, 'rgba(255,255,255,0.85)', { w: 1 })));
  return v;
}

/** WCAG contrast of white text on a #rrggbb colour. */
export function whiteContrast(c) {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const v = parseInt(c.slice(i, i + 2), 16) / 255;
    return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  });
  return 1.05 / (0.2126 * r + 0.7152 * g + 0.0722 * b + 0.05);
}

/** A court colour made dark enough for white text (4.5:1). */
export function accentOf(court) {
  let c = court;
  for (let t = 0.04; whiteContrast(c) < 4.5 && t < 1; t += 0.04) c = mix(court, C.ink, t);
  return c;
}

/** Tint the menus with the next tournament's court: title bars, bars and highlights. */
export function setAccent(court, root = document.documentElement) {
  const c = accentOf(court);
  root.style.setProperty('--court', c);
  root.style.setProperty('--court-lo', mix(c, C.ink, 0.35));
}

/** Publish the skin on :root. Call once at boot, before the first screen shows. */
export function applySkin(root = document.documentElement) {
  for (const [k, val] of Object.entries(skinVars())) root.style.setProperty(k, val);
}
