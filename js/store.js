/* Persistent learner state (localStorage), progress rules, spaced review, and league simulation. */
(function (L) {
  'use strict';
  const KEY = 'lumen.state.v1';
  const defaults = () => ({
    v: 1,
    user: { name: '', role: 'learner', onboarded: false, interests: [], goalXP: 50, level: null, path: null, createdAt: Date.now() },
    xp: 0,
    weekly: { week: null, xp: 0 },
    league: { tier: 0, history: [], pending: null },
    streak: { count: 0, last: null, best: 0 },
    items: {},      // itemId -> { done, best, at }
    mastery: {},    // conceptId -> { m: 0..1, n, c }
    reviews: {},    // conceptId -> { interval, due }
    daily: {},      // ymd -> { solved, firstTry }
    activity: {},   // ymd -> xp
    enrolled: [],   // courses pinned to the dashboard
    classes: [],    // educator classrooms
    settings: { theme: 'auto' },
    lastItem: null,
  });

  let s;
  const subs = new Set();
  function load() {
    let raw = {};
    try { raw = JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { raw = {}; }
    const d = defaults();
    s = Object.assign({}, d, raw);
    for (const k of Object.keys(d)) {
      if (d[k] && typeof d[k] === 'object' && !Array.isArray(d[k])) s[k] = Object.assign({}, d[k], raw[k] || {});
    }
  }
  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(s)); } catch (e) { /* storage full or blocked: keep in memory */ }
    subs.forEach(f => { try { f(s); } catch (e) { console.error(e); } });
  }
  load();

  L.store = {
    get s() { return s; },
    save,
    on(f) { subs.add(f); return () => subs.delete(f); },
    reset() { s = defaults(); save(); },
    export() { return JSON.stringify(s, null, 2); },
    import(json) {
      const raw = JSON.parse(json);
      if (!raw || typeof raw !== 'object' || !raw.user) throw new Error('That file is not a Lumen backup.');
      try { localStorage.setItem(KEY, JSON.stringify(raw)); } catch (e) { /* ignore */ }
      load(); save();
    },
  };

  /* ---------------- progress rules ---------------- */
  const P = (L.progress = {});
  P.rollWeek = () => {
    const wk = L.weekId();
    if (s.weekly.week === wk) return;
    if (s.weekly.week && s.weekly.xp > 0) {
      const res = L.league.finalize(s.weekly.week, s.league.tier, s.weekly.xp);
      const from = s.league.tier;
      s.league.tier = L.clamp(from + res.move, 0, L.league.tiers.length - 1);
      s.league.history.unshift({ week: s.weekly.week, tier: from, rank: res.rank, xp: s.weekly.xp, move: res.move });
      s.league.history = s.league.history.slice(0, 12);
      s.league.pending = { rank: res.rank, move: res.move, tier: s.league.tier };
    }
    s.weekly = { week: wk, xp: 0 };
  };
  P.touchStreak = () => {
    const t = L.today();
    if (s.streak.last === t) return;
    s.streak.count = s.streak.last === L.addDays(t, -1) ? s.streak.count + 1 : 1;
    s.streak.best = Math.max(s.streak.best, s.streak.count);
    s.streak.last = t;
  };
  P.addXP = n => {
    n = Math.round(n);
    if (n <= 0) return;
    P.rollWeek();
    s.xp += n;
    s.weekly.xp += n;
    const t = L.today();
    s.activity[t] = (s.activity[t] || 0) + n;
    P.touchStreak();
    save();
  };
  P.streak = () => { const t = L.today(); return s.streak.last === t || s.streak.last === L.addDays(t, -1) ? s.streak.count : 0; };
  P.streakToday = () => s.streak.last === L.today();
  P.todayXP = () => s.activity[L.today()] || 0;
  P.weeklyXP = () => { P.rollWeek(); return s.weekly.xp; };

  /* mastery: a smoothed estimate that rises with unaided correct answers and decays on misses */
  P.record = (concept, correct, hints = 0) => {
    if (!concept) return;
    const m = s.mastery[concept] || { m: 0, n: 0, c: 0 };
    m.n++;
    if (correct) { m.c++; m.m += (1 - m.m) * Math.max(0.1, 0.35 - hints * 0.08); }
    else m.m *= 0.75;
    s.mastery[concept] = m;
  };
  P.mastery = c => (s.mastery[c] ? s.mastery[c].m : 0);
  P.isDone = id => !!(s.items[id] && s.items[id].done);
  P.completeItem = (id, score, concepts = []) => {
    const it = s.items[id] || { best: 0 };
    it.done = true; it.best = Math.max(it.best || 0, score); it.at = Date.now();
    s.items[id] = it; s.lastItem = id;
    const t = L.today();
    concepts.forEach(c => {
      if (!s.reviews[c]) { const iv = score >= 0.8 ? 3 : 1; s.reviews[c] = { interval: iv, due: L.addDays(t, iv) }; }
    });
    save();
  };
  /* spaced review: intervals grow ~2.3x on success, reset to 1 day on a miss */
  P.reviewResult = (c, ok) => {
    const r = s.reviews[c] || { interval: 1 };
    r.interval = ok ? Math.min(60, Math.round(Math.max(1, r.interval) * 2.3)) : 1;
    r.due = L.addDays(L.today(), r.interval);
    s.reviews[c] = r;
  };
  P.dueReviews = () => { const t = L.today(); return Object.keys(s.reviews).filter(c => s.reviews[c].due <= t); };

  /* ---------------- leagues (weekly, simulated rivals) ---------------- */
  const NAMES = ['Ari', 'Bea', 'Cyrus', 'Dana', 'Eli', 'Fay', 'Gus', 'Hana', 'Ivo', 'June', 'Kai', 'Lena', 'Milo', 'Nia', 'Omar', 'Pia', 'Quinn', 'Rosa', 'Sami', 'Tess', 'Uma', 'Vik', 'Wren', 'Xia', 'Yuri', 'Zoe', 'Noor', 'Theo', 'Ines', 'Ravi', 'Lars', 'Mei', 'Ada', 'Bo', 'Cleo'];
  L.league = {
    tiers: ['Bronze', 'Silver', 'Gold', 'Platinum', 'Diamond', 'Quantum'],
    colors: ['#b8733f', '#8f99a4', '#d9a521', '#3fa7b8', '#5f6cf0', '#b14ce6'],
    rivals(week, tier) {
      const r = L.rng(L.hash(week + ':' + tier));
      return L.shuffle(r, NAMES).slice(0, 19).map(name => {
        const top = 60 + tier * 45;
        const target = r() < 0.15 ? Math.round(r() * 25) : Math.round(15 + Math.pow(r(), 1.5) * top * 3);
        return { name, target, p: 0.6 + r() * 0.9 };
      });
    },
    xpAt: (rv, f) => Math.round(rv.target * Math.pow(L.clamp(f, 0, 1), rv.p)),
    standings(week, tier, myXP, f) {
      const list = this.rivals(week, tier).map(rv => ({ name: rv.name, xp: this.xpAt(rv, f) }));
      list.push({ name: s.user.name || 'You', me: true, xp: myXP });
      list.sort((a, b) => b.xp - a.xp || (a.me ? -1 : b.me ? 1 : 0));
      return list;
    },
    finalize(week, tier, myXP) {
      const st = this.standings(week, tier, myXP, 1);
      const rank = st.findIndex(x => x.me) + 1;
      const move = rank <= 5 && tier < this.tiers.length - 1 ? 1 : rank >= 16 && tier > 0 ? -1 : 0;
      return { rank, move };
    },
  };
  P.rollWeek();
})(window.L);
