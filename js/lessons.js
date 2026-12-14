/* Hand-authored interactive lessons. Problem-first: each lesson opens with exploration, then names the idea.
   Step kinds: explore (widget with a goal), read (concept card), mcq, num. */
(function (L) {
  'use strict';
  const W = (name, params = {}) => ({ name, params });

  /* --- code traces for the Python lesson (simulated in JS so they’re always correct) --- */
  function traceSum() {
    const s = []; let total = 0;
    s.push({ line: 0, vars: { total }, note: 'total starts at 0' });
    for (let i = 1; i < 5; i++) {
      s.push({ line: 1, vars: { total, i }, note: `loop picks i = ${i}` });
      total += i;
      s.push({ line: 2, vars: { total, i }, note: `total = ${total - i} + ${i}` });
    }
    s.push({ line: 1, vars: { total, i: 4 }, note: 'range(1, 5) is exhausted: loop ends' });
    s.push({ line: 3, vars: { total, i: 4 }, out: String(total), note: 'print the result' });
    return s;
  }
  function traceHalve() {
    const s = []; let n = 10, steps = 0;
    s.push({ line: 0, vars: { n } });
    s.push({ line: 1, vars: { n, steps } });
    while (n > 1) {
      s.push({ line: 2, vars: { n, steps }, note: `${n} > 1 is True: run the body` });
      n = Math.floor(n / 2);
      s.push({ line: 3, vars: { n, steps }, note: '// is whole-number division' });
      steps++;
      s.push({ line: 4, vars: { n, steps } });
    }
    s.push({ line: 2, vars: { n, steps }, note: `${n} > 1 is False: exit the loop` });
    s.push({ line: 5, vars: { n, steps }, out: String(steps) });
    return s;
  }
  const SUM_CODE = ['total = 0', 'for i in range(1, 5):', '    total = total + i', 'print(total)'];
  const HALVE_CODE = ['n = 10', 'steps = 0', 'while n > 1:', '    n = n // 2', '    steps = steps + 1', 'print(steps)'];
  const codeBlock = lines => `<pre class="code">${lines.map(l => `<span class="tl">${L.esc(l)}</span>`).join('')}</pre>`;

  L.lessons = {
    'visual-algebra': [
      {
        id: 'balancing-acts', title: 'Balancing Acts', summary: 'Solve equations by keeping a scale balanced.', concepts: ['linear-eq'],
        steps: [
          { kind: 'explore', title: 'The mystery weight', text: 'Each purple box holds the same mystery weight <i>x</i>. The scale is balanced. Get a <b>single box alone</b> on the left pan without ever tipping the scale.', widget: W('balance', { a: 3, b: 4, c: 10 }), hints: ['Whatever you do to one side, you must do to the other, or the scale tips.', 'Start by clearing away the loose orange units on the left.', 'Once only boxes remain on the left, split both sides into equal groups.'] },
          { kind: 'read', title: 'You just did algebra', text: '<p>Every move on the scale is an operation on an equation. Removing 4 units from both sides, then splitting into 3 groups, is:</p><div class="fbox">3<i>x</i> + 4 = 10 &nbsp;→&nbsp; 3<i>x</i> = 6 &nbsp;→&nbsp; <i>x</i> = 2</div><p>The golden rule: <b>do the same thing to both sides</b>, and undo operations in reverse order: addition first, then multiplication.</p>' },
          { kind: 'mcq', text: 'A balanced scale has 2 boxes and 5 units on the left and 11 units on the right. What is the cleanest first move?', choices: ['Remove 5 units from both sides', 'Split both sides into 2 groups', 'Remove 5 units from the left only', 'Add 2 boxes to the right'], answer: 0, why: { 1: 'Possible, but it splits the loose 5 units too (2.5 each). Clearing loose units first keeps everything whole.', 2: 'That tips the scale: both sides must change together.', 3: 'Adding unknowns to both sides doesn’t isolate x.' }, explain: 'Clear the loose units first: 2x + 5 = 11 becomes 2x = 6.', hints: ['Which move gets you closer to “boxes only” on one side?'] },
          { kind: 'num', text: 'Solve <span class="eq">2<i>x</i> + 5 = 11</span>. <i>x</i> = ?', answer: 3, why: [{ test: v => v === 8, msg: 'Looks like you computed (11 + 5) ÷ 2. To remove +5, subtract 5.' }, { test: v => v === 6, msg: 'That’s 2x. One more step: split into 2 groups.' }], explain: '2x = 6, so x = 3.', hints: ['Remove the 5 loose units from both sides.', 'Now 2 boxes balance 6 units. What is one box?'] },
          { kind: 'explore', title: 'A heavier load', text: 'Try a bigger one. Isolate <i>x</i> again.', widget: W('balance', { a: 4, b: 3, c: 15 }), hints: ['Remove units from both sides until the left has boxes only.', 'Then split into 4 groups.'] },
          { kind: 'num', text: 'Solve <span class="eq">5<i>x</i> + 7 = 42</span> without the scale.', answer: 7, why: [{ test: v => v === 35, msg: 'That’s 5x. Divide by 5.' }, { test: v => Math.abs(v - 9.8) < 0.01, msg: 'Subtract 7 before dividing.' }], explain: '5x = 35, so x = 7.', hints: ['Subtract 7 from both sides.', 'Then divide both sides by 5.'] },
          { kind: 'mcq', text: 'Which equation describes 3 boxes and 2 units on the left, balanced by 14 units on the right?', choices: ['3<i>x</i> + 2 = 14', '3 + 2<i>x</i> = 14', '<i>x</i> + 5 = 14', '3<i>x</i> = 14 + 2'], answer: 0, why: { 1: 'The 3 counts boxes (x’s), and the 2 counts plain units.', 2: 'Three boxes weigh 3x, not x + 3.', 3: 'The 2 units are on the left, with the boxes.' }, explain: 'Three boxes weigh 3x; add the 2 units: 3x + 2 = 14.' },
        ],
      },
      {
        id: 'steepness', title: 'Steepness & Slope', summary: 'Tune a line until it hits its targets.', concepts: ['slope'],
        steps: [
          { kind: 'explore', title: 'Hit both targets', text: 'Adjust the sliders until the line passes through <b>both orange points</b>.', widget: W('line', { m: 1, b: 0, points: [[-2, -3], [2, 5]] }), hints: ['Get the steepness right first. From the left point to the right point, how far up and how far across?', 'Across 4, up 8: that’s 2 up for every 1 across.', 'With slope 2, where must the line cross the y-axis (x = 0)?'] },
          { kind: 'read', title: 'Slope and intercept', text: '<p>The <b>slope</b> <i>m</i> is how much <i>y</i> rises for each step of 1 in <i>x</i>: rise over run. The <b>intercept</b> <i>b</i> is where the line crosses the y-axis.</p><div class="fbox"><i>y</i> = <i>m</i><i>x</i> + <i>b</i> &nbsp;&nbsp;&nbsp; <i>m</i> = (<i>y</i>₂ − <i>y</i>₁) / (<i>x</i>₂ − <i>x</i>₁)</div>', widget: W('line', { m: 0.5, b: 1 }) },
          { kind: 'num', text: 'What is the slope of the line through (1, 2) and (4, 11)?', answer: 3, why: [{ test: v => Math.abs(v - 1 / 3) < 0.01, msg: 'You divided run by rise. Slope is rise ÷ run.' }, { test: v => v === -3, msg: 'Check the sign: y increases as x increases.' }, { test: v => v === 9, msg: '9 is the rise. Divide by the run, 3.' }], explain: 'Rise 11 − 2 = 9 over run 4 − 1 = 3 gives 3.', hints: ['Rise = 11 − 2.', 'Run = 4 − 1.'] },
          { kind: 'mcq', text: 'A line has slope 0. What does it look like?', choices: ['Horizontal', 'Vertical', 'Rising at 45°', 'Falling at 45°'], answer: 0, why: { 1: 'Vertical lines have zero run, so the slope is undefined, not 0.', 2: 'That’s slope 1.', 3: 'That’s slope −1.' }, explain: 'Zero rise for every step across: a flat, horizontal line.' },
          { kind: 'explore', title: 'Going downhill', text: 'These targets need a falling line. Hit both.', widget: W('line', { m: 1, b: 0, points: [[-4, 4], [2, 1]] }), hints: ['The line falls 3 while moving 6 to the right.', 'That’s a slope of −3/6 = −0.5.', 'At x = 0 the line should be at y = 2.'] },
          { kind: 'num', text: 'Where does <span class="eq"><i>y</i> = −2<i>x</i> + 7</span> cross the y-axis? (Give the y-value.)', answer: 7, why: [{ test: v => v === 3.5, msg: '3.5 is where it crosses the x-axis. The y-axis is at x = 0.' }], explain: 'At x = 0, y = 7.' },
          { kind: 'mcq', text: 'Which line is steeper?', choices: ['<i>y</i> = −4<i>x</i>', '<i>y</i> = 3<i>x</i> + 1', 'They are equally steep', 'Can’t tell without a graph'], answer: 0, why: { 1: 'Steepness is the size of the slope, ignoring its sign: |−4| > |3|.' }, explain: '|−4| = 4 beats |3| = 3. The negative sign only means it falls.' },
        ],
      },
    ],

    calculus: [
      {
        id: 'zooming-in', title: 'Zooming In on Change', summary: 'Watch a secant line become a tangent.', concepts: ['derivative'],
        steps: [
          { kind: 'explore', title: 'How steep, right here?', text: 'The orange line cuts the curve <span class="eq"><i>y</i> = <i>x</i>²</span> at two points a distance <i>h</i> apart. Drag <i>h</i> toward 0 and watch the slope.', widget: W('secant', { a: 1 }), hints: ['Slide h all the way to the left.', 'Watch the slope readout: what number does it approach?'] },
          { kind: 'mcq', text: 'As <i>h</i> shrinks to 0, what does the secant line become?', choices: ['The tangent line at P', 'A vertical line', 'It disappears', 'A horizontal line'], answer: 0, why: { 1: 'The slope settled to a finite number (2), so the line can’t be vertical.', 2: 'The line keeps passing through P; it just stops changing.', 3: 'Its slope approached 2, not 0.' }, explain: 'The secant pivots into the line that just touches the curve at P: the tangent.' },
          { kind: 'read', title: 'The derivative', text: '<p>The slope the secant approaches is the <b>derivative</b>: the instantaneous rate of change.</p><div class="fbox">f′(<i>a</i>) = lim<sub><i>h</i>→0</sub> [f(<i>a</i> + <i>h</i>) − f(<i>a</i>)] / <i>h</i></div><p>For f(<i>x</i>) = <i>x</i>², the difference quotient simplifies to 2<i>a</i> + <i>h</i>. As <i>h</i> → 0, that’s <b>2<i>a</i></b>.</p>' },
          { kind: 'explore', title: 'Predict, then check', text: 'Now P is at <i>x</i> = 2. Predict the tangent slope, then zoom in to check.', widget: W('secant', { a: 2 }), hints: ['The formula 2a predicts the slope at x = a.', 'Slide h near 0 to confirm.'] },
          { kind: 'num', text: 'For f(<i>x</i>) = <i>x</i>², what is f′(3)?', answer: 6, why: [{ test: v => v === 9, msg: 'That’s f(3), the height. We want the steepness.' }, { test: v => v === 3, msg: 'Close: the slope is 2a, not a.' }], explain: 'f′(a) = 2a, so f′(3) = 6.', hints: ['Use the pattern you discovered: slope = 2a.'] },
          { kind: 'num', text: 'For f(<i>x</i>) = <i>x</i>², at what <i>x</i> is the tangent slope equal to 10?', answer: 5, why: [{ test: v => v === 20, msg: 'Solve 2x = 10 for x.' }], explain: '2x = 10, so x = 5.' },
          { kind: 'mcq', text: 'A car’s position is <i>s</i>(<i>t</i>) = <i>t</i>² meters. What is its speed at <i>t</i> = 4 seconds?', choices: ['8 m/s', '16 m/s', '4 m/s', '2 m/s'], answer: 0, why: { 1: '16 m is its position, not its speed.', 2: 'Speed is the derivative 2t, not t.', 3: 'That’s the derivative at t = 1.' }, explain: 'Speed is the derivative of position: 2t = 8 m/s.' },
        ],
      },
      {
        id: 'slivers', title: 'Adding Up Slivers', summary: 'Approximate area with rectangles.', concepts: ['integral'],
        steps: [
          { kind: 'explore', title: 'Measure a curved region', text: 'Estimate the area under <span class="eq"><i>y</i> = <i>x</i>²</span> from 0 to 2 using rectangles. Get within <b>0.1</b> of the true area.', widget: W('riemann', { tol: 0.1 }), hints: ['More rectangles usually means a better fit.', 'Try different rules for choosing each rectangle’s height.', 'The midpoint rule is surprisingly accurate.'] },
          { kind: 'mcq', text: 'Which rule got close with the fewest rectangles?', choices: ['Midpoint', 'Left endpoints', 'Right endpoints', 'They all need the same number'], answer: 0, why: { 1: 'Left endpoints consistently underestimate an increasing curve.', 2: 'Right endpoints consistently overestimate an increasing curve.', 3: 'Try switching rules at n = 4 and compare the errors.' }, explain: 'Midpoint rectangles overshoot on one side and undershoot on the other, so errors largely cancel.' },
          { kind: 'read', title: 'The integral', text: '<p>As rectangles get infinitely thin, every rule converges to the same number: the <b>definite integral</b>.</p><div class="fbox">∫<sub>0</sub><sup>2</sup> <i>x</i>² d<i>x</i> = [<i>x</i>³/3]<sub>0</sub><sup>2</sup> = 8/3 ≈ 2.667</div><p>The antiderivative <i>x</i>³/3 is a function whose derivative is <i>x</i>²: integration undoes differentiation.</p>' },
          { kind: 'mcq', text: 'For an <b>increasing</b> function, a left-endpoint sum gives…', choices: ['An underestimate', 'An overestimate', 'The exact area', 'It depends on n'], answer: 0, why: { 1: 'That’s the right-endpoint rule.', 2: 'Only in the limit as n → ∞.', 3: 'For increasing functions it’s always below, for any n.' }, explain: 'Each rectangle uses the lowest height on its interval, so it sits under the curve.' },
          { kind: 'num', text: 'Using <i>x</i>³/3, compute <span class="eq">∫<sub>0</sub><sup>3</sup> <i>x</i>² d<i>x</i></span>.', answer: 9, why: [{ test: v => v === 27, msg: 'Don’t forget to divide by 3.' }, { test: v => v === 6, msg: 'That’s the derivative at 3. We want the antiderivative.' }], explain: '3³/3 − 0 = 9.', hints: ['Evaluate x³/3 at 3 and at 0, then subtract.'] },
          { kind: 'num', text: 'A car moves at a steady 12 m/s for 5 s. What is the area under its speed-time graph (the distance traveled), in meters?', answer: 60, explain: 'A 5 × 12 rectangle: 60 m. Area under a speed graph is distance.', hints: ['The graph is a flat line at height 12, from t = 0 to t = 5.'] },
        ],
      },
    ],

    probability: [
      {
        id: 'long-run', title: 'Chance in the Long Run', summary: 'Simulate coins and dice to see probability emerge.', concepts: ['probability'],
        steps: [
          { kind: 'explore', title: 'Flip it', text: 'Flip a fair coin a few times. Is it exactly half heads? Keep going until you’ve flipped <b>500</b> times and watch the proportion.', widget: W('dice', { mode: 'coin', goalN: 500, success: 'The proportion of heads settles near 0.5: the law of large numbers.' }), hints: ['Use the ×100 button to speed things up.'] },
          { kind: 'mcq', text: 'You flip 5 heads in a row with a fair coin. The next flip is…', choices: ['Still 50% heads', 'More likely tails, to even things out', 'More likely heads; it’s on a streak', 'Impossible to say'], answer: 0, why: { 1: 'That’s the gambler’s fallacy: the coin has no memory.', 2: 'A fair coin has no momentum either.', 3: 'For a fair coin it’s exactly 50%, every flip.' }, explain: 'Each flip is independent. The long-run balance comes from huge numbers of flips diluting streaks, not from correcting them.' },
          { kind: 'explore', title: 'Two dice', text: 'Now roll two dice and record their <b>sum</b>. Roll 1,000 times. Which sum shows up most?', widget: W('dice', { mode: 'two', goalN: 1000, success: 'Sums near 7 dominate: there are more ways to make them.' }), hints: ['Use ×100 or ×1000.'] },
          { kind: 'read', title: 'Counting outcomes', text: '<p>Two dice make <b>36</b> equally likely pairs. Six of them sum to 7: (1,6), (2,5), (3,4), (4,3), (5,2), (6,1). Only one sums to 2.</p><div class="fbox">P(event) = favorable outcomes / total equally likely outcomes</div>' },
          { kind: 'num', text: 'What is the probability that two dice sum to 7? <span class="muted small">(fraction or decimal)</span>', answer: 1 / 6, why: [{ test: v => Math.abs(v - 1 / 11) < 0.003, msg: 'There are 11 possible sums, but they aren’t equally likely! Count the 36 pairs.' }, { test: v => v === 6, msg: '6 is the number of ways. Divide by the 36 total pairs.' }], explain: '6/36 = 1/6.', hints: ['There are 36 equally likely ordered pairs.'] },
          { kind: 'num', text: 'What is the probability of a sum of 2?', answer: 1 / 36, explain: 'Only (1,1): 1/36.', hints: ['How many pairs add to 2?'] },
        ],
      },
      {
        id: 'bayes', title: 'Thinking Like Bayes', summary: 'Why a positive test can still mean you’re probably fine.', concepts: ['bayes'],
        steps: [
          { kind: 'mcq', title: 'Trust your gut?', text: 'A condition affects 10% of people. A test catches 90% of people who have it, but also flags 20% of healthy people. You test positive. Roughly how likely is it that you have the condition?', choices: ['About 90%', 'About 33%', 'About 10%', 'About 72%'], answer: 1, why: { 0: '90% is the chance of testing positive <i>if</i> you have it. We want the reverse.', 2: 'That ignores the test result entirely.', 3: 'Try counting actual people.' }, explain: 'Most people guess high. Let’s count real people to see why it’s only about a third.', hints: ['Picture 100 people. How many are sick? How many healthy people test positive anyway?'] },
          { kind: 'explore', title: 'Count the people', text: 'Here are 100 people. Toggle to see only those who tested positive.', widget: W('freqGrid', { sick: 10, tp: 9, fp: 18 }), hints: ['Press “Show only positive tests”.'] },
          { kind: 'num', text: '27 people tested positive, and 9 of them are actually sick. What is P(sick | positive)?', answer: 1 / 3, why: [{ test: v => Math.abs(v - 0.9) < 0.01, msg: 'That’s P(positive | sick). Flip the condition.' }], explain: '9/27 = 1/3.', hints: ['Of the 27 positives, what fraction are sick?'] },
          { kind: 'read', title: 'Bayes’ theorem', text: '<p>Counting people is Bayes’ theorem in disguise:</p><div class="fbox">P(A | B) = P(B | A) · P(A) / P(B)</div><p>Here: 0.9 × 0.1 / (0.9 × 0.1 + 0.2 × 0.9) = 0.09 / 0.27 = 1/3. The <b>base rate</b>, how rare the condition is, matters enormously.</p>' },
          { kind: 'num', text: 'New test: 1% prevalence, catches 100% of cases, 5% false-positive rate. Out of 2,000 people, how many test positive?', answer: 119, explain: '20 sick (all positive) + 5% of 1,980 healthy (99) = 119.', hints: ['Sick: 1% of 2,000 = 20.', 'Healthy: 1,980. 5% of them test positive.'] },
          { kind: 'num', text: 'Using that, what is P(sick | positive)? <span class="muted small">(decimal)</span>', answer: 20 / 119, tol: 0.01, why: [{ test: v => Math.abs(v - 1) < 0.01, msg: 'The test catches every sick person, but most positives are healthy.' }], explain: '20/119 ≈ 0.17. Even a great test gives mostly false alarms for rare conditions.' },
          { kind: 'mcq', text: 'Why is that probability so low?', choices: ['Healthy people vastly outnumber sick people', 'The test is broken', 'Bayes’ theorem only works for coins', 'Positive results are random'], answer: 0, why: { 1: 'The test is quite accurate: it catches every case.', 2: 'Bayes’ theorem applies to any uncertain evidence.', 3: 'They aren’t random; they’re just dominated by the larger group.' }, explain: '5% of a huge healthy group outweighs 100% of a tiny sick group.' },
        ],
      },
    ],

    algorithms: [
      {
        id: 'guessing-game', title: 'The Guessing Game', summary: 'Discover binary search by playing.', concepts: ['binary-search', 'big-o'],
        steps: [
          { kind: 'explore', title: 'Read my mind', text: 'I’m thinking of a number from 1 to 100. Tap a number to guess and I’ll say higher or lower. Find it in <b>7 guesses or fewer</b>.', widget: W('bsearch', { n: 100, max: 7 }), hints: ['Which guess rules out the most numbers, whatever the answer?', 'Always guess the middle of the remaining range.'], concept: 'binary-search' },
          { kind: 'mcq', text: 'What’s the best first guess?', choices: ['50', '1', '25', 'A random number'], answer: 0, why: { 1: 'Guessing 1 only eliminates one number if wrong.', 2: '25 eliminates 25 numbers if the answer is higher, only 75 if lower: unbalanced.', 3: 'Random guesses don’t guarantee a fast finish.' }, explain: '50 cuts the possibilities in half no matter what.', concept: 'binary-search' },
          { kind: 'read', title: 'Binary search', text: '<p>Each guess halves the range: 100 → 50 → 25 → 13 → 7 → 4 → 2 → 1. Since 2⁷ = 128 ≥ 100, <b>7 guesses always suffice</b>.</p><div class="fbox">guesses needed ≈ log₂(<i>n</i>)</div><p>This only works because the numbers are <b>sorted</b>: “higher” or “lower” tells you which half to discard.</p>' },
          { kind: 'num', text: 'With 1,000 sorted items, how many guesses does halving need at most?', answer: 10, why: [{ test: v => v === 500, msg: 'That’s a linear scan of half the list. Halving is much faster.' }, { test: v => v === 9, msg: '2⁹ = 512 < 1,000. You need one more.' }], explain: '2¹⁰ = 1,024 ≥ 1,000.', hints: ['Find the smallest power of 2 that is at least 1,000.'], concept: 'binary-search' },
          { kind: 'num', text: 'And with about 1,000,000 items?', answer: 20, explain: '2²⁰ ≈ 1,048,576. A million items, just 20 steps.', hints: ['1,000,000 ≈ 1,000 × 1,000. How many halvings for each factor of 1,000?'], concept: 'binary-search' },
          { kind: 'mcq', text: 'Binary search requires the list to be…', choices: ['Sorted', 'Short', 'Made of numbers only', 'Free of duplicates'], answer: 0, why: { 1: 'It shines on long lists.', 2: 'It works on anything orderable, like words.', 3: 'Duplicates are fine.' }, explain: 'Sorting is what lets one comparison eliminate half the list.', concept: 'binary-search' },
          { kind: 'mcq', text: 'If doubling the input adds just one more step, the running time grows like…', choices: ['O(log <i>n</i>)', 'O(<i>n</i>)', 'O(<i>n</i>²)', 'O(1)'], answer: 0, why: { 1: 'Linear time would double when the input doubles.', 2: 'Quadratic time would quadruple.', 3: 'Constant time wouldn’t grow at all.' }, explain: 'One extra step per doubling is the signature of logarithmic growth.', concept: 'big-o' },
        ],
      },
    ],

    python: [
      {
        id: 'loops', title: 'Loops, Step by Step', summary: 'Predict, then trace, what loops do.', concepts: ['loops'],
        steps: [
          { kind: 'num', title: 'Predict first', text: `What will this program print? Make a prediction before you run it.${codeBlock(SUM_CODE)}`, answer: 10, why: [{ test: v => v === 15, msg: 'range(1, 5) stops <i>before</i> 5: it gives 1, 2, 3, 4.' }, { test: v => v === 4, msg: 'That’s how many times the loop runs. What does total add up to?' }], explain: '1 + 2 + 3 + 4 = 10.', hints: ['range(1, 5) produces 1, 2, 3, 4.', 'Add each value of i to total.'] },
          { kind: 'explore', title: 'Trace it', text: 'Step through the program line by line. Watch how <code>i</code> and <code>total</code> change.', widget: W('trace', { code: SUM_CODE, states: traceSum() }), hints: ['Press Step repeatedly until the program prints.'] },
          { kind: 'num', text: `What does this print?${codeBlock(['x = 1', 'for i in range(5):', '    x = x * 2', 'print(x)'])}`, answer: 32, why: [{ test: v => v === 16, msg: 'range(5) runs 5 times (i = 0, 1, 2, 3, 4).' }, { test: v => v === 10 || v === 11, msg: 'The loop multiplies, not adds.' }], explain: 'x doubles 5 times: 1 → 2 → 4 → 8 → 16 → 32.', hints: ['How many times does range(5) run?', 'Track x after each pass.'] },
          { kind: 'mcq', text: 'What values does <code>range(2, 6)</code> produce?', choices: ['2, 3, 4, 5', '2, 3, 4, 5, 6', '3, 4, 5, 6', '2, 4, 6'], answer: 0, why: { 1: 'The stop value is excluded.', 2: 'The start value is included.', 3: 'The default step is 1.' }, explain: 'range(start, stop) includes start and stops just before stop.' },
          { kind: 'num', title: 'While loops', text: `Predict the output. (<code>//</code> is whole-number division: 7 // 2 = 3.)${codeBlock(HALVE_CODE)}`, answer: 3, why: [{ test: v => v === 1, msg: 'That’s the final n. The program prints steps.' }, { test: v => v === 4, msg: 'The loop stops as soon as n is no longer greater than 1.' }], explain: 'n goes 10 → 5 → 2 → 1: three halvings.', hints: ['Track n: 10, then 10 // 2 = 5, then…', 'The loop ends once n ≤ 1.'] },
          { kind: 'explore', title: 'Check by tracing', text: 'Trace the while loop to confirm your prediction.', widget: W('trace', { code: HALVE_CODE, states: traceHalve() }), hints: ['Step until the program prints.'] },
          { kind: 'read', title: 'Loop patterns', text: '<p><b>for</b> loops repeat once per item in a sequence. <b>while</b> loops repeat as long as a condition holds.</p><p>Tracing (writing down every variable after every line) is the most reliable way to understand any loop. Notice the halving loop runs about log₂(<i>n</i>) times: the same pattern as binary search.</p>' },
        ],
      },
    ],

    'digital-logic': [
      {
        id: 'gates', title: 'Gates That Think', summary: 'Identify mystery circuits from their behavior.', concepts: ['logic-gates'],
        steps: [
          { kind: 'explore', title: 'Mystery box #1', text: 'This box outputs 1 only in certain cases (see the <b>Mystery box</b> column). Test the inputs and choose the gate that behaves the same way.', widget: W('gates', { target: [0, 0, 0, 1] }), hints: ['In which row does the mystery box output 1?', 'It outputs 1 only when A and B are both 1.'] },
          { kind: 'explore', title: 'Mystery box #2', text: 'A different box. Find its gate.', widget: W('gates', { target: [0, 1, 1, 0] }), hints: ['It outputs 1 when the inputs are different.', 'That’s “exclusive or”.'] },
          { kind: 'read', title: 'The basic gates', text: '<p><b>AND</b>: 1 only if both inputs are 1. <b>OR</b>: 1 if at least one input is 1. <b>XOR</b>: 1 if exactly one input is 1. <b>NOT</b>: flips 0 ↔ 1.</p><p>Putting NOT after a gate gives <b>NAND</b> and <b>NOR</b>. Remarkably, NAND alone can build <i>every</i> other gate, and therefore an entire computer.</p>' },
          { kind: 'mcq', text: 'What does a NAND gate output?', choices: ['The opposite of AND', 'The same as OR', '1 only when both inputs are 0', 'Always 0'], answer: 0, why: { 1: 'NAND and OR differ when both inputs are 0.', 2: 'That’s NOR.', 3: 'NAND outputs 1 in three of four rows.' }, explain: 'NAND = NOT(AND): 0 only when both inputs are 1.' },
          { kind: 'explore', title: 'Mystery box #3', text: 'One more.', widget: W('gates', { target: [1, 1, 1, 0], gates: ['AND', 'OR', 'XOR', 'NAND', 'NOR'] }), hints: ['It’s 0 only when both inputs are 1.', 'That’s the exact opposite of AND.'] },
          { kind: 'num', text: 'How many rows does a truth table for <b>3</b> inputs have?', answer: 8, why: [{ test: v => v === 6, msg: 'Each input doubles the rows: it’s 2 × 2 × 2.' }, { test: v => v === 9, msg: 'Each input has 2 states, not 3.' }], explain: '2³ = 8 combinations.' },
          { kind: 'mcq', text: 'A porch light should turn on when it is dark <b>and</b> motion is detected. Which gate?', choices: ['AND', 'OR', 'XOR', 'NOR'], answer: 0, why: { 1: 'OR would turn it on in daylight whenever something moves.', 2: 'XOR would turn it off when both conditions are true.', 3: 'NOR turns on only when neither is true.' }, explain: 'Both conditions must hold: AND.' },
        ],
      },
    ],

    'classical-mechanics': [
      {
        id: 'projectiles', title: 'Launch Angles', summary: 'Hit targets by tuning angle and speed.', concepts: ['kinematics'],
        steps: [
          { kind: 'explore', title: 'Hit the flag', text: 'Land the ball in the green zone 40 m away by choosing an angle and a speed.', widget: W('projectile', { target: 40 }), hints: ['If you land short, try more speed, or an angle closer to 45°.', 'At 45°, about 20 m/s does it.'] },
          { kind: 'mcq', text: 'At a fixed launch speed (no air), which angle sends the ball farthest?', choices: ['45°', '30°', '60°', '85°'], answer: 0, why: { 1: 'Too flat: the ball lands before it can travel far.', 2: 'Too steep: it spends time going up instead of across.', 3: 'Nearly straight up, so it lands almost where it started.' }, explain: '45° balances time in the air against horizontal speed.', hints: ['Keep the speed fixed and try a few angles.'] },
          { kind: 'explore', title: 'Farther out', text: 'Now the target is at 60 m.', widget: W('projectile', { target: 60, angle: 45, speed: 18 }), hints: ['Keep 45° and raise the speed.', 'Around 24 m/s.'] },
          { kind: 'read', title: 'Why 45°?', text: '<p>Horizontal motion is steady; vertical motion fights gravity. Combining them gives the range:</p><div class="fbox"><i>R</i> = <i>v</i>² sin(2θ) / <i>g</i></div><p>sin(2θ) peaks at 1 when 2θ = 90°, so θ = 45°. And since sin(2·30°) = sin(2·60°), <b>complementary angles land in the same place</b>.</p>' },
          { kind: 'mcq', text: 'Two balls are launched at the same speed, one at 30° and one at 60°. They land…', choices: ['At the same distance', 'The 30° ball lands farther', 'The 60° ball lands farther', 'It depends on the mass'], answer: 0, why: { 1: 'sin(60°) = sin(120°): the ranges match.', 2: 'The 60° ball flies higher but slower across.', 3: 'Without air resistance, mass doesn’t matter.' }, explain: 'sin(2 × 30°) = sin(2 × 60°), so R is identical. The 60° ball just takes longer.' },
          { kind: 'num', text: 'A ball dropped from rest falls for 3 s (g = 10 m/s²). How fast is it going, in m/s?', answer: 30, why: [{ test: v => v === 45, msg: '45 m is how far it fell. Speed is g × t.' }], explain: 'v = g·t = 10 × 3 = 30 m/s.' },
          { kind: 'num', text: 'What is the range of a ball launched at 20 m/s at 45° (g = 10 m/s²), in meters?', answer: 40, explain: 'R = 20² × sin 90° / 10 = 400 / 10 = 40 m.', hints: ['sin(2 × 45°) = sin 90° = 1.'] },
        ],
      },
    ],

    'neural-networks': [
      {
        id: 'perceptron', title: 'A Single Neuron', summary: 'Tune weights to separate two classes.', concepts: ['perceptron'],
        steps: [
          { kind: 'explore', title: 'Draw the line', text: 'A neuron “fires” for points in the purple region. Tune the weights and bias so every <b>circle</b> is in the purple region and every <b>triangle</b> is in the orange region.', widget: W('perceptron', { points: [[2, 3, 1], [3, 1, 1], [1, 4, 1], [4, 3, 1], [-2, -1, 0], [-3, -3, 0], [-1, -4, 0], [0, -2, 0], [-4, 1, 0], [-1, 2, 0]], w1: 0, w2: 1, b: 0 }), hints: ['The circles are up and to the right. Try giving w₁ and w₂ similar positive values.', 'Then use the bias to slide the boundary without rotating it.', 'w₁ = 1, w₂ = 1, b = −1.5 works.'] },
          { kind: 'read', title: 'The perceptron', text: '<p>A perceptron multiplies each input by a weight, adds a bias, and fires if the total is positive:</p><div class="fbox">output = 1 if <i>w</i>₁<i>x</i>₁ + <i>w</i>₂<i>x</i>₂ + <i>b</i> &gt; 0, else 0</div><p>The <b>weights</b> set the boundary’s direction; the <b>bias</b> shifts it. Learning means nudging these numbers to reduce mistakes, which is exactly what you just did by hand.</p>' },
          { kind: 'num', text: 'Inputs <b>x</b> = (2, 3), weights <b>w</b> = (0.5, −1), bias <i>b</i> = 1. What is <b>w</b>·<b>x</b> + <i>b</i>?', answer: -1, why: [{ test: v => v === -2, msg: 'Don’t forget to add the bias.' }, { test: v => v === 5, msg: 'Multiply each input by its weight before adding.' }], explain: '0.5×2 + (−1)×3 + 1 = 1 − 3 + 1 = −1.', hints: ['0.5 × 2 = 1, and −1 × 3 = −3.'] },
          { kind: 'mcq', text: 'With a step activation (fire if the sum is greater than 0), what does that neuron output?', choices: ['0', '1', '−1', '0.5'], answer: 0, why: { 1: 'The sum −1 is not greater than 0.', 2: 'Step outputs are only 0 or 1.', 3: 'Step outputs are only 0 or 1.' }, explain: 'The sum −1 ≤ 0, so it stays quiet: 0.' },
          { kind: 'mcq', text: 'Increasing the bias <i>b</i> moves the decision boundary by…', choices: ['Shifting it without rotating', 'Rotating it around the origin', 'Making it curved', 'Doing nothing'], answer: 0, why: { 1: 'Rotation comes from changing the ratio of the weights.', 2: 'A single perceptron’s boundary is always straight.', 3: 'Try the bias slider: the line moves.' }, explain: 'The bias changes where the line sits, not its tilt.' },
          { kind: 'mcq', text: 'A single perceptron cannot learn XOR because…', choices: ['XOR’s two classes can’t be separated by one straight line', 'XOR needs negative inputs', 'Perceptrons only handle one input', 'XOR has too many rows'], answer: 0, why: { 1: 'XOR uses only 0s and 1s.', 2: 'Perceptrons take any number of inputs.', 3: 'XOR has just 4 rows.' }, explain: 'Plot the four XOR points: the 1s sit on opposite corners. That limitation motivated multi-layer networks.' },
        ],
      },
    ],

    'logic-truth-lies': [
      {
        id: 'knights-knaves', title: 'Truth & Lies', summary: 'Unmask knights and knaves with pure logic.', concepts: ['knights'],
        steps: [
          {
            kind: 'explore', title: 'Welcome to the island', text: 'Knights always tell the truth. Knaves always lie. Assign each islander a role so that every statement is consistent.', hints: ['Suppose Ada is a knight. Then what she says is true…', 'If Ada is a knight, Ben is a knave, so Ben’s claim must be false. Is it?'],
            widget: W('knights', { people: [{ name: 'Ada', says: 'Ben is a knave.', claim: a => !a.Ben }, { name: 'Ben', says: 'Ada and I are the same type.', claim: a => a.Ada === a.Ben }] }),
          },
          { kind: 'read', title: 'The method', text: '<p>Pick someone and <b>assume</b> they’re a knight. Follow every consequence. If you reach a contradiction, the assumption was wrong, so they must be a knave.</p><p>A handy fact: <b>no one</b> on the island can say “I am a knave.” A knight would be lying; a knave would be telling the truth.</p>' },
          { kind: 'mcq', text: 'Cleo says: “We are both knaves” (about herself and Dev). Who is who?', choices: ['Cleo is a knave, Dev is a knight', 'Both are knaves', 'Cleo is a knight, Dev is a knave', 'Both are knights'], answer: 0, why: { 1: 'Then Cleo’s statement would be true, but knaves can’t tell the truth.', 2: 'A knight can’t claim to be a knave.', 3: 'A knight can’t claim to be a knave.' }, explain: 'Cleo can’t be a knight (she’d be calling herself a knave). So she lies: they are <i>not</i> both knaves, so Dev is a knight.', hints: ['Could Cleo be a knight?'] },
          {
            kind: 'explore', title: 'Three islanders', text: 'Now three. Find the only consistent assignment.', hints: ['Try assuming Cleo is a knight: then Ada and Ben are both knaves. Check Ada’s statement.', 'So Cleo is a knave, meaning at least one of Ada and Ben is a knight. Now look at Ben.'],
            widget: W('knights', { people: [{ name: 'Ada', says: 'Ben is a knave.', claim: a => !a.Ben }, { name: 'Ben', says: 'Cleo is a knave.', claim: a => !a.Cleo }, { name: 'Cleo', says: 'Ada and Ben are both knaves.', claim: a => !a.Ada && !a.Ben }] }),
          },
          { kind: 'mcq', text: 'Eve says: “At least one of us is a knave” (about herself and Finn). Who is who?', choices: ['Eve is a knight, Finn is a knave', 'Both are knaves', 'Both are knights', 'Eve is a knave, Finn is a knight'], answer: 0, why: { 1: 'If Eve were a knave, her statement would be true, which is impossible.', 2: 'Then “at least one is a knave” would be false, but knights tell the truth.', 3: 'A knave Eve would make the statement true.' }, explain: 'If Eve were a knave, “at least one of us is a knave” would be true: contradiction. So Eve is a knight, and her true statement means Finn is a knave.' },
          { kind: 'mcq', text: 'Can anyone on the island truthfully or falsely say “I am a knave”?', choices: ['No, nobody can say it', 'Only knights', 'Only knaves', 'Anyone'], answer: 0, why: { 1: 'A knight saying it would be lying.', 2: 'A knave saying it would be telling the truth.', 3: 'It contradicts both types.' }, explain: 'Both types would break their own rule.' },
        ],
      },
    ],

    vectors: [
      {
        id: 'tip-to-tail', title: 'Tip to Tail', summary: 'Add vectors by dragging.', concepts: ['vectors'],
        steps: [
          { kind: 'explore', title: 'Reach the star', text: 'Vector <b style="color:var(--primary)">a</b> is fixed. Drag the tip of <b style="color:var(--accent)">b</b> so that <b style="color:var(--good)">a + b</b> lands exactly on the star.', widget: W('vectors', { a: [2, 1], b: [1, -2], target: [-1, 4] }), hints: ['b starts where a ends.', 'Drag the orange handle onto the star.'] },
          { kind: 'read', title: 'Adding components', text: '<p>Placing vectors tip to tail is the same as adding their components:</p><div class="fbox">(<i>a</i>₁, <i>a</i>₂) + (<i>b</i>₁, <i>b</i>₂) = (<i>a</i>₁ + <i>b</i>₁, <i>a</i>₂ + <i>b</i>₂)</div><p>You found <b>b</b> = (−3, 3), since (2, 1) + (−3, 3) = (−1, 4).</p>' },
          { kind: 'mcq', text: 'What is (3, −2) + (−1, 5)?', choices: ['(2, 3)', '(4, 3)', '(2, −7)', '(−3, −10)'], answer: 0, why: { 1: '3 + (−1) = 2, not 4.', 2: '−2 + 5 = 3.', 3: 'That’s multiplying components, not adding.' }, explain: '(3 − 1, −2 + 5) = (2, 3).' },
          { kind: 'num', text: 'What is the length of the vector (6, 8)?', answer: 10, why: [{ test: v => v === 14, msg: 'Lengths don’t add. Use the Pythagorean theorem.' }], explain: '√(36 + 64) = √100 = 10.', hints: ['Length = √(x² + y²).'] },
          { kind: 'explore', title: 'Another star', text: 'Same game, new vectors.', widget: W('vectors', { a: [-3, 2], b: [0, 0], target: [3, -1] }), hints: ['You need b = target − a.', 'b = (3 − (−3), −1 − 2).'] },
          { kind: 'mcq', text: 'Is <b>a</b> + <b>b</b> the same as <b>b</b> + <b>a</b>?', choices: ['Yes, always', 'No, never', 'Only when they point the same way', 'Only for unit vectors'], answer: 0, why: { 1: 'Adding components works in either order.', 2: 'It holds for all vectors.', 3: 'It holds for all vectors.' }, explain: 'Vector addition is commutative: the two tip-to-tail paths form a parallelogram with the same diagonal.' },
        ],
      },
    ],

    regression: [
      {
        id: 'best-fit', title: 'Line of Best Fit', summary: 'Minimize error by hand, then see why squares work.', concepts: ['regression'],
        steps: [
          { kind: 'explore', title: 'Fit the trend', text: 'Red segments show each point’s error (residual). Adjust the line to make the <b>total squared error</b> as small as you can, within about 10% of the best possible.', widget: W('regression', { points: [[1, 2.4], [2, 2.3], [3, 3.9], [4, 4.1], [5, 4.8], [6, 6.3], [7, 6.6], [8, 7.9], [9, 8.1]], m: 0, b: 5 }), hints: ['First tilt the line to follow the trend of the dots.', 'A slope near 0.8 looks right.', 'Then shift it so points sit evenly above and below.'] },
          { kind: 'read', title: 'Least squares', text: '<p>The <b>least-squares</b> line minimizes the sum of squared residuals:</p><div class="fbox">SSE = Σ (<i>y</i><sub>i</sub> − (<i>m</i><i>x</i><sub>i</sub> + <i>b</i>))²</div><p>Calculus gives a formula for the best <i>m</i> and <i>b</i>, but the idea is just what you did: balance the errors.</p>' },
          { kind: 'mcq', text: 'Why square the residuals instead of just adding them?', choices: ['Positive and negative errors would cancel out', 'Squaring makes the numbers smaller', 'It’s just tradition', 'So the line passes through the origin'], answer: 0, why: { 1: 'Squaring usually makes errors bigger, and emphasizes large ones.', 2: 'There’s a real reason: think about signs.', 3: 'Squaring has nothing to do with the origin.' }, explain: 'A terrible line could have raw residuals summing to zero. Squares are always positive.' },
          { kind: 'mcq', text: 'One extreme outlier is added far above the other points. The least-squares line will…', choices: ['Get pulled noticeably toward it', 'Ignore it completely', 'Become vertical', 'Stay exactly the same'], answer: 0, why: { 1: 'Squaring makes big errors very costly, so the line moves to reduce it.', 2: 'One point can tilt it, but not that much.', 3: 'Every point affects the fit.' }, explain: 'Squared error punishes large residuals heavily, so outliers have outsized influence.' },
          { kind: 'num', text: 'A model predicts price = 3 × size + 20. What price does it predict for size 10?', answer: 50, explain: '3 × 10 + 20 = 50.' },
          { kind: 'mcq', text: 'A correlation of −0.9 between two variables means…', choices: ['A strong negative linear relationship', 'Almost no relationship', 'One causes the other', 'A weak positive relationship'], answer: 0, why: { 1: 'Values near 0 mean little linear relationship; −0.9 is near −1.', 2: 'Correlation alone never proves causation.', 3: 'The sign is negative and the size is large.' }, explain: 'Close to −1: as one goes up, the other reliably goes down.' },
        ],
      },
    ],

    'number-theory': [
      {
        id: 'clock-arithmetic', title: 'Clock Arithmetic', summary: 'Numbers that wrap around.', concepts: ['modular'],
        steps: [
          { kind: 'explore', title: 'Only jumps of 5', text: 'On this 12-position clock you can only jump forward by 5. Starting from 0, land exactly on <b>1</b>.', widget: W('clock', { n: 12, steps: [5], target: 1 }), hints: ['Keep jumping and watch where you land each time.', '5, 10, 3, 8, 1…'] },
          { kind: 'read', title: 'Modular arithmetic', text: '<p>On a clock with <i>n</i> positions, only the <b>remainder</b> after dividing by <i>n</i> matters. We write:</p><div class="fbox">25 ≡ 1 (mod 12) &nbsp;&nbsp;&nbsp; because 25 = 2 × 12 + 1</div><p>Five jumps of 5 is 25, which wraps around twice and lands on 1.</p>' },
          { kind: 'num', text: 'On a 12-hour clock, 9 + 5 lands on which number? (Use 0 for 12.)', answer: 2, why: [{ test: v => v === 14, msg: 'Wrap around: 14 is past 12.' }], explain: '14 mod 12 = 2.' },
          { kind: 'num', text: 'What is 17 mod 5?', answer: 2, why: [{ test: v => v === 3, msg: '3 is the quotient (17 ÷ 5 = 3 r 2). We want the remainder.' }], explain: '17 = 3 × 5 + 2.' },
          { kind: 'mcq', text: 'Using only jumps of <b>4</b> on a 12-clock, can you ever land on 1?', choices: ['No, never', 'Yes, after 3 jumps', 'Yes, after 4 jumps', 'Yes, eventually'], answer: 0, why: { 1: '3 jumps of 4 = 12, which is back to 0.', 2: '4 jumps = 16 ≡ 4.', 3: 'You only ever visit 0, 4, 8.' }, explain: '4 and 12 share a factor of 4, so you only visit multiples of 4. Jumps of 5 worked because 5 and 12 share no factor.', hints: ['List the positions: 4, 8, 0, 4, …'] },
          { kind: 'explore', title: 'A 10-clock', text: 'A 10-position clock with jumps of 3. Land on <b>7</b>.', widget: W('clock', { n: 10, steps: [3], target: 7 }), hints: ['You want 3 × k to end in the digit 7.', '27 = 9 jumps.'] },
          { kind: 'mcq', text: 'Today is Monday. What day is it 100 days from now?', choices: ['Wednesday', 'Monday', 'Tuesday', 'Friday'], answer: 0, why: { 1: '100 isn’t a multiple of 7.', 2: '100 mod 7 is 2, not 1.', 3: 'Compute 100 mod 7.' }, explain: '100 = 14 × 7 + 2, so 2 days after Monday: Wednesday.', hints: ['Weeks repeat every 7 days: find 100 mod 7.'] },
        ],
      },
    ],

    statistics: [
      {
        id: 'middle-ground', title: 'Middle Ground', summary: 'Mean versus median, and the power of outliers.', concepts: ['mean-median'],
        steps: [
          { kind: 'explore', title: 'Pull them apart', text: 'Drag the dots along the line. Make the <b style="color:var(--accent)">mean</b> at least 2 more than the <b style="color:var(--good)">median</b>.', widget: W('dotplot', { values: [5, 6, 7, 7, 8, 9, 10], goal: 'skew' }), hints: ['Moving a middle dot changes the median. What about an end dot?', 'Drag the rightmost dot far to the right.'] },
          { kind: 'mcq', text: 'What separated the mean from the median?', choices: ['Moving one dot far to one side', 'Moving every dot a little', 'Stacking dots in the middle', 'Nothing can separate them'], answer: 0, why: { 1: 'Shifting everything moves both measures together.', 2: 'That keeps them close.', 3: 'You just did it!' }, explain: 'An extreme value drags the mean but barely nudges the median.' },
          { kind: 'read', title: 'Two kinds of center', text: '<p>The <b>mean</b> adds everything and divides by the count: it’s the balance point. The <b>median</b> is the middle value once sorted.</p><p>The median is <b>robust</b>: outliers barely affect it. When data is skewed (incomes, house prices), the median is often the better “typical” value.</p>' },
          { kind: 'num', text: 'What is the median of 3, 9, 4, 1, 8?', answer: 4, why: [{ test: v => v === 5, msg: '5 is the mean. The median is the middle value after sorting.' }, { test: v => v === 4.5, msg: 'With 5 values there’s a single middle one.' }], explain: 'Sorted: 1, 3, 4, 8, 9. The middle is 4.', hints: ['Sort the values first.'] },
          { kind: 'num', text: 'What is the mean of 2, 4 and 9?', answer: 5, why: [{ test: v => v === 4, msg: '4 is the median.' }], explain: '(2 + 4 + 9) / 3 = 15 / 3 = 5.' },
          { kind: 'mcq', text: 'To report a “typical” household income in a town with a few billionaires, which is more representative?', choices: ['Median', 'Mean', 'They are always equal', 'The maximum'], answer: 0, why: { 1: 'A few billionaires inflate the mean dramatically.', 2: 'Skewed data pulls them apart.', 3: 'The maximum describes one person.' }, explain: 'The median ignores how extreme the extremes are.' },
        ],
      },
    ],
  };

  /* index lessons */
  L.lessonList = [];
  for (const [cid, list] of Object.entries(L.lessons)) list.forEach(ls => { ls.course = cid; L.lessonList.push(ls); });
  L.lesson = (cid, lid) => (L.lessons[cid] || []).find(l => l.id === lid);
})(window.L);
