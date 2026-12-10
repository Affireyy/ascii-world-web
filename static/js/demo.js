// A small in-browser version of Ascii World: five wallpapers, the same menu, the same options.
// Everything is drawn as text on a canvas at 12 frames a second. Nothing is stored or sent.
(() => {
  'use strict';
  const CW = 9, CH = 16, STEP = 1000 / 12;
  const R = (a, b) => a + Math.random() * (b - a);
  const RI = (a, b) => Math.floor(R(a, b + 1));
  const pick = a => a[Math.floor(Math.random() * a.length)];
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const hash = (x, y, s = 0) => { let n = (x * 374761393 + y * 668265263 + s * 1442695041) | 0; n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) % 100000; };

  // ------------------------------------------------------------------ grid
  class Grid {
    constructor(cols, rows) { this.cols = cols; this.rows = rows; this.ch = new Array(cols * rows).fill(' '); this.co = new Array(cols * rows).fill(''); }
    clear() { this.ch.fill(' '); }
    // Row 0 stays empty: nothing sits under the menu bar.
    put(x, y, c, col) {
      x = Math.round(x); y = Math.round(y);
      if (x < 0 || x >= this.cols || y < 1 || y >= this.rows || c === ' ') return;
      const i = y * this.cols + x; this.ch[i] = c; this.co[i] = col;
    }
    text(x, y, s, col) { for (let i = 0; i < s.length; i++) this.put(x + i, y, s[i], col); }
    empty(x, y) { x = Math.round(x); y = Math.round(y); return x >= 0 && x < this.cols && y >= 0 && y < this.rows && this.ch[y * this.cols + x] === ' '; }
  }

  // ------------------------------------------------------------------ petal drift
  function petalScene(cols, rows) {
    const PAL = {
      Sakura: ['#ff5c8a', '#ffc2d9', '#ff8fd8', '#f8f7ff'], Gold: ['#ffe066', '#ff9f43', '#ffc300', '#fff1a8'],
      Ice: ['#6ec6ff', '#bde0fe', '#4cc9f0', '#f8f7ff'], Rainbow: ['#ff5c8a', '#ff9f43', '#ffe066', '#6ec6ff', '#c77dff', '#6bcb5a']
    };
    let pal = PAL.Sakura, t = 0, wind = 0;
    const make = init => { const near = Math.random() < .4; return { x: R(-8, cols), y: init ? R(1, rows) : R(-3, 1), v: near ? R(2.4, 3.8) : R(1.1, 1.9), ph: R(0, 6.28), near, f: R(0, 4), c: Math.random() }; };
    const ps = Array.from({ length: Math.max(18, cols * rows / 50 | 0) }, () => make(true));
    return {
      options: Object.keys(PAL), sky: false,
      setOption(o) { if (PAL[o]) pal = PAL[o]; },
      step(dt) {
        t += dt; wind = Math.sin(t * .45) * 2.6 + Math.sin(t * 1.3) * .6;
        for (const p of ps) {
          p.y += p.v * dt; p.f += dt * 3;
          p.x += (wind * (p.near ? 1.5 : .8) + Math.sin(t * 2 + p.ph) * .8) * dt * 2;
          if (p.y >= rows || p.x > cols + 6 || p.x < -14) { Object.assign(p, make(false)); p.x = wind > 0 ? R(-12, cols * .6) : R(cols * .4, cols + 8); }
        }
      },
      draw(g) {
        for (const p of ps) {
          const col = pal[Math.floor(p.c * pal.length)];
          if (p.near) g.text(p.x, p.y, ['(@', '@)', '~*', '*~'][Math.floor(p.f) % 4], col);
          else g.put(p.x, p.y, '*o~"`'[Math.floor(p.f + p.c * 5) % 5], col);
        }
      }
    };
  }

  // ------------------------------------------------------------------ rainstorm
  function rainScene(cols, rows) {
    const PAL = { Steel: ['#9fb4d6', '#7f93b8'], Teal: ['#4cc9f0', '#2ec4b6'], Violet: ['#c77dff', '#9b7bd6'] };
    let pal = PAL.Steel, t = 0, wind = 1, bolt = null, next = R(2, 4);
    const sc = { flash: 0 };
    const drops = Array.from({ length: Math.max(40, cols * rows / 14 | 0) }, () => ({ x: R(-10, cols), y: R(0, rows), v: R(14, 26), c: Math.random() < .5 ? 0 : 1 }));
    function makeBolt() {
      const cells = []; const ground = Math.floor(rows * .82);
      const trace = (x, y, depth) => {
        while (y < ground) {
          const dx = RI(-1, 1); x += dx; y += 1;
          cells.push({ x, y, ch: dx === 0 ? '|' : dx > 0 ? '\\' : '/' });
          if (depth < 2 && Math.random() < .09) trace(x, y, depth + 1);
          if (depth > 0 && Math.random() < .08) break;
        }
      };
      trace(RI(cols * .15, cols * .85), 1, 0);
      return { cells, age: 0 };
    }
    return {
      options: Object.keys(PAL), sky: false, get flash() { return sc.flash; },
      setOption(o) { if (PAL[o]) pal = PAL[o]; },
      step(dt) {
        t += dt; wind = Math.sin(t * .3) * 1.1 + 1.2;
        for (const d of drops) { d.y += d.v * dt; d.x += wind * d.v * .12 * dt * 6 / 6; if (d.y >= rows) { d.y = R(-3, 0); d.x = R(-12, cols); } if (d.x >= cols + 2) d.x = R(-14, 0); }
        next -= dt;
        if (next <= 0) { bolt = makeBolt(); sc.flash = 1; next = R(3, 7); }
        if (bolt) { bolt.age += dt; if (bolt.age > .6) bolt = null; }
        sc.flash = Math.max(0, sc.flash - dt * 3.5);
      },
      draw(g) {
        const slant = wind > .6 ? '\\' : wind < -.6 ? '/' : '|';
        for (const d of drops) g.put(d.x, d.y, slant, pal[d.c]);
        if (bolt) {
          const shown = Math.min(bolt.cells.length, Math.ceil(bolt.age / .22 * bolt.cells.length));
          for (let i = 0; i < shown; i++) { const c = bolt.cells[i]; g.put(c.x, c.y, c.ch, bolt.age < .4 ? '#ffffff' : '#c9d6ff'); }
        }
      }
    };
  }

  // ------------------------------------------------------------------ starry sky
  function starsScene(cols, rows) {
    const PAL = {
      Classic: ['#ffffff', '#cfd8ff', '#fff1a8'], 'Ice Blue': ['#bde0fe', '#6ec6ff', '#e6f4ff'], Golden: ['#ffe066', '#ffc300', '#fff1a8'],
      Aurora: ['#80ed99', '#4cc9f0', '#c77dff'], Rose: ['#ffc2d9', '#ff8fd8', '#ff5c8a'],
      Confetti: ['#ff5c8a', '#ffe066', '#6ec6ff', '#80ed99', '#c77dff', '#ff9f43']
    };
    let name = 'Classic', pal = PAL.Classic, t = 0, nextShoot = R(1, 3);
    const stars = Array.from({ length: Math.max(30, cols * rows / 12 | 0) }, () => ({ x: R(0, cols), y: R(1, rows), ph: R(0, 6.28), sp: R(.6, 2.4), size: RI(0, 9), c: Math.random() }));
    const band = [];
    for (let x = 0; x < cols; x++) for (let y = 1; y < rows; y++) {
      const line = rows * .85 - x * (rows / cols) * .75, d = Math.abs(y - line);
      if (d < rows * .16 && hash(x, y, 3) % 100 < 60 * (1 - d / (rows * .16))) band.push({ x, y, ch: hash(x, y, 4) % 3 ? '.' : ':' });
    }
    const shooters = [];
    return {
      options: Object.keys(PAL), sky: false,
      setOption(o) { if (PAL[o]) { pal = PAL[o]; name = o; } },
      step(dt) {
        t += dt; nextShoot -= dt;
        if (nextShoot <= 0) { const vx = R(28, 42); shooters.push({ x: R(0, cols * .6), y: R(1, rows * .35), vx, vy: vx * R(.25, .45), age: 0 }); nextShoot = R(2, 6); }
        for (const s of shooters) { s.x += s.vx * dt; s.y += s.vy * dt; s.age += dt; }
        while (shooters.length && (shooters[0].age > 1.2 || shooters[0].x > cols + 8)) shooters.shift();
      },
      draw(g) {
        const dim = name === 'Aurora' ? '#3a4a78' : '#46507a';
        for (const b of band) g.put(b.x, b.y, b.ch, dim);
        if (name === 'Aurora') {
          for (let x = 0; x < cols; x++) {
            const mid = rows * .32 + Math.sin(x * .09 + t * .6) * 4 + Math.sin(x * .031 - t * .3) * 3, h = 5 + Math.sin(x * .2 + t) * 2;
            for (let k = 0; k < h; k++) g.put(x, mid + k, k > h - 2 ? ':' : '|', pal[(k + Math.floor(x / 9)) % pal.length] + (k > h - 3 ? '' : ''));
          }
        }
        for (const s of stars) {
          const v = Math.sin(t * s.sp + s.ph); if (v < -.55) continue;
          const col = pal[Math.floor(s.c * pal.length)];
          g.put(s.x, s.y, s.size >= 8 ? (v > .3 ? '*' : '+') : s.size >= 5 ? '*' : s.size >= 2 ? '+' : '.', col);
        }
        for (const s of shooters) {
          g.put(s.x, s.y, '*', '#ffffff');
          for (let k = 1; k < 7; k++) g.put(s.x - s.vx * .03 * k, s.y - s.vy * .03 * k, k < 3 ? '-' : '.', k < 3 ? '#e6ecff' : '#8c97c8');
        }
      }
    };
  }

  // ------------------------------------------------------------------ christmas
  function christmasScene(cols, rows) {
    const SKYC = {
      day: { snow: '#f8fbff', shade: '#c9dcf0', hill: '#a9c6e4', hill2: '#d0e2f4', win: '#f3e7c8', pine: '#2a8a55' },
      dusk: { snow: '#f3dde8', shade: '#c4a3c2', hill: '#6a4f7e', hill2: '#aa8cb4', win: '#ffd27a', pine: '#1f5a4a' },
      night: { snow: '#d6e4fa', shade: '#9cb2d8', hill: '#2c3c6a', hill2: '#52689a', win: '#ffd27a', pine: '#14532f' }
    };
    const BULB = ['#e63946', '#ff8a1f', '#ffd24a', '#4ade80', '#4ca3ff', '#b565ff', '#ffe4b0', '#d8eeff'];
    const dimBulb = c => c + '55';
    let sky = 'night', lights = 'Multicolor', t = 0, cycle = 0, celebrated = false;
    const gy = rows - Math.max(3, rows / 6 | 0);
    const base = new Grid(cols, rows);             // scenery that never moves (colors may be sky keys)
    const col = k => (SKYC[sky] && SKYC[sky][k]) || k;
    const b = (x, y, c, k) => base.put(x, y, c, k);
    const bulbs = [], wireBulbs = [], windows = [];
    const unit = rows >= 40 ? 2 : 1;

    // hills and a far line of pines
    const far = [];
    for (let x = 0; x < cols; x++) {
      far[x] = Math.round(gy - 3 - rows * .12 - 2 * Math.sin(x * .05 + 1) - 1.4 * Math.sin(x * .13));
      for (let y = far[x]; y < gy; y++) b(x, y, y === far[x] ? '~' : ':.;'[hash(x, y, 4) % 3], 'hill');
    }
    for (let x = 1; x < cols; x += 2 + hash(x, 1, 7) % 3) {
      const h = 3 + hash(x, 2, 7) % 3 + (unit - 1) * 2;
      for (let i = 0; i < h; i++) for (let dx = -(i >> 1); dx <= (i >> 1); dx++) b(x + dx, far[x] + 1 - h + i, i === 0 ? '*' : '^', i === 0 ? 'snow' : 'pine');
    }
    for (let x = 0; x < cols; x++) {
      const nt = Math.round(gy - 2 - unit - 1.5 * Math.sin(x * .09 + 4) - Math.sin(x * .27));
      for (let y = nt; y < gy; y++) b(x, y, y === nt ? '^' : '.,.\''[hash(x, y, 5) % 4], 'hill2');
    }
    // snowy ground and a path
    for (let y = gy; y < rows; y++) for (let x = 0; x < cols; x++) b(x, y, ".,'`.,:"[hash(x, y, 5) % 7], hash(x, y, 6) % 9 === 0 ? 'shade' : 'snow');

    // cottage
    const hw = clamp(cols * .2 | 0, 12, 30), hx = Math.max(hw / 2 + 2 | 0, cols * .14 | 0), x0 = hx - (hw >> 1), x1 = x0 + hw - 1;
    const wh = clamp(rows * .18 | 0, 4, 8), wt = gy - wh + 1;
    for (let y = wt; y <= gy; y++) for (let x = x0; x <= x1; x++) b(x, y, (y % 2 === 0 && (x + (y >> 1) % 2 * 2) % 4 === 0) ? '=' : '#', '#b0553a');
    const rh = Math.max(3, hw >> 2), span = (hw >> 1) + 1;
    for (let i = 0; i < rh; i++) { const half = span - Math.floor(i * span / rh); for (let x = hx - half; x <= hx + half; x++) b(x, wt - 1 - i, '=~-'[(x + i) % 3], 'snow'); }
    const cx = hx + (hw >> 2);
    for (let y = wt - rh - 3; y < wt - rh + 1; y++) { b(cx, y, '#', '#a8452f'); b(cx + 1, y, '#', '#7c3023'); }
    b(cx, wt - rh - 4, '"', 'snow'); b(cx + 1, wt - rh - 4, '"', 'snow');
    const chim = { x: cx + .5, y: wt - rh - 5 };
    for (let y = gy - Math.min(wh - 1, 3) + 1; y <= gy; y++) for (let x = hx - 1; x <= hx + 1; x++) b(x, y, '|', '#7a5230');
    for (const wx of [x0 + 2, x1 - 4]) windows.push({ x: wx, y: wt + 2, w: 3, h: 2, ph: wx * .9 });
    for (let x = x0; x <= x1; x++) if (x % 2 === 0) wireBulbs.push({ x, y: wt, ph: x * .7, i: wireBulbs.length });

    // the tree
    const tcx = clamp(cols * .66 | 0, 8, cols - 9), th = Math.max(9, rows * .58 | 0), trunk = Math.max(2, th / 9 | 0);
    const fBottom = gy - trunk, fRows = Math.max(5, th - trunk - 1), fTop = fBottom - fRows + 1, starY = Math.max(2, fTop - 1);
    const tiers = fRows >= 26 ? 5 : fRows >= 14 ? 4 : 3, tierLen = Math.max(4, Math.ceil(fRows * 1.6 / tiers));
    const widest = Math.max(4, Math.min(Math.floor(fRows * .9), tcx - 1, cols - 2 - tcx));
    for (let y = fBottom + 1; y <= gy; y++) for (let dx = -1; dx <= 1; dx++) b(tcx + dx, y, '|', '#6b4423');
    let bi = 0;
    for (let k = 0; k < tiers; k++) {
      const top = fTop + Math.floor(k * (fRows - tierLen) / Math.max(1, tiers - 1));
      const reach = Math.max(2, Math.floor(widest * (.38 + .62 * (k + 1) / tiers)));
      for (let r = 0; r < tierLen; r++) {
        const half = Math.max(0, Math.round(reach * (r + 1) / tierLen));
        for (let dx = -half; dx <= half; dx++) {
          const x = tcx + dx, side = half ? dx / half : 0;
          let v = .3 - side * .35 + (hash(x, top + r, 11) % 1000) / 2000 - (r === tierLen - 1 ? .3 : 0);
          const c = v > .55 ? '#38b55a' : v > .28 ? '#17803f' : '#0e4f2a';
          b(x, top + r, v > .55 ? '*o@*'[hash(x, top + r, 2) % 4] : v > .28 ? '&8@o'[hash(x, top + r, 2) % 4] : '%&8@'[hash(x, top + r, 2) % 4], c);
        }
        if (half > 1 && hash(tcx - half, top + r, 21) % 100 < 35) b(tcx - half, top + r, '*', 'snow');
        if (half > 1 && hash(tcx + half, top + r, 22) % 100 < 35) b(tcx + half, top + r, '"', 'snow');
      }
      for (const r of tierLen >= 8 ? [tierLen - 2, tierLen / 2 - 1 | 0] : [tierLen - 2]) {
        const half = Math.max(0, Math.round(reach * (r + 1) / tierLen));
        for (let dx = -half + 1; dx <= half - 1; dx += 3) bulbs.push({ x: tcx + dx + (r % 2), y: top + r, ph: bi * .9, i: bi++ });
      }
    }
    const ornaments = ['#e63946', '#ffd24a', '#3a86ff', '#9b5de5', '#fff3b0'];
    for (let n = 0, a = 0; n < fRows * 1.5 && a < fRows * 12; a++) {
      const y = fTop + 2 + hash(a, 3, 31) % Math.max(1, fRows - 3), x = tcx - widest + hash(a, 4, 32) % (2 * widest + 1);
      const i = y * cols + x; if (x < 0 || x >= cols || base.ch[i] === ' ' || !/^#(0e4f2a|17803f|38b55a)$/.test(base.co[i])) continue;
      b(x, y, 'O', ornaments[n++ % ornaments.length]);
    }
    for (let i = 0; i < 4; i++) { // presents
      const gx = tcx + [-11, -7, 4, 9][i], w = 3 + i % 2, h = i % 2 ? 2 : 2 + (unit - 1);
      if (gx < 1 || gx + w >= cols - 1) continue;
      for (let y = gy - h + 1; y <= gy; y++) { for (let x = gx; x < gx + w; x++) b(x, y, '#', ['#e63946', '#3a86ff', '#9b5de5', '#2fa84f'][i]); b(gx + (w >> 1), y, '+', '#ffd24a'); }
    }

    // poles with strings of lights: house eave, pole, pole, tree top, pole
    const poles = [cols * .3 | 0, cols * .55 | 0, cols * .9 | 0].map((x, i) => {
      const top = Math.max(3, gy - Math.max(6, Math.floor(rows * [.4, .47, .38][i])));
      for (let y = top; y <= gy; y++) b(x, y, '|', '#7a5230');
      for (let dx = -2; dx <= 2; dx++) b(x + dx, top + 1, '=', '#a8794a');
      b(x, top - 1, 'O', '#ffc96b'); return { x, y: top + 1, lamp: top - 1 };
    });
    const wire = (ax, ay, bx, by, sag) => {
      if (bx <= ax) return; let last = ay;
      for (let x = ax; x <= bx; x++) {
        const u = (x - ax) / (bx - ax), y = Math.round(ay + (by - ay) * u + sag * 4 * u * (1 - u));
        b(x, y, y < last ? '/' : y > last ? '\\' : '-', '#59606e');
        if ((x - ax) % 3 === 1) wireBulbs.push({ x, y: y + 1, ph: wireBulbs.length * 1.3, i: wireBulbs.length, free: true });
        last = y;
      }
    };
    wire(x1 + 1, wt, poles[0].x - 2, poles[0].y, 2); wire(poles[0].x + 2, poles[0].y, poles[1].x - 2, poles[1].y, 3);
    wire(poles[1].x + 2, poles[1].y, tcx - 2, starY, 3); wire(tcx + 2, starY, poles[2].x - 2, poles[2].y, 3);

    // moving things
    const snowmanX = clamp(cols * .42 | 0, 14, cols - 16), floorY = gy + 1;
    const S = unit === 2 ? { br: [7, 3], mr: [5, 2], hr: [4, 2] } : { br: [4, 2], mr: [3, 1], hr: [3, 1] };
    const flakes = Array.from({ length: Math.max(30, cols * rows / 40 | 0) }, () => ({ x: R(0, cols), y: R(0, rows), v: R(1.2, 3), s: R(.6, 1.6), ph: R(0, 6.28), g: pick('..,\'*'), front: false }));
    for (let i = 0; i < Math.max(4, cols * rows / 240 | 0); i++) flakes.push({ x: R(0, cols), y: R(0, rows), v: R(3.5, 6.5), s: R(.5, 1.2), ph: R(0, 6.28), g: pick('*o*+'), front: true });
    let rockets = [], sparks = [], puffs = [], nextFire = 1.5, puffT = 0;
    const L = { scene: new Grid(cols, rows), fx: new Grid(cols, rows), back: new Grid(cols, rows), front: new Grid(cols, rows) };

    function launch(x) { rockets.push({ x: clamp(x ?? R(cols * .1, cols * .9), 1, cols - 2), y: gy, v: rows * R(.55, .8), ty: R(Math.max(3, rows * .1), rows * .38), c: RI(0, 7) }); }
    function explode(r) {
      const colr = ['#ff4d6d', '#ffd60a', '#4cc9f0', '#80ed99', '#c77dff', '#ff9f1c', '#f8f7ff', '#ff70a6'][r.c], n = 36, ring = Math.random() < .35;
      for (let k = 0; k < n; k++) {
        const a = k / n * 6.283, sp = ring ? 7 : R(3, 9), life = R(1.2, 2);
        sparks.push({ x: r.x, y: r.y, vx: Math.cos(a) * sp * 1.9, vy: Math.sin(a) * sp, life, max: life, c: colr });
      }
    }

    const ramp = (lo, hi) => clamp((cycle - lo) / (hi - lo), 0, 1);
    function ball(g, cx, bottom, rx, ry, p) {
      if (p < .05) return;
      const rxp = Math.max(.8, (rx + .5) * p), ryp = Math.max(.8, (ry + .5) * p), cy = bottom - ry * p;
      for (let y = bottom - 2 * ry - 1; y <= bottom; y++) for (let x = cx - rx - 1; x <= cx + rx + 1; x++) {
        const nx = (x - cx) / rxp, ny = (y - cy) / ryp, d2 = nx * nx + ny * ny; if (d2 > 1) continue;
        const l = -nx * .55 - ny * .45;
        g.put(x, y, d2 > .8 && hash(x, y, 6) % 3 === 0 ? '*' : l > .05 ? '@' : l > -.45 ? 'O' : 'o', l > .05 ? col('snow') : col('shade'));
      }
    }
    function elf(g, x, feet, facing, hat, tunic, pose, fr, hop) {
      const top = feet - 4 - hop;
      g.put(x, top, '*', '#ffffff'); g.put(x - 1, top + 1, '/', hat); g.put(x, top + 1, '^', hat); g.put(x + 1, top + 1, '\\', hat);
      g.text(x - 1, top + 2, '(o)', '#f4c9a1');
      const up = pose === 1 || (pose === 3 && fr % 2 === 0), reach = pose === 2 && fr % 2 === 0;
      g.put(x - 1, top + 3, up ? '\\' : reach && facing < 0 ? '-' : '/', tunic); g.put(x, top + 3, '#', tunic); g.put(x + 1, top + 3, up ? '/' : reach && facing > 0 ? '-' : '\\', tunic);
      if (reach) g.put(x + 2 * facing, top + 3, '-', tunic);
      if (pose === 4 && fr % 2) g.put(x, top + 4, '|', '#5a2a20'); else { g.put(x - 1, top + 4, '/', '#5a2a20'); g.put(x + 1, top + 4, '\\', '#5a2a20'); }
    }

    function drawSceneLayer(g) {
      for (let i = 0; i < g.ch.length; i++) { g.ch[i] = base.ch[i]; g.co[i] = base.ch[i] === ' ' ? '' : col(base.co[i]); }
      // windows flicker like a fireplace
      for (const w of windows) {
        const on = Math.sin(t * 1.7 + w.ph) + Math.sin(t * 4.3 + w.ph * 2) > -.7;
        for (let y = w.y; y < w.y + w.h; y++) for (let x = w.x; x < w.x + w.w; x++) g.put(x, y, x === w.x + 1 ? '|' : '#', x === w.x + 1 ? '#7a5230' : on ? col('win') : '#ffae55');
      }
      // lights
      const hue = (bl, strand) => {
        if (strand) return BULB[[0, 2, 3, 4, 5, 1][(bl.i + Math.floor(t * 1.6)) % 6]];
        switch (lights) {
          case 'Multicolor': return BULB[[0, 2, 3, 4, 5, 1][bl.i % 6]];
          case 'Warm White': return BULB[6]; case 'Cool White': return BULB[7]; case 'Red': return BULB[0];
          case 'Green': return BULB[3]; case 'Blue': return BULB[4]; case 'Gold': return BULB[2];
          default: return BULB[(bl.i + Math.floor(t * 3)) % 6];
        }
      };
      for (const bl of bulbs) { const lit = lights === 'Rainbow Chase' || Math.sin(t * 2.2 + bl.ph) > -.55; g.put(bl.x, bl.y, 'o', lit ? hue(bl) : dimBulb(hue(bl))); }
      for (const bl of wireBulbs) { if (bl.free && !g.empty(bl.x, bl.y)) continue; const lit = Math.sin(t * 2.6 + bl.ph) > -.4, c = hue(bl, true); g.put(bl.x, bl.y, 'o', lit ? c : dimBulb(c)); }
      for (const p of poles) { g.put(p.x, p.lamp, 'O', Math.sin(t * 5) > -.6 ? '#fff3b0' : '#ffc96b'); for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [2, 0], [-2, 0]]) if (g.empty(p.x + dx, p.lamp + dy)) g.put(p.x + dx, p.lamp + dy, '.', '#ffc96b'); }
      const pulse = Math.sin(t * 3) > 0, sc = pulse ? '#fff3b0' : '#ffd24a';
      g.put(tcx, starY, '*', sc); g.put(tcx - 1, starY, '-', sc); g.put(tcx + 1, starY, '-', sc); g.put(tcx, starY - 1, '|', sc);
      if (pulse) { g.put(tcx - 3, starY, '*', '#ffd24a'); g.put(tcx + 3, starY, '*', '#ffd24a'); g.put(tcx - 2, starY - 1, '.', sc); g.put(tcx + 2, starY - 1, '.', sc); }
      for (const p of puffs) if (g.empty(p.x, p.y)) g.put(p.x, p.y, p.age < 1 ? 'O' : p.age < 2 ? 'o' : '.', '#9aa3b5');
      // elves and snowman
      const f = Math.floor(t * 4), br = S.br, mr = S.mr, hr = S.hr;
      const dis = ramp(24, 25.4), walk = Math.max(1 - ramp(0, 2), ramp(24.8, 26));
      const keep = (x, y) => dis <= 0 || hash(x, y, 3) % 100 / 100 >= dis;
      const sm = new Grid(cols, rows);
      const mb = floorY - 2 * br[1], hb = mb - 2 * mr[1], ht = hb - 2 * hr[1], mt = mb - 2 * mr[1];
      ball(sm, snowmanX, floorY, br[0], br[1], ramp(2, 6)); ball(sm, snowmanX, mb, mr[0], mr[1], ramp(6, 9.5)); ball(sm, snowmanX, hb, hr[0], hr[1], ramp(9.5, 12.5));
      if (cycle > 14.5) {
        sm.text(snowmanX - hr[0], mt, '='.repeat(hr[0] * 2 + 1), '#3a7bd5');
        const ey = hb - hr[1] - (hr[1] > 1 ? 1 : 0);
        sm.put(snowmanX - 1, ey, 'o', '#20242e'); sm.put(snowmanX + 1, ey, 'o', '#20242e'); sm.put(snowmanX + 2, ey + (hr[1] > 1 ? 1 : 0), '>', '#ff8a1f');
        sm.put(snowmanX, mb - mr[1], 'o', '#20242e'); sm.put(snowmanX, mb - mr[1] + 1, 'o', '#20242e');
      }
      if (cycle > 12.5) { const lift = Math.round((1 - ramp(12.5, 14.5)) * 9); sm.text(snowmanX - hr[0] - 1, ht - lift, '='.repeat(hr[0] * 2 + 3), '#20242e'); for (let k = 1; k <= 2; k++) sm.text(snowmanX - hr[0] + 1, ht - lift - k, (k === 1 ? '=' : '#').repeat(hr[0] * 2 - 1), k === 1 ? '#e63946' : '#20242e'); }
      if (cycle > 16) { const wv = cycle > 17.5 && f % 4 < 2; sm.put(snowmanX - mr[0] - 1, mb - mr[1], '\\', '#7a5230'); sm.put(snowmanX - mr[0] - 2, mb - mr[1] - 1, '\\', '#7a5230'); sm.put(snowmanX + mr[0] + 1, mb - mr[1] - (wv ? 1 : 0), '/', '#7a5230'); sm.put(snowmanX + mr[0] + 2, mb - mr[1] - (wv ? 2 : 1), '/', '#7a5230'); }
      for (let y = 1; y < rows; y++) for (let x = 0; x < cols; x++) { const i = y * cols + x; if (sm.ch[i] !== ' ' && keep(x, y)) { g.ch[i] = sm.ch[i]; g.co[i] = sm.co[i]; } }
      let lp = 2, rp = 2, hop = 0;
      if (walk > .01) lp = rp = 4; else if (cycle < 12.5) rp = f % 4 < 2 ? 2 : 0; else if (cycle < 17.5) lp = rp = 2; else if (cycle < 21) { lp = rp = 1; hop = f % 2; } else lp = rp = 3;
      const off = Math.round(walk * 18);
      elf(g, snowmanX - br[0] - 4 - off, floorY, 1, '#e63946', '#2fa84f', lp, f, hop);
      elf(g, snowmanX + br[0] + 4 + off, floorY, -1, '#2fa84f', '#e63946', rp, f + 1, hop);
    }

    return {
      options: ['Auto (follows clock)', 'Day', 'Dusk', 'Night'], extra: ['Multicolor', 'Warm White', 'Cool White', 'Red', 'Green', 'Blue', 'Gold', 'Rainbow Chase'], sky: true,
      setSky(s) { sky = s; }, setExtra(v) { lights = v; },
      step(dt) {
        t += dt; cycle += dt; if (cycle >= 26) { cycle -= 26; celebrated = false; }
        if (!celebrated && cycle >= 17.5 && cycle < 24) { celebrated = true; launch(snowmanX - 8); launch(snowmanX + 8); launch(snowmanX); }
        nextFire -= dt; if (nextFire <= 0) { launch(); if (Math.random() < .25) launch(); nextFire = R(2.5, 6); }
        rockets = rockets.filter(r => { r.y -= r.v * dt; if (r.y <= r.ty) { explode(r); return false; } return true; });
        sparks = sparks.filter(s => { s.life -= dt; if (s.life <= 0) return false; const d = Math.exp(-1.4 * dt); s.vx *= d; s.vy = s.vy * d + 5 * dt; s.x += s.vx * dt; s.y += s.vy * dt; return s.y < gy; });
        puffT -= dt; if (puffT <= 0) { puffs.push({ x: chim.x, y: chim.y, age: 0 }); puffT = .6; }
        puffs = puffs.filter(p => { p.age += dt; p.y -= 1.6 * dt; p.x += (.9 + .5 * Math.sin(p.age * 2)) * dt; return p.age < 3 && p.y >= 1; });
        const wind = 1.2 + 1.8 * Math.sin(t * .17);
        for (const f of flakes) { f.y += f.v * dt; f.x += (wind + Math.sin(t * f.s + f.ph) * .8) * dt * (f.front ? 1.6 : 1); if (f.y >= rows) { f.y = R(-2, 0); f.x = R(0, cols); } if (f.x < 0) f.x += cols; if (f.x >= cols) f.x -= cols; }
      },
      draw(g) {
        drawSceneLayer(L.scene);
        L.fx.clear(); L.back.clear(); L.front.clear();
        if (sky !== 'day') for (let i = 0; i < 40; i++) { const x = hash(i, 1, 9) % cols, y = 1 + hash(i, 2, 9) % Math.max(2, rows * .4 | 0); if (Math.sin(t * (.6 + i % 5 * .4) + i) > -.5 && (sky === 'night' || i % 2 === 0)) L.fx.put(x, y, i % 7 === 0 ? '*' : i % 3 === 0 ? '+' : '.', '#dfe6ff'); }
        const mx = cols * .82 | 0, my = Math.max(3, rows * .17 | 0), rx = unit === 2 ? 6 : 3, ry = unit === 2 ? 3 : 1;
        for (let dy = -ry; dy <= ry; dy++) for (let dx = -rx; dx <= rx; dx++) if ((dx / (rx + .5)) ** 2 + (dy / (ry + .5)) ** 2 <= 1) L.fx.put(mx + dx, my + dy, 'O@0'[hash(dx, dy, 41) % 3], sky === 'day' ? '#ffe9a6' : '#f6f1d3');
        for (const r of rockets) { L.fx.put(r.x, r.y, '|', '#ffd60a'); L.fx.put(r.x, r.y + 1, '.', '#8a7a2a'); }
        for (const s of sparks) { const a = 1 - s.life / s.max; L.fx.put(s.x, s.y, a > .85 ? '.' : a > .6 ? '+' : a > .3 ? '*' : 'O', s.c); }
        for (const f of flakes) (f.front ? L.front : L.back).put(f.x, f.y, f.g, f.front ? '#ffffff' : '#9fb4d6');
        // merge: front snow > scenery > sky effects > back snow
        for (let i = 0; i < g.ch.length; i++) {
          const src = L.front.ch[i] !== ' ' ? L.front : L.scene.ch[i] !== ' ' ? L.scene : L.fx.ch[i] !== ' ' ? L.fx : L.back.ch[i] !== ' ' ? L.back : null;
          if (src) { g.ch[i] = src.ch[i]; g.co[i] = src.co[i]; }
        }
      }
    };
  }


  // ------------------------------------------------------------------ the canopy
  function canopyScene(cols, rows) {
    const HEX = [0x0A2410, 0x123D1B, 0x1C5E27, 0x2E8B3A, 0x5FB834, 0x9BD93F, 0xD3EB5A,
      0x7FA82E, 0xA5CB3C, 0xC6E05A, 0xE0EF86, 0x8FD9D6, 0xCBF5F2, 0xF2FFFF,
      0x3B2414, 0x5C3B22, 0x82573A, 0xB08558,
      0x0E5560, 0x137B86, 0x1FA3A8, 0x3CC8C4, 0x7EE6E0, 0x4B5C70, 0x6A7C92, 0x8C9DB2,
      0x0E3318, 0x1B6029, 0x32A044, 0x68CC48, 0xA4E65A, 0xFFFFFF, 0xCFFFFC,
      0xF4E6C0, 0xE8C47E, 0xB88445, 0xBCDCD2];
    const FOL = 0, WIL = 7, GLOW = 11, TRK = 14, WAT = 18, HAZ = 23, GRS = 26, SPK = 31, ROPE = 33, SHAFT = 36;
    const GROUPS = [[FOL, 7], [WIL, 4], [GLOW, 3], [TRK, 4], [WAT, 5], [HAZ, 3], [GRS, 5], [SPK, 2], [ROPE, 3], [SHAFT, 1]];
    const NONE = 0, CAN = 1, GAP = 2, TRUNK = 3, HAZE = 4, WATER = 5, GRASS = 6;
    const LIGHTS = {
      Morning: { t: [1, 1, 1], shafts: 1.3 }, Midday: { t: [1.06, 1.08, 1], shafts: .7 },
      'Golden Hour': { t: [1.18, .98, .7], shafts: 1.6 }, Evening: { t: [.55, .66, .98], shafts: .55 }
    };
    const LEAF = ['#%&@', '%&8@', '8o%&', 'o8*&', '*o"^', '"^~*', '\'"`~'];
    const GSETS = ['#%&"', '"vw%', '"^vy', '"\',^', '\'".,'];
    const STRAND = '|!l:i';
    const GAPS = [[.10, .06, .07, .07], [.22, .12, .045, .06], [.05, .22, .035, .07], [.30, .04, .05, .045]];
    const n = cols * rows, c = cols, r = rows;
    let inks = [], shafts = 1.3, t = 0;
    const setLight = name => {
      const L = LIGHTS[name] || LIGHTS.Morning; shafts = L.shafts;
      inks = HEX.map(h => { const f = (sh, m) => Math.round(Math.min(1, ((h >> sh) & 255) / 255 * m) * 255); return `rgb(${f(16, L.t[0])},${f(8, L.t[1])},${f(0, L.t[2])})`; });
    };
    setLight('Morning');
    const unit = (x, y, sa = 0) => (hash(x, y, sa) % 1000) / 1000;
    const depthf = fx => .22 + .06 * Math.sin(fx * 9 + 1) + .035 * Math.sin(fx * 23 + 2) + Math.max(0, .24 - fx) * .55 + Math.max(0, fx - .80);
    const lit = (ink, by) => { for (const [s0, k] of GROUPS) if (ink >= s0 && ink < s0 + k) return Math.min(s0 + k - 1, ink + by); return ink; };
    const ch = new Array(n).fill(' '), co = new Array(n).fill(0);
    const bc = new Array(n).fill(' '), bi = new Array(n).fill(0), kind = new Array(n).fill(NONE), ph = Array.from({ length: n }, () => R(0, 6.28));
    const sx = Math.floor(c * .52), by = Math.floor(r * .31), water = [], patch = [];
    for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
      const fx = x / c, fy = y / r, i = y * cols + x, u = unit(x, y), h = hash(x, y, 3);
      const depth = depthf(fx); let leafy = fy < depth + (u - .5) * .04;
      if (leafy && fy > depth - .025 && u > .62) leafy = false;
      if (leafy) {
        let hole = 2;
        for (const [gx, gy, rx, ry] of GAPS) hole = Math.min(hole, ((fx - gx) / rx) ** 2 + ((fy - gy) / ry) ** 2);
        if (hole < 1) { kind[i] = GAP; bi[i] = GLOW + (hole < .35 ? 2 : hole < .7 ? 1 : 0); bc[i] = (hole < .35 ? 'oO0@' : hole < .7 ? ':;+*' : '.:\',')[h % 4]; continue; }
        const blob = .5 + .25 * Math.sin(fx * 17 + fy * 11) + .25 * Math.sin(fx * 9 - fy * 19 + 1.3);
        const sun = (1 - fx) * .35 + (1 - Math.min(1, fy / Math.max(depth, .05))) * .3;
        const sh = clamp(Math.floor((blob * .55 + sun + (u - .5) * .35) * 6.5), 0, 6);
        kind[i] = CAN; bi[i] = FOL + sh; bc[i] = LEAF[sh][h % 4]; continue;
      }
      const te = .895 + .012 * Math.sin(fy * 7 + 1) - (fy > .78 ? (fy - .78) * .38 : 0);
      const br = (y === by || y === by + 1) && fx >= .47;
      if (fx >= te || br) {
        kind[i] = TRUNK;
        if (br && fx < te) { const top = y === by; bi[i] = TRK + (top ? (u > .4 ? 2 : 3) : (u > .5 ? 1 : 0)); bc[i] = top ? (u > .5 ? '=' : '#') : (u > .5 ? '#' : '%'); }
        else {
          const e = (fx - te) * c, sh = e < 1.5 ? 3 : e < 3 ? (u > .5 ? 2 : 1) : (u > .85 ? 1 : 0), g = Math.floor(u * 100);
          bi[i] = TRK + sh; bc[i] = g < 40 ? '|' : g < 65 ? '#' : g < 80 ? '%' : g < 90 ? '!' : 'l';
        }
        continue;
      }
      const hill = .31 + .03 * Math.sin(fx * 5 + 2) + .015 * Math.sin(fx * 13), shore = .72 + .02 * Math.sin(fx * 7) + (u - .5) * .02;
      if (fy >= shore) {
        const strip = Math.sin((x - y * .7) * .55); let sh = strip > .8 ? 4 : strip > .2 ? 3 : 2;
        const p1 = ((fx - .8) / .28) ** 2 + ((fy - .88) / .22) ** 2, p2 = ((fx - .43) / .1) ** 2 + ((fy - .93) / .06) ** 2;
        if (p2 < 1 || p1 < .5) sh = 0; else if (p1 < 1) sh = 1;
        if (u > .9) sh++; else if (u < .1) sh--;
        sh = clamp(sh, 0, 4); kind[i] = GRASS; bi[i] = GRS + sh; bc[i] = GSETS[sh][h % 4];
      } else if (fy >= .41) {
        const tt = (fy - .41) / Math.max(.01, shore - .41); let sh = clamp(Math.floor(tt * 4.2 + (u - .5) * 1.2), 0, 4);
        const gx = (fx - .35) / .15, gy = (fy - .58) / .075, glow = 1 - Math.sqrt(gx * gx + gy * gy);
        if (glow > .45) sh = 4; else if (glow > 0) sh = Math.max(sh, 3);
        kind[i] = WATER; bi[i] = WAT + sh; bc[i] = '~'; water.push(i); if (glow > 0) patch.push(i);
      } else if (fy >= hill) {
        kind[i] = HAZE; const near = fy - hill < .03; bi[i] = HAZ + (near ? 2 : u > .5 ? 1 : 0); bc[i] = near ? '.' : '.:-:'[h % 4];
      } else if (fy > hill - .1 && u < .22) { kind[i] = HAZE; bi[i] = HAZ; bc[i] = '.'; }
    }
    const strands = [];
    for (let x = 0; x < Math.floor(c * .36); x++) {
      if (hash(x, 0, 11) % 100 >= 62) continue;
      const top = Math.max(0, Math.floor(depthf(x / c) * r) - 2), u = unit(x, 1, 12);
      strands.push({ x, top, end: Math.min(rows - 1, Math.max(top + 4, Math.floor(r * (.34 + .13 * u)))), ph: (hash(x, 2, 13) % 628) / 100, seed: hash(x, 3, 14) % 5, tone: 1 + (u > .5 ? 1 : 0) });
    }
    for (let x = Math.floor(c * .72); x < Math.floor(c * .88); x++) {
      if (hash(x, 0, 21) % 100 >= 45) continue;
      const top = by + 2;
      strands.push({ x, top, end: Math.min(rows - 1, top + 3 + hash(x, 1, 22) % 6), ph: (hash(x, 2, 23) % 628) / 100, seed: hash(x, 3, 24) % 5, tone: 1 + hash(x, 4, 25) % 2 });
    }
    const spark = [];
    for (let k = 0; k < Math.max(20, cols * rows / 55 | 0); k++) {
      const pool = k % 5 < 3 && patch.length ? patch : water; if (!pool.length) break;
      const cell = pick(pool); spark.push({ x: cell % cols, y: Math.floor(cell / cols), ph: R(0, 6.28), rate: R(.8, 2.4), tint: k % 3 === 0 ? 1 : 0 });
    }
    const leaves = Array.from({ length: Math.max(3, cols * rows / 1200 | 0) }, () => ({ x: R(0, c), y: R(0, r * .7), vy: R(.8, 1.6), ph: R(0, 6.28), shade: RI(0, 2) }));
    const put = (x, y, c2, ink) => { if (x >= 0 && x < cols && y >= 0 && y < rows) { ch[y * cols + x] = c2; co[y * cols + x] = ink; } };
    const text = (x, y, s2, ink) => { for (let k = 0; k < s2.length; k++) if (s2[k] !== ' ') put(x + k, y, s2[k], ink); };

    function drawShafts() {
      const beams = [];
      for (const [gx, gy, rx] of GAPS) beams.push([c * gx - r * gy * .8, 2.5 + rx * 30, Math.floor(r * gy), .012]);
      for (const [fx, wd] of [[.36, 6], [.62, 3.5], [.10, 4]]) beams.push([c * fx, wd, 0, .04]);
      beams.forEach(([cen, wd, start, sw], idx) => {
        const breath = .65 + .35 * Math.sin(t * .35 + idx * 1.7), center = cen + Math.sin(t * .07 + idx * 2) * c * sw;
        for (let y = Math.max(0, start); y < rows; y++) {
          const mid = center + y * .8, lo = Math.max(0, Math.floor(mid - wd)), hi = Math.min(cols - 1, Math.floor(mid + wd));
          if (lo > hi) continue;
          const fade = Math.max(.35, 1 - (y - start) / (r * .9));
          for (let x = lo; x <= hi; x++) {
            const k = (1 - Math.abs(x - mid) / wd) * breath * shafts * (.75 + .25 * Math.sin(y * .45 + x * .2 + t * .6)) * fade;
            if (k < .3) continue;
            const i = y * cols + x, kd = kind[i];
            if (kd === CAN) { if (hash(x, y, 9) % 100 < 55) co[i] = lit(co[i], k > .7 ? 3 : 2); }
            else if (kd === WATER || kd === GRASS || kd === HAZE) co[i] = lit(co[i], k > .75 ? 2 : 1);
            else if (kd === NONE && k > .5 && hash(x, y, 5) % 3 === 0) { ch[i] = k > .8 ? ':' : '.'; co[i] = SHAFT; }
          }
        }
      });
    }

    return {
      options: Object.keys(LIGHTS), sky: false,
      setOption(o) { setLight(o); },
      step(dt) {
        t += dt;
        for (let i = 0; i < n; i++) {
          const k = kind[i];
          if (k === CAN) { const v = Math.sin(t * .55 + ph[i]); ch[i] = bc[i]; co[i] = FOL + clamp(bi[i] - FOL + (v > .85 ? 1 : v < -.85 ? -1 : 0), 0, 6); }
          else if (k === GAP) { const p = Math.sin(t * .9 + ph[i]); ch[i] = bc[i]; co[i] = bi[i] + (p > .6 && bi[i] < GLOW + 2 ? 1 : 0); }
          else if (k === WATER) { const v = Math.sin((i % cols) * .45 + Math.floor(i / cols) * 1.3 - t * 1.6 + ph[i] * .3); ch[i] = v > .35 ? '~' : v > -.35 ? '-' : '='; co[i] = bi[i]; }
          else { ch[i] = bc[i]; co[i] = bi[i]; }
        }
        drawShafts();
        for (const s of spark) { const v = Math.sin(t * s.rate + s.ph); if (v > .55) put(s.x, s.y, v > .9 ? '*' : v > .75 ? '+' : '.', SPK + s.tint); }
        for (const s of strands) {
          const span = Math.max(1, s.end - s.top);
          for (let y = Math.max(0, s.top); y <= Math.max(s.top, s.end) && y < rows; y++) {
            const prog = (y - s.top) / span, sway = Math.sin(t * .7 + s.ph + y * .07) * (.3 + 1.2 * prog);
            put(s.x + Math.round(sway), y, y === s.end ? '.' : y > s.end - 2 ? ':' : STRAND[(y + s.seed) % 5], WIL + Math.min(3, s.tone + (prog > .55 ? 1 : 0)));
          }
        }
        for (const l of leaves) {
          l.y += l.vy * dt; l.x += (1.2 + Math.sin(t * 1.3 + l.ph) * 2.2) * dt;
          if (l.y > r * .74 || l.x > c) { l.x = R(0, c * .8); l.y = r * .25; }
          put(Math.floor(l.x), Math.floor(l.y), '\',"'[Math.floor(t * 2 + l.ph * 3) % 3], WIL + l.shade + 1);
        }
        const top = by + 2, sy = Math.max(top + 6, Math.floor(r * .77)), th = .085 * Math.sin(t * .75) + .03 * Math.sin(t * 1.9 + 1), sl = Math.tan(th);
        let sc = sx;
        for (let y = top; y < sy; y++) { sc = sx + Math.round((y - top) * sl); put(sc - 3, y, ':', ROPE); put(sc + 3, y, ':', ROPE); }
        text(sc - 4, sy, '[=======]', ROPE + 1); text(sc - 3, sy + 1, '\'-----\'', ROPE + 2);
        put(Math.floor(c * .44), Math.floor(r * .90 + Math.sin(t * .8) * .8) - 2, '.', SPK);
      },
      draw(g) {
        for (let i = cols; i < n; i++) if (ch[i] !== ' ') { g.ch[i] = ch[i]; g.co[i] = inks[co[i]]; }
      }
    };
  }

  const SCENES = { petal: petalScene, rain: rainScene, stars: starsScene, xmas: christmasScene, canopy: canopyScene };
  if (typeof document === 'undefined') { globalThis.AW = { SCENES, Grid }; return; }

  // ------------------------------------------------------------------ engine
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const darken = c => { const m = /^#([0-9a-f]{6})([0-9a-f]{2})?$/i.exec(c); if (!m) return c; const n = parseInt(m[1], 16); return `rgba(${(n >> 16 & 255) * .55 | 0},${(n >> 8 & 255) * .55 | 0},${(n & 255) * .55 | 0},${m[2] ? parseInt(m[2], 16) / 255 : 1})`; };

  class Engine {
    constructor(canvas, kind) {
      this.cv = canvas; this.ctx = canvas.getContext('2d'); this.kind = kind; this.opt = null; this.extra = null; this.skyMode = 'night';
      this.light = false; this.paused = false; this.visible = false; this.last = 0; this.acc = 0; this.raf = 0;
      this.resize();
      new ResizeObserver(() => this.resize()).observe(canvas);
      new IntersectionObserver(es => { this.visible = es[0].isIntersecting; this.kick(); }).observe(canvas);
      document.addEventListener('visibilitychange', () => this.kick());
    }
    resize() {
      const r = this.cv.getBoundingClientRect(); if (!r.width || !r.height) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.cv.width = Math.round(r.width * dpr); this.cv.height = Math.round(r.height * dpr);
      this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      this.cols = Math.max(20, Math.ceil(r.width / CW)); this.rows = Math.max(15, Math.floor(r.height / CH));
      this.build();
    }
    build() {
      this.grid = new Grid(this.cols, this.rows); this.scene = SCENES[this.kind](this.cols, this.rows);
      this.apply(); for (let i = 0; i < 40; i++) this.scene.step(.5 / 2); this.render();
    }
    apply() {
      if (this.opt && this.scene.setOption) this.scene.setOption(this.opt);
      if (this.scene.setExtra && this.extra) this.scene.setExtra(this.extra);
      if (this.scene.setSky) this.scene.setSky(this.skyMode);
    }
    set(kind) { this.kind = kind; this.opt = null; this.build(); this.kick(); }
    kick() { const run = this.visible && !document.hidden && !this.paused && !reduced; if (run && !this.raf) { this.last = performance.now(); this.raf = requestAnimationFrame(t => this.loop(t)); } }
    loop(ts) {
      this.raf = 0;
      if (!(this.visible && !document.hidden && !this.paused)) return;
      this.acc += Math.min(ts - this.last, 250); this.last = ts;
      let n = 0; while (this.acc >= STEP && n < 3) { this.scene.step(1 / 12); this.acc -= STEP; n++; }
      if (n) this.render();
      this.raf = requestAnimationFrame(t => this.loop(t));
    }
    restart() { this.build(); }
    render() {
      const g = this.grid, ctx = this.ctx; g.clear(); this.scene.draw(g);
      const w = this.cv.width, h = this.cv.height; ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, w, h); ctx.restore();
      const fl = this.scene.flash || 0;
      if (fl > .02) { ctx.fillStyle = `rgba(255,255,255,${fl * .22})`; ctx.fillRect(0, 0, this.cv.clientWidth, this.cv.clientHeight); }
      ctx.font = `bold 14px ui-monospace, "SF Mono", Menlo, Consolas, monospace`; ctx.textBaseline = 'alphabetic';
      const by = new Map();
      for (let i = 0; i < g.ch.length; i++) { if (g.ch[i] === ' ') continue; const c = g.co[i]; let a = by.get(c); if (!a) by.set(c, a = []); a.push(i); }
      for (const [c, idx] of by) {
        ctx.fillStyle = this.light ? darken(c) : c;
        for (const i of idx) ctx.fillText(g.ch[i], (i % g.cols) * CW, (Math.floor(i / g.cols) + 1) * CH - 4);
      }
    }
  }

  // ------------------------------------------------------------------ hero (ambient)
  const heroCv = document.getElementById('heroCanvas');
  if (heroCv) new Engine(heroCv, 'petal');

  // ------------------------------------------------------------------ the demo desktop and its menu
  const cv = document.getElementById('demoCanvas'), desk = document.getElementById('desk');
  if (!cv || !desk) return;
  const WALLPAPERS = [{ id: 'xmas', name: 'Christmas' }, { id: 'canopy', name: 'The Canopy' }, { id: 'petal', name: 'Petal Drift' }, { id: 'rain', name: 'Rainstorm' }, { id: 'stars', name: 'Starry Sky' }];
  const state = { wp: 'xmas', opt: {}, tree: 'Multicolor', sky: 'Auto (follows clock)', look: 'System', paused: false };
  const eng = new Engine(cv, 'xmas');
  const $ = id => document.getElementById(id);
  const menu = $('menu'), btn = $('menuBtn');

  const autoSky = () => { const h = new Date().getHours(); return h >= 8 && h < 17 ? 'day' : (h >= 6 && h < 8) || (h >= 17 && h < 21) ? 'dusk' : 'night'; };
  const skyKey = () => ({ 'Auto (follows clock)': autoSky(), Day: 'day', Dusk: 'dusk', Night: 'night' })[state.sky];
  const wantsLight = () => state.look === 'Light' || (state.look === 'System' && matchMedia('(prefers-color-scheme: light)').matches);

  function chipRow(host, items, current, onPick, disabled) {
    host.replaceChildren();
    items.forEach(name => {
      const b = document.createElement('button'); b.type = 'button'; b.className = 'chip'; b.textContent = name; b.disabled = !!disabled;
      b.setAttribute('aria-pressed', String(name === current)); b.addEventListener('click', () => onPick(name)); host.appendChild(b);
    });
  }

  function refresh() {
    const isXmas = state.wp === 'xmas', sceneOpts = eng.scene.options || [];
    $('mWallpapers').replaceChildren(...WALLPAPERS.map(w => {
      const b = document.createElement('button'); b.type = 'button'; b.className = 'menu-row'; b.setAttribute('role', 'radio'); b.setAttribute('aria-checked', String(w.id === state.wp)); b.textContent = w.name;
      b.addEventListener('click', () => { state.wp = w.id; eng.extra = state.tree; eng.set(w.id); eng.opt = w.id === 'xmas' ? null : (state.opt[w.id] || null); applyAll(); }); return b;
    }));
    $('mOptLabel').textContent = isXmas ? 'Wallpaper Options' : 'Wallpaper Options';
    const optItems = isXmas ? [] : sceneOpts, cur = state.opt[state.wp] || optItems[0];
    chipRow($('mOptions'), optItems, cur, n => { state.opt[state.wp] = n; eng.opt = n; applyAll(); });
    $('mOptions').parentElement.hidden = isXmas;
    $('mTreeGroup').hidden = !isXmas; chipRow($('mTree'), eng.scene.extra || [], state.tree, n => { state.tree = n; eng.extra = n; eng.apply(); eng.render(); refresh(); });
    $('mSkyGroup').hidden = !isXmas; chipRow($('mSky'), ['Auto (follows clock)', 'Day', 'Dusk', 'Night'], state.sky, n => { state.sky = n; applyAll(); refresh(); });
    chipRow($('mLook'), ['System', 'Light', 'Dark'], state.look, n => { state.look = n; applyAll(); refresh(); });
    $('mPause').firstElementChild.textContent = state.paused ? 'Resume' : 'Pause';
  }
  const isSky = id => id === 'xmas';

  function applyAll() {
    const sky = isSky(state.wp), canopy = state.wp === 'canopy';
    eng.skyMode = skyKey(); eng.extra = state.tree;
    eng.light = !sky && !canopy && wantsLight();        // like the app: wallpapers with their own sky stay dark
    desk.dataset.sky = sky ? eng.skyMode : canopy ? 'canopy' : 'plain'; desk.dataset.look = eng.light ? 'light' : 'dark';
    desk.dataset.tone = canopy ? (state.opt.canopy || 'Morning').split(' ')[0].toLowerCase() : '';
    eng.apply(); eng.render(); refresh();
    $('deskCaption').textContent = sky ? 'This menu works. Try the tree lights and the time of day.' : 'This menu works.';
  }

  function setMenu(open) { menu.hidden = !open; btn.setAttribute('aria-expanded', String(open)); if (open) refresh(); }
  btn.addEventListener('click', e => { e.stopPropagation(); setMenu(menu.hidden); });
  document.addEventListener('click', e => { if (!menu.hidden && !e.composedPath().includes(menu) && e.target !== btn) setMenu(false); });
  document.addEventListener('keydown', e => {
    if (menu.hidden) return;
    if (e.key === 'Escape') { setMenu(false); btn.focus(); }
    else if (e.key.toLowerCase() === 'p') $('mPause').click();
    else if (e.key.toLowerCase() === 'r') $('mRestart').click();
  });
  $('mPause').addEventListener('click', () => { state.paused = !state.paused; eng.paused = state.paused; eng.kick(); refresh(); });
  $('mRestart').addEventListener('click', () => eng.restart());
  menu.querySelector('[data-jump]').addEventListener('click', () => { setMenu(false); document.getElementById('wallpapers').scrollIntoView({ behavior: 'smooth' }); });
  $('mbClock').textContent = new Date().toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
  matchMedia('(prefers-color-scheme: light)').addEventListener('change', applyAll);
  eng.extra = state.tree; applyAll();
})();
