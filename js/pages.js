/* All page views. Each page renders into the app element and may return a cleanup function. */
(function (L) {
  'use strict';
  const P = L.progress;
  const S = () => L.store.s;
  const save = () => L.store.save();

  /* ---------------- shared helpers ---------------- */
  L.courseItems = c => {
    const items = (L.lessons[c.id] || []).map(ls => ({ id: `${c.id}/${ls.id}`, title: ls.title, summary: ls.summary, kind: 'lesson', href: `#/lesson/${c.id}/${ls.id}`, concepts: ls.concepts }));
    const prac = items.length ? [['Mixed practice', 0, 'Fresh, auto-generated problems across this course.']] : [['Warm-up', 1, 'Gentle generated problems to get started.'], ['Core practice', 2, 'The heart of the course, generated fresh each time.'], ['Challenge set', 3, 'Harder problems that stretch your understanding.']];
    prac.forEach(([t, d, sum]) => items.push({ id: `${c.id}:p${d}`, title: t, summary: sum, kind: 'practice', href: `#/practice/${c.id}/${d}`, d }));
    return items;
  };
  L.courseProgress = c => { const it = L.courseItems(c), done = it.filter(x => P.isDone(x.id)).length; return { done, total: it.length, pct: Math.round((done / it.length) * 100) }; };
  L.nextUp = () => {
    const s = S(), order = [];
    if (s.user.path && L.path(s.user.path)) order.push(...L.path(s.user.path).courses);
    order.push(...(s.enrolled || []));
    const doms = s.user.interests.length ? s.user.interests : ['math'];
    order.push(...L.courses.filter(c => doms.includes(c.domain) && L.lessons[c.id]).map(c => c.id));
    for (const cid of order) {
      const c = L.course(cid); if (!c) continue;
      const it = L.courseItems(c).find(x => !P.isDone(x.id));
      if (it) return { course: c, item: it };
    }
    return null;
  };
  const courseCard = c => {
    const pr = L.courseProgress(c), auth = !!L.lessons[c.id];
    return `<a class="course-card" href="#/course/${c.id}" style="--dc:var(--${c.domain})">${L.art(c.id, c.domain)}<div class="cc-body"><div class="cc-meta"><span class="tag tag-accent">${L.domain(c.domain).name}</span><span class="tag">${c.level}</span></div><h3>${c.title}</h3><p>${c.blurb}</p><div class="cc-foot">${auth ? `${L.icon('play')}${L.lessons[c.id].length} interactive lesson${L.lessons[c.id].length > 1 ? 's' : ''} + practice` : `${L.icon('refresh')}Generated practice`}${pr.done ? `<span class="spacer"></span><b style="color:var(--dc)">${pr.pct}%</b>` : ''}</div>${pr.done ? `<div class="pbar sm"><i style="width:${pr.pct}%"></i></div>` : ''}</div></a>`;
  };
  const sandbox = (el, w) => { if (w && L.widgets[w.name]) return L.widgets[w.name](el, w.params || {}, { goal: false, solve() {} }); return null; };
  const ring = (val, goal) => {
    const C = 2 * Math.PI * 32, f = Math.min(1, val / goal);
    return `<div class="ring ${f >= 1 ? 'done' : ''}"><svg viewBox="0 0 74 74"><circle cx="37" cy="37" r="32" fill="none" stroke-width="8" class="ring-bg"/><circle cx="37" cy="37" r="32" fill="none" stroke-width="8" stroke-linecap="round" class="ring-fg" stroke-dasharray="${C}" stroke-dashoffset="${C * (1 - f)}"/></svg><b>${val}<br><span class="faint" style="font-size:.7rem">/ ${goal} XP</span></b></div>`;
  };
  const weakest = (n = 3) => Object.entries(S().mastery).filter(([c, m]) => m.n > 0 && L.concepts[c] && L.concepts[c].gen).sort((a, b) => a[1].m - b[1].m).slice(0, n).map(([c]) => c);
  const footer = () => `<footer class="footer"><div class="container row"><span>Lumen · learn by doing</span><span class="spacer"></span><a href="#/wiki">Wiki</a><a href="#/educators">For educators</a><a href="#/tutor">Orbit tutor</a><a href="#/profile">Settings</a></div></footer>`;
  const domainTiles = () => L.domains.map(d => `<a class="domain-tile" href="#/courses?d=${d.id}" style="--dc:var(--${d.id})"><span class="domain-dot">${L.icon(L.domainIcon[d.id])}</span><span><b>${d.name}</b><br><span class="muted small">${d.blurb}</span><br><span class="small" style="color:var(--dc);font-weight:700">${L.courses.filter(c => c.domain === d.id).length} courses</span></span></a>`).join('');

  /* ---------------- landing ---------------- */
  L.pages.landing = app => {
    app.innerHTML = `<div class="container">
      <section class="hero">
        <div>
          <div class="eyebrow">Interactive STEM learning</div>
          <h1>Learn by <em>doing</em>, not by watching.</h1>
          <p class="lead">Bite-sized, hands-on lessons in math, computer science, AI, data and science. Drag, tweak and experiment until the idea clicks.</p>
          <div class="row" style="margin-top:20px"><a class="btn btn-primary btn-lg" href="#/start">Get started, it’s free</a><a class="btn btn-lg" href="#/courses">Browse ${L.courses.length} courses</a></div>
          <p class="small muted" style="margin-top:14px">No account needed. Your progress is saved on this device.</p>
        </div>
        <div class="hero-demo"><div class="demo-q">Try it: drag the sliders so the line hits both dots.</div><div id="demo"></div></div>
      </section>
      <section class="section"><div class="section-head"><h2>Explore every corner of STEM</h2></div><div class="grid grid-3">${domainTiles()}</div></section>
      <section class="section"><div class="section-head"><h2>Built for real understanding</h2></div><div class="grid grid-3">
        ${[['puzzle', 'Problem-first lessons', 'Every lesson starts with a puzzle or simulation. You discover the principle before it gets a name.'],
          ['spark', 'Orbit, your AI-style tutor', 'Context-aware hints, guiding questions and warm-up problems. Orbit never just hands you the answer.'],
          ['refresh', 'Adaptive review', 'Mastery tracking spots weak concepts and schedules spaced reviews right before you’d forget.'],
          ['path', 'Structured paths', 'Curated sequences that bridge fundamentals to advanced topics: calculus, AI, physics and more.'],
          ['trophy', 'Leagues & streaks', 'Weekly leagues, daily goals and streaks keep you coming back, a little every day.'],
          ['school', 'For educators', 'Create classes, assign courses and track student progress and struggles at a glance.']]
          .map(([ic, t, d]) => `<div class="card feature"><div class="fi">${L.icon(ic)}</div><h3>${t}</h3><p class="muted">${d}</p></div>`).join('')}
      </div></section>
      <section class="section" style="text-align:center"><h2>Ready for today’s puzzle?</h2><p class="muted">A fresh brain-teaser every day.</p><a class="btn btn-primary btn-lg" href="#/daily">Try the daily challenge</a></section>
    </div>${footer()}`;
    const demo = L.$('#demo', app), q = L.$('.demo-q', app);
    L.widgets.line(demo, { m: 0, b: 0, points: [[-4, -1], [4, 3]] }, { goal: true, solve: () => { q.innerHTML = '<span class="good-text">Slope ½, intercept 1. You just discovered y = mx + b by hand. That’s how every lesson works.</span>'; } });
  };

  /* ---------------- onboarding ---------------- */
  L.pages.start = app => {
    const s = S();
    const st = { name: s.user.name || '', interests: s.user.interests.slice(), goal: s.user.goalXP || 50, step: 1 };
    function render() {
      if (st.step === 1) {
        app.innerHTML = `<div class="onb"><div class="eyebrow">Step 1 of 3</div><h1 style="font-size:2rem">What should we call you?</h1>
          <label class="field">Your name<input class="input" id="nm" maxlength="30" value="${L.esc(st.name)}" placeholder="e.g. Sam"></label>
          <h3 style="margin-top:28px">What do you want to learn?</h3><p class="muted small">Pick one or more. Your first pick sets your starting path.</p>
          <div class="pick-grid">${L.domains.map(d => `<button type="button" class="pick ${st.interests.includes(d.id) ? 'on' : ''}" data-d="${d.id}" style="--dc:var(--${d.id})"><span class="domain-dot">${L.icon(L.domainIcon[d.id])}</span>${d.name}</button>`).join('')}</div>
          <div class="row" style="margin-top:28px"><span class="spacer"></span><button class="btn btn-primary btn-lg" id="nx">Continue</button></div></div>`;
        const nx = L.$('#nx', app), nm = L.$('#nm', app);
        const upd = () => { nx.disabled = !st.interests.length; };
        nm.addEventListener('input', () => { st.name = nm.value.trim(); });
        L.$$('.pick', app).forEach(b => b.addEventListener('click', () => { const d = b.dataset.d; const k = st.interests.indexOf(d); if (k >= 0) st.interests.splice(k, 1); else st.interests.push(d); b.classList.toggle('on'); upd(); }));
        nx.addEventListener('click', () => { st.step = 2; render(); });
        upd(); nm.focus();
      } else if (st.step === 2) {
        app.innerHTML = `<div class="onb"><div class="eyebrow">Step 2 of 3</div><h1 style="font-size:2rem">Pick a daily goal</h1><p class="muted">A short lesson is about 60–90 XP. Consistency beats intensity.</p>
          <div class="grid" style="margin-top:16px">${[[20, 'Casual', 'A puzzle a day'], [50, 'Regular', 'About one lesson a day'], [100, 'Serious', 'A couple of lessons a day'], [200, 'Intense', 'Deep daily study']].map(([v, t, d]) => `<button type="button" class="pick ${st.goal === v ? 'on' : ''}" data-v="${v}"><span style="flex:1"><b>${t}</b><br><span class="muted small">${d}</span></span><b>${v} XP</b></button>`).join('')}</div>
          <div class="row" style="margin-top:28px"><button class="btn btn-ghost" id="bk">Back</button><span class="spacer"></span><button class="btn btn-primary btn-lg" id="nx">Continue</button></div></div>`;
        L.$$('.pick', app).forEach(b => b.addEventListener('click', () => { st.goal = +b.dataset.v; L.$$('.pick', app).forEach(x => x.classList.toggle('on', x === b)); }));
        L.$('#bk', app).onclick = () => { st.step = 1; render(); };
        L.$('#nx', app).onclick = () => { st.step = 3; render(); };
      } else {
        const d = L.domain(st.interests[0]);
        app.innerHTML = `<div class="onb"><div class="eyebrow">Step 3 of 3</div><h1 style="font-size:2rem">Find your level</h1>
          <p class="muted">Take a 5-question placement check in <b>${d.name}</b> so we can recommend where to start. It takes about two minutes.</p>
          <div class="card" style="margin-top:16px"><div class="row"><span class="domain-dot" style="--dc:var(--${d.id})">${L.icon(L.domainIcon[d.id])}</span><div style="flex:1"><b>Placement check</b><br><span class="muted small">Adaptive diagnostic · 5 questions · hints available</span></div></div></div>
          <div class="row" style="margin-top:28px"><button class="btn btn-ghost" id="bk">Back</button><span class="spacer"></span><button class="btn btn-lg" id="skip">Skip for now</button><button class="btn btn-primary btn-lg" id="go">Start placement</button></div></div>`;
        const finish = () => {
          Object.assign(s.user, { name: st.name, interests: st.interests, goalXP: st.goal, onboarded: true });
          if (!s.user.path) s.user.path = L.pathForDomain(st.interests[0], null);
          save();
        };
        L.$('#bk', app).onclick = () => { st.step = 2; render(); };
        L.$('#skip', app).onclick = () => { finish(); location.hash = '#/'; };
        L.$('#go', app).onclick = () => { finish(); location.hash = '#/diagnostic'; };
      }
    }
    render();
  };

  const DIAG = { math: ['arith', 'linear', 'slope', 'quadratic', 'deriv'], cs: ['binary', 'pytrace', 'bigO', 'recur', 'bigO'], ai: ['dot', 'prob', 'vectors', 'dot', 'bayes'], data: ['percent', 'stats', 'prob', 'stats', 'bayes'], science: ['kinematics', 'ohm', 'energy', 'waves', 'gamma'], logic: ['bool', 'sequence', 'knights', 'nim', 'bool'] };
  L.pages.diagnostic = app => {
    const s = S(), dom = s.user.interests[0] || 'math', r = L.rng(L.seed()), ds = [1, 1, 2, 2, 3];
    const steps = DIAG[dom].map((g, k) => Object.assign(L.gens[g](r, ds[k]), { concept: L.conceptForGen(g) }));
    return L.player(app, {
      title: `${L.domain(dom).name} placement`, steps, backHref: '#/', kicker: 'Placement', bonus: 10, finishTitle: 'Placement complete',
      onComplete: res => {
        const lv = res.good <= 2 ? 'Foundational' : res.good <= 4 ? 'Intermediate' : 'Advanced';
        s.user.level = lv; s.user.path = L.pathForDomain(dom, lv); save();
      },
      finishExtra: () => { const p = L.path(s.user.path); return `<div class="card flat" style="text-align:left"><div class="eyebrow">Your level: ${s.user.level}</div><h3>Recommended path: ${p.title}</h3><p class="muted small" style="margin:0">${p.blurb}</p></div>`; },
      finishActions: () => [{ label: 'Browse paths', href: '#/paths' }, { label: 'Start learning', href: '#/', primary: true }],
    });
  };

  /* ---------------- home dashboard ---------------- */
  L.pages.home = app => {
    const s = S(), next = L.nextUp(), path = s.user.path && L.path(s.user.path);
    const tx = P.todayXP(), goal = s.user.goalXP, due = P.dueReviews(), dly = s.daily[L.today()];
    const st = L.league.standings(L.weekId(), s.league.tier, P.weeklyXP(), L.weekFraction()), rank = st.findIndex(x => x.me) + 1;
    const weak = weakest(1)[0];
    const recs = L.courses.filter(c => (s.user.interests.length ? s.user.interests : ['math']).includes(c.domain) && !(path && path.courses.includes(c.id)) && L.courseProgress(c).pct < 100).sort((a, b) => (L.lessons[b.id] ? 1 : 0) - (L.lessons[a.id] ? 1 : 0)).slice(0, 3);
    const pending = s.league.pending;
    app.innerHTML = `<div class="container">
      ${pending ? `<div class="card flat" style="margin-top:20px;border-color:var(--${pending.move > 0 ? 'good' : pending.move < 0 ? 'bad' : 'border'})"><b>Last week’s league:</b> you finished #${pending.rank}. ${pending.move > 0 ? `Promoted to <b>${L.league.tiers[pending.tier]}</b>! 🎉` : pending.move < 0 ? `Moved down to ${L.league.tiers[pending.tier]}. You’ll bounce back.` : `You stay in ${L.league.tiers[pending.tier]}.`} <button class="btn btn-sm btn-ghost" id="dismiss">Dismiss</button></div>` : ''}
      <div class="dash-top">${ring(tx, goal)}<div style="flex:1;min-width:220px"><h1>${L.greeting()}${s.user.name ? ', ' + L.esc(s.user.name) : ''}!</h1><p class="muted" style="margin:4px 0 0">${tx >= goal ? 'Daily goal reached. Anything more is a bonus!' : `${goal - tx} XP to reach today’s goal.`} ${P.streak() ? `🔥 ${P.streak()}-day streak${P.streakToday() ? '' : ', learn today to keep it'}.` : 'Start a streak today.'}</p></div></div>
      <div class="dash-grid" style="margin-top:12px">
        <div class="stack">
          ${next ? `<a class="card continue-card" href="${next.item.href}" style="--dc:var(--${next.course.domain});color:var(--text);text-decoration:none">${L.art(next.course.id, next.course.domain)}<div class="cc-in"><span class="eyebrow">${P.isDone(L.courseItems(next.course)[0].id) ? 'Continue learning' : 'Up next'}</span><h2 style="margin:0">${next.item.title}</h2><span class="muted">${next.course.title} · ${next.item.kind === 'lesson' ? 'Interactive lesson' : 'Practice set'}</span><span style="margin-top:auto"><span class="btn btn-primary">${L.icon('play')} ${next.item.kind === 'lesson' ? 'Start lesson' : 'Start practice'}</span></span></div></a>` : `<div class="card"><h3>You’ve finished everything on your path!</h3><p class="muted">Pick a new path or explore the catalog.</p><a class="btn btn-primary" href="#/paths">Choose a path</a></div>`}
          ${path ? `<div class="card"><div class="section-head" style="margin-bottom:8px"><div><div class="eyebrow">Your path</div><h3 style="margin:0">${path.title}</h3></div><a class="btn btn-sm btn-ghost" href="#/paths">Change</a></div>${pathTrack(path)}</div>` : ''}
          <div><div class="section-head"><h3 style="margin:0">Recommended for you</h3><a href="#/courses" class="small">See all courses →</a></div><div class="grid grid-3">${recs.map(courseCard).join('')}</div></div>
        </div>
        <div>
          <a class="card side-card" href="#/daily"><div class="sc-head"><span class="sc-ic warn">${L.icon('bolt')}</span><div style="flex:1"><b>Daily challenge</b><br><span class="muted small">${dly && dly.solved ? 'Solved today ✓' : 'A new puzzle every day'}</span></div>${dly && dly.solved ? '<span class="tag tag-good">Done</span>' : '<span class="tag tag-warn">+30 XP</span>'}</div><div class="small">${L.dailyFor(L.today()).title}</div></a>
          <a class="card side-card" href="#/review"><div class="sc-head"><span class="sc-ic good">${L.icon('refresh')}</span><div style="flex:1"><b>Review</b><br><span class="muted small">${due.length ? `${due.length} concept${due.length > 1 ? 's' : ''} due for review` : Object.keys(s.reviews).length ? 'All caught up' : 'Unlocks after your first lesson'}</span></div>${due.length ? `<span class="tag tag-good">${due.length}</span>` : ''}</div></a>
          <a class="card side-card" href="#/leagues"><div class="sc-head"><span class="sc-ic" style="color:${L.league.colors[s.league.tier]}">${L.icon('trophy')}</span><div style="flex:1"><b>${L.league.tiers[s.league.tier]} League</b><br><span class="muted small">Rank #${rank} of 20 · ${P.weeklyXP()} XP this week</span></div></div><div class="small muted">Resets in ${L.untilNextWeek()}</div></a>
          <a class="card side-card" href="${weak ? `#/drill/${weak}` : '#/tutor'}"><div class="sc-head"><span class="sc-ic ai">${L.icon('spark')}</span><div style="flex:1"><b>Orbit suggests</b><br><span class="muted small">${weak ? `Strengthen <b>${L.concepts[weak].name}</b> (${Math.round(P.mastery(weak) * 100)}% mastery) with a quick drill.` : 'Paste a homework problem and I’ll help you reason through it.'}</span></div></div></a>
          <div class="card side-card"><div class="row" style="gap:8px"><a class="btn btn-sm" href="#/wiki">${L.icon('globe')} Wiki</a><a class="btn btn-sm" href="#/paths">${L.icon('path')} Paths</a><a class="btn btn-sm" href="#/educators">${L.icon('school')} Educators</a></div></div>
        </div>
      </div>
    </div>${footer()}`;
    const dm = L.$('#dismiss', app); if (dm) dm.onclick = () => { s.league.pending = null; save(); L.pages.home(app); };
  };
  function pathTrack(path) {
    let curSet = false;
    return `<div class="path-track">${path.courses.map(cid => {
      const c = L.course(cid), pr = L.courseProgress(c), done = pr.pct === 100, cur = !done && !curSet;
      if (cur) curSet = true;
      return `<a class="path-node ${done ? 'done' : ''} ${cur ? 'current' : ''}" href="#/course/${cid}" style="--dc:var(--${c.domain})"><span class="pn-dot">${done ? L.icon('check') : `<span style="color:var(--${c.domain})">${L.icon(L.domainIcon[c.domain])}</span>`}</span>${c.title}${pr.done && !done ? `<span class="pn-pct">${pr.pct}%</span>` : ''}</a>`;
    }).join('')}</div>`;
  }

  /* ---------------- course catalog ---------------- */
  L.pages.courses = (app, _p, q) => {
    const st = { d: q.get('d') || 'all', lv: 'all', q: q.get('q') || '', interactive: false };
    app.innerHTML = `<div class="container"><div class="page-head"><div class="eyebrow">Catalog</div><h1>Courses</h1><p>${L.courses.length} guided courses from foundations to advanced topics. Courses marked with ▶ include hand-built interactive lessons; every course has auto-generated practice.</p></div>
      <div class="row" style="margin:12px 0"><div class="tabs" id="dtabs">${[['all', 'All'], ...L.domains.map(d => [d.id, d.name])].map(([id, n]) => `<button data-d="${id}" class="${st.d === id ? 'on' : ''}">${n}</button>`).join('')}</div></div>
      <div class="row" style="margin-bottom:18px"><label class="search" style="flex:1;min-width:200px">${L.icon('search')}<input id="cq" placeholder="Search courses…" value="${L.esc(st.q)}"></label>
        <div class="tabs" id="ltabs">${[['all', 'All levels'], ...L.levels.map(l => [l, l])].map(([id, n]) => `<button data-l="${id}" class="${id === 'all' ? 'on' : ''}">${n}</button>`).join('')}</div>
        <label class="row small" style="gap:6px;cursor:pointer"><input type="checkbox" id="ci"> Interactive only</label></div>
      <div class="muted small" id="cc" style="margin-bottom:10px"></div><div class="grid grid-auto" id="cg"></div></div>${footer()}`;
    const draw = () => {
      const qq = st.q.toLowerCase();
      const list = L.courses.filter(c => (st.d === 'all' || c.domain === st.d) && (st.lv === 'all' || c.level === st.lv) && (!st.interactive || L.lessons[c.id]) && (!qq || (c.title + ' ' + c.blurb).toLowerCase().includes(qq)));
      L.$('#cc', app).textContent = `${list.length} course${list.length === 1 ? '' : 's'}`;
      L.$('#cg', app).innerHTML = list.length ? list.map(courseCard).join('') : '<div class="empty">No courses match. Try a different search.</div>';
    };
    L.$('#dtabs', app).addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; st.d = b.dataset.d; L.$$('#dtabs button', app).forEach(x => x.classList.toggle('on', x === b)); draw(); });
    L.$('#ltabs', app).addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; st.lv = b.dataset.l; L.$$('#ltabs button', app).forEach(x => x.classList.toggle('on', x === b)); draw(); });
    L.$('#cq', app).addEventListener('input', e => { st.q = e.target.value; draw(); });
    L.$('#ci', app).addEventListener('change', e => { st.interactive = e.target.checked; draw(); });
    draw();
  };

  /* ---------------- course detail ---------------- */
  L.pages.course = (app, { id }) => {
    const c = L.course(id); if (!c) return L.pages.notFound(app);
    const s = S(), items = L.courseItems(c), pr = L.courseProgress(c), nx = items.find(x => !P.isDone(x.id));
    const concepts = [...new Set([...(L.lessons[c.id] || []).flatMap(l => l.concepts), L.conceptForGen(c.gen)])];
    const arts = L.wiki.filter(a => a.related.includes(c.id) || concepts.includes(a.concept));
    const enrolled = s.enrolled.includes(c.id);
    const paths = L.paths.filter(p => p.courses.includes(c.id));
    app.innerHTML = `<div class="container" style="--dc:var(--${c.domain})">
      <div class="course-hero"><div>
        <div class="row" style="gap:6px;margin-bottom:10px"><a class="tag tag-accent" href="#/courses?d=${c.domain}">${L.domain(c.domain).name}</a><span class="tag">${c.level}</span>${L.lessons[c.id] ? '<span class="tag tag-good">Interactive</span>' : ''}</div>
        <h1 style="font-size:clamp(2rem,4.5vw,2.8rem)">${c.title}</h1><p class="muted" style="font-size:1.1rem">${c.blurb}</p>
        <div class="row" style="margin:14px 0">${nx ? `<a class="btn btn-primary btn-lg" href="${nx.href}">${L.icon('play')} ${pr.done ? 'Continue' : 'Start'}: ${nx.title}</a>` : '<span class="tag tag-good" style="font-size:.9rem;padding:8px 14px">Course complete ✓</span>'}<button class="btn btn-lg" id="enr">${enrolled ? '✓ On my dashboard' : 'Add to my courses'}</button></div>
        <div class="row" style="max-width:420px"><div class="pbar"><i style="width:${pr.pct}%"></i></div><b class="small">${pr.done}/${pr.total} complete</b></div>
      </div>${L.art(c.id, c.domain)}</div>
      <div class="dash-grid" style="margin-top:20px">
        <div><h2>Lessons & practice</h2><div class="item-list">${items.map((it, k) => `<a class="item ${P.isDone(it.id) ? 'done' : ''}" href="${it.href}"><span class="it-n">${P.isDone(it.id) ? L.icon('check') : it.kind === 'lesson' ? k + 1 : L.icon('refresh')}</span><span class="it-t"><b>${it.title}</b><span>${it.kind === 'lesson' ? 'Interactive lesson · ' : 'Practice · '}${it.summary}</span></span>${s.items[it.id] ? `<span class="tag">${Math.round(s.items[it.id].best * 100)}%</span>` : ''}${L.icon('chevron')}</a>`).join('')}</div>
          ${!L.lessons[c.id] ? `<p class="muted small" style="margin-top:12px">Hand-built interactive lessons for this course are in development. The practice sets generate fresh problems every time, with hints from Orbit.</p>` : ''}
        </div>
        <div class="stack">
          <div class="card"><div class="eyebrow">Concept mastery</div>${concepts.map(k => `<div class="mastery-bar" style="margin-top:8px"><span class="mb-name">${L.concepts[k] ? L.concepts[k].name : k}</span><div class="pbar"><i style="width:${Math.round(P.mastery(k) * 100)}%"></i></div><b class="small">${Math.round(P.mastery(k) * 100)}%</b></div>`).join('')}</div>
          ${arts.length ? `<div class="card"><div class="eyebrow">From the wiki</div>${arts.map(a => `<a href="#/wiki/${a.id}" style="display:block;margin-top:6px">${a.title} →</a>`).join('')}</div>` : ''}
          ${paths.length ? `<div class="card"><div class="eyebrow">Part of these paths</div>${paths.map(p => `<a href="#/paths" style="display:block;margin-top:6px">${p.title} →</a>`).join('')}</div>` : ''}
        </div>
      </div></div>${footer()}`;
    L.$('#enr', app).onclick = () => { const k = s.enrolled.indexOf(c.id); if (k >= 0) s.enrolled.splice(k, 1); else s.enrolled.push(c.id); save(); L.toast(k >= 0 ? 'Removed from your courses' : 'Added to your courses'); L.pages.course(app, { id }); };
  };

  const nextAfter = (c, itemId) => { const it = L.courseItems(c), k = it.findIndex(x => x.id === itemId); return it.slice(k + 1).find(x => !P.isDone(x.id)) || null; };

  /* ---------------- lesson & practice players ---------------- */
  L.pages.lesson = (app, { course, lesson }) => {
    const c = L.course(course), ls = L.lesson(course, lesson);
    if (!c || !ls) return L.pages.notFound(app);
    const itemId = `${course}/${lesson}`;
    return L.player(app, {
      title: `${c.title} · ${ls.title}`, steps: ls.steps, concepts: ls.concepts, backHref: `#/course/${course}`,
      onComplete: res => P.completeItem(itemId, res.score, ls.concepts),
      finishActions: () => { const n = nextAfter(c, itemId); return n ? [{ label: 'Back to course', href: `#/course/${course}` }, { label: `Next: ${n.title}`, href: n.href, primary: true }] : [{ label: 'Back to course', href: `#/course/${course}`, primary: true }]; },
    });
  };
  L.pages.practice = (app, { course, d }) => {
    const c = L.course(course); if (!c) return L.pages.notFound(app);
    d = +d;
    const diffs = d === 0 ? [1, 1, 2, 2, 3, 3] : d === 1 ? [1, 1, 1, 1, 2, 2] : d === 2 ? [1, 2, 2, 2, 2, 3] : [2, 3, 3, 3, 3, 3];
    const steps = L.makePractice(c.gen, diffs), concept = L.conceptForGen(c.gen), itemId = `${course}:p${d}`;
    const name = L.courseItems(c).find(x => x.id === itemId);
    return L.player(app, {
      title: `${c.title} · ${name ? name.title : 'Practice'}`, steps, concepts: [concept], backHref: `#/course/${course}`, bonus: 10,
      onComplete: res => P.completeItem(itemId, res.score, [concept]),
      finishActions: () => { const n = nextAfter(c, itemId); return [{ label: 'Practice again', href: `#/practice/${course}/${d}?r=${Date.now()}` }, n ? { label: `Next: ${n.title}`, href: n.href, primary: true } : { label: 'Back to course', href: `#/course/${course}`, primary: true }]; },
    });
  };
  L.pages.drill = (app, { concept }) => {
    const c = L.concepts[concept]; if (!c || !c.gen) return L.pages.notFound(app);
    const m = P.mastery(concept), d = m < 0.4 ? 1 : m < 0.75 ? 2 : 3;
    const steps = L.makePractice(c.gen, [d, d, d, Math.min(3, d + 1), Math.min(3, d + 1)]).map(st => Object.assign(st, { concept }));
    return L.player(app, {
      title: `Drill · ${c.name}`, steps, concepts: [concept], backHref: '#/', bonus: 10,
      onComplete: res => { if (S().reviews[concept]) P.reviewResult(concept, res.score >= 0.8); save(); },
      finishActions: () => [{ label: 'Home', href: '#/' }, { label: 'Drill again', href: `#/drill/${concept}?r=${Date.now()}`, primary: true }],
    });
  };

  /* ---------------- learning paths ---------------- */
  L.pages.paths = app => {
    const s = S();
    app.innerHTML = `<div class="container"><div class="page-head"><div class="eyebrow">Structured learning</div><h1>Learning paths</h1><p>Curated sequences that bridge fundamentals to advanced applications. Choose one to guide your dashboard.</p></div>
      <div class="stack">${L.paths.map(p => {
        const cs = p.courses.map(L.course), pct = Math.round(cs.reduce((a, c) => a + L.courseProgress(c).pct, 0) / cs.length), mine = s.user.path === p.id;
        return `<div class="card" style="--dc:var(--${p.domain})${mine ? ';border-color:var(--primary);border-width:2px' : ''}"><div class="section-head" style="margin-bottom:6px"><div><div class="row" style="gap:8px"><span class="domain-dot" style="width:36px;height:36px">${L.icon(L.domainIcon[p.domain])}</span><h3 style="margin:0">${p.title}</h3>${mine ? '<span class="tag tag-accent">Your path</span>' : ''}</div><p class="muted small" style="margin:6px 0 0">${p.blurb} · ${cs.length} courses · ${pct}% complete</p></div>${mine ? '' : `<button class="btn btn-sm btn-primary" data-p="${p.id}">Make this my path</button>`}</div>${pathTrack(p)}</div>`;
      }).join('')}</div></div>${footer()}`;
    L.$$('[data-p]', app).forEach(b => b.onclick = () => { s.user.path = b.dataset.p; save(); L.toast(`Path set: ${L.path(b.dataset.p).title}`, 'good'); L.pages.paths(app); });
  };

  /* ---------------- daily challenge ---------------- */
  const dailyStreak = () => { const s = S(); let d = L.today(), n = 0; if (!(s.daily[d] && s.daily[d].solved)) d = L.addDays(d, -1); while (s.daily[d] && s.daily[d].solved) { n++; d = L.addDays(d, -1); } return n; };
  L.pages.daily = app => {
    const s = S(), t = L.today(), pz = L.dailyFor(t), rec = s.daily[t];
    const days = Array.from({ length: 14 }, (_, k) => L.addDays(t, k - 13));
    app.innerHTML = `<div class="container narrow"><div class="page-head"><div class="eyebrow">Daily challenge</div><h1>${pz.title}</h1><p>One fresh puzzle every day to keep your mind sharp. Today’s solve earns <b>+30 XP</b>.</p></div>
      <div class="card"><div class="step-text">${pz.text}</div>
        <div class="row" style="margin-top:18px">${rec && rec.solved ? `<span class="tag tag-good" style="font-size:.9rem;padding:8px 14px">${L.icon('check')} Solved${rec.firstTry ? ' on the first try' : ''}</span><span class="muted small">Next puzzle in ${L.untilTomorrow()}</span>` : `<a class="btn btn-primary btn-lg" href="#/daily/play">${rec ? 'Try again' : 'Solve it'}</a>`}</div>
        ${rec && rec.solved ? `<div class="step-explain"><b>Solution.</b> ${pz.explain}</div>` : ''}</div>
      <div class="card" style="margin-top:16px"><div class="section-head" style="margin-bottom:10px"><h3 style="margin:0">Last 14 days</h3><span class="tag tag-warn">🔥 ${dailyStreak()}-day puzzle streak</span></div>
        <div class="day-strip">${days.map(d => `<a href="#/daily/play/${d}" class="day ${s.daily[d] && s.daily[d].solved ? 'solved' : ''} ${d === t ? 'today' : ''}" title="${d}" style="text-decoration:none">${+d.slice(8)}</a>`).join('')}</div>
        <p class="muted small" style="margin:10px 0 0">Tap any past day to replay its puzzle for practice.</p></div></div>${footer()}`;
  };
  L.pages.dailyPlay = (app, { date }) => {
    const s = S(), t = L.today(), d = date && date <= t ? date : t, pz = L.dailyFor(d), isToday = d === t;
    const already = s.daily[d] && s.daily[d].solved;
    return L.player(app, {
      title: `Daily challenge · ${d}`, steps: [pz], concepts: [pz.concept], backHref: '#/daily', kicker: 'Daily challenge', bonus: isToday && !already ? 20 : 0, finishTitle: 'Challenge done!',
      onComplete: res => { const r = res.results[0] || {}; const prev = s.daily[d] || {}; s.daily[d] = { solved: prev.solved || !!r.solved, firstTry: prev.firstTry || !!r.correct }; save(); },
      finishActions: () => [{ label: 'Back to daily', href: '#/daily', primary: true }],
    });
  };

  /* ---------------- spaced review ---------------- */
  L.pages.review = app => {
    const s = S(), due = P.dueReviews(), all = Object.entries(s.reviews).sort((a, b) => (a[1].due < b[1].due ? -1 : 1));
    const weak = weakest(3);
    app.innerHTML = `<div class="container narrow"><div class="page-head"><div class="eyebrow">Adaptive review</div><h1>Review</h1><p>Concepts come back right before you’d forget them. Get them right and the interval grows; miss and they come back tomorrow.</p></div>
      ${due.length ? `<div class="card"><h3>${due.length} concept${due.length > 1 ? 's' : ''} ready for review</h3><p class="muted">${due.map(c => L.concepts[c] ? L.concepts[c].name : c).join(' · ')}</p><a class="btn btn-primary btn-lg" href="#/review/play">Start review</a></div>`
        : `<div class="card"><h3>${all.length ? 'All caught up! 🎉' : 'Nothing to review yet'}</h3><p class="muted">${all.length ? 'Your next reviews are scheduled below.' : 'Finish a lesson or practice set and its concepts will be scheduled here.'}</p>${weak.length ? `<a class="btn btn-primary" href="#/review/play/weak">Practice my weakest concepts</a>` : '<a class="btn btn-primary" href="#/">Go learn something</a>'}</div>`}
      ${all.length ? `<div class="card" style="margin-top:16px"><div class="eyebrow">Schedule</div><div class="table-wrap"><table class="data"><thead><tr><th>Concept</th><th>Mastery</th><th>Interval</th><th>Next review</th></tr></thead><tbody>${all.map(([c, r]) => `<tr><td><b>${L.concepts[c] ? L.concepts[c].name : c}</b></td><td style="min-width:120px"><div class="pbar sm"><i style="width:${Math.round(P.mastery(c) * 100)}%"></i></div></td><td>${r.interval} day${r.interval > 1 ? 's' : ''}</td><td>${r.due <= L.today() ? '<span class="tag tag-warn">Due now</span>' : r.due}</td></tr>`).join('')}</tbody></table></div></div>` : ''}
    </div>${footer()}`;
  };
  L.pages.reviewPlay = (app, { weak }) => {
    const list = (weak ? weakest(3) : P.dueReviews()).slice(0, 5).filter(c => L.concepts[c] && L.concepts[c].gen);
    if (!list.length) { location.hash = '#/review'; return; }
    const r = L.rng(L.seed()), steps = [];
    list.forEach(c => { const m = P.mastery(c), d = m < 0.4 ? 1 : m < 0.75 ? 2 : 3; for (let k = 0; k < 2; k++) steps.push(Object.assign(L.gens[L.concepts[c].gen](r, Math.min(3, d + k)), { concept: c })); });
    const order = L.shuffle(r, steps);
    return L.player(app, {
      title: weak ? 'Weak-spot practice' : 'Spaced review', steps: order, backHref: '#/review', kicker: 'Review', bonus: 15,
      onComplete: res => { list.forEach(c => { const rs = res.results.filter(x => x.concept === c); P.reviewResult(c, rs.every(x => x.correct)); }); save(); },
      finishActions: () => [{ label: 'See schedule', href: '#/review', primary: true }],
    });
  };

  /* ---------------- leagues ---------------- */
  L.pages.leagues = app => {
    const s = S(), tier = s.league.tier, myXP = P.weeklyXP();
    const st = L.league.standings(L.weekId(), tier, myXP, L.weekFraction()), max = L.league.tiers.length - 1;
    const row = (x, k) => {
      const rank = k + 1, up = rank <= 5 && tier < max, down = rank >= 16 && tier > 0;
      return `${rank === 6 && tier < max ? '<li class="zone up">▲ Promotion zone above</li>' : ''}${rank === 16 && tier > 0 ? '<li class="zone down">▼ Demotion zone below</li>' : ''}<li class="${x.me ? 'me' : ''} ${up ? 'up' : ''} ${down ? 'down' : ''}"><span class="rk">${rank}</span><span class="mini-av" style="background:${x.me ? 'var(--primary)' : L.avatarColor(x.name)}">${L.initial(x.name)}</span><span style="flex:1">${L.esc(x.name)}${x.me ? ' (you)' : ''}</span><b>${x.xp} XP</b></li>`;
    };
    app.innerHTML = `<div class="container narrow"><div class="page-head"><div class="eyebrow">Weekly leagues</div><h1>${L.league.tiers[tier]} League</h1><p>Earn XP from lessons, practice, reviews and daily challenges. Each week the top 5 move up a league and the bottom 5 move down. Resets in <b>${L.untilNextWeek()}</b>.</p></div>
      <div class="tier-row">${L.league.tiers.map((t, k) => `<div class="tier ${k === tier ? 'cur' : k < tier ? 'past' : ''}" style="color:${L.league.colors[k]}"><div class="gem" style="background:${L.league.colors[k]}"><span>${k + 1}</span></div><span style="color:${k === tier ? 'var(--text)' : 'var(--muted)'}">${t}</span></div>`).join('')}</div>
      <div class="card" style="padding:10px"><ul class="standings">${st.map(row).join('')}</ul></div>
      <p class="muted small" style="margin-top:10px">League rivals are simulated learners so the competition works offline. Your XP is real.</p>
      ${s.league.history.length ? `<div class="card" style="margin-top:16px"><div class="eyebrow">History</div><table class="data"><thead><tr><th>Week of</th><th>League</th><th>Rank</th><th>XP</th><th>Result</th></tr></thead><tbody>${s.league.history.map(h => `<tr><td>${h.week}</td><td>${L.league.tiers[h.tier]}</td><td>#${h.rank}</td><td>${h.xp}</td><td>${h.move > 0 ? '<span class="tag tag-good">Promoted</span>' : h.move < 0 ? '<span class="tag tag-bad">Demoted</span>' : '<span class="tag">Stayed</span>'}</td></tr>`).join('')}</tbody></table></div>` : ''}
    </div>${footer()}`;
  };

  /* ---------------- wiki ---------------- */
  L.pages.wiki = (app, _p, q) => {
    app.innerHTML = `<div class="container"><div class="page-head"><div class="eyebrow">Reference</div><h1>Math & Science Wiki</h1><p>Concise, vetted explanations of the concepts behind every course, each with a live interactive to play with.</p></div>
      <label class="search" style="max-width:520px;margin-bottom:18px">${L.icon('search')}<input id="wq" placeholder="Search the wiki…" value="${L.esc(q.get('q') || '')}"></label><div id="wl"></div></div>${footer()}`;
    const draw = () => {
      const qq = L.$('#wq', app).value.toLowerCase();
      const list = L.wiki.filter(a => !qq || (a.title + a.summary + a.body).toLowerCase().includes(qq));
      L.$('#wl', app).innerHTML = list.length ? L.domains.filter(d => list.some(a => a.domain === d.id)).map(d => `<h3 style="margin-top:18px">${d.name}</h3><div class="grid grid-3">${list.filter(a => a.domain === d.id).map(a => `<a class="card wiki-item" href="#/wiki/${a.id}" style="--dc:var(--${a.domain})"><b>${a.title}</b><p>${a.summary}</p></a>`).join('')}</div>`).join('') : '<div class="empty">No articles match that search.</div>';
    };
    L.$('#wq', app).addEventListener('input', draw);
    draw();
  };
  L.pages.article = (app, { id }) => {
    const a = L.article(id); if (!a) return L.pages.notFound(app);
    const c = L.concepts[a.concept];
    app.innerHTML = `<div class="container"><div class="article" style="--dc:var(--${a.domain})"><div class="page-head"><a href="#/wiki" class="small">← Wiki</a><div class="row" style="gap:6px;margin:10px 0"><span class="tag tag-accent">${L.domain(a.domain).name}</span>${c ? `<span class="tag">Your mastery: ${Math.round(P.mastery(a.concept) * 100)}%</span>` : ''}</div><h1>${a.title}</h1><p class="lead">${a.summary}</p></div>
      ${a.body}
      ${a.widget ? `<div class="try"><h3>Try it</h3><div class="card" id="tw"></div></div>` : ''}
      <h3>Learn it hands-on</h3><div class="grid grid-3">${a.related.map(L.course).filter(Boolean).map(courseCard).join('')}</div>
      ${c && c.gen ? `<div class="row" style="margin-top:20px"><a class="btn btn-primary" href="#/drill/${a.concept}">Practice ${c.name.toLowerCase()}</a><a class="btn" href="#/tutor">Ask Orbit about it</a></div>` : ''}
    </div></div>${footer()}`;
    let w = null;
    if (a.widget) w = sandbox(L.$('#tw', app), a.widget);
    return () => { if (w && w.destroy) w.destroy(); };
  };

  /* ---------------- tutor page ---------------- */
  L.pages.tutor = app => {
    app.innerHTML = `<div class="container narrow"><div class="page-head"><div class="eyebrow">AI-style tutor</div><h1>Ask Orbit</h1><p>Paste a problem from your coursework (or upload a .txt file). Orbit identifies the topic, asks guiding questions, and builds practice for you. It won’t do your homework, but it will help you do it.</p></div>
      <div class="row" style="margin-bottom:12px"><label class="btn btn-sm">${L.icon('upload')} Upload .txt<input type="file" id="tf" accept=".txt,.md,text/plain" hidden></label><span class="muted small">Examples:</span>${['Solve 4x + 7 = 31', 'What is the probability of rolling two sixes?', 'Why does binary search need a sorted list?'].map(e => `<button class="btn btn-sm btn-ghost ex">${e}</button>`).join('')}</div>
      <div class="card tutor-page" id="tp"></div></div>`;
    let t;
    const onFree = (text, say) => {
      const c = L.classify(text);
      if (!c) return false;
      const info = L.concepts[c];
      t.setStep({ hints: info.first }, c);
      const course = info.course && L.course(info.course), art = info.wiki && L.article(info.wiki);
      say(`This looks like <b>${info.name}</b>. ${info.summary}`);
      if (info.first && info.first.length) say(`Here’s how I’d start. Answer these for yourself:<ol style="margin:6px 0 0;padding-left:18px">${info.first.map(q => `<li>${q}</li>`).join('')}</ol>Still stuck? Tap <b>Give me a hint</b> or <b>Similar problem</b>.`);
      say(`Want to build skill here? <div class="row" style="margin-top:8px">${info.gen ? `<a class="btn btn-sm btn-primary" href="#/drill/${c}">Practice 5 problems</a>` : ''}${course ? `<a class="btn btn-sm" href="#/course/${course.id}">Open ${course.title}</a>` : ''}${art ? `<a class="btn btn-sm btn-ghost" href="#/wiki/${art.id}">Wiki</a>` : ''}</div>`);
      return true;
    };
    t = L.tutor.create(L.$('#tp', app), { placeholder: 'Paste a problem or ask a question…', onFreeText: onFree });
    t.say('Hi! I’m Orbit. Paste a problem you’re working on and I’ll help you think it through step by step. I give hints and guiding questions, never the final answer.');
    const send = text => { const inp = L.$('.tutor-input input', app); inp.value = text; L.$('.tutor-input', app).requestSubmit(); };
    L.$$('.ex', app).forEach(b => b.onclick = () => send(b.textContent));
    L.$('#tf', app).addEventListener('change', e => {
      const f = e.target.files[0]; if (!f) return;
      if (f.size > 200000) { L.toast('That file is too large. Try a shorter text file.'); return; }
      const rd = new FileReader();
      rd.onload = () => { const txt = String(rd.result).slice(0, 2000); t.say(`📄 <b>${L.esc(f.name)}</b><br><span class="small">${L.esc(txt.slice(0, 300))}${txt.length > 300 ? '…' : ''}</span>`, 'me'); setTimeout(() => t.respond(txt), 250); };
      rd.readAsText(f);
      e.target.value = '';
    });
  };

  /* ---------------- educators ---------------- */
  const FIRST = ['Maya', 'Leo', 'Aisha', 'Jonah', 'Priya', 'Mateo', 'Sofia', 'Kenji', 'Amara', 'Lucas', 'Zara', 'Diego', 'Hana', 'Owen', 'Lina', 'Felix', 'Nadia', 'Sam'];
  const simStudent = (cls, name, cid) => {
    const r = L.rng(L.hash(cls.id + name + cid)), days = (Date.now() - cls.created) / 864e5;
    const pct = Math.round(L.clamp(r() * 35 + days * (4 + r() * 10), 0, 100)), acc = Math.round(55 + r() * 42);
    return { pct, acc, last: Math.floor(r() * 6) };
  };
  L.pages.educators = app => {
    const s = S();
    if (s.user.role !== 'educator') {
      app.innerHTML = `<div class="container"><section class="hero"><div><div class="eyebrow">Lumen for Educators</div><h1>Bring active learning to your classroom.</h1><p class="lead">Create virtual classes, assign targeted courses, and see exactly where each student is thriving or struggling.</p><div class="row" style="margin-top:20px"><button class="btn btn-primary btn-lg" id="be">Switch to educator mode</button><a class="btn btn-lg" href="#/courses">Preview courses</a></div></div>
        <div class="grid">${[['school', 'Virtual classrooms', 'Share a join code; students show up in your roster.'], ['target', 'Targeted assignments', 'Assign any of the ' + L.courses.length + ' courses to a class.'], ['chart', 'Progress & struggle metrics', 'Completion, accuracy and the concepts students miss most.']].map(([i, t, d]) => `<div class="card row" style="align-items:flex-start;flex-wrap:nowrap"><span class="sc-ic" style="width:42px;height:42px;border-radius:12px;display:grid;place-items:center;background:var(--primary-soft);color:var(--primary);flex:none">${L.icon(i)}</span><div><b>${t}</b><p class="muted small" style="margin:2px 0 0">${d}</p></div></div>`).join('')}</div></section></div>${footer()}`;
      L.$('#be', app).onclick = () => { s.user.role = 'educator'; save(); L.pages.educators(app); };
      return;
    }
    const sel = L.pages.educators.sel && s.classes.find(c => c.id === L.pages.educators.sel) ? L.pages.educators.sel : (s.classes[0] && s.classes[0].id);
    const cls = s.classes.find(c => c.id === sel);
    const opts = L.domains.map(d => `<optgroup label="${d.name}">${L.courses.filter(c => c.domain === d.id).map(c => `<option value="${c.id}">${c.title}</option>`).join('')}</optgroup>`).join('');
    let detail = '<div class="card empty">Create your first class to get started.</div>';
    if (cls) {
      const rows = cls.students.map(n => { const per = cls.courses.map(cid => simStudent(cls, n, cid)); const avg = per.length ? Math.round(per.reduce((a, x) => a + x.pct, 0) / per.length) : 0; const acc = per.length ? Math.round(per.reduce((a, x) => a + x.acc, 0) / per.length) : 0; const last = per.length ? Math.min(...per.map(x => x.last)) : '–'; return { n, per, avg, acc, last }; });
      const classAvg = rows.length ? Math.round(rows.reduce((a, x) => a + x.avg, 0) / rows.length) : 0;
      const classAcc = rows.length ? Math.round(rows.reduce((a, x) => a + x.acc, 0) / rows.length) : 0;
      const struggling = rows.filter(x => x.acc < 70 || x.avg < 25).map(x => x.n);
      const hard = cls.courses.map(cid => ({ cid, acc: rows.length ? rows.reduce((a, x) => a + simStudent(cls, x.n, cid).acc, 0) / rows.length : 0 })).sort((a, b) => a.acc - b.acc)[0];
      detail = `<div class="card"><div class="section-head"><div><h2 style="margin:0">${L.esc(cls.name)}</h2><p class="muted small" style="margin:4px 0 0">Join code <span class="code-pill">${cls.code}</span> <button class="btn btn-sm btn-ghost" id="cp">${L.icon('copy')} Copy</button></p></div><button class="btn btn-sm btn-ghost" id="del" style="color:var(--bad)">Delete class</button></div>
        <div class="stat-row"><div class="stat"><b>${cls.students.length}</b><span>students</span></div><div class="stat"><b>${cls.courses.length}</b><span>assigned courses</span></div><div class="stat"><b>${classAvg}%</b><span>avg completion</span></div><div class="stat"><b>${classAcc}%</b><span>avg accuracy</span></div></div>
        ${struggling.length || hard ? `<div class="card flat" style="margin-top:14px;background:var(--warn-soft);border-color:transparent"><b>Needs attention</b><p class="small" style="margin:4px 0 0">${struggling.length ? `${struggling.map(L.esc).join(', ')} may need support (low accuracy or progress). ` : ''}${hard ? `Hardest assignment so far: <b>${L.course(hard.cid).title}</b> (${Math.round(hard.acc)}% avg accuracy, most-missed concept: ${L.concepts[L.conceptForGen(L.course(hard.cid).gen)].name}).` : ''}</p></div>` : ''}
        <h3 style="margin-top:20px">Assignments</h3>
        <div class="row">${cls.courses.map(cid => `<span class="tag" style="font-size:.85rem;padding:6px 10px">${L.course(cid).title} <button class="btn-ghost" data-rm="${cid}" style="border:none;background:none;cursor:pointer;color:var(--muted)" aria-label="Unassign">✕</button></span>`).join('') || '<span class="muted small">No courses assigned yet.</span>'}</div>
        <div class="row" style="margin-top:10px"><select class="input" id="ac" style="max-width:320px">${opts}</select><button class="btn btn-primary btn-sm" id="aa">${L.icon('plus')} Assign</button></div>
        <h3 style="margin-top:22px">Roster</h3>
        <div class="table-wrap"><table class="data"><thead><tr><th>Student</th>${cls.courses.map(cid => `<th>${L.course(cid).title}</th>`).join('')}<th>Accuracy</th><th>Last active</th><th></th></tr></thead><tbody>${rows.map(x => `<tr><td><span class="row" style="gap:8px;flex-wrap:nowrap"><span class="mini-av" style="background:${L.avatarColor(x.n)}">${L.initial(x.n)}</span>${L.esc(x.n)}</span></td>${x.per.map(pp => `<td style="min-width:110px"><div class="row" style="gap:6px;flex-wrap:nowrap"><div class="pbar sm"><i style="width:${pp.pct}%"></i></div><span class="small">${pp.pct}%</span></div></td>`).join('')}<td><span class="tag ${x.acc >= 80 ? 'tag-good' : x.acc < 70 ? 'tag-bad' : 'tag-warn'}">${x.acc}%</span></td><td class="small">${x.last === 0 ? 'Today' : x.last === '–' ? '–' : x.last + 'd ago'}</td><td><button class="btn btn-sm btn-ghost" data-rs="${L.esc(x.n)}" aria-label="Remove student">✕</button></td></tr>`).join('')}</tbody></table></div>
        <div class="row" style="margin-top:10px"><input class="input" id="sn" placeholder="Add a student by name" style="max-width:260px"><button class="btn btn-sm" id="sa">${L.icon('plus')} Add student</button></div>
        <p class="muted small" style="margin-top:12px">Student progress shown here is demo data generated on this device. A real deployment would sync each student’s progress to your roster.</p></div>`;
    }
    app.innerHTML = `<div class="container"><div class="page-head"><div class="row"><div style="flex:1"><div class="eyebrow">Educator dashboard</div><h1>Your classes</h1></div><button class="btn btn-sm btn-ghost" id="bl">Switch to learner mode</button></div></div>
      <div class="dash-grid" style="grid-template-columns:260px minmax(0,1fr)"><div class="stack"><div class="card" style="padding:12px">${s.classes.map(c => `<button class="item" data-c="${c.id}" style="width:100%;margin-bottom:6px;cursor:pointer;${c.id === sel ? 'border-color:var(--primary)' : ''}"><span class="it-n">${L.icon('school')}</span><span class="it-t"><b>${L.esc(c.name)}</b><span>${c.students.length} students</span></span></button>`).join('')}<div class="row" style="margin-top:6px"><input class="input" id="cn" placeholder="New class name"><button class="btn btn-primary btn-sm btn-block" id="ca">${L.icon('plus')} Create class</button></div></div></div><div>${detail}</div></div></div>${footer()}`;
    const rerender = () => L.pages.educators(app);
    L.$('#bl', app).onclick = () => { s.user.role = 'learner'; save(); rerender(); };
    L.$$('[data-c]', app).forEach(b => b.onclick = () => { L.pages.educators.sel = b.dataset.c; rerender(); });
    L.$('#ca', app).onclick = () => {
      const name = L.$('#cn', app).value.trim() || `Class ${s.classes.length + 1}`, r = L.rng(L.seed());
      const c = { id: 'c' + Date.now().toString(36), name, code: Array.from({ length: 6 }, () => 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[Math.floor(r() * 32)]).join(''), created: Date.now() - 3 * 864e5, courses: [], students: L.shuffle(r, FIRST).slice(0, 8) };
      s.classes.push(c); L.pages.educators.sel = c.id; save(); L.toast('Class created with 8 demo students', 'good'); rerender();
    };
    if (!cls) return;
    L.$('#cp', app).onclick = () => { (navigator.clipboard ? navigator.clipboard.writeText(cls.code) : Promise.reject()).then(() => L.toast('Join code copied')).catch(() => L.toast(`Join code: ${cls.code}`)); };
    L.$('#del', app).onclick = () => { if (!confirm(`Delete “${cls.name}”? This removes its roster and assignments from this device.`)) return; s.classes = s.classes.filter(c => c !== cls); save(); rerender(); };
    L.$('#aa', app).onclick = () => { const v = L.$('#ac', app).value; if (!cls.courses.includes(v)) cls.courses.push(v); save(); rerender(); };
    L.$$('[data-rm]', app).forEach(b => b.onclick = () => { cls.courses = cls.courses.filter(x => x !== b.dataset.rm); save(); rerender(); });
    L.$$('[data-rs]', app).forEach(b => b.onclick = () => { cls.students = cls.students.filter(x => x !== b.dataset.rs); save(); rerender(); });
    const addS = () => { const n = L.$('#sn', app).value.trim(); if (!n) return; if (!cls.students.includes(n)) cls.students.push(n); save(); rerender(); };
    L.$('#sa', app).onclick = addS;
    L.$('#sn', app).addEventListener('keydown', e => { if (e.key === 'Enter') addS(); });
  };

  /* ---------------- profile & settings ---------------- */
  L.pages.profile = app => {
    const s = S(), t = L.today();
    const done = Object.values(s.items).filter(x => x.done).length;
    const start = L.addDays(L.ymd(L.weekStart()), -77);
    const cells = Array.from({ length: 84 }, (_, k) => { const d = L.addDays(start, k), x = s.activity[d] || 0; return `<i class="${d > t ? '' : x >= 100 ? 'l3' : x >= 40 ? 'l2' : x > 0 ? 'l1' : ''}" title="${d}: ${x} XP" style="${d > t ? 'opacity:.3' : ''}"></i>`; }).join('');
    const byDomain = L.domains.map(d => {
      const cs = Object.keys(s.mastery).filter(c => { const k = L.concepts[c]; const course = k && k.course && L.course(k.course); return course && course.domain === d.id; });
      const avg = cs.length ? cs.reduce((a, c) => a + P.mastery(c), 0) / cs.length : 0;
      return { d, avg, n: cs.length };
    });
    const theme = s.settings.theme;
    app.innerHTML = `<div class="container narrow"><div class="page-head"><div class="row"><span class="avatar" style="width:64px;height:64px;font-size:1.6rem">${L.initial(s.user.name || 'L')}</span><div><h1 style="margin:0;font-size:2rem">${L.esc(s.user.name || 'Learner')}</h1><span class="muted">${s.user.level ? s.user.level + ' · ' : ''}${s.user.path ? L.path(s.user.path).title : 'No path yet'}${s.user.role === 'educator' ? ' · Educator' : ''}</span></div></div></div>
      <div class="stat-row"><div class="stat"><b>${s.xp}</b><span>total XP</span></div><div class="stat"><b>${P.streak()}</b><span>day streak</span></div><div class="stat"><b>${s.streak.best}</b><span>best streak</span></div><div class="stat"><b>${done}</b><span>lessons & sets done</span></div><div class="stat"><b>${Object.keys(s.mastery).length}</b><span>concepts tracked</span></div></div>
      <div class="card" style="margin-top:16px"><div class="eyebrow">Activity · last 12 weeks</div><div class="heat">${cells}</div></div>
      <div class="card" style="margin-top:16px"><div class="eyebrow">Mastery by domain</div>${byDomain.map(x => `<div class="mastery-bar" style="margin-top:10px;--dc:var(--${x.d.id})"><span class="mb-name">${x.d.name}</span><div class="pbar"><i style="width:${Math.round(x.avg * 100)}%"></i></div><b class="small" style="width:80px;text-align:right">${x.n ? Math.round(x.avg * 100) + '%' : '–'}</b></div>`).join('')}</div>
      <div class="card" style="margin-top:16px"><div class="eyebrow">Settings</div>
        <div class="grid grid-2" style="margin-top:8px"><label class="field">Display name<input class="input" id="pn" maxlength="30" value="${L.esc(s.user.name)}"></label>
        <label class="field">Daily goal<select class="input" id="pg">${[20, 50, 100, 200].map(v => `<option value="${v}" ${s.user.goalXP === v ? 'selected' : ''}>${v} XP</option>`).join('')}</select></label></div>
        <div class="row" style="margin-top:14px"><span class="small" style="font-weight:600">Theme</span><div class="tabs" id="pt">${[['auto', 'System'], ['light', 'Light'], ['dark', 'Dark']].map(([v, n]) => `<button data-t="${v}" class="${theme === v ? 'on' : ''}">${n}</button>`).join('')}</div>
        <span class="spacer"></span><span class="small" style="font-weight:600">Mode</span><div class="tabs" id="pr">${[['learner', 'Learner'], ['educator', 'Educator']].map(([v, n]) => `<button data-r="${v}" class="${s.user.role === v ? 'on' : ''}">${n}</button>`).join('')}</div></div></div>
      <div class="card" style="margin-top:16px"><div class="eyebrow">Sync & backup</div><p class="muted small">Progress is stored on this device and works offline. Export a backup to move your progress to another browser or device, then import it there.</p>
        <div class="row"><button class="btn btn-sm" id="ex">${L.icon('download')} Export progress</button><label class="btn btn-sm">${L.icon('upload')} Import progress<input type="file" id="im" accept=".json,application/json" hidden></label><span class="spacer"></span><button class="btn btn-sm btn-ghost" id="rs" style="color:var(--bad)">Reset all progress</button></div></div>
    </div>${footer()}`;
    L.$('#pn', app).addEventListener('change', e => { s.user.name = e.target.value.trim(); save(); L.toast('Name saved'); });
    L.$('#pg', app).addEventListener('change', e => { s.user.goalXP = +e.target.value; save(); L.toast('Daily goal updated'); });
    L.$$('#pt button', app).forEach(b => b.onclick = () => { s.settings.theme = b.dataset.t; save(); L.applyTheme(); L.$$('#pt button', app).forEach(x => x.classList.toggle('on', x === b)); });
    L.$$('#pr button', app).forEach(b => b.onclick = () => { s.user.role = b.dataset.r; save(); L.pages.profile(app); });
    L.$('#ex', app).onclick = () => {
      const blob = new Blob([L.store.export()], { type: 'application/json' }), a = document.createElement('a');
      a.href = URL.createObjectURL(blob); a.download = `lumen-progress-${t}.json`; document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    };
    L.$('#im', app).addEventListener('change', e => {
      const f = e.target.files[0]; if (!f) return;
      const rd = new FileReader();
      rd.onload = () => { try { L.store.import(String(rd.result)); L.applyTheme(); L.toast('Progress imported', 'good'); L.pages.profile(app); } catch (err) { L.toast(err.message || 'Import failed'); } };
      rd.readAsText(f);
    });
    L.$('#rs', app).onclick = () => { if (confirm('Reset all progress on this device? This cannot be undone. Consider exporting a backup first.')) { L.store.reset(); L.applyTheme(); location.hash = '#/'; } };
  };

  L.pages.notFound = app => { app.innerHTML = `<div class="container empty"><h1>Lost in the void</h1><p>That page doesn’t exist.</p><a class="btn btn-primary" href="#/">Go home</a></div>`; };
})(window.L);
