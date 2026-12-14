/* Interactive simulations. Signature: widget(host, params, api) where api = { goal, solve(msg) }.
   A widget may return { destroy() } to clean up timers. */
(function (L) {
  'use strict';
  const NS = 'http://www.w3.org/2000/svg';
  const W = L.widgets;
  let uid = 0;

  function S(tag, attrs, parent) {
    const e = document.createElementNS(NS, tag);
    if (attrs) for (const k in attrs) e.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(e);
    return e;
  }
  function T(parent, x, y, text, cls = 'wlabel', anchor = 'middle') { const t = S('text', { x, y, class: cls, 'text-anchor': anchor }, parent); t.textContent = text; return t; }
  function mkSvg(host, w, h) { const s = S('svg', { viewBox: `0 0 ${w} ${h}`, class: 'wsvg', role: 'img' }); host.appendChild(s); return s; }
  function plane(x0, x1, y0, y1, w, h, pad = 26) {
    const sx = (w - 2 * pad) / (x1 - x0), sy = (h - 2 * pad) / (y1 - y0);
    return { x0, x1, y0, y1, w, h, pad, X: x => pad + (x - x0) * sx, Y: y => h - pad - (y - y0) * sy, iX: px => x0 + (px - pad) / sx, iY: py => y0 + (h - pad - py) / sy };
  }
  function grid(svg, P, sx = 1, sy = sx, labelEvery = 1) {
    const g = S('g', {}, svg);
    let k = 0;
    for (let x = Math.ceil(P.x0 / sx) * sx; x <= P.x1 + 1e-9; x += sx, k++) {
      const ax = Math.abs(x) < 1e-9;
      S('line', { x1: P.X(x), y1: P.Y(P.y0), x2: P.X(x), y2: P.Y(P.y1), class: ax ? 'axis' : 'gl' }, g);
      if (k % labelEvery === 0) T(g, P.X(x), P.h - P.pad + 15, L.fmt(x, 2));
    }
    k = 0;
    for (let y = Math.ceil(P.y0 / sy) * sy; y <= P.y1 + 1e-9; y += sy, k++) {
      const ay = Math.abs(y) < 1e-9;
      S('line', { x1: P.X(P.x0), y1: P.Y(y), x2: P.X(P.x1), y2: P.Y(y), class: ay ? 'axis' : 'gl' }, g);
      if (k % labelEvery === 0) T(g, P.pad - 5, P.Y(y) + 4, L.fmt(y, 2), 'wlabel', 'end');
    }
    return g;
  }
  function svgPt(svg, e) { const r = svg.getBoundingClientRect(), vb = svg.viewBox.baseVal; return { x: ((e.clientX - r.left) / r.width) * vb.width, y: ((e.clientY - r.top) / r.height) * vb.height }; }
  function draggable(svg, el, onMove) {
    el.addEventListener('pointerdown', e => {
      e.preventDefault();
      el.setPointerCapture(e.pointerId);
      const mv = ev => onMove(svgPt(svg, ev));
      const up = () => { el.removeEventListener('pointermove', mv); el.removeEventListener('pointerup', up); el.removeEventListener('pointercancel', up); };
      el.addEventListener('pointermove', mv); el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
    });
  }
  function ctl(host) { const d = document.createElement('div'); d.className = 'wctl'; host.appendChild(d); return d; }
  function readout(host) { const d = document.createElement('div'); d.className = 'wread'; host.appendChild(d); return d; }
  function slider(host, o, on) {
    const lab = L.h(`<label class="wsl"><span class="wsl-top"><span>${o.label}</span><b></b></span><input type="range" min="${o.min}" max="${o.max}" step="${o.step}" value="${o.value}"></label>`);
    const inp = lab.querySelector('input'), b = lab.querySelector('b'), fmt = o.fmt || (v => L.N(+v.toFixed(2)));
    const upd = () => { b.textContent = fmt(+inp.value); };
    inp.addEventListener('input', () => { upd(); on(+inp.value); });
    upd(); host.appendChild(lab);
    return { get v() { return +inp.value; }, set(v) { inp.value = v; upd(); }, inp };
  }
  function btn(host, label, on, cls = 'btn btn-sm') { const b = document.createElement('button'); b.type = 'button'; b.className = cls; b.innerHTML = label; b.addEventListener('click', on); host.appendChild(b); return b; }
  function seg(host, options, value, on) {
    const d = document.createElement('div'); d.className = 'wseg';
    options.forEach(([v, label]) => {
      const b = document.createElement('button'); b.type = 'button'; b.innerHTML = label; if (v === value) b.className = 'on';
      b.onclick = () => { d.querySelectorAll('button').forEach(x => x.classList.remove('on')); b.classList.add('on'); on(v); };
      d.appendChild(b);
    });
    host.appendChild(d); return d;
  }
  function fmtLine(m, b) {
    let s = m === 0 ? '' : (m === 1 ? '' : m === -1 ? '−' : L.N(m)) + '<i>x</i>';
    if (b !== 0 || m === 0) s += s ? (b < 0 ? ' − ' : ' + ') + L.fmt(Math.abs(b)) : L.N(b);
    return s;
  }
  L.fmtLine = fmtLine;

  /* ---------- Balance scale: solve ax + b = c by keeping balance ---------- */
  W.balance = (host, p, api) => {
    const init = { a: p.a || 3, b: p.b != null ? p.b : 4, c: p.c || 10, bad: false };
    const X = (init.c - init.b) / init.a;
    let st, hist;
    const svg = mkSvg(host, 520, 280);
    const rd = readout(host), c = ctl(host);
    const bSub = btn(c, 'Remove 1 unit from <b>both</b> sides', () => act('sub'), 'btn btn-sm btn-primary');
    const bDiv = btn(c, '', () => act('div'), 'btn btn-sm btn-primary');
    const bBad = btn(c, 'Remove 1 unit from left only', () => act('bad'));
    const bUndo = btn(c, 'Undo', () => { if (hist.length) { st = hist.pop(); draw(); } }, 'btn btn-sm btn-ghost');
    btn(c, 'Reset', reset, 'btn btn-sm btn-ghost');
    function reset() { st = Object.assign({}, init); hist = []; draw(); }
    function act(k) {
      hist.push(Object.assign({}, st));
      if (k === 'sub') { st.b--; st.c--; } else if (k === 'bad') { st.b--; st.bad = true; } else if (k === 'div') { st.c /= st.a; st.a = 1; }
      draw();
    }
    function pan(pt, nx, nu) {
      const py = pt.y + 70;
      S('line', { x1: pt.x, y1: pt.y, x2: pt.x - 58, y2: py, class: 'w-string' }, svg);
      S('line', { x1: pt.x, y1: pt.y, x2: pt.x + 58, y2: py, class: 'w-string' }, svg);
      S('path', { d: `M${pt.x - 72} ${py} h144 a72 18 0 0 1 -144 0z`, class: 'w-pan' }, svg);
      const items = []; for (let i = 0; i < nx; i++) items.push('x'); for (let i = 0; i < nu; i++) items.push('u');
      const per = 6, cell = 22;
      items.forEach((it, i) => {
        const row = Math.floor(i / per), col = i % per, cnt = Math.min(per, items.length - row * per);
        const x0 = pt.x - (cnt * cell) / 2 + col * cell + cell / 2, y0 = py - 12 - row * cell;
        if (it === 'x') { S('rect', { x: x0 - 10, y: y0 - 10, width: 20, height: 20, rx: 4, class: 'w-xbox' }, svg); T(svg, x0, y0 + 4.5, 'x', 'w-xlabel'); }
        else S('circle', { cx: x0, cy: y0, r: 8, class: 'w-unit' }, svg);
      });
    }
    function draw() {
      const left = st.a * X + st.b, right = st.c, ang = L.clamp((right - left) * 3, -12, 12);
      svg.innerHTML = '';
      const cx = 260, cy = 78, half = 186, rad = (ang * Math.PI) / 180;
      S('polygon', { points: `${cx},${cy} ${cx - 26},${cy + 176} ${cx + 26},${cy + 176}`, class: 'w-stand' }, svg);
      S('rect', { x: cx - 70, y: cy + 176, width: 140, height: 10, rx: 5, class: 'w-stand' }, svg);
      const P1 = { x: cx - half * Math.cos(rad), y: cy - half * Math.sin(rad) }, P2 = { x: cx + half * Math.cos(rad), y: cy + half * Math.sin(rad) };
      S('line', { x1: P1.x, y1: P1.y, x2: P2.x, y2: P2.y, class: 'w-beam' }, svg);
      S('circle', { cx, cy, r: 7, class: 'w-pivot' }, svg);
      pan(P1, st.a, st.b); pan(P2, 0, st.c);
      const lhs = (st.a === 1 ? '' : st.a) + '<i>x</i>' + (st.b > 0 ? ` + ${st.b}` : '');
      rd.innerHTML = `<span class="eq">${lhs} ${st.bad ? '≠' : '='} ${st.c}</span>` + (st.bad ? ' <span class="bad-text">· The scale tipped! Undo that move.</span>' : '');
      bSub.disabled = st.bad || st.b <= 0 || st.c <= 0;
      bBad.disabled = st.bad || st.b <= 0;
      bDiv.hidden = !(st.b === 0 && st.a > 1 && !st.bad);
      bDiv.innerHTML = `Split both sides into <b>${st.a}</b> equal groups`;
      bUndo.disabled = !hist.length;
      if (api.goal && !st.bad && st.a === 1 && st.b === 0) api.solve(p.success || `Solved: x = ${st.c}. Every move kept the scale balanced.`);
    }
    reset();
  };

  /* ---------- Line explorer: y = mx + b ---------- */
  W.line = (host, p, api) => {
    const R = p.range || 5, P = plane(-R, R, -R, R, 400, 400);
    const svg = mkSvg(host, 400, 400); grid(svg, P, 1);
    const tri = S('g', {}, svg), ln = S('line', { class: 'w-line' }, svg);
    const pts = (p.points || []).map(([x, y]) => ({ x, y, el: S('circle', { cx: P.X(x), cy: P.Y(y), r: 8, class: 'w-target' }, svg) }));
    const rd = readout(host), c = ctl(host);
    let m = p.m != null ? p.m : 1, b = p.b != null ? p.b : 0;
    slider(c, { label: 'slope <i>m</i>', min: -4, max: 4, step: p.step || 0.5, value: m }, v => { m = v; upd(); });
    slider(c, { label: 'intercept <i>b</i>', min: -R, max: R, step: p.step || 0.5, value: b }, v => { b = v; upd(); });
    function upd() {
      ln.setAttribute('x1', P.X(-R)); ln.setAttribute('y1', P.Y(-R * m + b)); ln.setAttribute('x2', P.X(R)); ln.setAttribute('y2', P.Y(R * m + b));
      tri.innerHTML = '';
      if (p.triangle !== false && Math.abs(b) < R && Math.abs(b + m) < R) {
        S('path', { d: `M${P.X(0)} ${P.Y(b)} H${P.X(1)} V${P.Y(b + m)}`, class: 'w-tri-path' }, tri);
        T(tri, P.X(0.5), P.Y(b) + (m >= 0 ? 15 : -7), 'run 1', 'w-small');
        if (m !== 0) T(tri, P.X(1) + 6, P.Y(b + m / 2) + 4, `rise ${L.N(m)}`, 'w-small', 'start');
        S('circle', { cx: P.X(0), cy: P.Y(b), r: 5, class: 'w-dot' }, tri);
      }
      let hit = 0;
      pts.forEach(q => { const ok = Math.abs(m * q.x + b - q.y) < 1e-6; q.el.classList.toggle('hit', ok); if (ok) hit++; });
      rd.innerHTML = `<span class="eq"><i>y</i> = ${fmtLine(m, b)}</span>` + (pts.length ? ` <span class="muted">· through ${hit} of ${pts.length} points</span>` : '');
      if (api.goal && pts.length && hit === pts.length) api.solve(p.success || 'Your line passes through both points.');
    }
    upd();
  };

  /* ---------- Secant → tangent on y = x² ---------- */
  W.secant = (host, p, api) => {
    const a = p.a || 1, f = x => x * x, P = plane(-1, 4.5, -1, 17, 440, 380, 28);
    const svg = mkSvg(host, 440, 380); grid(svg, P, 1, 2);
    let d = 'M'; for (let x = -1; x <= 4.5; x += 0.05) d += `${P.X(x).toFixed(1)} ${P.Y(f(x)).toFixed(1)} L`;
    S('path', { d: d.slice(0, -2), class: 'w-curve' }, svg);
    const tan = S('line', { class: 'w-tan' }, svg), sec = S('line', { class: 'w-sec' }, svg);
    const ptP = S('circle', { r: 6, class: 'w-dot' }, svg), ptQ = S('circle', { r: 6, class: 'w-dot-acc' }, svg);
    const lbl = T(svg, 0, 0, '', 'w-small', 'start');
    const rd = readout(host), c = ctl(host);
    let h = 2;
    slider(c, { label: 'gap <i>h</i>', min: 0.01, max: 2, step: 0.01, value: 2, fmt: v => v.toFixed(2) }, v => { h = v; upd(); });
    function lineThrough(el, x0, y0, s) { el.setAttribute('x1', P.X(-1)); el.setAttribute('y1', P.Y(y0 + s * (-1 - x0))); el.setAttribute('x2', P.X(4.5)); el.setAttribute('y2', P.Y(y0 + s * (4.5 - x0))); }
    function upd() {
      const q = a + h, s = (f(q) - f(a)) / h;
      lineThrough(sec, a, f(a), s);
      lineThrough(tan, a, f(a), 2 * a); tan.style.opacity = h < 0.4 ? 1 : 0;
      ptP.setAttribute('cx', P.X(a)); ptP.setAttribute('cy', P.Y(f(a)));
      ptQ.setAttribute('cx', P.X(q)); ptQ.setAttribute('cy', P.Y(f(q)));
      lbl.setAttribute('x', P.X(a) - 70); lbl.setAttribute('y', P.Y(f(a)) - 12); lbl.textContent = `P = (${a}, ${f(a)})`;
      rd.innerHTML = `slope of secant = <span class="eq">(f(${a} + h) − f(${a})) / h</span> = <b>${s.toFixed(3)}</b>`;
      if (api.goal && h <= 0.05) api.solve(p.success || `The slope settles at ${2 * a}. That limiting slope is the derivative at x = ${a}.`);
    }
    upd();
  };

  /* ---------- Riemann sums under y = x² on [0, 2] ---------- */
  W.riemann = (host, p, api) => {
    const f = x => x * x, A = 0, B = 2, exact = 8 / 3, tol = p.tol || 0.1;
    const P = plane(-0.2, 2.3, -0.4, 4.6, 440, 320, 28);
    const svg = mkSvg(host, 440, 320); grid(svg, P, 0.5, 1);
    const rects = S('g', {}, svg);
    let d = 'M'; for (let x = -0.2; x <= 2.3; x += 0.02) d += `${P.X(x).toFixed(1)} ${P.Y(f(x)).toFixed(1)} L`;
    S('path', { d: d.slice(0, -2), class: 'w-curve' }, svg);
    const rd = readout(host), c = ctl(host);
    let n = 4, method = 'left';
    slider(c, { label: 'rectangles <i>n</i>', min: 1, max: 60, step: 1, value: 4, fmt: v => String(v) }, v => { n = v; upd(); });
    seg(c, [['left', 'Left'], ['mid', 'Midpoint'], ['right', 'Right']], 'left', v => { method = v; upd(); });
    function upd() {
      rects.innerHTML = '';
      const dx = (B - A) / n; let sum = 0;
      for (let i = 0; i < n; i++) {
        const xs = method === 'left' ? A + i * dx : method === 'right' ? A + (i + 1) * dx : A + (i + 0.5) * dx;
        const hgt = f(xs); sum += hgt * dx;
        S('rect', { x: P.X(A + i * dx), y: P.Y(hgt), width: Math.max(0.5, P.X(A + dx) - P.X(A)), height: P.Y(0) - P.Y(hgt), class: 'w-rect', 'stroke-width': n > 40 ? 0 : 1 }, rects);
      }
      const err = sum - exact;
      rd.innerHTML = `estimate <b>${sum.toFixed(4)}</b> · true area <b>${exact.toFixed(4)}</b> · error <b class="${Math.abs(err) < tol ? 'good-text' : ''}">${err >= 0 ? '+' : '−'}${Math.abs(err).toFixed(4)}</b>`;
      if (api.goal && Math.abs(err) < tol) api.solve(p.success || `Within ${tol} of the true area using ${n} ${method === 'mid' ? 'midpoint' : method} rectangles.`);
    }
    upd();
  };

  /* ---------- Chance simulator: coin, die, or sum of two dice ---------- */
  W.dice = (host, p, api) => {
    const mode = p.mode || 'coin', goalN = p.goalN || 500;
    const outs = mode === 'coin' ? ['H', 'T'] : mode === 'die' ? [1, 2, 3, 4, 5, 6] : [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];
    const expct = o => (mode === 'two' ? (6 - Math.abs(o - 7)) / 36 : 1 / outs.length);
    let counts = outs.map(() => 0), total = 0, last = '';
    const svg = mkSvg(host, 460, 250), rd = readout(host), c = ctl(host);
    [1, 10, 100, 1000].forEach(k => btn(c, `${mode === 'coin' ? 'Flip' : 'Roll'} ×${k}`, () => roll(k), k === 1 ? 'btn btn-sm btn-primary' : 'btn btn-sm'));
    btn(c, 'Reset', () => { counts = outs.map(() => 0); total = 0; last = ''; draw(); }, 'btn btn-sm btn-ghost');
    function roll(k) {
      for (let i = 0; i < k; i++) {
        let idx;
        if (mode === 'coin') idx = Math.random() < 0.5 ? 0 : 1;
        else if (mode === 'die') idx = Math.floor(Math.random() * 6);
        else { const a = 1 + Math.floor(Math.random() * 6), b = 1 + Math.floor(Math.random() * 6); idx = a + b - 2; if (k === 1) last = `${a} + ${b} = ${a + b}`; }
        counts[idx]++; total++;
        if (k === 1 && mode !== 'two') last = mode === 'coin' ? (idx ? 'Tails' : 'Heads') : `Rolled ${outs[idx]}`;
      }
      if (k > 1) last = '';
      draw();
    }
    function draw() {
      svg.innerHTML = '';
      const pad = 30, w = 460 - 2 * pad, h = 190, n = outs.length, bw = w / n;
      const props = counts.map(x => (total ? x / total : 0));
      const ymax = Math.max(Math.max(...outs.map(expct)) * 1.8, ...props, 0.01);
      S('line', { x1: pad, y1: 20 + h, x2: pad + w, y2: 20 + h, class: 'axis' }, svg);
      outs.forEach((o, i) => {
        const x = pad + i * bw, bh = (props[i] / ymax) * h;
        S('rect', { x: x + bw * 0.15, y: 20 + h - bh, width: bw * 0.7, height: bh, rx: 4, class: 'w-bar' }, svg);
        const ey = 20 + h - (expct(o) / ymax) * h;
        S('line', { x1: x + bw * 0.08, y1: ey, x2: x + bw * 0.92, y2: ey, class: 'w-exp' }, svg);
        T(svg, x + bw / 2, 20 + h + 18, String(o));
        if (n <= 6 && total) T(svg, x + bw / 2, 20 + h - bh - 6, props[i].toFixed(3), 'w-small');
      });
      T(svg, 460 - pad, 14, '- - expected', 'w-small', 'end');
      let msg = `${total} ${mode === 'coin' ? 'flips' : 'rolls'}`;
      if (mode === 'coin' && total) msg += ` · heads ${counts[0]} (${(counts[0] / total).toFixed(3)})`;
      if (mode === 'two' && total) { const mx = counts.indexOf(Math.max(...counts)); msg += ` · most common sum so far: ${outs[mx]}`; }
      rd.innerHTML = (last ? `<b>${last}</b> · ` : '') + msg + (api.goal && total < goalN ? ` <span class="muted">(goal: ${goalN})</span>` : '');
      if (api.goal && total >= goalN) api.solve(p.success || 'With many trials, the frequencies settle near the expected probabilities.');
    }
    draw();
  };

  /* ---------- Natural-frequency grid for Bayes ---------- */
  W.freqGrid = (host, p, api) => {
    const sick = p.sick || 10, tp = p.tp || 9, fp = p.fp || 18;
    const svg = mkSvg(host, 380, 380);
    host.appendChild(L.h(`<div class="legend"><span><i style="background:var(--ai)"></i>has condition</span><span><i style="background:var(--surface-3)"></i>healthy</span><span><i style="background:transparent;border:2.5px solid var(--text)"></i>tests positive</span></div>`));
    const rd = readout(host), c = ctl(host);
    let only = false;
    const dots = [];
    for (let i = 0; i < 100; i++) {
      const isSick = i < sick, pos = isSick ? i < tp : i < sick + fp;
      const cx = 22 + (i % 10) * 37, cy = 22 + Math.floor(i / 10) * 37;
      dots.push({ pos, el: S('circle', { cx, cy, r: 13, class: `${isSick ? 'fg-sick' : 'fg-well'} ${pos ? 'fg-pos' : ''}` }, svg) });
    }
    const b = btn(c, 'Show only positive tests', () => { only = !only; upd(); if (api.goal && only) api.solve('Among the positives, only a third are actually sick.'); });
    function upd() {
      dots.forEach(d => d.el.classList.toggle('fg-fade', only && !d.pos));
      b.textContent = only ? 'Show everyone' : 'Show only positive tests';
      rd.innerHTML = only ? `${tp + fp} positive tests: <b>${tp}</b> sick, <b>${fp}</b> healthy` : `100 people: ${sick} with the condition, ${100 - sick} healthy`;
    }
    upd();
  };

  /* ---------- Binary search guessing game ---------- */
  W.bsearch = (host, p, api) => {
    const N = p.n || 100, max = p.max || 7;
    const g = document.createElement('div'); g.className = 'bs-grid'; host.appendChild(g);
    const rd = readout(host), c = ctl(host);
    btn(c, 'New secret number', start, 'btn btn-sm btn-ghost');
    let secret, lo, hi, guesses, done;
    const cells = [];
    for (let i = 1; i <= N; i++) { const b = document.createElement('button'); b.type = 'button'; b.textContent = i; b.onclick = () => guess(i); g.appendChild(b); cells.push(b); }
    function start() { secret = 1 + Math.floor(Math.random() * N); lo = 1; hi = N; guesses = []; done = false; render(`Pick a number. Range 1–${N}.`); }
    function guess(x) {
      if (done || x < lo || x > hi) return;
      guesses.push(x);
      let msg;
      if (x === secret) {
        done = true;
        if (guesses.length <= max) { msg = `<span class="good-text">Found ${secret} in ${guesses.length} guesses!</span>`; if (api.goal) api.solve(`Found it in ${guesses.length}. Halving the range each time guarantees ≤ 7 guesses for 100 numbers.`); }
        else msg = `Found ${secret} in ${guesses.length} guesses. Can you do it in ${max} or fewer? Try always guessing the middle.`;
      } else if (x < secret) { lo = x + 1; msg = `<b>${x}</b> is too low ↑ · range now ${lo}–${hi}`; }
      else { hi = x - 1; msg = `<b>${x}</b> is too high ↓ · range now ${lo}–${hi}`; }
      render(msg);
    }
    function render(msg) {
      cells.forEach((b, i) => {
        const v = i + 1;
        b.className = done && v === secret ? 'found' : guesses.includes(v) ? 'guess' : v < lo || v > hi ? 'out' : '';
        b.disabled = done || v < lo || v > hi;
      });
      rd.innerHTML = `${msg} <span class="muted">· guesses ${guesses.length}/${max}</span>`;
    }
    start();
  };

  /* ---------- Code tracer ---------- */
  function hl(line) {
    return L.esc(line)
      .replace(/\b(for|in|while|if|else|elif|def|return|print|range|and|or|not)\b/g, m => (m === 'print' || m === 'range' ? `<span class="fn">${m}</span>` : `<span class="kw">${m}</span>`))
      .replace(/\b(\d+)\b/g, '<span class="nm">$1</span>');
  }
  W.trace = (host, p, api) => {
    const states = p.states;
    let i = 0;
    const wrap = L.h(`<div class="trace"><pre class="code">${p.code.map((l, k) => `<span class="tl"><span class="ln">${k + 1}</span>${hl(l)}</span>`).join('')}</pre><div><div class="vars"></div><div class="console"></div></div></div>`);
    host.appendChild(wrap);
    const lines = L.$$('.tl', wrap), vars = L.$('.vars', wrap), con = L.$('.console', wrap);
    const rd = readout(host), c = ctl(host);
    const bBack = btn(c, '◀ Back', () => { if (i > 0) { i--; upd(); } }, 'btn btn-sm');
    const bStep = btn(c, 'Step ▶', () => { if (i < states.length - 1) { i++; upd(); } }, 'btn btn-sm btn-primary');
    btn(c, 'Reset', () => { i = 0; upd(); }, 'btn btn-sm btn-ghost');
    function upd() {
      const s = states[i], prev = i > 0 ? states[i - 1].vars : {};
      lines.forEach((l, k) => l.classList.toggle('cur', k === s.line));
      const names = Object.keys(s.vars);
      vars.innerHTML = '<div class="muted small" style="font-family:var(--font);margin-bottom:4px">Variables</div>' + (names.length ? names.map(n => `<div class="vr ${prev[n] !== s.vars[n] ? 'changed' : ''}"><span>${n}</span><b>${s.vars[n]}</b></div>`).join('') : '<div class="muted">(none yet)</div>');
      con.textContent = '> ' + states.slice(0, i + 1).filter(x => x.out != null).map(x => x.out).join('\n> ');
      rd.innerHTML = `Step ${i + 1} of ${states.length}${s.note ? ` · <span class="muted">${s.note}</span>` : ''}`;
      bBack.disabled = i === 0; bStep.disabled = i === states.length - 1;
      if (api.goal && i === states.length - 1) api.solve(p.success || 'Program finished. Notice how each variable changed.');
    }
    upd();
  };

  /* ---------- Logic gate matcher ---------- */
  const GF = { AND: (a, b) => a & b, OR: (a, b) => a | b, XOR: (a, b) => a ^ b, NAND: (a, b) => 1 - (a & b), NOR: (a, b) => 1 - (a | b), XNOR: (a, b) => 1 - (a ^ b) };
  W.gates = (host, p, api) => {
    const target = p.target, opts = p.gates || ['AND', 'OR', 'XOR', 'NAND'];
    let gate = null, A = 0, B = 0;
    const svg = mkSvg(host, 440, 200);
    const c = ctl(host);
    seg(c, opts.map(o => [o, o]), null, v => { gate = v; upd(); });
    const table = L.h('<table class="tt"><thead><tr><th>A</th><th>B</th><th>Your gate</th><th>Mystery box</th><th></th></tr></thead><tbody></tbody></table>');
    host.appendChild(table);
    const rd = readout(host);
    function upd() {
      svg.innerHTML = '';
      const out = gate ? GF[gate](A, B) : 0;
      const wA = S('path', { d: 'M62 60 H130 V80 H170', class: 'wire' + (A ? ' on' : '') }, svg);
      const wB = S('path', { d: 'M62 140 H130 V120 H170', class: 'wire' + (B ? ' on' : '') }, svg);
      void wA; void wB;
      const bubble = gate && gate.startsWith('N') || gate === 'XNOR';
      const endX = gate ? (gate.includes('AND') ? 255 : 262) + (bubble ? 12 : 0) : 260;
      S('path', { d: `M${endX} 100 H360`, class: 'wire' + (gate && out ? ' on' : '') }, svg);
      if (!gate) { S('rect', { x: 170, y: 60, width: 90, height: 80, rx: 12, class: 'gate-q' }, svg); T(svg, 215, 108, '?', 'w-big'); }
      else {
        if (gate.includes('AND')) S('path', { d: 'M170 60 h45 a40 40 0 0 1 0 80 h-45 z', class: 'gate-body' }, svg);
        else {
          S('path', { d: 'M165 60 q55 0 97 40 q-42 40 -97 40 q25 -40 0 -80 z', class: 'gate-body' }, svg);
          if (gate.includes('XOR') || gate === 'XNOR') S('path', { d: 'M153 60 q25 40 0 80', class: 'gate-body', fill: 'none' }, svg);
        }
        if (bubble) S('circle', { cx: endX - 6, cy: 100, r: 6, class: 'gate-body' }, svg);
        T(svg, 210, 105, gate, 'w-small');
      }
      const nA = S('circle', { cx: 46, cy: 60, r: 18, class: 'in-node' + (A ? ' on' : '') }, svg); T(svg, 46, 65, String(A), 'w-big');
      const nB = S('circle', { cx: 46, cy: 140, r: 18, class: 'in-node' + (B ? ' on' : '') }, svg); T(svg, 46, 145, String(B), 'w-big');
      T(svg, 46, 30, 'A (tap)', 'w-small'); T(svg, 46, 180, 'B (tap)', 'w-small');
      nA.addEventListener('click', () => { A = 1 - A; upd(); }); nB.addEventListener('click', () => { B = 1 - B; upd(); });
      S('circle', { cx: 384, cy: 100, r: 22, class: 'lamp' + (gate && out ? ' on' : '') }, svg);
      T(svg, 384, 140, 'output', 'w-small');
      let all = !!gate;
      table.tBodies[0].innerHTML = [[0, 0], [0, 1], [1, 0], [1, 1]].map(([a, b], k) => {
        const y = gate ? GF[gate](a, b) : null, ok = y === target[k];
        if (!ok) all = false;
        return `<tr style="${a === A && b === B ? 'background:var(--primary-soft)' : ''}"><td>${a}</td><td>${b}</td><td>${y == null ? '–' : y}</td><td><b>${target[k]}</b></td><td class="${y == null ? '' : ok ? 'ok' : 'no'}">${y == null ? '' : ok ? '✓' : '✗'}</td></tr>`;
      }).join('');
      rd.innerHTML = gate ? (all ? `<span class="good-text">${gate} matches the mystery box on every row.</span>` : `${gate} doesn’t match every row yet.`) : 'Choose a gate. Tap A and B to test inputs.';
      if (api.goal && all) api.solve(p.success || `${gate} matches the mystery box.`);
    }
    upd();
  };

  /* ---------- Projectile launcher ---------- */
  W.projectile = (host, p, api) => {
    const g = 9.8, T0 = p.target || 40, tol = p.tol || 2;
    const P = plane(0, 100, 0, 48, 600, 300, 26);
    const svg = mkSvg(host, 600, 300);
    for (let x = 0; x <= 100; x += 10) { S('line', { x1: P.X(x), y1: P.Y(0), x2: P.X(x), y2: P.Y(0) + 6, class: 'axis' }, svg); T(svg, P.X(x), P.Y(0) + 19, `${x}m`); }
    S('rect', { x: P.X(T0 - tol), y: P.Y(0) - 5, width: P.X(T0 + tol) - P.X(T0 - tol), height: 10, class: 'w-zone' }, svg);
    S('line', { x1: P.X(T0), y1: P.Y(0), x2: P.X(T0), y2: P.Y(9), class: 'w-pole' }, svg);
    S('polygon', { points: `${P.X(T0)},${P.Y(9)} ${P.X(T0) + 22},${P.Y(8)} ${P.X(T0)},${P.Y(7)}`, class: 'w-flag' }, svg);
    S('line', { x1: P.X(0), y1: P.Y(0), x2: P.X(100), y2: P.Y(0), class: 'w-ground' }, svg);
    const trails = S('g', {}, svg), path = S('path', { class: 'w-path' }, svg);
    const cannon = S('line', { x1: P.X(0), y1: P.Y(0), class: 'w-cannon' }, svg);
    const ball = S('circle', { r: 7, class: 'w-ball', cx: P.X(0), cy: P.Y(0) }, svg);
    const rd = readout(host), c = ctl(host);
    let ang = p.angle || 30, v = p.speed || 15, raf = 0, flying = false;
    slider(c, { label: 'angle θ', min: 5, max: 85, step: 1, value: ang, fmt: x => x + '°' }, x => { ang = x; aim(); });
    slider(c, { label: 'speed v', min: 5, max: 30, step: 0.5, value: v, fmt: x => x + ' m/s' }, x => { v = x; });
    const bL = btn(c, 'Launch', launch, 'btn btn-primary');
    function aim() { const r = (ang * Math.PI) / 180; cannon.setAttribute('x2', P.X(0) + 30 * Math.cos(r)); cannon.setAttribute('y2', P.Y(0) - 30 * Math.sin(r)); }
    function launch() {
      if (flying) return;
      flying = true; bL.disabled = true;
      const r = (ang * Math.PI) / 180, vx = v * Math.cos(r), vy = v * Math.sin(r), tf = (2 * vy) / g, start = performance.now();
      let d = `M${P.X(0)} ${P.Y(0)}`;
      const step = now => {
        const t = Math.min(tf, ((now - start) / 1000) * 1.6), x = vx * t, y = Math.max(0, vy * t - 0.5 * g * t * t);
        ball.setAttribute('cx', P.X(x)); ball.setAttribute('cy', P.Y(y));
        d += ` L${P.X(x).toFixed(1)} ${P.Y(y).toFixed(1)}`; path.setAttribute('d', d);
        if (t < tf) { raf = requestAnimationFrame(step); return; }
        flying = false; bL.disabled = false;
        const R = (v * v * Math.sin(2 * r)) / g, hit = Math.abs(R - T0) <= tol;
        const tr = S('path', { d, class: 'w-trail' }, trails); void tr;
        while (trails.childNodes.length > 4) trails.removeChild(trails.firstChild);
        path.setAttribute('d', '');
        rd.innerHTML = hit ? `<span class="good-text">Hit! Landed at ${R.toFixed(1)} m.</span>` : `Landed at <b>${R.toFixed(1)} m</b> · ${R < T0 ? 'too short' : 'too far'} by ${Math.abs(R - T0).toFixed(1)} m`;
        if (hit && api.goal) api.solve(p.success || `Bullseye at ${R.toFixed(1)} m with θ = ${ang}° and v = ${v} m/s.`);
      };
      raf = requestAnimationFrame(step);
    }
    aim();
    rd.textContent = `Target: ${T0} m (±${tol} m). Set an angle and speed, then launch.`;
    return { destroy() { cancelAnimationFrame(raf); } };
  };

  /* ---------- Perceptron decision boundary ---------- */
  W.perceptron = (host, p, api) => {
    const R = 5, P = plane(-R, R, -R, R, 400, 400), pts = p.points;
    const svg = mkSvg(host, 400, 400);
    const cells = [];
    const cg = S('g', {}, svg);
    for (let i = 0; i < 20; i++) for (let j = 0; j < 20; j++) {
      const x = -R + (i + 0.5) * 0.5, y = -R + (j + 0.5) * 0.5;
      cells.push({ x, y, el: S('rect', { x: P.X(x - 0.25), y: P.Y(y + 0.25), width: P.X(0.5) - P.X(0) + 0.5, height: P.Y(0) - P.Y(0.5) + 0.5 }, cg) });
    }
    grid(svg, P, 1);
    const bnd = S('line', { class: 'w-boundary' }, svg);
    const marks = pts.map(([x, y, lab]) => {
      const g = S('g', {}, svg);
      const ring = S('circle', { cx: P.X(x), cy: P.Y(y), r: 13, class: 'p-wrong' }, g);
      if (lab) S('circle', { cx: P.X(x), cy: P.Y(y), r: 8, class: 'p-a' }, g);
      else S('polygon', { points: `${P.X(x)},${P.Y(y) - 9} ${P.X(x) + 8.5},${P.Y(y) + 6} ${P.X(x) - 8.5},${P.Y(y) + 6}`, class: 'p-b' }, g);
      return { x, y, lab, ring };
    });
    host.appendChild(L.h('<div class="legend"><span><i style="background:var(--primary)"></i>class 1 (should fire)</span><span><i style="background:var(--accent);border-radius:2px"></i>class 0 (should stay quiet)</span><span><i style="border:3px solid var(--bad)"></i>misclassified</span></div>'));
    const rd = readout(host), c = ctl(host);
    let w1 = p.w1 != null ? p.w1 : 0, w2 = p.w2 != null ? p.w2 : 1, b = p.b != null ? p.b : 0;
    slider(c, { label: 'weight w₁', min: -3, max: 3, step: 0.1, value: w1 }, v => { w1 = v; upd(); });
    slider(c, { label: 'weight w₂', min: -3, max: 3, step: 0.1, value: w2 }, v => { w2 = v; upd(); });
    slider(c, { label: 'bias b', min: -5, max: 5, step: 0.5, value: b }, v => { b = v; upd(); });
    function upd() {
      cells.forEach(cl => cl.el.setAttribute('class', w1 * cl.x + w2 * cl.y + b > 0 ? 'cell-pos' : 'cell-neg'));
      if (Math.abs(w2) > 1e-9) { bnd.setAttribute('x1', P.X(-R)); bnd.setAttribute('y1', P.Y(-(w1 * -R + b) / w2)); bnd.setAttribute('x2', P.X(R)); bnd.setAttribute('y2', P.Y(-(w1 * R + b) / w2)); bnd.style.display = ''; }
      else if (Math.abs(w1) > 1e-9) { const x = -b / w1; bnd.setAttribute('x1', P.X(x)); bnd.setAttribute('y1', P.Y(-R)); bnd.setAttribute('x2', P.X(x)); bnd.setAttribute('y2', P.Y(R)); bnd.style.display = ''; }
      else bnd.style.display = 'none';
      let ok = 0;
      marks.forEach(m => { const pred = w1 * m.x + w2 * m.y + b > 0 ? 1 : 0, good = pred === m.lab; m.ring.style.display = good ? 'none' : ''; if (good) ok++; });
      rd.innerHTML = `fires when <span class="eq">${L.fmt(w1, 2)}·<i>x</i> + ${L.fmt(w2, 2)}·<i>y</i> + ${L.fmt(b, 2)} &gt; 0</span> · correct: <b class="${ok === marks.length ? 'good-text' : ''}">${ok}/${marks.length}</b>`;
      if (api.goal && ok === marks.length) api.solve(p.success || 'Every point is on the correct side of the boundary.');
    }
    upd();
  };

  /* ---------- Knights & knaves assigner ---------- */
  W.knights = (host, p, api) => {
    const people = p.people, asg = {};
    people.forEach(q => { asg[q.name] = null; });
    const box = document.createElement('div'); box.className = 'kk'; host.appendChild(box);
    const rd = readout(host);
    const cards = people.map(q => {
      const card = L.h(`<div class="kk-card"><div class="kk-av" style="background:${L.avatarColor(q.name)}">${q.name[0]}</div><div class="kk-say"><b>${q.name}</b> says: “${q.says}”<i class="st">Pick a role</i></div></div>`);
      seg(card, [[true, 'Knight'], [false, 'Knave']], null, v => { asg[q.name] = v; upd(); });
      box.appendChild(card);
      return { q, card, st: L.$('.st', card) };
    });
    function upd() {
      const full = people.every(q => asg[q.name] !== null);
      let all = full;
      cards.forEach(({ q, card, st }) => {
        card.classList.remove('ok', 'no');
        if (asg[q.name] === null) { st.textContent = 'Pick a role'; all = false; return; }
        if (!full) { st.textContent = 'Assign everyone to check consistency'; return; }
        const truth = !!q.claim(asg), consistent = asg[q.name] ? truth : !truth;
        card.classList.add(consistent ? 'ok' : 'no');
        st.textContent = consistent ? `✓ Consistent: the statement is ${truth ? 'true' : 'false'}, as a ${asg[q.name] ? 'knight' : 'knave'} requires.` : `✗ A ${asg[q.name] ? 'knight can’t say something false' : 'knave can’t say something true'}.`;
        if (!consistent) all = false;
      });
      rd.innerHTML = all ? '<span class="good-text">Every statement is consistent. Puzzle solved!</span>' : full ? 'Someone’s statement contradicts their role.' : '';
      if (api.goal && all) api.solve(p.success || 'Everyone’s statement matches their nature.');
    }
    upd();
  };

  /* ---------- Vector addition (drag the tip of b) ---------- */
  W.vectors = (host, p, api) => {
    const R = 6, P = plane(-R, R, -R, R, 400, 400), a = p.a || [2, 1], T0 = p.target;
    let b = (p.b || [1, -2]).slice();
    const id = 'v' + ++uid;
    const svg = mkSvg(host, 400, 400);
    const defs = S('defs', {}, svg);
    ['a', 'b', 'r'].forEach(k => { const m = S('marker', { id: `${id}${k}`, viewBox: '0 0 10 10', refX: 8, refY: 5, markerWidth: 5, markerHeight: 5, orient: 'auto-start-reverse' }, defs); S('path', { d: 'M0 0L10 5L0 10z', class: 'mk-' + k }, m); });
    grid(svg, P, 1, 1, 2);
    const star = T0 ? S('polygon', { class: 'w-star' }, svg) : null;
    if (star) { const cx = P.X(T0[0]), cy = P.Y(T0[1]); let pts = ''; for (let i = 0; i < 10; i++) { const rr = i % 2 ? 6 : 14, an = (Math.PI / 5) * i - Math.PI / 2; pts += `${cx + rr * Math.cos(an)},${cy + rr * Math.sin(an)} `; } star.setAttribute('points', pts); }
    const lr = S('line', { class: 'vec-r', 'marker-end': `url(#${id}r)` }, svg);
    const la = S('line', { class: 'vec-a', 'marker-end': `url(#${id}a)`, x1: P.X(0), y1: P.Y(0), x2: P.X(a[0]), y2: P.Y(a[1]) }, svg);
    const lb = S('line', { class: 'vec-b', 'marker-end': `url(#${id}b)` }, svg);
    void la;
    const tA = T(svg, 0, 0, 'a', 'w-big'), tB = T(svg, 0, 0, 'b', 'w-big');
    tA.setAttribute('x', P.X(a[0] / 2) - 10); tA.setAttribute('y', P.Y(a[1] / 2) - 8); tA.style.fill = 'var(--primary)'; tB.style.fill = 'var(--accent)';
    const hit = S('circle', { r: 22, class: 'w-handle-hit' }, svg), handle = S('circle', { r: 9, class: 'w-handle' }, svg);
    handle.style.pointerEvents = 'none';
    const rd = readout(host);
    draggable(svg, hit, pt => {
      const x = L.clamp(Math.round(P.iX(pt.x)), -R, R), y = L.clamp(Math.round(P.iY(pt.y)), -R, R);
      const nb = [x - a[0], y - a[1]];
      if (nb[0] !== b[0] || nb[1] !== b[1]) { b = nb; upd(); }
    });
    function upd() {
      const s = [a[0] + b[0], a[1] + b[1]];
      lb.setAttribute('x1', P.X(a[0])); lb.setAttribute('y1', P.Y(a[1])); lb.setAttribute('x2', P.X(s[0])); lb.setAttribute('y2', P.Y(s[1]));
      lr.setAttribute('x1', P.X(0)); lr.setAttribute('y1', P.Y(0)); lr.setAttribute('x2', P.X(s[0])); lr.setAttribute('y2', P.Y(s[1]));
      [hit, handle].forEach(e => { e.setAttribute('cx', P.X(s[0])); e.setAttribute('cy', P.Y(s[1])); });
      tB.setAttribute('x', P.X(a[0] + b[0] / 2) + 10); tB.setAttribute('y', P.Y(a[1] + b[1] / 2) + 4);
      const done = T0 && s[0] === T0[0] && s[1] === T0[1];
      if (star) star.classList.toggle('hit', !!done);
      rd.innerHTML = `<b style="color:var(--primary)">a</b> = (${a.map(L.N).join(', ')}) &nbsp;+&nbsp; <b style="color:var(--accent)">b</b> = (${b.map(L.N).join(', ')}) &nbsp;=&nbsp; <b style="color:var(--good)">a + b</b> = (${s.map(L.N).join(', ')})` + (T0 ? ` <span class="muted">· star at (${T0.map(L.N).join(', ')})</span>` : '');
      if (api.goal && done) api.solve(p.success || `a + b lands on the star: b = (${b.map(L.N).join(', ')}).`);
    }
    upd();
  };

  /* ---------- Least-squares line fitting ---------- */
  W.regression = (host, p, api) => {
    const pts = p.points, P = plane(0, 10, 0, 10, 420, 360, 28);
    const n = pts.length, mx = pts.reduce((s, q) => s + q[0], 0) / n, my = pts.reduce((s, q) => s + q[1], 0) / n;
    const sxy = pts.reduce((s, q) => s + (q[0] - mx) * (q[1] - my), 0), sxx = pts.reduce((s, q) => s + (q[0] - mx) ** 2, 0);
    const mB = sxy / sxx, bB = my - mB * mx;
    const sse = (m, b) => pts.reduce((s, q) => s + (q[1] - (m * q[0] + b)) ** 2, 0), best = sse(mB, bB);
    const svg = mkSvg(host, 420, 360); grid(svg, P, 1, 1, 2);
    const res = S('g', {}, svg), ln = S('line', { class: 'w-line' }, svg);
    pts.forEach(([x, y]) => S('circle', { cx: P.X(x), cy: P.Y(y), r: 6, class: 'w-pt' }, svg));
    const rd = readout(host), c = ctl(host);
    let m = p.m != null ? p.m : 0, b = p.b != null ? p.b : 5, solved = false;
    slider(c, { label: 'slope <i>m</i>', min: -1, max: 2, step: 0.05, value: m }, v => { m = v; upd(); });
    slider(c, { label: 'intercept <i>b</i>', min: -2, max: 8, step: 0.1, value: b }, v => { b = v; upd(); });
    function upd() {
      ln.setAttribute('x1', P.X(0)); ln.setAttribute('y1', P.Y(b)); ln.setAttribute('x2', P.X(10)); ln.setAttribute('y2', P.Y(10 * m + b));
      res.innerHTML = '';
      pts.forEach(([x, y]) => S('line', { x1: P.X(x), y1: P.Y(y), x2: P.X(x), y2: P.Y(m * x + b), class: 'w-resid' }, res));
      const e = sse(m, b), good = e <= best * 1.15 + 0.08;
      if (good) solved = true;
      rd.innerHTML = `<span class="eq"><i>y</i> = ${fmtLine(+m.toFixed(2), +b.toFixed(2))}</span> · total squared error <b class="${good ? 'good-text' : ''}">${e.toFixed(2)}</b>` + (solved ? ` <span class="muted">· best possible ${best.toFixed(2)}</span>` : '');
      if (api.goal && good) api.solve(p.success || `SSE ${e.toFixed(2)}, within reach of the least-squares minimum (${best.toFixed(2)}).`);
    }
    upd();
  };

  /* ---------- Modular clock ---------- */
  W.clock = (host, p, api) => {
    const n = p.n || 12, steps = p.steps || [1, 5], target = p.target;
    const svg = mkSvg(host, 300, 300), cx = 150, cy = 150, R = 118;
    S('circle', { cx, cy, r: R + 14, class: 'w-clock' }, svg);
    let ring = null;
    for (let k = 0; k < n; k++) {
      const an = (2 * Math.PI * k) / n - Math.PI / 2, x = cx + R * Math.cos(an), y = cy + R * Math.sin(an);
      if (k === target) ring = S('circle', { cx: x, cy: y, r: 16, class: 'w-tgt-ring' }, svg);
      T(svg, x, y + 5, String(k), 'w-tnum');
    }
    const hand = S('g', { class: 'w-clock-hand' }, svg);
    S('line', { x1: cx, y1: cy, x2: cx, y2: cy - R + 26, class: 'w-hand' }, hand);
    S('circle', { cx, cy, r: 8, class: 'w-pivot' }, svg);
    hand.style.transformOrigin = `${cx}px ${cy}px`;
    const rd = readout(host), c = ctl(host);
    let moves = [];
    steps.forEach(s => btn(c, `+${s}`, () => { moves.push(s); upd(); }, 'btn btn-primary'));
    btn(c, 'Reset', () => { moves = []; upd(); }, 'btn btn-sm btn-ghost');
    function upd() {
      const total = moves.reduce((a, b) => a + b, 0), pos = total % n;
      hand.style.transform = `rotate(${(total * 360) / n}deg)`;
      if (ring) ring.classList.toggle('hit', pos === target && moves.length > 0);
      rd.innerHTML = moves.length ? `0 ${moves.map(s => '+ ' + s).join(' ')} = ${total} → lands on <b>${pos}</b> <span class="muted">(${total} mod ${n})</span>` : `Start at 0${target != null ? ` · goal: land on <b>${target}</b>` : ''}`;
      if (api.goal && target != null && moves.length && pos === target) api.solve(p.success || `Landed on ${target} after ${moves.length} moves: ${total} mod ${n} = ${target}.`);
    }
    upd();
  };

  /* ---------- Draggable dot plot: mean vs median ---------- */
  W.dotplot = (host, p, api) => {
    const vals = p.values.slice(), P = plane(0, 20, 0, 6, 480, 230, 26), axisY = 180;
    const svg = mkSvg(host, 480, 230);
    S('line', { x1: P.X(0), y1: axisY, x2: P.X(20), y2: axisY, class: 'axis' }, svg);
    for (let x = 0; x <= 20; x += 2) { S('line', { x1: P.X(x), y1: axisY, x2: P.X(x), y2: axisY + 5, class: 'axis' }, svg); T(svg, P.X(x), axisY + 18, String(x)); }
    const med = S('line', { y1: 20, y2: axisY, class: 'w-median' }, svg), medT = T(svg, 0, 16, 'median', 'w-small');
    medT.style.fill = 'var(--good)';
    const mean = S('polygon', { class: 'w-mean' }, svg), meanT = T(svg, 0, axisY + 42, 'mean', 'w-small');
    meanT.style.fill = 'var(--accent)';
    const dots = vals.map((v, i) => { const e = S('circle', { r: 10, class: 'w-dotp' }, svg); draggable(svg, e, pt => { const nv = L.clamp(Math.round(P.iX(pt.x)), 0, 20); if (nv !== vals[i]) { vals[i] = nv; upd(); } }); return e; });
    const rd = readout(host);
    function upd() {
      const seen = {};
      vals.forEach((v, i) => { const k = (seen[v] = (seen[v] || 0) + 1); dots[i].setAttribute('cx', P.X(v)); dots[i].setAttribute('cy', axisY - 12 - (k - 1) * 22); });
      const sorted = vals.slice().sort((a, b) => a - b), n = sorted.length;
      const md = n % 2 ? sorted[(n - 1) / 2] : (sorted[n / 2 - 1] + sorted[n / 2]) / 2;
      const mn = vals.reduce((a, b) => a + b, 0) / n;
      med.setAttribute('x1', P.X(md)); med.setAttribute('x2', P.X(md)); medT.setAttribute('x', P.X(md));
      mean.setAttribute('points', `${P.X(mn)},${axisY + 6} ${P.X(mn) + 8},${axisY + 24} ${P.X(mn) - 8},${axisY + 24}`); meanT.setAttribute('x', P.X(mn));
      rd.innerHTML = `<span style="color:var(--accent)">mean <b>${mn.toFixed(2)}</b></span> · <span style="color:var(--good)">median <b>${L.fmt(md)}</b></span> · difference <b>${(mn - md).toFixed(2)}</b>`;
      if (api.goal && p.goal === 'skew' && mn - md >= 2) api.solve(p.success || 'One far-out value dragged the mean away, while the median barely moved.');
    }
    upd();
  };
})(window.L);
