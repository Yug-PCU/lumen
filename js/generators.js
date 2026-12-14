/* Procedural problem generators. Each gen(r, d) takes a seeded RNG and difficulty 1–3 and returns a step. */
(function (L) {
  'use strict';
  const G = L.gens;
  const { ri, pick, N } = L;
  const num = (text, answer, o = {}) => Object.assign({ kind: 'num', text, answer }, o);
  const mcq = (r, text, correct, wrongs, o = {}) => {
    const all = [correct, ...wrongs];
    const order = L.shuffle(r, all.map((_, i) => i));
    return Object.assign({ kind: 'mcq', text, choices: order.map(i => all[i]), answer: order.indexOf(0) }, o);
  };
  const code = lines => `<pre class="code">${lines.map(l => `<span class="tl">${L.esc(l)}</span>`).join('')}</pre>`;
  const sg = b => (b < 0 ? `− ${-b}` : `+ ${b}`);

  G.arith = (r, d = 1) => {
    if (d === 1) { const a = ri(r, 3, 12), b = ri(r, 3, 12); return num(`What is ${a} × ${b}?`, a * b, { hints: [`Break one factor apart: ${a} × ${b} = ${a} × ${b - 1} + ${a}.`, 'Use a fact you already know, then adjust.'], explain: `${a} × ${b} = ${a * b}.` }); }
    if (d === 2) { const a = ri(r, 13, 49), b = ri(r, 3, 9), t = Math.floor(a / 10) * 10; return num(`What is ${a} × ${b}?`, a * b, { hints: [`Split ${a} into ${t} + ${a - t}.`, `${t} × ${b} = ${t * b}. Now add ${a - t} × ${b}.`], explain: `${t}×${b} + ${a - t}×${b} = ${t * b} + ${(a - t) * b} = ${a * b}.` }); }
    const a = ri(r, 11, 25), b = ri(r, 11, 25), c = ri(r, 10, 99);
    return num(`What is ${a} × ${b} − ${c}?`, a * b - c, { hints: [`Do the multiplication first: ${a} × ${b}.`, `${a} × ${b} = ${a} × 10 + ${a} × ${b - 10}.`], explain: `${a} × ${b} = ${a * b}, minus ${c} is ${a * b - c}.` });
  };

  G.fractions = (r, d = 1) => {
    const dens = d === 1 ? [2, 3, 4, 6] : d === 2 ? [3, 4, 5, 6, 8] : [5, 6, 7, 8, 9, 12];
    const b = pick(r, dens), e = pick(r, dens), a = ri(r, 1, b - 1), c = ri(r, 1, e - 1);
    const minus = d === 3 && r() < 0.5, l = L.lcm(b, e);
    const n = a * (l / b) + (minus ? -1 : 1) * c * (l / e);
    return num(`Compute ${a}/${b} ${minus ? '−' : '+'} ${c}/${e}. <span class="muted small">(A fraction like 5/6 or a decimal is fine.)</span>`, n / l, {
      tol: 0.002, hints: ['Rewrite both fractions over a common denominator.', `${l} works as a common denominator: ${a}/${b} = ${a * (l / b)}/${l}.`],
      explain: `${a * (l / b)}/${l} ${minus ? '−' : '+'} ${c * (l / e)}/${l} = ${L.frac(n, l)}.`,
      why: [{ test: v => Math.abs(v - (a + c) / (b + e)) < 0.002, msg: 'You added tops and bottoms separately. Fractions need a common denominator first.' }],
    });
  };

  G.percent = (r, d = 1) => {
    if (d === 1) { const p = pick(r, [10, 20, 25, 50, 75]), n = pick(r, [40, 80, 120, 200, 360]); return num(`What is ${p}% of ${n}?`, (p * n) / 100, { hints: [`${p}% means ${p} out of every 100, or × ${p / 100}.`, `10% of ${n} is ${n / 10}. Scale from there.`], explain: `${n} × ${p / 100} = ${(p * n) / 100}.` }); }
    if (d === 2) { const price = pick(r, [40, 60, 80, 120, 250]), p = pick(r, [15, 20, 30, 35]); return num(`A $${price} jacket is ${p}% off. What is the sale price, in dollars?`, price * (1 - p / 100), { hints: ['Find the discount amount, then subtract it.', `Or: you pay ${100 - p}% of the price.`], explain: `${price} × ${(100 - p) / 100} = ${L.fmt(price * (1 - p / 100), 2)}.`, why: [{ test: v => Math.abs(v - (price * p) / 100) < 0.01, msg: 'That is the discount itself. What do you actually pay?' }] }); }
    const a = pick(r, [40, 50, 80, 120]), b = pick(r, [10, 20, 25, 50]);
    return num(`A price rises ${b}% and then falls ${b}%. It started at $${a}. Where does it end, in dollars?`, a * (1 + b / 100) * (1 - b / 100), { tol: 0.01, hints: ['The second change applies to the new, larger price.', `Multiply: ${a} × ${1 + b / 100} × ${1 - b / 100}.`], explain: 'Up then down by the same percent always ends lower than where you started.', why: [{ test: v => Math.abs(v - a) < 0.01, msg: 'The two changes don’t cancel: the drop is taken from a bigger number.' }] });
  };

  G.slope = (r, d = 1) => {
    const m = pick(r, d === 1 ? [1, 2, 3, -1, -2] : [0.5, -0.5, 1.5, -3, 2, -2]);
    const dx = pick(r, [2, 4]), x1 = ri(r, -4, 3), y1 = ri(r, -5, 5), x2 = x1 + dx, y2 = y1 + m * dx;
    return num(`What is the slope of the line through (${N(x1)}, ${N(y1)}) and (${N(x2)}, ${N(y2)})?`, m, {
      hints: ['Slope = rise ÷ run = (y₂ − y₁) ÷ (x₂ − x₁).', `Rise: ${N(y2)} − ${N(y1)} = ${N(y2 - y1)}. Run: ${dx}.`],
      explain: `${N(y2 - y1)} ÷ ${dx} = ${N(m)}.`,
      why: [{ test: v => Math.abs(m) !== 1 && Math.abs(v - 1 / m) < 1e-6, msg: 'That is run ÷ rise. Flip it.' }, { test: v => m !== 0 && Math.abs(v + m) < 1e-6, msg: 'Right size, wrong sign. Does the line go up or down as x increases?' }],
    });
  };

  G.linear = (r, d = 1) => {
    const a = ri(r, 2, d > 1 ? 12 : 6), x = ri(r, d > 1 ? -9 : 1, 9), b = ri(r, -12, 12) || 4;
    if (d === 3) {
      const e = ri(r, 1, a - 1), f = a * x + b - e * x;
      return num(`Solve for <i>x</i>: ${a}<i>x</i> ${sg(b)} = ${e === 1 ? '' : e}<i>x</i> ${sg(f)}`, x, { hints: ['Collect x-terms on one side first.', `Subtract ${e === 1 ? '' : e}x from both sides: ${a - e}x ${sg(b)} = ${N(f)}.`], explain: `${a - e}x = ${N(f - b)}, so x = ${N(x)}.` });
    }
    const c = a * x + b;
    return num(`Solve for <i>x</i>: ${a}<i>x</i> ${sg(b)} = ${N(c)}`, x, {
      hints: [`Undo the ${b < 0 ? 'subtraction' : 'addition'} first: ${b < 0 ? 'add' : 'subtract'} ${Math.abs(b)} on both sides.`, `Now ${a}x = ${N(c - b)}. Divide both sides by ${a}.`],
      explain: `${a}x = ${N(c - b)}, so x = ${N(x)}.`,
      why: [{ test: v => Math.abs(v - (c + b) / a) < 1e-6 && b !== 0, msg: `Careful with the sign: to remove ${sg(b)}, do the opposite.` }, { test: v => Math.abs(v - (c - b)) < 1e-6, msg: `That is ${a}x. One more step: divide by ${a}.` }],
    });
  };

  G.sequence = (r, d = 1) => {
    if (d === 1) { const s = ri(r, 1, 20), k = ri(r, 2, 9); const t = [0, 1, 2, 3, 4].map(i => s + i * k); return num(`What comes next? ${t.join(', ')}, …`, s + 5 * k, { hints: ['Look at the difference between neighbors.', `Each term is ${k} more than the last.`], explain: `Add ${k}: ${s + 5 * k}.` }); }
    if (d === 2) { const s = ri(r, 1, 3), q = ri(r, 2, 3); const t = [0, 1, 2, 3, 4].map(i => s * q ** i); return num(`What comes next? ${t.join(', ')}, …`, s * q ** 5, { hints: ['Differences keep growing. Try ratios instead.', `Each term is ${q} times the last.`], explain: `Multiply by ${q}: ${s * q ** 5}.` }); }
    const k = ri(r, -2, 3); const t = [1, 2, 3, 4, 5].map(i => i * i + k);
    return num(`What comes next? ${t.join(', ')}, …`, 36 + k, { hints: ['Differences: are they themselves a pattern?', 'Compare each term with 1, 4, 9, 16, 25…'], explain: `These are n² ${sg(k)}; next is 36 ${sg(k)} = ${36 + k}.` });
  };

  G.quadratic = (r, d = 1) => {
    let p = ri(r, d === 1 ? 1 : -6, 7), q = ri(r, d === 1 ? 1 : -6, 7); if (p === q) q = p + 2;
    const B = -(p + q), C = p * q;
    return num(`What is the <b>larger</b> root of <span class="eq"><i>x</i>² ${B === 0 ? '' : sg(B) + '<i>x</i>'} ${C === 0 ? '' : sg(C)} = 0</span>?`, Math.max(p, q), { hints: ['Find two numbers that multiply to the constant term and add to minus the x-coefficient.', `They multiply to ${N(C)} and add to ${N(p + q)}.`], explain: `(x − ${N(p)})(x − ${N(q)}) = 0, so x = ${N(p)} or ${N(q)}.` });
  };

  G.geometry = (r, d = 1) => {
    if (d === 1) { const w = ri(r, 3, 12), h = ri(r, 2, 9); return num(`A rectangle is ${w} by ${h}. What is its area?`, w * h, { hints: ['Area of a rectangle = width × height.'], explain: `${w} × ${h} = ${w * h}.`, why: [{ test: v => v === 2 * (w + h), msg: 'That is the perimeter (distance around), not the area.' }] }); }
    if (d === 2) { const a = ri(r, 30, 80), b = ri(r, 30, 150 - a); return num(`Two angles of a triangle are ${a}° and ${b}°. What is the third angle, in degrees?`, 180 - a - b, { hints: ['The angles of any triangle add up to 180°.'], explain: `180 − ${a} − ${b} = ${180 - a - b}°.` }); }
    const rad = ri(r, 2, 9);
    return num(`A circle has radius ${rad}. What is its area, to the nearest whole number?`, Math.round(Math.PI * rad * rad), { tol: 0.6, hints: ['Area = π r².', `π × ${rad}² = π × ${rad * rad}.`], explain: `π × ${rad * rad} ≈ ${(Math.PI * rad * rad).toFixed(2)}.`, why: [{ test: v => Math.abs(v - 2 * Math.PI * rad) < 1, msg: 'That is the circumference (2πr). Area uses r².' }] });
  };

  G.trig = (r, d = 1) => {
    if (d >= 2) { const k = ri(r, 1, 4), useSin = r() < 0.5; return num(`A right triangle has legs ${3 * k} and ${4 * k} and hypotenuse ${5 * k}. Let θ be the angle opposite the side of length ${3 * k}. What is ${useSin ? 'sin' : 'cos'} θ?`, useSin ? 0.6 : 0.8, { hints: ['SOH-CAH-TOA: sin = opposite/hypotenuse, cos = adjacent/hypotenuse.', `Opposite is ${3 * k}, adjacent is ${4 * k}, hypotenuse is ${5 * k}.`], explain: `${useSin ? `${3 * k}/${5 * k}` : `${4 * k}/${5 * k}`} = ${useSin ? 0.6 : 0.8}.` }); }
    const T = [['sin 30°', '1/2'], ['cos 60°', '1/2'], ['sin 90°', '1'], ['cos 0°', '1'], ['sin 60°', '√3/2'], ['cos 30°', '√3/2'], ['sin 45°', '√2/2'], ['tan 45°', '1'], ['cos 90°', '0']];
    const [q, a] = pick(r, T);
    const wrong = L.shuffle(r, ['0', '1/2', '√2/2', '√3/2', '1'].filter(o => o !== a)).slice(0, 3);
    return mcq(r, `What is ${q}?`, a, wrong, { hints: ['Picture the unit circle: cos is the x-coordinate, sin is the y-coordinate.', 'A 30-60-90 triangle has sides 1, √3, 2.'], explain: `${q} = ${a}.` });
  };

  G.stats = (r, d = 1) => {
    if (d === 1) { const n = 5; let v = Array.from({ length: n }, () => ri(r, 1, 20)); const s = v.reduce((a, b) => a + b, 0); v[0] += (n - (s % n)) % n; const mean = v.reduce((a, b) => a + b, 0) / n; return num(`What is the mean of ${v.join(', ')}?`, mean, { hints: ['Add them all up.', `Then divide by how many there are (${n}).`], explain: `Total ${mean * n} ÷ ${n} = ${mean}.` }); }
    if (d === 2) { const v = Array.from({ length: 6 }, () => ri(r, 1, 30)); const sv = v.slice().sort((a, b) => a - b); const med = (sv[2] + sv[3]) / 2; return num(`What is the median of ${v.join(', ')}?`, med, { hints: ['Sort the numbers first.', 'With an even count, average the two middle values.'], explain: `Sorted: ${sv.join(', ')}. Median = (${sv[2]} + ${sv[3]}) / 2 = ${med}.` }); }
    const m = ri(r, 6, 15), a = ri(r, 1, 20), b = ri(r, 1, 20), c = ri(r, 1, 20), x = 4 * m - a - b - c;
    return num(`The mean of four numbers is ${m}. Three of them are ${a}, ${b} and ${c}. What is the fourth?`, x, { hints: ['If the mean of 4 numbers is m, their total is 4m.', `Total = ${4 * m}. Subtract the three you know.`], explain: `${4 * m} − ${a + b + c} = ${N(x)}.` });
  };

  G.prob = (r, d = 1) => {
    if (d === 1) { const ev = pick(r, [['an even number', 3], ['a number greater than 4', 2], ['a 6', 1], ['a prime number', 3]]); return num(`You roll a fair six-sided die. What is the probability of rolling ${ev[0]}?`, ev[1] / 6, { hints: ['There are 6 equally likely outcomes.', 'How many of them count as a success?'], explain: `${ev[1]} out of 6 = ${L.frac(ev[1], 6)}.` }); }
    if (d === 2) { const k = ri(r, 3, 11), ways = 6 - Math.abs(k - 7); return num(`Two fair dice are rolled. What is the probability their sum is ${k}?`, ways / 36, { hints: ['There are 6 × 6 = 36 equally likely pairs.', `List the pairs that add to ${k}.`], explain: `${ways} pairs out of 36 = ${L.frac(ways, 36)}.`, why: [{ test: v => Math.abs(v - 1 / 11) < 0.003, msg: 'There are 11 possible sums, but they are not equally likely. Count the 36 pairs.' }] }); }
    return num('You draw one card from a standard 52-card deck. What is the probability it is a heart <b>or</b> a king?', 16 / 52, { hints: ['13 hearts + 4 kings… but one card is counted twice.', 'Subtract the king of hearts once.'], explain: '13 + 4 − 1 = 16 cards, so 16/52 = 4/13.', why: [{ test: v => Math.abs(v - 17 / 52) < 0.003, msg: 'The king of hearts got counted twice.' }] });
  };

  G.logs = (r, d = 1) => {
    if (d === 1) { const b = pick(r, [2, 3, 10]), k = ri(r, 2, b === 10 ? 4 : 5); return num(`What is log<sub>${b}</sub>(${b ** k})?`, k, { hints: [`log base ${b} asks: what power of ${b} gives this number?`, `${b}^? = ${b ** k}.`], explain: `${b}^${k} = ${b ** k}, so the answer is ${k}.` }); }
    if (d === 2) { const k = ri(r, 3, 10); return num(`Solve 2<sup><i>x</i></sup> = ${2 ** k}.`, k, { hints: ['Keep doubling from 1 and count the steps.', 'Equivalently, x = log₂ of the number.'], explain: `2^${k} = ${2 ** k}.` }); }
    const a = ri(r, 2, 4), b = ri(r, 2, 5);
    return num(`What is log<sub>10</sub>(${10 ** a}) + log<sub>2</sub>(${2 ** b})?`, a + b, { hints: ['Evaluate each log separately.', `10^${a} = ${10 ** a}.`], explain: `${a} + ${b} = ${a + b}.` });
  };

  const fact = n => (n <= 1 ? 1 : n * fact(n - 1));
  const C = (n, k) => fact(n) / (fact(k) * fact(n - k));
  G.combo = (r, d = 1) => {
    if (d === 1) { const n = ri(r, 3, 6); return num(`In how many different orders can ${n} books be arranged on a shelf?`, fact(n), { hints: ['How many choices for the first spot? Then the second?', `${n} × ${n - 1} × … × 1.`], explain: `${n}! = ${fact(n)}.` }); }
    if (d === 2) { const n = ri(r, 4, 12); return num(`${n} people each shake hands once with everyone else. How many handshakes?`, C(n, 2), { hints: ['Each person shakes n − 1 hands…', '…but that counts every handshake twice.'], explain: `${n} × ${n - 1} ÷ 2 = ${C(n, 2)}.`, why: [{ test: v => v === n * (n - 1), msg: 'Each handshake got counted twice: once for each person.' }] }); }
    const n = ri(r, 6, 10), k = ri(r, 2, 4);
    return num(`How many ways can you choose ${k} toppings from ${n} options (order doesn’t matter)?`, C(n, k), { hints: ['Count ordered picks first, then divide out the orderings.', `Ordered: ${n}×${n - 1}…; orderings of ${k} items: ${k}!.`], explain: `C(${n}, ${k}) = ${C(n, k)}.` });
  };

  G.deriv = (r, d = 1) => {
    if (d === 1) { const a = ri(r, 1, 5), n = ri(r, 2, 3), k = ri(r, 1, 3); return num(`If f(<i>x</i>) = ${a === 1 ? '' : a}<i>x</i><sup>${n}</sup>, what is f′(${k})?`, a * n * k ** (n - 1), { hints: ['Power rule: the derivative of xⁿ is n·xⁿ⁻¹.', `f′(x) = ${a * n}x${n - 1 === 1 ? '' : '<sup>' + (n - 1) + '</sup>'}.`], explain: `f′(${k}) = ${a * n} × ${k}${n - 1 === 1 ? '' : '²'} = ${a * n * k ** (n - 1)}.`, why: [{ test: v => v === a * k ** n, msg: 'That is f(k), the height. The derivative is the slope.' }] }); }
    if (d === 2) { const a = ri(r, 1, 4), b = ri(r, -6, 6), c = ri(r, -9, 9), k = ri(r, -3, 4); return num(`If f(<i>x</i>) = ${a === 1 ? '' : a}<i>x</i>² ${sg(b)}<i>x</i> ${sg(c)}, what is f′(${N(k)})?`, 2 * a * k + b, { hints: ['Differentiate term by term. Constants vanish.', `f′(x) = ${2 * a}x ${sg(b)}.`], explain: `f′(${N(k)}) = ${2 * a}(${N(k)}) ${sg(b)} = ${N(2 * a * k + b)}.` }); }
    const a = ri(r, -4, 4) || 2, k = ri(r, -3, 3);
    return num(`If f(<i>x</i>) = (<i>x</i> ${sg(a)})², what is f′(${N(k)})?`, 2 * (k + a), { hints: ['Expand first, or use the chain rule.', `f′(x) = 2(x ${sg(a)}).`], explain: `2(${N(k)} ${sg(a)}) = ${N(2 * (k + a))}.` });
  };

  G.integ = (r, d = 1) => {
    if (d === 1) { const c = ri(r, 2, 9), k = ri(r, 2, 8); return num(`What is ∫<sub>0</sub><sup>${k}</sup> ${c} d<i>x</i>? (the area under the constant line y = ${c})`, c * k, { hints: ['The region is a rectangle.', `Width ${k}, height ${c}.`], explain: `${c} × ${k} = ${c * k}.` }); }
    if (d === 2) { const k = ri(r, 2, 9); return num(`What is ∫<sub>0</sub><sup>${k}</sup> 2<i>x</i> d<i>x</i>?`, k * k, { hints: ['The region under y = 2x is a triangle.', 'Or: an antiderivative of 2x is x².'], explain: `x² from 0 to ${k} = ${k * k}.` }); }
    const k = ri(r, 1, 5);
    return num(`What is ∫<sub>0</sub><sup>${k}</sup> 3<i>x</i>² d<i>x</i>?`, k ** 3, { hints: ['Reverse the power rule: xⁿ → xⁿ⁺¹/(n+1).', 'An antiderivative of 3x² is x³.'], explain: `${k}³ − 0 = ${k ** 3}.` });
  };

  G.det = (r, d = 1) => {
    if (d === 3) { const a = ri(r, 1, 5), b = ri(r, -3, 4) || 2, c = ri(r, 1, 4); return num(`What is the determinant of the upper-triangular matrix [[${a}, ${ri(r, -5, 5)}, ${ri(r, -5, 5)}], [0, ${b}, ${ri(r, -5, 5)}], [0, 0, ${c}]]?`, a * b * c, { hints: ['For a triangular matrix, the determinant is the product of the diagonal.'], explain: `${a} × ${N(b)} × ${c} = ${N(a * b * c)}.` }); }
    const lim = d === 1 ? [1, 6] : [-7, 7];
    const [a, b, c, e] = [0, 0, 0, 0].map(() => ri(r, lim[0], lim[1]));
    return num(`What is the determinant of [[${N(a)}, ${N(b)}], [${N(c)}, ${N(e)}]]?`, a * e - b * c, { hints: ['For [[a, b], [c, d]], det = ad − bc.', `${N(a)}×${N(e)} − ${N(b)}×${N(c)}.`], explain: `${N(a * e)} − ${N(b * c)} = ${N(a * e - b * c)}.`, why: [{ test: v => v === a * e + b * c, msg: 'It is ad minus bc, not plus.' }] });
  };

  const TRIPLES = [[3, 4, 5], [6, 8, 10], [5, 12, 13], [8, 15, 17], [9, 12, 15]];
  G.vectors = (r, d = 1) => {
    if (d === 1) { const [a, b, c] = pick(r, TRIPLES); return num(`What is the length of the vector (${a}, ${b})?`, c, { hints: ['Length = √(x² + y²).', `√(${a * a} + ${b * b}).`], explain: `√${a * a + b * b} = ${c}.`, why: [{ test: v => v === a + b, msg: 'Lengths don’t add like that: use the Pythagorean theorem.' }] }); }
    if (d === 2) { const [a, b, c, e] = [0, 0, 0, 0].map(() => ri(r, -6, 6)); return num(`What is the dot product (${N(a)}, ${N(b)}) · (${N(c)}, ${N(e)})?`, a * c + b * e, { hints: ['Multiply matching components, then add.', `${N(a)}×${N(c)} + ${N(b)}×${N(e)}.`], explain: `${N(a * c)} + ${N(b * e)} = ${N(a * c + b * e)}.` }); }
    const [a, b, c, e] = [0, 0, 0, 0].map(() => ri(r, -9, 9)), k = ri(r, 2, 4);
    return num(`If <b>u</b> = (${N(a)}, ${N(b)}) and <b>v</b> = (${N(c)}, ${N(e)}), what is the x-component of ${k}<b>u</b> − <b>v</b>?`, k * a - c, { hints: ['Work component by component.', `x: ${k}×${N(a)} − ${N(c)}.`], explain: `${N(k * a)} − ${N(c)} = ${N(k * a - c)}.` });
  };

  G.complex = (r, d = 1) => {
    if (d === 1) { const [a, b, c] = pick(r, TRIPLES); return num(`What is the modulus |${a} + ${b}<i>i</i>|?`, c, { hints: ['Plot a + bi as the point (a, b).', 'Its distance from 0 is √(a² + b²).'], explain: `√(${a * a} + ${b * b}) = ${c}.` }); }
    if (d === 2) { const [a, b, c, e] = [0, 0, 0, 0].map(() => ri(r, -5, 5)); return num(`What is the real part of (${N(a)} ${sg(b)}<i>i</i>)(${N(c)} ${sg(e)}<i>i</i>)?`, a * c - b * e, { hints: ['Expand like binomials (FOIL).', 'Remember i² = −1, so the bi·di term becomes real and negative.'], explain: `ac − bd = ${N(a * c)} − ${N(b * e)} = ${N(a * c - b * e)}.` }); }
    const n = ri(r, 5, 40), vals = ['1', 'i', '−1', '−i'];
    return mcq(r, `What is <i>i</i><sup>${n}</sup>?`, vals[n % 4], vals.filter((_, i) => i !== n % 4), { hints: ['Powers of i cycle: i, −1, −i, 1, …', `Find ${n} mod 4.`], explain: `${n} mod 4 = ${n % 4}, so i^${n} = ${vals[n % 4]}.` });
  };

  G.mod = (r, d = 1) => {
    if (d === 1) { const n = ri(r, 3, 12), a = ri(r, n + 1, 99); return num(`What is ${a} mod ${n}?`, a % n, { hints: [`Divide ${a} by ${n}. What is left over?`, `${n} × ${Math.floor(a / n)} = ${n * Math.floor(a / n)}.`], explain: `${a} = ${n}×${Math.floor(a / n)} + ${a % n}.` }); }
    if (d === 2) { const n = pick(r, [7, 12, 24]), a = ri(r, 1, n - 1), b = ri(r, 10, 100); const what = n === 7 ? 'day-of-week counter (0–6)' : n === 12 ? '12-hour clock (0–11)' : '24-hour clock (0–23)'; return num(`On a ${what}, start at ${a} and move forward ${b}. Where do you land?`, (a + b) % n, { hints: [`Full laps of ${n} don’t change your position.`, `${b} mod ${n} = ${b % n}.`], explain: `(${a} + ${b}) mod ${n} = ${(a + b) % n}.` }); }
    const n = pick(r, [5, 7, 9, 11]), a = ri(r, 10, 40);
    return num(`What is ${a}² mod ${n}?`, (a * a) % n, { hints: ['Reduce first: replace the base by its remainder.', `${a} mod ${n} = ${a % n}. Square that.`], explain: `${a % n}² = ${(a % n) ** 2}, and that mod ${n} is ${(a * a) % n}.` });
  };

  G.nim = (r, d = 1) => {
    const k = d === 1 ? 2 : 3, piles = Array.from({ length: k }, () => ri(r, 1, 7)), x = piles.reduce((a, b) => a ^ b, 0);
    return mcq(r, `Nim: players alternate removing any number of stones from one pile; whoever takes the last stone wins. With piles <b>${piles.join(', ')}</b>, is this a winning position for the player about to move?`, x ? 'Yes, winning' : 'No, losing', [x ? 'No, losing' : 'Yes, winning'], { hints: ['Write each pile in binary and XOR them (the “nim-sum”).', 'A nonzero nim-sum means the mover can win.'], explain: `Nim-sum = ${piles.join(' ⊕ ')} = ${x}. ${x ? 'Nonzero, so the mover can win.' : 'Zero, so every move hands the opponent a win.'}` });
  };

  G.binary = (r, d = 1) => {
    if (d === 1) { const n = ri(r, 5, 31); return num(`What is the binary number <b>${n.toString(2)}</b> in decimal?`, n, { hints: ['From the right, digits are worth 1, 2, 4, 8, 16.', 'Add up the place values that have a 1.'], explain: `${n.toString(2)}₂ = ${n}.` }); }
    if (d === 2) { const n = ri(r, 9, 63); return num(`Write ${n} in binary. <span class="muted small">(Type the digits, e.g. 101.)</span>`, Number(n.toString(2)), { hints: ['Find the largest power of 2 that fits, subtract, repeat.', 'Powers: 32, 16, 8, 4, 2, 1.'], explain: `${n} = ${n.toString(2)}₂.` }); }
    const bits = ri(r, 4, 16);
    return num(`How many different values can ${bits} bits represent?`, 2 ** bits, { hints: ['Each bit doubles the number of possibilities.', `2 × 2 × … (${bits} times).`], explain: `2^${bits} = ${2 ** bits}.` });
  };

  G.pytrace = (r, d = 1) => {
    if (d === 1) { const a = ri(r, 0, 9), n = ri(r, 2, 6), k = ri(r, 2, 9); return num(`What does this program print?${code([`x = ${a}`, `for i in range(${n}):`, `    x = x + ${k}`, 'print(x)'])}`, a + n * k, { hints: [`range(${n}) runs the loop ${n} times.`, `Each pass adds ${k}.`], explain: `${a} + ${n}×${k} = ${a + n * k}.`, why: [{ test: v => v === a + (n - 1) * k || v === a + (n + 1) * k, msg: `Off by one? range(${n}) gives 0 … ${n - 1}: exactly ${n} passes.` }] }); }
    if (d === 2) { const a = ri(r, 1, 3), n = ri(r, 2, 5); return num(`What does this program print?${code([`x = ${a}`, `for i in range(${n}):`, '    x = x * 2', 'print(x)'])}`, a * 2 ** n, { hints: ['Track x after every pass.', `It doubles ${n} times.`], explain: `${a} × 2^${n} = ${a * 2 ** n}.` }); }
    const n = ri(r, 5, 12); let c = 0; for (let i = 0; i < n; i++) if (i % 3 === 0) c++;
    return num(`What does this program print?${code(['count = 0', `for i in range(${n}):`, '    if i % 3 == 0:', '        count += 1', 'print(count)'])}`, c, { hints: [`i takes the values 0 to ${n - 1}.`, 'Count how many of those are multiples of 3 (0 counts!).'], explain: `Multiples of 3 below ${n}: ${c}.` });
  };

  G.bigO = (r, d = 1) => {
    if (d === 1) { const k = ri(r, 4, 20); return num(`Binary search on a sorted list of ${(2 ** k).toLocaleString()} items needs at most about how many comparisons?`, k, { hints: ['Each comparison halves what remains.', `How many halvings take ${(2 ** k).toLocaleString()} down to 1?`], explain: `log₂(${(2 ** k).toLocaleString()}) = ${k}.` }); }
    if (d === 2) {
      const opts = [['for i in range(n):\n    for j in range(n):\n        total += 1', 'O(n²)'], ['for i in range(n):\n    total += i', 'O(n)'], ['i = n\nwhile i > 1:\n    i = i // 2', 'O(log n)'], ['return items[0]', 'O(1)']];
      const [src, ans] = pick(r, opts);
      return mcq(r, `How does the running time of this code grow with n?${code(src.split('\n'))}`, ans, ['O(1)', 'O(log n)', 'O(n)', 'O(n²)'].filter(o => o !== ans), { hints: ['Count how many times the innermost line runs.', 'Halving each time means logarithmic.'], explain: `This is ${ans}.` });
    }
    const f = pick(r, [2, 3, 4]);
    return num(`An O(n²) algorithm takes 1 second for n = 1,000. Roughly how many seconds for n = ${(1000 * f).toLocaleString()}?`, f * f, { hints: [`n grows by a factor of ${f}.`, 'For n², the time grows by that factor squared.'], explain: `${f}² = ${f * f} seconds.`, why: [{ test: v => v === f, msg: 'That would be linear growth. This algorithm is quadratic.' }] });
  };

  G.recur = (r, d = 1) => {
    if (d === 1) { const k = ri(r, 3, 6); return num(`fact(n) returns 1 if n ≤ 1, else n × fact(n − 1). What is fact(${k})?`, fact(k), { hints: ['Unwind it: fact(3) = 3 × fact(2) = 3 × 2 × fact(1).'], explain: `${k}! = ${fact(k)}.` }); }
    if (d === 2) { const k = ri(r, 6, 12); const fib = [0, 1, 1]; for (let i = 3; i <= k; i++) fib[i] = fib[i - 1] + fib[i - 2]; return num(`fib(1) = fib(2) = 1 and fib(n) = fib(n − 1) + fib(n − 2). What is fib(${k})?`, fib[k], { hints: ['Build up from the bottom: 1, 1, 2, 3, 5, …'], explain: `fib(${k}) = ${fib[k]}.` }); }
    const k = ri(r, 3, 10);
    return num(`Tower-style recursion: moves(1) = 1 and moves(n) = 2 × moves(n − 1) + 1. What is moves(${k})?`, 2 ** k - 1, { hints: ['Compute the first few: 1, 3, 7, …', 'Do you see a pattern related to powers of 2?'], explain: `moves(n) = 2ⁿ − 1 = ${2 ** k - 1}.` });
  };

  G.dot = (r, d = 1) => {
    if (d === 1) { const [a, b, c, e] = [0, 0, 0, 0].map(() => ri(r, -4, 5)); return num(`A neuron has inputs (${N(a)}, ${N(b)}) and weights (${N(c)}, ${N(e)}). What is the weighted sum?`, a * c + b * e, { hints: ['Multiply each input by its weight.', 'Then add the products.'], explain: `${N(a)}×${N(c)} + ${N(b)}×${N(e)} = ${N(a * c + b * e)}.` }); }
    const x = [ri(r, -3, 3), ri(r, -3, 3), ri(r, 0, 3)], w = [ri(r, -2, 3), ri(r, -2, 2), ri(r, -1, 2)], b = ri(r, -4, 4), s = x[0] * w[0] + x[1] * w[1] + x[2] * w[2] + b;
    if (d === 2) return num(`Inputs (${x.map(N).join(', ')}), weights (${w.map(N).join(', ')}), bias ${N(b)}. What is w·x + b?`, s, { hints: ['Dot product first: multiply matching entries and add.', 'Then add the bias.'], explain: `${x.map((v, i) => `${N(v)}×${N(w[i])}`).join(' + ')} ${sg(b)} = ${N(s)}.` });
    return num(`Inputs (${x.map(N).join(', ')}), weights (${w.map(N).join(', ')}), bias ${N(b)}, activation ReLU(z) = max(0, z). What does the neuron output?`, Math.max(0, s), { hints: ['Compute z = w·x + b.', 'ReLU turns negatives into 0 and leaves positives alone.'], explain: `z = ${N(s)}, ReLU(z) = ${Math.max(0, s)}.` });
  };

  G.dist = (r, d = 1) => {
    if (d === 1) { const [a, b, c] = pick(r, TRIPLES), x = ri(r, -3, 3), y = ri(r, -3, 3); return num(`What is the straight-line distance from (${N(x)}, ${N(y)}) to (${N(x + a)}, ${N(y + b)})?`, c, { hints: ['Find the horizontal and vertical gaps.', 'Distance = √(dx² + dy²).'], explain: `√(${a}² + ${b}²) = ${c}.` }); }
    if (d === 2) { const [x1, y1, x2, y2] = [0, 0, 0, 0].map(() => ri(r, -6, 6)); return num(`What is the Manhattan (taxicab) distance from (${N(x1)}, ${N(y1)}) to (${N(x2)}, ${N(y2)})?`, Math.abs(x1 - x2) + Math.abs(y1 - y2), { hints: ['Only horizontal and vertical moves are allowed.', '|dx| + |dy|.'], explain: `${Math.abs(x1 - x2)} + ${Math.abs(y1 - y2)} = ${Math.abs(x1 - x2) + Math.abs(y1 - y2)}.` }); }
    const p = [ri(r, -5, 5), ri(r, -5, 5)], cents = { A: [ri(r, -6, 0), ri(r, -6, 0)], B: [ri(r, 1, 6), ri(r, -6, 6)], C: [ri(r, -6, 6), ri(r, 1, 6)] };
    const dd = k => (cents[k][0] - p[0]) ** 2 + (cents[k][1] - p[1]) ** 2;
    const best = Object.keys(cents).sort((a, b) => dd(a) - dd(b))[0];
    if (Object.keys(cents).some(k => k !== best && dd(k) === dd(best))) return G.dist(r, 1);
    return mcq(r, `k-means step: which centroid is the point (${N(p[0])}, ${N(p[1])}) assigned to? A = (${cents.A.map(N).join(', ')}), B = (${cents.B.map(N).join(', ')}), C = (${cents.C.map(N).join(', ')}).`, best, Object.keys(cents).filter(k => k !== best), { hints: ['Compute the squared distance to each centroid.', 'The point joins the nearest one.'], explain: `Squared distances: A ${dd('A')}, B ${dd('B')}, C ${dd('C')}. Nearest is ${best}.` });
  };

  G.bayes = (r, d = 1) => {
    const prev = pick(r, [1, 2, 5, 10]), sens = pick(r, [80, 90, 100]), fpr = pick(r, [5, 10]);
    const sick = 10 * prev, tp = (sick * sens) / 100, fp = ((1000 - sick) * fpr) / 100;
    if (d === 1) return num(`In a town of 1,000, ${prev}% have a condition. A test flags ${sens}% of those who have it and ${fpr}% of those who don’t. How many people test positive in total?`, tp + fp, { hints: [`Sick: ${sick}. How many of them test positive?`, `Healthy: ${1000 - sick}. ${fpr}% of them also test positive.`], explain: `${tp} true positives + ${fp} false positives = ${tp + fp}.` });
    return num(`${prev}% of people have a condition. A test catches ${sens}% of cases and falsely flags ${fpr}% of healthy people. If you test positive, what is the probability you have the condition? <span class="muted small">(decimal, e.g. 0.25)</span>`, tp / (tp + fp), { tol: 0.01, hints: [`Imagine 1,000 people: ${sick} sick, ${1000 - sick} healthy.`, `Positives: ${tp} sick + ${fp} healthy. What fraction are sick?`], explain: `${tp} / (${tp} + ${fp}) ≈ ${(tp / (tp + fp)).toFixed(3)}.`, why: [{ test: v => Math.abs(v - sens / 100) < 0.01, msg: 'That is the chance of testing positive if sick: the reverse question.' }] });
  };

  G.kinematics = (r, d = 1) => {
    if (d === 1) { const v0 = ri(r, 0, 10), a = ri(r, 1, 5), t = ri(r, 2, 8); return num(`A cart starts at ${v0} m/s and speeds up at ${a} m/s². What is its speed after ${t} s, in m/s?`, v0 + a * t, { hints: ['v = v₀ + a·t.'], explain: `${v0} + ${a}×${t} = ${v0 + a * t} m/s.` }); }
    if (d === 2) { const a = pick(r, [2, 4, 6]), t = ri(r, 2, 6); return num(`A car starts from rest and accelerates at ${a} m/s² for ${t} s. How far does it travel, in meters?`, 0.5 * a * t * t, { hints: ['From rest: s = ½·a·t².'], explain: `½ × ${a} × ${t}² = ${0.5 * a * t * t} m.`, why: [{ test: v => v === a * t * t, msg: 'Don’t forget the ½.' }] }); }
    const t = ri(r, 1, 4);
    return num(`A ball is dropped from ${5 * t * t} m (g = 10 m/s², no air). How many seconds until it hits the ground?`, t, { hints: ['h = ½·g·t², so t = √(2h/g).', `t = √(2 × ${5 * t * t} / 10).`], explain: `√${t * t} = ${t} s.` });
  };

  G.ohm = (r, d = 1) => {
    const I = pick(r, [0.5, 1, 2, 3, 4]), R = pick(r, [2, 4, 5, 10, 20]);
    if (d === 1) return num(`A current of ${I} A flows through a ${R} Ω resistor. What is the voltage across it, in volts?`, I * R, { hints: ['Ohm’s law: V = I × R.'], explain: `${I} × ${R} = ${I * R} V.` });
    if (d === 2) return num(`A ${I * R} V battery is connected to a ${R} Ω resistor. What current flows, in amps?`, I, { hints: ['Rearrange V = IR to I = V / R.'], explain: `${I * R} / ${R} = ${I} A.`, why: [{ test: v => v === I * R * R, msg: 'Divide by the resistance, don’t multiply.' }] });
    const R1 = pick(r, [2, 3, 4, 6]), R2 = pick(r, [4, 6, 8, 12]), V = (R1 + R2) * pick(r, [1, 2]);
    return num(`Resistors of ${R1} Ω and ${R2} Ω are in series with a ${V} V battery. What current flows, in amps?`, V / (R1 + R2), { hints: ['Series resistances add.', `Total R = ${R1 + R2} Ω; then I = V / R.`], explain: `${V} / ${R1 + R2} = ${V / (R1 + R2)} A.` });
  };

  G.gamma = (r, d = 1) => {
    const [b, g] = pick(r, [[0.6, 1.25], [0.8, 5 / 3], [0.28, 1 / 0.96], [0.96, 1 / 0.28]]);
    if (d === 1) return num(`A ship moves at ${b}c. What is its Lorentz factor γ = 1/√(1 − v²/c²)?`, g, { tol: 0.01, hints: [`v²/c² = ${b}² = ${L.fmt(b * b, 4)}.`, `1 − ${L.fmt(b * b, 4)} = ${L.fmt(1 - b * b, 4)}; take the square root, then 1 over it.`], explain: `γ = ${L.fmt(g, 3)}.` });
    const t0 = pick(r, [6, 12, 24]);
    return num(`A clock on a ship moving at ${b}c ticks ${t0} hours. How many hours pass for observers at rest? <span class="muted small">(γ = 1/√(1 − v²/c²))</span>`, t0 * g, { tol: 0.05, hints: ['Moving clocks run slow: Earth time = γ × ship time.', `Find γ for v = ${b}c first.`], explain: `γ ≈ ${L.fmt(g, 3)}, so ${t0} × ${L.fmt(g, 3)} ≈ ${L.fmt(t0 * g, 2)} h.` });
  };

  G.quantum = (r, d = 1) => {
    if (d === 3) { const n = ri(r, 2, 10); return num(`How many basis states does a system of ${n} qubits have?`, 2 ** n, { hints: ['Each qubit has two basis states, 0 and 1.', 'Combine them for every qubit.'], explain: `2^${n} = ${2 ** n}.` }); }
    const [a, b, c] = pick(r, [[3, 4, 5], [5, 12, 13], [8, 15, 17]]);
    const zero = r() < 0.5;
    return num(`A qubit is in the state (${a}/${c})|0⟩ + (${b}/${c})|1⟩. What is the probability of measuring ${zero ? '0' : '1'}?`, zero ? (a * a) / (c * c) : (b * b) / (c * c), { hints: ['Probability = |amplitude|².', `Square ${zero ? a : b}/${c}.`], explain: `(${zero ? a : b}/${c})² = ${zero ? a * a : b * b}/${c * c} ≈ ${L.fmt(zero ? (a * a) / (c * c) : (b * b) / (c * c), 3)}.`, why: [{ test: v => Math.abs(v - (zero ? a : b) / c) < 0.005, msg: 'Amplitudes aren’t probabilities: square them.' }] });
  };

  G.waves = (r, d = 1) => {
    const f = pick(r, [50, 100, 200, 250, 500]), lam = pick(r, [0.5, 1, 2, 4]);
    if (d === 1) return num(`A wave has frequency ${f} Hz and wavelength ${lam} m. What is its speed, in m/s?`, f * lam, { hints: ['v = f × λ.'], explain: `${f} × ${lam} = ${f * lam} m/s.` });
    if (d === 2) { const g = pick(r, [85, 170, 340, 680]); return num(`Sound travels at 340 m/s. What is the wavelength of a ${g} Hz tone, in meters?`, 340 / g, { hints: ['λ = v / f.'], explain: `340 / ${g} = ${L.fmt(340 / g)} m.`, why: [{ test: v => v === 340 * g, msg: 'Divide speed by frequency.' }] }); }
    return num(`A wave has frequency ${f} Hz. What is its period, in milliseconds?`, 1000 / f, { hints: ['Period T = 1 / f (in seconds).', 'Multiply by 1000 for milliseconds.'], explain: `1/${f} s = ${L.fmt(1000 / f)} ms.` });
  };

  G.energy = (r, d = 1) => {
    if (d === 1) { const m = pick(r, [2, 4, 10]), v = pick(r, [2, 3, 5, 10]); return num(`What is the kinetic energy of a ${m} kg object moving at ${v} m/s, in joules?`, 0.5 * m * v * v, { hints: ['KE = ½ m v².'], explain: `½ × ${m} × ${v}² = ${0.5 * m * v * v} J.`, why: [{ test: v2 => v2 === 0.5 * m * v, msg: 'Velocity is squared in KE.' }] }); }
    if (d === 2) { const m = pick(r, [1, 2, 5]), h = pick(r, [3, 5, 10, 20]); return num(`How much gravitational potential energy does a ${m} kg book gain when lifted ${h} m (g = 10 m/s²), in joules?`, m * 10 * h, { hints: ['PE = m g h.'], explain: `${m} × 10 × ${h} = ${m * 10 * h} J.` }); }
    const h = pick(r, [5, 20, 45, 80]);
    return num(`A ball is released from rest ${h} m above the ground (g = 10, no air). How fast is it moving when it lands, in m/s?`, Math.sqrt(20 * h), { hints: ['Energy is conserved: mgh = ½mv².', 'Mass cancels: v = √(2gh).'], explain: `√(2 × 10 × ${h}) = ${Math.sqrt(20 * h)} m/s.` });
  };

  G.genetics = (r, d = 1) => {
    const crosses = [['Aa × Aa', 0.25], ['Aa × aa', 0.5], ['AA × aa', 0], ['aa × aa', 1]];
    const [cross, p] = d === 1 ? crosses[0] : pick(r, crosses);
    return num(`Allele <b>a</b> is recessive. For the cross <b>${cross}</b>, what is the probability an offspring shows the recessive trait (aa)?`, p, { hints: ['Draw a 2×2 Punnett square.', 'Each parent passes on one of its two alleles with equal chance.'], explain: `${cross}: P(aa) = ${p}.` });
  };

  const KN = [
    { t: (A, B) => `${A} says: “We are both knaves.”`, ans: [false, true] },
    { t: (A, B) => `${A} says: “At least one of us is a knave.”`, ans: [true, false] },
    { t: (A, B) => `${A} says: “${B} is a knave.” ${B} says: “${A} and I are the same type.”`, ans: [true, false] },
    { t: (A, B) => `${A} says: “I am a knave or ${B} is a knight.”`, ans: [true, true] },
    { t: (A, B) => `${A} says: “${B} and I are the same type.” ${B} says: “${A} is a knave.”`, ans: [false, true] },
  ];
  G.knights = (r) => {
    const names = L.shuffle(r, ['Ada', 'Ben', 'Cleo', 'Dev', 'Eve', 'Finn', 'Gia', 'Hal']);
    const [A, B] = names, p = pick(r, KN);
    const lab = (a, b) => `${A} is a ${a ? 'knight' : 'knave'}, ${B} is a ${b ? 'knight' : 'knave'}`;
    const combos = [[true, true], [true, false], [false, true], [false, false]];
    const correct = lab(...p.ans);
    return mcq(r, `On this island, knights always tell the truth and knaves always lie. ${p.t(A, B)} Who is who?`, correct, combos.filter(c => lab(...c) !== correct).map(c => lab(...c)), { hints: [`Suppose ${A} is a knight. Is the statement then true?`, 'If an assumption forces a contradiction, the opposite must hold.'], explain: `${correct}. Every other assignment makes someone say something inconsistent with their type.` });
  };

  G.bool = (r, d = 1) => {
    const A = ri(r, 0, 1), B = ri(r, 0, 1), Cv = ri(r, 0, 1);
    const ex = d === 1
      ? pick(r, [['A AND B', A & B], ['A OR B', A | B], ['NOT A', 1 - A], ['A XOR B', A ^ B]])
      : d === 2 ? pick(r, [['(A AND NOT B) OR C', (A & (1 - B)) | Cv], ['NOT (A OR B)', 1 - (A | B)], ['(A XOR B) AND C', (A ^ B) & Cv]])
        : pick(r, [['NOT (A AND B) OR (B AND C)', (1 - (A & B)) | (B & Cv)], ['(A OR B) AND NOT (B AND C)', (A | B) & (1 - (B & Cv))]]);
    return num(`If A = ${A}, B = ${B}${d > 1 ? `, C = ${Cv}` : ''}, what is <b>${ex[0]}</b>? <span class="muted small">(0 or 1)</span>`, ex[1], { hints: ['Evaluate NOT first, then AND, then OR.', 'AND needs both to be 1; OR needs at least one; XOR needs exactly one.'], explain: `${ex[0]} = ${ex[1]}.` });
  };

  /* Build a practice session from a generator key. */
  L.makePractice = (genKey, diffs, seed = L.seed()) => {
    const r = L.rng(seed), concept = L.conceptForGen(genKey);
    return diffs.map(d => Object.assign(G[genKey](r, d), { concept }));
  };
})(window.L);
