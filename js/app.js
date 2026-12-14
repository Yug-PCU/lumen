/* App shell: top bar, mobile tab bar, theme, hash router, offline service worker. */
(function (L) {
  'use strict';
  const LOGO = '<svg viewBox="0 0 32 32" aria-hidden="true"><rect width="32" height="32" rx="9" fill="#5b4cf0"/><path d="M16 6.5l2.6 6.9 6.9 2.6-6.9 2.6L16 25.5l-2.6-6.9L6.5 16l6.9-2.6z" fill="#fff"/><circle cx="24.5" cy="7.5" r="2.4" fill="#ff8a3d"/></svg>';
  const NAV = [['home', '#/', 'Home', 'home', ''], ['courses', '#/courses', 'Courses', 'book', ''], ['paths', '#/paths', 'Paths', 'path', 'opt'], ['daily', '#/daily', 'Daily', 'bolt', ''], ['leagues', '#/leagues', 'Leagues', 'trophy', ''], ['wiki', '#/wiki', 'Wiki', 'globe', 'opt'], ['educators', '#/educators', 'Educators', 'school', 'opt']];
  const TABS = [['home', '#/', 'Home', 'home'], ['courses', '#/courses', 'Courses', 'book'], ['daily', '#/daily', 'Daily', 'bolt'], ['leagues', '#/leagues', 'Leagues', 'trophy'], ['profile', '#/profile', 'Profile', 'user']];
  const SECTION = { home: 'home', landing: 'home', courses: 'courses', course: 'courses', paths: 'paths', daily: 'daily', leagues: 'leagues', wiki: 'wiki', article: 'wiki', educators: 'educators', profile: 'profile', review: 'home', tutor: 'tutor' };

  L.applyTheme = () => {
    const t = L.store.s.settings.theme;
    if (t === 'light' || t === 'dark') document.documentElement.setAttribute('data-theme', t);
    else document.documentElement.removeAttribute('data-theme');
  };
  const isDark = () => { const t = L.store.s.settings.theme; return t === 'dark' || (t !== 'light' && matchMedia('(prefers-color-scheme: dark)').matches); };

  function chrome(section) {
    const s = L.store.s;
    L.$('#topbar').innerHTML = `<div class="container topbar-inner">
      <a class="logo" href="#/">${LOGO}<span>Lumen</span></a>
      <nav class="nav" aria-label="Main">${NAV.map(([k, href, label, , cls]) => `<a href="${href}" class="${cls} ${section === k ? 'active' : ''}">${label}</a>`).join('')}</nav>
      <div class="chips">
        <a class="chip flame ${L.progress.streakToday() ? '' : 'cold'}" href="#/profile" title="Day streak">${L.icon('flame')}<span id="c-streak">${L.progress.streak()}</span></a>
        <a class="chip bolt" href="#/leagues" title="XP this week">${L.icon('bolt')}<span id="c-xp">${L.progress.weeklyXP()}</span></a>
        <a class="icon-btn ${section === 'tutor' ? 'active' : ''}" href="#/tutor" title="Ask Orbit, your tutor" aria-label="Ask Orbit">${L.icon('spark')}</a>
        <button class="icon-btn hide-sm" id="theme-btn" title="Toggle theme" aria-label="Toggle theme">${L.icon(isDark() ? 'sun' : 'moon')}</button>
        <a class="avatar hide-sm" href="#/profile" title="Profile">${L.initial(s.user.name || 'L')}</a>
      </div></div>`;
    L.$('#tabbar').innerHTML = TABS.map(([k, href, label, ic]) => `<a href="${href}" class="${section === k ? 'active' : ''}">${L.icon(ic)}${label}</a>`).join('');
    L.$('#theme-btn').onclick = () => { s.settings.theme = isDark() ? 'light' : 'dark'; L.store.save(); L.applyTheme(); chrome(section); };
  }
  L.store.on(() => {
    const st = L.$('#c-streak'), xp = L.$('#c-xp');
    if (st) st.textContent = L.progress.streak();
    if (xp) xp.textContent = L.store.s.weekly.xp;
    const flame = L.$('.chip.flame'); if (flame) flame.classList.toggle('cold', !L.progress.streakToday());
  });

  const ROUTES = [
    [/^\/?$/, () => (L.store.s.user.onboarded ? 'home' : 'landing')],
    [/^\/start$/, 'start'],
    [/^\/diagnostic$/, 'diagnostic'],
    [/^\/courses$/, 'courses'],
    [/^\/course\/([\w-]+)$/, 'course', ['id']],
    [/^\/lesson\/([\w-]+)\/([\w-]+)$/, 'lesson', ['course', 'lesson']],
    [/^\/practice\/([\w-]+)\/(\d)$/, 'practice', ['course', 'd']],
    [/^\/drill\/([\w-]+)$/, 'drill', ['concept']],
    [/^\/paths$/, 'paths'],
    [/^\/daily$/, 'daily'],
    [/^\/daily\/play(?:\/(\d{4}-\d{2}-\d{2}))?$/, 'dailyPlay', ['date']],
    [/^\/review$/, 'review'],
    [/^\/review\/play(?:\/(weak))?$/, 'reviewPlay', ['weak']],
    [/^\/leagues$/, 'leagues'],
    [/^\/wiki$/, 'wiki'],
    [/^\/wiki\/([\w-]+)$/, 'article', ['id']],
    [/^\/tutor$/, 'tutor'],
    [/^\/educators$/, 'educators'],
    [/^\/profile$/, 'profile'],
  ];
  let cleanup = null;
  function route() {
    if (typeof cleanup === 'function') { try { cleanup(); } catch (e) { console.error(e); } }
    cleanup = null;
    document.body.classList.remove('focus');
    L.progress.rollWeek();
    const raw = location.hash.replace(/^#/, '') || '/';
    const [path, qs] = raw.split('?');
    const query = new URLSearchParams(qs || '');
    const app = L.$('#app');
    let name = 'notFound', params = {};
    for (const [re, n, keys] of ROUTES) {
      const m = path.match(re);
      if (m) { name = typeof n === 'function' ? n() : n; (keys || []).forEach((k, i) => { params[k] = m[i + 1]; }); break; }
    }
    chrome(SECTION[name] || '');
    app.innerHTML = '';
    window.scrollTo(0, 0);
    try { cleanup = L.pages[name](app, params, query) || null; }
    catch (e) { console.error(e); app.innerHTML = `<div class="container empty"><h2>Something went wrong</h2><p class="muted">${L.esc(e.message)}</p><a class="btn btn-primary" href="#/">Go home</a></div>`; }
    const titles = { landing: 'Learn by Doing', home: 'Home', courses: 'Courses', paths: 'Paths', daily: 'Daily Challenge', leagues: 'Leagues', wiki: 'Wiki', tutor: 'Orbit Tutor', educators: 'Educators', profile: 'Profile', review: 'Review' };
    document.title = `Lumen — ${titles[name] || (params.id && L.course(params.id) ? L.course(params.id).title : 'Learn by Doing')}`;
  }

  L.applyTheme();
  window.addEventListener('hashchange', route);
  route();

  if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol)) {
    window.addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
  }
})(window.L);
