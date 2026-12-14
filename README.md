# Lumen: learn by doing

An interactive STEM learning web app inspired by problem-first platforms like Brilliant, with its own name and design. It's plain HTML, CSS and JavaScript, so there's no build step and nothing to install.

## Run it

```bash
python serve.py
```

Then open http://localhost:8080. You can also open `index.html` directly, but the offline service worker only works when the app is served over http.

## What's inside

| Feature | Where |
|---|---|
| **95 courses** across Math, CS, AI, Data, Science and Logic, at Foundational, Intermediate and Advanced levels | `js/catalog.js` |
| **16 hand-built interactive lessons** (problem-first: explore, then formalize) | `js/lessons.js` |
| **16 live simulations**: balance scale, line explorer, secant→tangent, Riemann sums, dice/coin simulator, Bayes grid, binary search game, Python tracer, logic gates, projectile launcher, perceptron, knights & knaves, vector addition, least squares, modular clock, mean/median dot plot | `js/widgets.js` |
| **36 problem generators**, so every course has endless fresh practice at 3 difficulty levels | `js/generators.js` |
| **Orbit tutor**: tiered hints, misconception feedback, guiding questions, generated warm-ups, topic detection for pasted or uploaded coursework. It never gives the answer | `js/tutor.js` |
| **Adaptive diagnostics**: placement check, per-concept mastery, spaced-repetition review | `js/store.js`, `#/diagnostic`, `#/review` |
| **Learning paths** (7 curated sequences) | `#/paths` |
| **Leagues** (6 tiers, weekly promotion and demotion), XP, daily goals, streaks | `#/leagues` |
| **Daily challenge** (seeded by date, 14-day history) | `#/daily` |
| **Wiki**: 17 articles, each with a live "Try it" simulation | `js/content.js`, `#/wiki` |
| **Educators**: classes, join codes, course assignments, roster and struggle metrics | `#/educators` |
| **Multi-platform**: responsive mobile layout, installable PWA, offline cache, progress export/import | `sw.js`, `#/profile` |

## Honest limitations

- There's no backend. Progress lives in `localStorage` on each device, and "sync" means exporting and importing a JSON backup.
- Orbit is rule-based and runs offline. It isn't an LLM.
- League rivals and educator rosters are simulated demo data.
