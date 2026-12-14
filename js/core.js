/* Core helpers shared by every module. Everything hangs off window.L. */
window.L = window.L || {};
(function (L) {
  'use strict';
  L.pages = {};
  L.widgets = {};
  L.gens = {};

  L.$ = (s, r = document) => r.querySelector(s);
  L.$$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  L.esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  L.h = str => { const t = document.createElement('template'); t.innerHTML = str.trim(); return t.content.firstElementChild; };
  L.clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  /* ---------- seeded randomness ---------- */
  L.rng = seed => {
    let a = seed >>> 0;
    return () => {
      a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  };
  L.hash = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
  L.ri = (r, a, b) => a + Math.floor(r() * (b - a + 1));
  L.pick = (r, arr) => arr[Math.floor(r() * arr.length)];
  L.shuffle = (r, arr) => { const a = arr.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  L.seed = () => Math.floor(Math.random() * 2 ** 31);

  /* ---------- number helpers ---------- */
  L.gcd = (a, b) => { a = Math.abs(a); b = Math.abs(b); while (b) [a, b] = [b, a % b]; return a; };
  L.lcm = (a, b) => (a / L.gcd(a, b)) * b;
  L.frac = (n, d) => { if (d < 0) { n = -n; d = -d; } const g = L.gcd(n, d) || 1; n /= g; d /= g; return d === 1 ? String(n) : `${n}/${d}`; };
  L.fmt = (v, dp = 3) => (isFinite(v) ? String(+(+v).toFixed(dp)) : String(v));
  L.N = v => (v < 0 ? '−' + L.fmt(-v) : L.fmt(v));

  /* Parse a learner's typed answer: decimals, fractions (3/4), percents, unicode minus, thousands commas. */
  L.parseAnswer = str => {
    let s = String(str).trim().replace(/[−–]/g, '-').replace(/,/g, '').replace(/\s+/g, '');
    if (!s) return NaN;
    let pct = false;
    if (s.endsWith('%')) { pct = true; s = s.slice(0, -1); }
    let v = NaN;
    const m = s.match(/^(-?\d*\.?\d+)\/(-?\d*\.?\d+)$/);
    if (m) v = parseFloat(m[1]) / parseFloat(m[2]);
    else if (/^-?\d*\.?\d+(e-?\d+)?$/i.test(s)) v = parseFloat(s);
    return pct ? v / 100 : v;
  };
  /* Check a numeric step. Integer answers must be exact; others get a small relative tolerance. */
  L.checkNum = (step, raw) => {
    const v = L.parseAnswer(raw);
    if (isNaN(v)) return { invalid: true };
    const ans = step.answer;
    const tol = step.tol != null ? step.tol : (Number.isInteger(ans) ? 1e-9 : Math.max(0.001, 0.005 * Math.abs(ans)));
    const close = x => Math.abs(x - ans) <= tol + 1e-12;
    const ok = close(v) || (/%/.test(raw) && close(v * 100));
    let msg = null;
    if (!ok && step.why) for (const w of step.why) { try { if (w.test(v)) { msg = w.msg; break; } } catch (e) { /* ignore */ } }
    return { ok, v, msg };
  };

  /* ---------- dates (local time) ---------- */
  const pad = n => String(n).padStart(2, '0');
  L.ymd = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  L.today = () => L.ymd(new Date());
  L.parseYmd = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
  L.addDays = (s, n) => { const d = L.parseYmd(s); d.setDate(d.getDate() + n); return L.ymd(d); };
  L.weekStart = (date = new Date()) => { const d = new Date(date.getFullYear(), date.getMonth(), date.getDate()); d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); return d; };
  L.weekId = date => L.ymd(L.weekStart(date));
  L.weekFraction = () => L.clamp((Date.now() - L.weekStart().getTime()) / (7 * 864e5), 0, 1);
  L.untilNextWeek = () => {
    const end = L.weekStart(); end.setDate(end.getDate() + 7);
    const ms = end - Date.now(); const d = Math.floor(ms / 864e5), h = Math.floor((ms % 864e5) / 36e5);
    return d > 0 ? `${d}d ${h}h` : `${h}h ${Math.floor((ms % 36e5) / 6e4)}m`;
  };
  L.untilTomorrow = () => {
    const t = new Date(); t.setHours(24, 0, 0, 0); const ms = t - Date.now();
    return `${Math.floor(ms / 36e5)}h ${Math.floor((ms % 36e5) / 6e4)}m`;
  };
  L.greeting = () => { const h = new Date().getHours(); return h < 5 ? 'Up late' : h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening'; };

  /* ---------- UI feedback ---------- */
  L.toast = (msg, kind = '') => {
    const host = L.$('#toasts'); if (!host) return;
    const t = L.h(`<div class="toast ${kind}">${msg}</div>`);
    host.appendChild(t);
    setTimeout(() => { t.style.transition = 'opacity .3s'; t.style.opacity = '0'; setTimeout(() => t.remove(), 320); }, 2200);
  };
  L.burst = () => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const b = L.h('<div class="burst"></div>');
    const colors = ['var(--primary)', 'var(--accent)', 'var(--good)', 'var(--warn)', 'var(--ai)', 'var(--science)'];
    for (let i = 0; i < 46; i++) {
      const p = document.createElement('i');
      const ang = Math.random() * Math.PI * 2, dist = 140 + Math.random() * 260;
      p.style.background = colors[i % colors.length];
      p.style.setProperty('--dx', `${Math.cos(ang) * dist}px`);
      p.style.setProperty('--dy', `${Math.sin(ang) * dist + 120}px`);
      p.style.setProperty('--rot', `${Math.random() * 720 - 360}deg`);
      p.style.animationDelay = `${Math.random() * 0.12}s`;
      b.appendChild(p);
    }
    document.body.appendChild(b);
    setTimeout(() => b.remove(), 1500);
  };

  /* ---------- icons (simple stroke glyphs) ---------- */
  const IC = {
    home: '<path d="M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>',
    book: '<path d="M4 19V5a2 2 0 0 1 2-2h14v15H6a2 2 0 0 0-2 2 2 2 0 0 0 2 2h14"/>',
    path: '<circle cx="6" cy="5" r="2.5"/><circle cx="18" cy="19" r="2.5"/><path d="M8.5 5H15a3.5 3.5 0 0 1 0 7H9a3.5 3.5 0 0 0 0 7h6.5"/>',
    bolt: '<path d="M13 2L4 14h7l-1 8 9-12h-7z"/>',
    trophy: '<path d="M8 4h8v5a4 4 0 0 1-8 0z"/><path d="M8 6H5a3 3 0 0 0 3 4M16 6h3a3 3 0 0 1-3 4M12 13v4M8 21h8M9 17h6"/>',
    globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"/>',
    user: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
    spark: '<path d="M12 3l1.9 5.6L19.5 10.5l-5.6 1.9L12 18l-1.9-5.6L4.5 10.5l5.6-1.9z"/><path d="M19 17l.7 2 2 .7-2 .7-.7 2-.7-2-2-.7 2-.7z"/>',
    flame: '<path d="M12 22c4 0 7-3 7-7.2 0-4.6-3.6-6.6-4.6-10.8-2 1.8-3 3.8-3 6-1-.8-1.8-2-2-3.6C7.3 8.2 5 11 5 14.8 5 19 8 22 12 22z"/>',
    school: '<path d="M2 9l10-5 10 5-10 5z"/><path d="M6 11v5c3 2.4 9 2.4 12 0v-5M22 9v6"/>',
    refresh: '<path d="M20 11a8 8 0 1 0-2.3 5.7"/><path d="M20 4v7h-7"/>',
    check: '<path d="M4 12.5l5 5L20 6.5"/>',
    x: '<path d="M6 6l12 12M18 6L6 18"/>',
    lock: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
    moon: '<path d="M20 14.5A8 8 0 0 1 9.5 4 8 8 0 1 0 20 14.5z"/>',
    play: '<path d="M7 4.5v15l12-7.5z"/>',
    chevron: '<path d="M9 5l7 7-7 7"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/>',
    target: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>',
    brain: '<path d="M9 4a3 3 0 0 0-3 3 3 3 0 0 0-2 5 3 3 0 0 0 2 5 3 3 0 0 0 3 3h1V4zM15 4a3 3 0 0 1 3 3 3 3 0 0 1 2 5 3 3 0 0 1-2 5 3 3 0 0 1-3 3h-1V4z"/>',
    sigma: '<path d="M18 5H6l6 7-6 7h12"/>',
    code: '<path d="M8 7l-5 5 5 5M16 7l5 5-5 5M14 4l-4 16"/>',
    chart: '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
    atom: '<circle cx="12" cy="12" r="1.5"/><ellipse cx="12" cy="12" rx="10" ry="4"/><ellipse cx="12" cy="12" rx="10" ry="4" transform="rotate(60 12 12)"/><ellipse cx="12" cy="12" rx="10" ry="4" transform="rotate(120 12 12)"/>',
    puzzle: '<path d="M10 3h4v3a2 2 0 1 0 4 0V6h3v5h-2a2 2 0 1 0 0 4h2v6h-6v-2a2 2 0 1 0-4 0v2H3v-6h2a2 2 0 1 0 0-4H3V6h7z"/>',
    upload: '<path d="M12 16V4M7 9l5-5 5 5M4 20h16"/>',
    download: '<path d="M12 4v12M7 11l5 5 5-5M4 20h16"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    star: '<path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z"/>',
    copy: '<rect x="8" y="8" width="13" height="13" rx="2"/><path d="M16 8V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h3"/>',
    send: '<path d="M4 12l16-8-6 16-2-7z"/>',
    bulb: '<path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-4 10.5c.8.8 1 1.5 1 2.5h6c0-1 .2-1.7 1-2.5A6 6 0 0 0 12 3z"/>',
  };
  L.icon = (name, cls = '') => `<svg class="ic ${cls}" viewBox="0 0 24 24" aria-hidden="true">${IC[name] || ''}</svg>`;
  L.domainIcon = { math: 'sigma', cs: 'code', ai: 'brain', data: 'chart', science: 'atom', logic: 'puzzle' };

  /* ---------- generative course art (deterministic per id) ---------- */
  L.art = (id, domain) => {
    const r = L.rng(L.hash(id));
    const c = `var(--${domain})`;
    const fills = [c, c, 'var(--accent)', 'var(--text)'];
    let shapes = '';
    const n = 4 + Math.floor(r() * 3);
    for (let i = 0; i < n; i++) {
      const kind = Math.floor(r() * 4);
      const x = (20 + r() * 160).toFixed(1), y = (15 + r() * 90).toFixed(1), s = 16 + r() * 44;
      const fill = fills[Math.floor(r() * fills.length)];
      const op = (0.18 + r() * 0.7).toFixed(2), rot = Math.floor(r() * 360);
      if (kind === 0) shapes += `<circle cx="${x}" cy="${y}" r="${(s / 2).toFixed(1)}" style="fill:${fill};opacity:${op}"/>`;
      else if (kind === 1) shapes += `<rect x="${(x - s / 2).toFixed(1)}" y="${(y - s / 2).toFixed(1)}" width="${s.toFixed(1)}" height="${s.toFixed(1)}" rx="5" style="fill:${fill};opacity:${op}" transform="rotate(${rot} ${x} ${y})"/>`;
      else if (kind === 2) shapes += `<polygon points="${x},${(y - s / 2).toFixed(1)} ${(+x + s / 2).toFixed(1)},${(+y + s / 2).toFixed(1)} ${(x - s / 2).toFixed(1)},${(+y + s / 2).toFixed(1)}" style="fill:${fill};opacity:${op}" transform="rotate(${rot} ${x} ${y})"/>`;
      else shapes += `<path d="M${(x - s / 2).toFixed(1)} ${y} a${(s / 2).toFixed(1)} ${(s / 2).toFixed(1)} 0 0 1 ${s.toFixed(1)} 0" style="fill:none;stroke:${fill};stroke-width:6;stroke-linecap:round;opacity:${op}"/>`;
    }
    return `<svg class="art" viewBox="0 0 200 120" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><rect width="200" height="120" style="fill:${c};opacity:.13"/>${shapes}</svg>`;
  };

  L.avatarColor = name => `hsl(${L.hash(name || 'x') % 360} 62% 52%)`;
  L.initial = name => (String(name || '?').trim()[0] || '?').toUpperCase();
})(window.L);
