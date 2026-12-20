const CC = require('../www/js/core.js'), assert = require('assert');
let n = 0; const t = (name, f) => { f(); n++; console.log('ok  ' + name); };
t('every library pattern replays to its target, each step valid', () => {
  CC.PATTERNS.forEach(p => { const s = CC.build(p.id); assert(CC.valid(s)); p.steps.forEach(st => { const r = st[0] === 'hook' ? CC.hook(s, st[1], st[2]) : CC.release(s, st[1]); assert(r.ok, p.id); assert(CC.valid(s)); }); assert.strictEqual(CC.signature(s.nodes), CC.signature(CC.build(p.id, true).nodes)); });
});
t('signature is rotation/reflection invariant, patterns differ', () => {
  assert.strictEqual(CC.signature([0, 1, 3, 2]), CC.signature([3, 2, 0, 1])); assert.strictEqual(CC.signature([0, 1, 3, 2]), CC.signature([2, 3, 1, 0]));
  const sigs = CC.PATTERNS.map(p => CC.signature(CC.build(p.id, true).nodes)); assert.strictEqual(new Set(sigs).size, sigs.length);
});
t('geometric drag through a strand: assisted auto-hooks, strict blocks', () => {
  const a = CC.create(); const r = CC.movePeg(a, 0, .5, .9); assert(r.ok && r.hooked === 1); assert.deepStrictEqual(a.nodes, [0, 1, 3, 0, 2]);
  const b = CC.create({ assist: false }), before = JSON.stringify(b); assert(!CC.movePeg(b, 0, .5, .9).ok); assert.strictEqual(JSON.stringify(b), before);
});
t('impossible releases and hooks are rejected without mutating state', () => {
  const s = CC.create(); const j = JSON.stringify(s);
  assert(!CC.hook(s, 0, 1 - 1).ok); assert(!CC.release(s, 9).ok); assert.strictEqual(JSON.stringify(s), j);
  const two = CC.create({ nodes: [0, 1] }); assert(!CC.release(two, 0).ok); assert.deepStrictEqual(two.nodes, [0, 1]);
});
t('undo/redo round-trips byte-identically; new move clears redo', () => {
  const s = CC.build('cats-cradle'); const a = JSON.stringify(CC.snap(s));
  CC.hook(s, 0, 1); CC.hook(s, 3, 4); const b = JSON.stringify(CC.snap(s));
  assert(CC.undo(s) && CC.undo(s)); assert.strictEqual(JSON.stringify(CC.snap(s)), a);
  assert(CC.redo(s) && CC.redo(s)); assert.strictEqual(JSON.stringify(CC.snap(s)), b);
  CC.undo(s); CC.release(s, 0); assert.strictEqual(s.redo.length, 0);
});
t('fuzz: 20,000 fast random ops keep the string valid, taut <= L*1.02, invalid ops never mutate', () => {
  let seed = 7; const rnd = () => (seed = (seed * 1664525 + 1013904223) % 4294967296) / 4294967296;
  [true, false].forEach(assist => { const s = CC.create({ assist });
    for (let i = 0; i < 10000; i++) {
      const before = JSON.stringify(CC.snap(s)), k = rnd(); let r;
      if (k < .7) r = CC.movePeg(s, (rnd() * 4) | 0, rnd() * 2 - .5, rnd() * 2 - .5);
      else if (k < .85) r = CC.hook(s, (rnd() * 4) | 0, (rnd() * s.nodes.length) | 0); else r = CC.release(s, (rnd() * 4) | 0);
      if (!r.ok) assert.strictEqual(JSON.stringify(CC.snap(s)), before);
      assert(CC.valid(s)); assert(CC.taut(s) <= s.L * 1.02 + 1e-9);
    } });
});
t('all 12 levels solvable; par is the true shortest; solution replays through the real move API', () => {
  for (let i = 1; i <= 12; i++) { const d = CC.setup('L' + i); assert(d.par >= 1, 'L' + i); const s = CC.create({ nodes: d.start }), ts = CC.signature(d.target);
    const path = CC.solve(s, s.nodes, ts, 9, 60000); assert.strictEqual(path.length, d.par);
    path.forEach(m => assert((m[0] === 'hook' ? CC.hook(s, m[1], m[2]) : CC.release(s, m[1])).ok)); assert.strictEqual(CC.signature(s.nodes), ts); }
  CC.PATTERNS.forEach(p => assert(CC.setup(p.id).par >= 0 && CC.setup(p.id).par <= p.steps.length));
});
t('hints: following the first hint shortens the route by exactly one, every time', () => {
  const d = CC.setup('L12'), s = CC.create({ nodes: d.start }), ts = CC.signature(d.target); let left = d.par;
  while (left > 0) { const m = CC.solve(s, s.nodes, ts, 9, 60000)[0]; assert((m[0] === 'hook' ? CC.hook(s, m[1], m[2]) : CC.release(s, m[1])).ok); left--; assert.strictEqual(CC.solve(s, s.nodes, ts, 9, 60000).length, left); }
});
console.log(n + ' test groups passed');
