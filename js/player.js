/* The lesson player: runs any sequence of steps (lessons, practice, review, daily, diagnostic). */
(function (L) {
  'use strict';
  const PRAISE = ['Nice!', 'Correct!', 'Exactly.', 'You got it!', 'Spot on.', 'Great reasoning.'];

  /* o: { title, steps, backHref, concepts, bonus, kicker, onComplete(result), finishActions(result) -> [{label, href, primary}], finishExtra(result) -> html } */
  L.player = function (host, o) {
    document.body.classList.add('focus');
    host.innerHTML = `<div class="player">
      <div class="player-top">
        <a class="icon-btn" href="${o.backHref}" aria-label="Exit lesson">${L.icon('x')}</a>
        <div class="pbar"><i></i></div>
        <span class="player-count"></span>
        <button class="btn btn-ghost btn-sm tutor-toggle" type="button">${L.icon('spark')}<span class="hide-xs">Orbit</span><span class="dot" hidden></span></button>
      </div>
      <div class="player-main"><section class="step-wrap"><div class="step"></div></section><aside class="tutor-side"></aside></div>
      <div class="player-foot"><div class="foot-inner">
        <div class="feedback"></div>
        <div class="foot-actions">
          <button class="btn btn-ghost skip" type="button" hidden>Skip</button>
          <button class="btn btn-ghost reveal" type="button" hidden>Show solution</button>
          <button class="btn btn-primary btn-lg main-btn" type="button">Check</button>
        </div>
      </div></div>
    </div>`;
    const root = L.$('.player', host), bar = L.$('.pbar > i', root), count = L.$('.player-count', root);
    const stepEl = L.$('.step', root), foot = L.$('.player-foot', root), fb = L.$('.feedback', root);
    const mainBtn = L.$('.main-btn', root), skipBtn = L.$('.skip', root), revealBtn = L.$('.reveal', root);
    const toggle = L.$('.tutor-toggle', root), dot = L.$('.tutor-toggle .dot', root);
    if (window.innerWidth > 1100) root.classList.add('tutor-open');

    const tutor = L.tutor.create(L.$('.tutor-side', root), {
      closable: true,
      onClose: () => root.classList.remove('tutor-open'),
      onHint: () => { if (cur) cur.hints++; },
      onMessage: () => { if (!root.classList.contains('tutor-open')) dot.hidden = false; },
    });
    toggle.addEventListener('click', () => { root.classList.toggle('tutor-open'); dot.hidden = true; });
    tutor.say(`Hi${L.store.s.user.name ? ' ' + L.esc(L.store.s.user.name) : ''}! I’m Orbit. Try each step yourself first. If you get stuck, I’ll give hints and guiding questions, but never the answer.`);

    let i = 0, cur = null, widget = null, finished = false;
    const results = [];

    function conceptOf(s) { return s.concept || (o.concepts && o.concepts[0]) || null; }
    function setFoot(state, title, msg) {
      foot.classList.remove('good', 'bad');
      if (state) foot.classList.add(state);
      fb.innerHTML = title ? `<div class="fb-title">${state === 'good' ? L.icon('check') : state === 'bad' ? L.icon('x') : ''}${title}</div>${msg ? `<div class="fb-msg">${msg}</div>` : ''}` : (msg ? `<div class="fb-msg muted">${msg}</div>` : '');
    }

    function render() {
      const s = o.steps[i];
      cur = { step: s, attempts: 0, hints: 0, done: false, correct: false, solved: false, sel: null, revealed: false, skipped: false };
      if (widget && widget.destroy) widget.destroy();
      widget = null;
      bar.style.width = `${(i / o.steps.length) * 100}%`;
      count.textContent = `${i + 1}/${o.steps.length}`;
      const kick = s.kind === 'explore' ? 'Explore' : s.kind === 'read' ? 'Concept' : o.kicker || 'Problem';
      stepEl.innerHTML = `<div class="step-kicker">${kick}</div>${s.title ? `<h2 class="step-title">${s.title}</h2>` : ''}<div class="step-text">${s.text || ''}</div><div class="step-widget"></div><div class="step-input"></div><div class="step-explain" hidden></div>`;
      stepEl.classList.remove('enter'); void stepEl.offsetWidth; stepEl.classList.add('enter');
      L.$('.step-wrap', root).scrollTop = 0;
      setFoot(null, '', s.kind === 'explore' ? 'Complete the challenge above to continue.' : '');
      skipBtn.hidden = s.kind !== 'explore';
      revealBtn.hidden = true;

      if (s.widget && L.widgets[s.widget.name]) {
        widget = L.widgets[s.widget.name](L.$('.step-widget', stepEl), s.widget.params || {}, {
          goal: s.kind === 'explore',
          solve: msg => { if (s.kind === 'explore' && !cur.done && cur.step === s) exploreSolved(msg); },
        }) || null;
      }
      const inp = L.$('.step-input', stepEl);
      if (s.kind === 'mcq') {
        inp.innerHTML = `<div class="choices">${s.choices.map((c, k) => `<button class="choice" type="button" data-k="${k}"><span class="ck">${k + 1}</span><span>${c}</span></button>`).join('')}</div>`;
        L.$$('.choice', inp).forEach(b => b.addEventListener('click', () => choose(+b.dataset.k)));
        mainBtn.textContent = 'Check'; mainBtn.disabled = true;
      } else if (s.kind === 'num') {
        inp.innerHTML = `<div class="num-row"><input class="num-input" type="text" inputmode="decimal" autocomplete="off" placeholder="Your answer" aria-label="Your answer">${s.suffix ? `<span class="muted">${s.suffix}</span>` : ''}</div>`;
        const box = L.$('input', inp);
        box.addEventListener('input', () => { if (!cur.done) { mainBtn.disabled = !box.value.trim(); box.classList.remove('bad'); } });
        mainBtn.textContent = 'Check'; mainBtn.disabled = true;
        if (window.matchMedia('(pointer: fine)').matches) setTimeout(() => box.focus(), 50);
      } else if (s.kind === 'explore') {
        mainBtn.textContent = 'Continue'; mainBtn.disabled = true;
      } else {
        mainBtn.textContent = 'Continue'; mainBtn.disabled = false;
      }
      tutor.setStep(s, conceptOf(s));
    }

    function choose(k) {
      if (cur.done) return;
      const b = L.$(`.choice[data-k="${k}"]`, stepEl);
      if (!b || b.disabled) return;
      cur.sel = k;
      L.$$('.choice', stepEl).forEach(x => x.classList.toggle('selected', x === b));
      mainBtn.disabled = false;
    }

    function check() {
      const s = cur.step;
      if (s.kind === 'mcq') {
        if (cur.sel == null) return;
        cur.attempts++;
        if (cur.sel === s.answer) return success();
        const b = L.$(`.choice[data-k="${cur.sel}"]`, stepEl);
        b.classList.remove('selected'); b.classList.add('wrong'); b.disabled = true;
        const msg = s.why && s.why[cur.sel];
        cur.sel = null; mainBtn.disabled = true;
        return fail(msg);
      }
      if (s.kind === 'num') {
        const box = L.$('.num-input', stepEl);
        const res = L.checkNum(s, box.value);
        if (res.invalid) { setFoot(null, '', 'Enter a number. Fractions like 3/4 and decimals are both fine.'); return; }
        cur.attempts++;
        if (res.ok) { box.classList.add('good'); box.disabled = true; return success(); }
        box.classList.add('bad');
        return fail(res.msg);
      }
    }

    function success() {
      cur.done = true; cur.solved = true; cur.correct = cur.attempts === 1;
      if (cur.step.kind === 'mcq') {
        L.$$('.choice', stepEl).forEach(b => { b.disabled = true; if (+b.dataset.k === cur.step.answer) { b.classList.remove('selected'); b.classList.add('correct'); } });
      }
      const praise = cur.correct ? L.pick(Math.random, PRAISE) : 'Got it!';
      setFoot('good', praise, cur.step.explain || '');
      mainBtn.textContent = 'Continue'; mainBtn.disabled = false; mainBtn.className = 'btn btn-good btn-lg main-btn';
      revealBtn.hidden = true;
      tutor.correct();
    }

    function fail(msg) {
      setFoot('bad', 'Not quite', msg || (cur.attempts >= 2 ? 'Take another look, or reveal the solution.' : 'Give it another try. Orbit can help if you’re stuck.'));
      foot.classList.remove('shake'); void foot.offsetWidth; foot.classList.add('shake');
      if (cur.attempts >= 2) revealBtn.hidden = false;
      tutor.wrong(msg);
    }

    function reveal() {
      const s = cur.step;
      cur.done = true; cur.revealed = true; cur.correct = false; cur.solved = false;
      if (s.kind === 'mcq') L.$$('.choice', stepEl).forEach(b => { b.disabled = true; if (+b.dataset.k === s.answer) b.classList.add('correct'); });
      if (s.kind === 'num') { const box = L.$('.num-input', stepEl); box.value = L.fmt(s.answer, 4); box.disabled = true; box.classList.remove('bad'); }
      const ex = L.$('.step-explain', stepEl);
      ex.hidden = false; ex.innerHTML = `<b>Solution.</b> ${s.explain || ''}`;
      setFoot(null, '', 'Read through the solution, then continue. This concept will come back in your reviews.');
      revealBtn.hidden = true;
      mainBtn.textContent = 'Continue'; mainBtn.disabled = false; mainBtn.className = 'btn btn-primary btn-lg main-btn';
    }

    function exploreSolved(msg) {
      cur.done = true; cur.solved = true; cur.correct = true;
      setFoot('good', 'Challenge complete!', msg || '');
      skipBtn.hidden = true;
      mainBtn.disabled = false; mainBtn.className = 'btn btn-good btn-lg main-btn';
      tutor.correct();
    }

    function next() {
      const s = cur.step;
      if (s.kind !== 'read') {
        const c = conceptOf(s);
        results.push({ concept: c, correct: cur.correct, solved: cur.solved, hints: cur.hints, kind: s.kind });
        L.progress.record(c, cur.correct, cur.hints);
        L.store.save();
      }
      mainBtn.className = 'btn btn-primary btn-lg main-btn';
      i++;
      if (i >= o.steps.length) finish(); else render();
    }

    function finish() {
      finished = true;
      if (widget && widget.destroy) widget.destroy();
      root.classList.remove('tutor-open');
      const scored = results.length, good = results.filter(r => r.correct).length;
      const score = scored ? good / scored : 1;
      const xp = results.reduce((a, r) => a + (r.correct ? Math.max(4, 10 - 3 * r.hints) : r.solved ? 3 : 0), 0) + (o.bonus != null ? o.bonus : 20);
      const result = { score, xp, results, good, scored };
      if (o.onComplete) o.onComplete(result);
      const streakBefore = L.progress.streakToday();
      L.progress.addXP(xp);
      const concepts = [...new Set(results.map(r => r.concept).filter(Boolean))];
      bar.style.width = '100%';
      count.textContent = '';
      L.$('.player-main', root).innerHTML = `<section class="step-wrap"><div class="finish">
        <div class="big-badge">${L.icon(score >= 0.5 ? 'star' : 'check')}</div>
        <h1 style="font-size:2rem">${o.finishTitle || (score === 1 ? 'Flawless!' : score >= 0.7 ? 'Lesson complete!' : 'Nice persistence!')}</h1>
        <p class="muted">${L.esc(o.title || '')}</p>
        <div class="stat-row">
          <div class="stat"><b>${Math.round(score * 100)}%</b><span>first-try accuracy</span></div>
          <div class="stat"><b style="color:var(--warn)">+${xp}</b><span>XP earned</span></div>
          <div class="stat"><b style="color:var(--accent)">${L.progress.streak()}</b><span>day streak${!streakBefore ? ' 🔥' : ''}</span></div>
        </div>
        ${o.finishExtra ? o.finishExtra(result) : ''}
        ${concepts.length ? `<div class="card flat mastery-list"><div class="eyebrow">Mastery</div>${concepts.map(c => masteryRow(c)).join('<div style="height:8px"></div>')}</div>` : ''}
        <div class="row" style="justify-content:center;margin-top:16px">${(o.finishActions ? o.finishActions(result) : [{ label: 'Done', href: o.backHref, primary: true }]).map(a => `<a class="btn ${a.primary ? 'btn-primary btn-lg' : 'btn-lg'}" href="${a.href}">${a.label}</a>`).join('')}</div>
      </div></section>`;
      L.$('.foot-inner', root).style.display = 'none';
      foot.classList.remove('good', 'bad');
      if (!streakBefore) setTimeout(() => L.toast(`🔥 ${L.progress.streak()}-day streak!`, 'xp'), 600);
      L.burst();
    }

    function masteryRow(c) {
      const m = L.progress.mastery(c), info = L.concepts[c];
      return `<div class="mastery-bar"><span class="mb-name">${info ? info.name : c}</span><div class="pbar"><i style="width:${Math.round(m * 100)}%"></i></div><b style="width:42px;text-align:right">${Math.round(m * 100)}%</b></div>`;
    }

    mainBtn.addEventListener('click', () => {
      if (finished) return;
      if (cur.done || cur.step.kind === 'read') next();
      else check();
    });
    skipBtn.addEventListener('click', () => { cur.done = true; cur.skipped = true; cur.correct = false; cur.solved = false; next(); });
    revealBtn.addEventListener('click', reveal);
    const onKey = e => {
      if (finished || e.target.closest('.tutor-side')) return;
      if (e.key === 'Enter' && !mainBtn.disabled) { e.preventDefault(); mainBtn.click(); }
      else if (cur && cur.step.kind === 'mcq' && /^[1-9]$/.test(e.key) && e.target.tagName !== 'INPUT') choose(+e.key - 1);
    };
    document.addEventListener('keydown', onKey);
    mainBtn.className = 'btn btn-primary btn-lg main-btn';
    render();

    return () => {
      document.removeEventListener('keydown', onKey);
      if (widget && widget.destroy) widget.destroy();
      document.body.classList.remove('focus');
    };
  };
})(window.L);
