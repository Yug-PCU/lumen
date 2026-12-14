/* Course catalog, learning paths, and the concept map that ties lessons, practice, review, wiki and tutor together. */
(function (L) {
  'use strict';

  L.domains = [
    { id: 'math', name: 'Math', blurb: 'Number sense to calculus, linear algebra and beyond.' },
    { id: 'cs', name: 'Computer Science', blurb: 'Code, algorithms, data structures and how computers work.' },
    { id: 'ai', name: 'AI & Machine Learning', blurb: 'The math and mechanics behind neural networks and LLMs.' },
    { id: 'data', name: 'Data Science', blurb: 'Statistics, probability, visualization and modeling.' },
    { id: 'science', name: 'Science & Tech', blurb: 'Physics, circuits, quantum and emerging technology.' },
    { id: 'logic', name: 'Logic & Reasoning', blurb: 'Deduction, puzzles and strategic thinking.' },
  ];
  L.domain = id => L.domains.find(d => d.id === id);
  L.levels = ['Foundational', 'Intermediate', 'Advanced'];

  // [id, domain, levelIndex, title, generatorKey, blurb]
  const RAW = [
    // ---- Math: foundations
    ['arithmetic-thinking', 'math', 0, 'Arithmetic Thinking', 'arith', 'Mental math strategies that make numbers flexible.'],
    ['number-sense', 'math', 0, 'Number Sense', 'arith', 'Estimate, compare and break numbers apart with confidence.'],
    ['fractions', 'math', 0, 'Fractions & Decimals', 'fractions', 'See fractions as lengths, areas and shares.'],
    ['proportional-reasoning', 'math', 0, 'Proportional Reasoning', 'percent', 'Ratios, rates and percents in everyday decisions.'],
    ['everyday-percents', 'math', 0, 'Percentages in Everyday Life', 'percent', 'Discounts, tips, interest and misleading stats.'],
    ['coordinate-plane', 'math', 0, 'The Coordinate Plane', 'slope', 'Plot points, read graphs, and find your way on a grid.'],
    ['visual-algebra', 'math', 0, 'Visual Algebra', 'linear', 'Solve equations by balancing scales and moving shapes.'],
    ['pre-algebra', 'math', 0, 'Pre-Algebra Puzzles', 'linear', 'Unknowns, expressions and the logic of equations.'],
    ['mathematical-thinking', 'math', 0, 'Mathematical Thinking', 'sequence', 'Spot patterns, make conjectures, and test them.'],
    // ---- Math: intermediate
    ['algebra-1', 'math', 1, 'Algebra I', 'linear', 'Linear equations, inequalities and systems.'],
    ['algebra-2', 'math', 1, 'Algebra II', 'quadratic', 'Quadratics, polynomials and functions in depth.'],
    ['polynomials', 'math', 1, 'Polynomials', 'quadratic', 'Factor, expand and find roots visually.'],
    ['functions', 'math', 1, 'Functions & Graphs', 'slope', 'Inputs, outputs and the shapes functions make.'],
    ['geometry', 'math', 1, 'Geometry Fundamentals', 'geometry', 'Angles, areas and the shapes around you.'],
    ['circles', 'math', 1, 'Geometry II: Circles', 'geometry', 'Arcs, chords, π and the geometry of round things.'],
    ['proofs', 'math', 1, 'Euclidean Geometry Proofs', 'geometry', 'Build airtight arguments from simple axioms.'],
    ['trigonometry', 'math', 1, 'Trigonometry', 'trig', 'Triangles, the unit circle and periodic motion.'],
    ['precalculus', 'math', 1, 'Precalculus', 'trig', 'Everything you need before calculus, connected.'],
    ['exponents', 'math', 1, 'Exponents & Logarithms', 'logs', 'Growth, decay and the numbers that undo exponents.'],
    ['sequences', 'math', 1, 'Sequences & Series', 'sequence', 'Arithmetic, geometric and recursive patterns.'],
    ['counting', 'math', 1, 'Counting & Combinatorics', 'combo', 'Count arrangements without listing them all.'],
    ['statistics', 'math', 1, 'Descriptive Statistics', 'stats', 'Summarize data with centers, spreads and shapes.'],
    ['probability', 'math', 1, 'Probability', 'prob', 'Quantify uncertainty with simulations and counting.'],
    // ---- Math: advanced
    ['calculus', 'math', 2, 'Calculus Fundamentals', 'deriv', 'Rates of change and accumulation, built from zooming in.'],
    ['integral-calculus', 'math', 2, 'Integral Calculus', 'integ', 'Areas, accumulation and the fundamental theorem.'],
    ['limits', 'math', 2, 'Infinity & Limits', 'deriv', 'What happens as things get arbitrarily close.'],
    ['multivariable', 'math', 2, 'Multivariable Calculus', 'deriv', 'Surfaces, gradients and change in many directions.'],
    ['differential-equations', 'math', 2, 'Differential Equations', 'deriv', 'Model systems that change over time.'],
    ['linear-algebra', 'math', 2, 'Linear Algebra', 'det', 'Vectors, matrices and transformations of space.'],
    ['matrices', 'math', 2, 'Matrices', 'det', 'Determinants, inverses and solving systems.'],
    ['vectors', 'math', 2, 'Vectors', 'vectors', 'Arrows with direction: add, scale and project them.'],
    ['complex-numbers', 'math', 2, 'Complex Numbers', 'complex', 'Rotate the number line into a plane.'],
    ['group-theory', 'math', 2, 'Group Theory', 'mod', 'The algebra of symmetry.'],
    ['infinite-series', 'math', 2, 'Infinite Series', 'sequence', 'When adding forever gives a finite answer.'],
    ['inference', 'math', 2, 'Statistics II: Inference', 'stats', 'Confidence, significance and drawing conclusions.'],
    ['number-theory', 'math', 2, 'Number Theory', 'mod', 'Primes, divisibility and clock arithmetic.'],
    ['game-theory', 'math', 2, 'Combinatorial Game Theory', 'nim', 'Winning strategies for games of pure skill.'],
    ['math-puzzles', 'math', 1, 'Math Puzzles', 'sequence', 'Short brain-teasers that reward clever insight.'],
    // ---- CS
    ['computational-thinking', 'cs', 0, 'Computational Thinking', 'binary', 'Break problems into steps a computer can follow.'],
    ['programming-fundamentals', 'cs', 0, 'Programming Fundamentals', 'pytrace', 'Variables, conditionals and loops, language-agnostic.'],
    ['python', 'cs', 0, 'Python Programming', 'pytrace', 'Read, trace and predict real Python code.'],
    ['binary', 'cs', 0, 'Binary & Bits', 'binary', 'How computers represent everything with 0s and 1s.'],
    ['python-2', 'cs', 1, 'Intermediate Python', 'pytrace', 'Functions, lists and idiomatic Python.'],
    ['algorithms', 'cs', 1, 'Algorithms', 'bigO', 'Searching, sorting and measuring efficiency.'],
    ['data-structures', 'cs', 1, 'Data Structures', 'bigO', 'Arrays, stacks, queues, trees and when to use each.'],
    ['sorting', 'cs', 1, 'Sorting & Searching', 'bigO', 'Classic algorithms, compared head to head.'],
    ['recursion', 'cs', 1, 'Recursion', 'recur', 'Functions that call themselves, demystified.'],
    ['hash-tables', 'cs', 1, 'Hash Tables', 'bigO', 'Constant-time lookup and the trade-offs behind it.'],
    ['graphs', 'cs', 2, 'Graph Algorithms', 'bigO', 'Paths, networks and traversals.'],
    ['software-engineering', 'cs', 1, 'Software Engineering Principles', 'pytrace', 'Write code that others can read and trust.'],
    ['computer-architecture', 'cs', 2, 'Computer Architecture', 'binary', 'From logic gates to CPUs.'],
    ['memory', 'cs', 2, 'Memory Management', 'binary', 'Stacks, heaps, pointers and caches.'],
    ['operating-systems', 'cs', 2, 'Operating Systems', 'binary', 'Processes, scheduling and concurrency.'],
    ['networking', 'cs', 2, 'Computer Networks', 'binary', 'Packets, protocols and how the internet routes data.'],
    ['crypto-code', 'cs', 2, 'Cryptography in Code', 'mod', 'Ciphers, keys and the math of secrecy.'],
    // ---- AI
    ['intro-ai', 'ai', 0, 'Intro to AI', 'prob', 'What machines can learn, and how they do it.'],
    ['ai-math', 'ai', 1, 'Math for AI', 'vectors', 'The vectors, gradients and probability behind models.'],
    ['neural-networks', 'ai', 1, 'Neural Networks', 'dot', 'Build intuition for neurons, weights and layers.'],
    ['ml-foundations', 'ai', 1, 'Machine Learning Foundations', 'dot', 'Fit, evaluate and improve predictive models.'],
    ['computer-vision', 'ai', 2, 'Computer Vision', 'dot', 'How machines see: pixels, filters and features.'],
    ['llms', 'ai', 2, 'How LLMs Work', 'prob', 'Tokens, embeddings, attention and next-word prediction.'],
    ['reinforcement-learning', 'ai', 2, 'Reinforcement Learning', 'prob', 'Learning by trial, error and reward.'],
    // ---- Data
    ['statistical-reasoning', 'data', 0, 'Statistical Reasoning', 'stats', 'Think clearly about data and claims.'],
    ['data-viz', 'data', 0, 'Data Visualization', 'stats', 'Choose and read charts that tell the truth.'],
    ['interpreting-data', 'data', 0, 'Interpreting Data', 'stats', 'Spot misleading graphs and shaky conclusions.'],
    ['applied-data', 'data', 1, 'Applied Data Analysis', 'percent', 'Clean, summarize and compare real datasets.'],
    ['regression', 'data', 1, 'Regression Analysis', 'slope', 'Fit lines to data and measure how well they fit.'],
    ['distributions', 'data', 1, 'Probability Distributions', 'prob', 'Binomial, normal and the shapes of randomness.'],
    ['ab-testing', 'data', 1, 'A/B Testing', 'percent', 'Run experiments that actually answer questions.'],
    ['clustering', 'data', 2, 'Clustering', 'dist', 'Group data by similarity without labels.'],
    ['classification', 'data', 2, 'Classification', 'dist', 'Predict categories and measure accuracy.'],
    ['bayesian', 'data', 2, 'Bayesian Probability', 'bayes', 'Update beliefs with evidence.'],
    ['experiments', 'data', 1, 'Experimental Design', 'prob', 'Controls, randomization and causal claims.'],
    // ---- Science & tech
    ['classical-mechanics', 'science', 1, 'Classical Mechanics', 'kinematics', 'Forces, motion and projectiles, simulated.'],
    ['gravitation', 'science', 1, 'Gravitation', 'kinematics', 'Falling apples, orbits and planetary motion.'],
    ['energy', 'science', 0, 'Energy & Work', 'energy', 'Where energy goes and why it is conserved.'],
    ['waves', 'science', 1, 'Waves & Sound', 'waves', 'Frequency, wavelength and interference.'],
    ['optics', 'science', 1, 'Optics', 'waves', 'Light, lenses and color.'],
    ['fluids', 'science', 2, 'Fluid Mechanics', 'energy', 'Pressure, buoyancy and flow.'],
    ['electricity', 'science', 0, 'Electricity', 'ohm', 'Voltage, current and resistance you can feel.'],
    ['electromagnetism', 'science', 2, 'Electricity & Magnetism', 'ohm', 'Fields, induction and Maxwell’s insight.'],
    ['special-relativity', 'science', 2, 'Special Relativity', 'gamma', 'Why moving clocks run slow.'],
    ['quantum', 'science', 2, 'Quantum Physics', 'quantum', 'Superposition, measurement and probability amplitudes.'],
    ['digital-logic', 'science', 0, 'Digital Logic Circuits', 'bool', 'Build computation from simple gates.'],
    ['quantum-computing', 'science', 2, 'Quantum Computing', 'quantum', 'Qubits, gates and quantum algorithms.'],
    ['computational-biology', 'science', 1, 'Computational Biology', 'genetics', 'Genetics and evolution through probability.'],
    ['blockchain', 'science', 2, 'Blockchain Architecture', 'mod', 'Hashes, blocks and distributed consensus.'],
    ['cryptocurrency', 'science', 1, 'Cryptocurrency Fundamentals', 'percent', 'How digital money works, and its trade-offs.'],
    ['astronomy', 'science', 1, 'Astronomy', 'kinematics', 'Scale, light and motion in the cosmos.'],
    // ---- Logic
    ['logic-truth-lies', 'logic', 0, 'Truth & Lies', 'knights', 'Knights always tell the truth. Knaves always lie.'],
    ['formal-logic', 'logic', 1, 'Formal Logic', 'bool', 'AND, OR, NOT, implication and valid arguments.'],
    ['deductive', 'logic', 0, 'Deductive Reasoning', 'knights', 'Draw certain conclusions from given facts.'],
    ['strategic', 'logic', 1, 'Strategic Thinking', 'nim', 'Think ahead and find winning moves.'],
    ['logic-puzzles', 'logic', 0, 'Logic Puzzles', 'sequence', 'Grids, patterns and classic brain-teasers.'],
    ['contest-problems', 'logic', 2, 'Contest Problem Solving', 'combo', 'Olympiad-style problems, one insight at a time.'],
  ];
  L.courses = RAW.map(([id, domain, lv, title, gen, blurb]) => ({ id, domain, level: L.levels[lv], lv, title, gen, blurb }));
  L.courseMap = Object.fromEntries(L.courses.map(c => [c.id, c]));
  L.course = id => L.courseMap[id];

  L.paths = [
    { id: 'math-foundations', title: 'Math Foundations', domain: 'math', blurb: 'Rebuild number sense and algebra from the ground up.', courses: ['arithmetic-thinking', 'fractions', 'proportional-reasoning', 'visual-algebra', 'coordinate-plane', 'algebra-1'] },
    { id: 'calculus-path', title: 'Road to Calculus', domain: 'math', blurb: 'From functions to derivatives and integrals.', courses: ['visual-algebra', 'functions', 'algebra-2', 'trigonometry', 'exponents', 'calculus', 'integral-calculus'] },
    { id: 'cs-path', title: 'Programming & CS', domain: 'cs', blurb: 'Think like a programmer, then like a computer scientist.', courses: ['computational-thinking', 'python', 'algorithms', 'data-structures', 'recursion', 'computer-architecture'] },
    { id: 'data-path', title: 'Data Science', domain: 'data', blurb: 'Reason with data, uncertainty and models.', courses: ['statistics', 'probability', 'statistical-reasoning', 'regression', 'bayesian', 'clustering'] },
    { id: 'ai-path', title: 'AI from Scratch', domain: 'ai', blurb: 'The math of learning machines, from vectors to LLMs.', courses: ['vectors', 'linear-algebra', 'probability', 'neural-networks', 'ml-foundations', 'llms'] },
    { id: 'physics-path', title: 'Physics', domain: 'science', blurb: 'Motion, energy, electricity and the quantum world.', courses: ['vectors', 'classical-mechanics', 'energy', 'electricity', 'waves', 'special-relativity', 'quantum'] },
    { id: 'logic-path', title: 'Logical Reasoning', domain: 'logic', blurb: 'Sharpen deduction with puzzles, gates and games.', courses: ['logic-truth-lies', 'deductive', 'formal-logic', 'digital-logic', 'strategic'] },
  ];
  L.path = id => L.paths.find(p => p.id === id);
  L.pathForDomain = (domain, level) => ({
    math: level === 'Advanced' || level === 'Intermediate' ? 'calculus-path' : 'math-foundations',
    cs: 'cs-path', ai: 'ai-path', data: 'data-path', science: 'physics-path', logic: 'logic-path',
  })[domain] || 'math-foundations';

  /* Concepts: name, generator, home course, wiki article, keywords (for the tutor's topic detection), guiding questions. */
  L.concepts = {
    'linear-eq': { name: 'Solving equations', gen: 'linear', course: 'visual-algebra', wiki: 'balancing-equations', kw: ['solve for', 'equation', 'isolate', 'unknown', '2x', '3x', 'x +', 'x -'], summary: 'Keep both sides balanced: undo operations in reverse order until the unknown stands alone.', first: ['What is being done to x? Which operation would undo it?', 'Whatever you do to one side, you must do to the other.'] },
    slope: { name: 'Slope & lines', gen: 'slope', course: 'visual-algebra', wiki: 'slope', kw: ['slope', 'line through', 'rise', 'run', 'y = mx', 'intercept', 'gradient of the line'], summary: 'Slope measures steepness: how much y changes for each one-unit step in x.', first: ['Pick two points. How far up do you go, and how far across?', 'Is the line rising or falling as you move right?'] },
    derivative: { name: 'Derivatives', gen: 'deriv', course: 'calculus', wiki: 'derivative', kw: ['derivative', 'rate of change', 'tangent', 'd/dx', 'differentiate', "f'(", 'instantaneous'], summary: 'The derivative is the slope you see when you zoom in on a curve until it looks straight.', first: ['What is the slope of a secant line between two nearby points?', 'What happens to that slope as the points get closer?'] },
    integral: { name: 'Integrals', gen: 'integ', course: 'calculus', wiki: 'integral', kw: ['integral', 'area under', 'antiderivative', '∫', 'riemann', 'accumulat'], summary: 'An integral adds up infinitely many thin slices, giving total accumulation or area.', first: ['Can you approximate the area with rectangles?', 'What happens to the estimate as the rectangles get thinner?'] },
    probability: { name: 'Probability', gen: 'prob', course: 'probability', wiki: 'probability', kw: ['probability', 'chance', 'dice', 'die', 'coin', 'odds', 'random', 'likely'], summary: 'When outcomes are equally likely, probability is favorable outcomes divided by total outcomes.', first: ['Can you list every equally likely outcome?', 'How many of those outcomes count as a success?'] },
    bayes: { name: 'Bayesian reasoning', gen: 'bayes', course: 'probability', wiki: 'bayes', kw: ['bayes', 'given that', 'conditional', 'false positive', 'test positive', 'prior', 'posterior'], summary: 'Update a belief by weighing how likely the evidence is under each possibility, scaled by how common each is.', first: ['Imagine 1,000 people. How many have the condition?', 'Among everyone who tests positive, what fraction actually has it?'] },
    'binary-search': { name: 'Binary search', gen: 'bigO', course: 'algorithms', wiki: 'binary-search', kw: ['binary search', 'sorted list', 'halving', 'guess the number'], summary: 'Repeatedly check the middle of a sorted range and throw away the half that cannot contain the target.', first: ['What guess eliminates the most possibilities at once?', 'How many items are left after each guess?'] },
    'big-o': { name: 'Algorithm efficiency', gen: 'bigO', course: 'algorithms', wiki: 'big-o', kw: ['big o', 'complexity', 'runtime', 'o(n', 'efficien', 'how many steps'], summary: 'Big-O describes how an algorithm’s work grows as the input gets larger.', first: ['If the input doubles, what happens to the number of steps?', 'Are there loops inside loops?'] },
    loops: { name: 'Loops & tracing', gen: 'pytrace', course: 'python', wiki: 'python-loops', kw: ['loop', 'for i in', 'while', 'python', 'range(', 'print(', 'iteration'], summary: 'A loop repeats a block of code; tracing variables line by line reveals exactly what it does.', first: ['How many times does the loop body run?', 'What are the variables after the first pass? The second?'] },
    'logic-gates': { name: 'Logic gates', gen: 'bool', course: 'digital-logic', wiki: 'logic-gates', kw: ['gate', ' and ', ' or ', 'xor', 'nand', 'circuit', 'boolean', 'truth table'], summary: 'Gates combine 0/1 inputs into an output; every digital computer is built from them.', first: ['Write out the truth table: what is the output for each input combination?', 'Which gate outputs 1 only when both inputs are 1?'] },
    kinematics: { name: 'Motion & projectiles', gen: 'kinematics', course: 'classical-mechanics', wiki: 'projectile-motion', kw: ['velocity', 'acceleration', 'projectile', 'launch', 'm/s', 'falls', 'thrown', 'speed', 'gravity'], summary: 'Horizontal and vertical motion are independent: steady sideways, accelerating downward.', first: ['Split the motion into horizontal and vertical parts.', 'What is the acceleration in each direction?'] },
    perceptron: { name: 'Perceptrons', gen: 'dot', course: 'neural-networks', wiki: 'perceptron', kw: ['neuron', 'perceptron', 'weights', 'neural', 'bias', 'activation', 'classifier'], summary: 'A perceptron computes a weighted sum plus a bias, then fires if the result is positive.', first: ['Multiply each input by its weight. What is the total?', 'Is the sum (plus bias) above or below zero?'] },
    knights: { name: 'Knights & knaves', gen: 'knights', course: 'logic-truth-lies', wiki: 'knights-knaves', kw: ['knight', 'knave', 'liar', 'always lies', 'truth-teller', 'tells the truth'], summary: 'Suppose someone is a knight, follow the consequences, and look for a contradiction.', first: ['Suppose the first speaker is a knight. What must be true?', 'Does that assumption lead to a contradiction?'] },
    vectors: { name: 'Vectors', gen: 'vectors', course: 'vectors', wiki: 'vectors', kw: ['vector', 'magnitude', 'dot product', 'components', 'direction'], summary: 'Vectors add tip to tail: add their x-components and their y-components separately.', first: ['What are the x- and y-components of each vector?', 'Add the components separately.'] },
    regression: { name: 'Regression', gen: 'slope', course: 'regression', wiki: 'linear-regression', kw: ['regression', 'best fit', 'scatter', 'residual', 'correlation', 'least squares', 'trend line'], summary: 'The best-fit line minimizes the total squared vertical distance from the points.', first: ['Which points are far from your line? Above or below?', 'How would tilting or shifting the line change the errors?'] },
    modular: { name: 'Modular arithmetic', gen: 'mod', course: 'number-theory', wiki: 'modular-arithmetic', kw: ['mod', 'remainder', 'divisible', 'clock', 'congruent'], summary: 'Arithmetic that wraps around, like a clock: only the remainder matters.', first: ['What is the remainder when you divide by the modulus?', 'Can you reduce the numbers first, before adding or multiplying?'] },
    'mean-median': { name: 'Mean & median', gen: 'stats', course: 'statistics', wiki: 'mean-median', kw: ['mean', 'median', 'average', 'outlier', 'mode', 'typical'], summary: 'The mean balances the data; the median splits it in half and resists outliers.', first: ['Sort the numbers first. Which one is in the middle?', 'For the mean: what is the total, and how many values are there?'] },
  };

  /* Concepts for practice-only generators (names + short summaries). */
  const GEN_ONLY = {
    arith: ['Mental arithmetic', 'Break numbers into friendly parts and recombine.'],
    fractions: ['Fractions', 'Rewrite with a common denominator before adding or subtracting.'],
    percent: ['Percents & ratios', 'A percent is a ratio out of 100: multiply by p/100.'],
    sequence: ['Patterns & sequences', 'Look at differences or ratios between neighbors.'],
    quadratic: ['Quadratics', 'Factor into (x − p)(x − q); the roots are p and q.'],
    geometry: ['Geometry', 'Angles in a triangle sum to 180°; areas come from base × height.'],
    trig: ['Trigonometry', 'Sine, cosine and tangent are ratios of a right triangle’s sides.'],
    logs: ['Logarithms', 'log_b(x) asks: what power of b gives x?'],
    combo: ['Counting', 'Multiply choices for sequences; divide out orderings for combinations.'],
    integ: ['Integrals', 'Reverse the power rule: xⁿ integrates to xⁿ⁺¹/(n+1).'],
    det: ['Determinants', 'For [[a, b], [c, d]] the determinant is ad − bc: the area scale factor.'],
    complex: ['Complex numbers', 'a + bi is a point (a, b); multiplying by i rotates by 90°.'],
    nim: ['Game strategy', 'In Nim, XOR the pile sizes: a nonzero result means the player to move can win.'],
    binary: ['Binary numbers', 'Each binary digit is a power of two: 1, 2, 4, 8, 16…'],
    recur: ['Recursion', 'Solve a problem using smaller copies of itself, down to a base case.'],
    dist: ['Distance & similarity', 'Distance between points uses the Pythagorean theorem.'],
    ohm: ['Circuits', 'Ohm’s law: V = I × R.'],
    gamma: ['Relativity', 'Time dilates by γ = 1/√(1 − v²/c²).'],
    quantum: ['Quantum measurement', 'Measurement probability is the square of the amplitude.'],
    waves: ['Waves', 'Wave speed = frequency × wavelength.'],
    energy: ['Energy', 'KE = ½mv², PE = mgh, and energy is conserved.'],
    genetics: ['Genetics', 'Punnett squares list equally likely allele combinations.'],
    bool: ['Boolean logic', 'Evaluate NOT first, then AND, then OR.'],
    stats: ['Statistics', 'Mean = total ÷ count; median = middle value when sorted.'],
    bigO: ['Algorithm efficiency', 'Count how the number of steps grows with the input.'],
    pytrace: ['Code tracing', 'Track every variable line by line.'],
    kinematics: ['Kinematics', 'v = v₀ + at and s = v₀t + ½at².'],
    dot: ['Weighted sums', 'Multiply matching entries and add them up.'],
    deriv: ['Derivatives', 'Power rule: the derivative of xⁿ is n·xⁿ⁻¹.'],
    prob: ['Probability', 'Favorable outcomes ÷ total equally likely outcomes.'],
    slope: ['Slope', 'Rise over run.'],
    linear: ['Equations', 'Undo operations on both sides.'],
    mod: ['Modular arithmetic', 'Keep only the remainder.'],
    vectors: ['Vectors', 'Add components separately.'],
    knights: ['Logic puzzles', 'Assume, deduce, check for contradictions.'],
    bayes: ['Bayesian reasoning', 'Think in natural frequencies.'],
  };
  for (const [key, [name, summary]] of Object.entries(GEN_ONLY)) {
    if (!L.concepts[key]) {
      const course = L.courses.find(c => c.gen === key);
      L.concepts[key] = { name, gen: key, course: course && course.id, summary, kw: [], first: [] };
    }
  }
  /* the authored concept that best represents a generator key (for mastery tracking) */
  L.conceptForGen = key => {
    for (const [id, c] of Object.entries(L.concepts)) if (c.gen === key && c.wiki) return id;
    return key;
  };
})(window.L);
