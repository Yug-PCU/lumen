/* Orbit: a guiding tutor. It gives tiered hints, explains misconceptions, generates similar practice,
   and asks guiding questions, but deliberately never hands over the answer. Runs fully offline (rule-based). */
(function (L) {
  'use strict';
  const GENERIC = [
    'What is the question actually asking for? Try restating it in your own words.',
    'What do you already know for sure here? Start from that.',
    'Try a smaller or simpler version of the problem first. What happens there?',
    'Can you draw a picture or make a quick table of values?',
    'Change one thing at a time and watch what happens.',
    'If you had to estimate the answer roughly, what would it be? Is your answer close?',
  ];
  const REFUSE = [
    'I won’t hand you the answer, because working it out is where the learning happens. Here’s a nudge instead:',
    'You’ve got this! Instead of the answer, let me point you in the right direction:',
    'No spoilers from me, but here’s something to think about:',
  ];

  /* rough topic detection for pasted coursework */
  L.classify = text => {
    const t = ' ' + String(text).toLowerCase() + ' ';
    let best = null, score = 0;
    for (const [id, c] of Object.entries(L.concepts)) {
      if (!c.kw || !c.kw.length) continue;
      const s = c.kw.reduce((a, k) => a + (t.includes(k.toLowerCase()) ? 1 + k.length / 10 : 0), 0);
      if (s > score) { score = s; best = id; }
    }
    return score > 0 ? best : null;
  };

  L.tutor = {
    create(panel, opts = {}) {
      panel.innerHTML = `<div class="tutor">
        <div class="tutor-head"><span class="orbit-av">${L.icon('spark')}</span><div style="flex:1"><b>Orbit</b><small>Your guide: hints, not answers</small></div>${opts.closable ? `<button class="icon-btn t-close" aria-label="Close tutor">${L.icon('x')}</button>` : ''}</div>
        <div class="tutor-log" aria-live="polite"></div>
        <div class="tutor-quick"><button data-q="hint">${'Give me a hint'}</button><button data-q="explain">Explain the idea</button><button data-q="similar">Similar problem</button><button data-q="stuck">I’m stuck</button></div>
        <form class="tutor-input"><input type="text" placeholder="${opts.placeholder || 'Ask Orbit anything about this step…'}" aria-label="Message Orbit"><button class="btn btn-primary btn-sm" type="submit">${L.icon('send')}</button></form>
      </div>`;
      const log = L.$('.tutor-log', panel), form = L.$('.tutor-input', panel), input = L.$('input', form);
      let step = null, concept = null, hintIdx = 0, genIdx = 0;

      const say = (html, who = 'bot', cls = '') => {
        const m = L.h(`<div class="msg ${who} ${cls}">${html}</div>`);
        log.appendChild(m); log.scrollTop = log.scrollHeight;
        if (who === 'bot' && opts.onMessage) opts.onMessage();
        return m;
      };
      const cName = () => (concept && L.concepts[concept] ? L.concepts[concept].name.toLowerCase() : 'this idea');

      function hint() {
        const hs = (step && step.hints) || [];
        if (hintIdx < hs.length) {
          const n = hintIdx++;
          say(`<b>Hint ${n + 1}${hs.length > 1 ? ` of ${hs.length}` : ''}:</b> ${hs[n]}`);
          if (opts.onHint) opts.onHint();
        } else {
          const c = concept && L.concepts[concept];
          const q = c && c.first && c.first.length ? c.first[genIdx++ % c.first.length] : GENERIC[genIdx++ % GENERIC.length];
          say(`${hs.length ? 'That’s all my hints for this step. ' : ''}Try asking yourself: <i>${q}</i>`);
        }
      }
      function explain() {
        const c = concept && L.concepts[concept];
        if (!c) { say('This step is about exploring. Change one thing at a time and notice what happens.'); return; }
        const art = c.wiki && L.article(c.wiki);
        say(`<b>${c.name}.</b> ${c.summary}${art ? ` <a href="#/wiki/${art.id}" target="_blank" rel="noopener">Read the wiki article →</a>` : ''}`);
        if (c.first && c.first[0]) say(`A good first question: <i>${c.first[0]}</i>`);
      }
      function similar() {
        const c = concept && L.concepts[concept];
        const key = c && c.gen;
        if (!key || !L.gens[key]) { say('There isn’t a generated version of this one, but try the “Explain” button for the core idea.'); return; }
        const prob = L.gens[key](L.rng(L.seed()), 1);
        const m = say(`Here’s a warm-up on ${cName()} to build confidence:<div class="mini"><div>${prob.text}</div></div>`);
        const mini = L.$('.mini', m);
        const result = L.h('<div class="small" style="margin-top:6px"></div>');
        if (prob.kind === 'mcq') {
          const ch = L.h('<div class="mini-ch"></div>');
          prob.choices.forEach((t, i) => {
            const b = L.h(`<button type="button" class="btn btn-sm">${t}</button>`);
            b.onclick = () => {
              if (i === prob.answer) { result.innerHTML = `<span class="good-text">Yes!</span> ${prob.explain || ''} Now back to the main problem.`; ch.querySelectorAll('button').forEach(x => { x.disabled = true; }); }
              else { result.innerHTML = '<span class="bad-text">Not quite.</span> Try another option.'; b.disabled = true; }
            };
            ch.appendChild(b);
          });
          mini.appendChild(ch);
        } else {
          const row = L.h('<div class="row"><input type="text" inputmode="decimal" placeholder="answer"><button type="button" class="btn btn-sm btn-primary">Check</button><button type="button" class="btn btn-sm btn-ghost">Hint</button></div>');
          const inp = L.$('input', row), [chk, hb] = L.$$('button', row);
          let hi = 0;
          const go = () => {
            const res = L.checkNum(prob, inp.value);
            if (res.invalid) { result.textContent = 'Type a number (fractions like 3/4 are fine).'; return; }
            if (res.ok) { result.innerHTML = `<span class="good-text">Correct!</span> ${prob.explain || ''} Now try the original.`; chk.disabled = true; inp.disabled = true; }
            else result.innerHTML = `<span class="bad-text">Not yet.</span> ${res.msg || 'Check your steps and try again.'}`;
          };
          chk.onclick = go;
          inp.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); e.stopPropagation(); go(); } });
          hb.onclick = () => { const hs = prob.hints || []; result.innerHTML = hs[hi] ? `<b>Hint:</b> ${hs[hi++]}` : 'No more hints for the warm-up.'; };
          mini.appendChild(row);
        }
        mini.appendChild(result);
      }
      function respond(text) {
        const t = text.toLowerCase();
        if (/\b(answer|solution|tell me|just give|what is it|whats the answer|what's the answer)\b/.test(t)) { say(L.pick(Math.random, REFUSE)); hint(); return; }
        if (/\b(hint|stuck|help|don'?t know|dont get|confus|lost|no idea)\b/.test(t)) { hint(); return; }
        if (/\b(why|explain|concept|mean|what does|understand|idea|theory)\b/.test(t)) { explain(); return; }
        if (/\b(example|similar|practice|another|easier|warm.?up)\b/.test(t)) { similar(); return; }
        if (/\b(thank|thanks|cool|great|nice)\b/.test(t)) { say('Anytime! Keep going, you’re doing the real work.'); return; }
        if (opts.onFreeText && opts.onFreeText(text, say)) return;
        const c = concept && L.concepts[concept];
        const q = c && c.first && c.first.length ? L.pick(Math.random, c.first) : L.pick(Math.random, GENERIC);
        say(`Good question. Let’s reason it out together: <i>${q}</i>`);
      }

      L.$('.tutor-quick', panel).addEventListener('click', e => {
        const b = e.target.closest('button'); if (!b) return;
        const q = b.dataset.q;
        say(b.textContent, 'me');
        if (q === 'hint' || q === 'stuck') hint(); else if (q === 'explain') explain(); else similar();
      });
      form.addEventListener('submit', e => {
        e.preventDefault();
        const v = input.value.trim(); if (!v) return;
        input.value = '';
        say(L.esc(v), 'me');
        setTimeout(() => respond(v), 250);
      });
      input.addEventListener('keydown', e => e.stopPropagation());
      const close = L.$('.t-close', panel);
      if (close) close.addEventListener('click', () => opts.onClose && opts.onClose());

      return {
        say,
        setStep(s, c) { step = s; concept = c; hintIdx = 0; },
        hintsUsed: () => hintIdx,
        wrong(msg) {
          if (msg) say(`I think I see what happened: ${msg}`, 'bot', 'warn');
          else say(`Not quite. ${step && step.hints && hintIdx < step.hints.length ? 'Want a hint? Tap <b>Give me a hint</b>.' : `Try: <i>${L.pick(Math.random, GENERIC)}</i>`}`);
        },
        correct() { if (hintIdx > 0) say('Nice work! You got there with a nudge. Next time, try one step further on your own first.'); },
        hint, explain, similar, respond,
      };
    },
  };
})(window.L);
