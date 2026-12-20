/* Cat's Cradle engine: topology (cyclic list of peg wraps) + geometry checks. No DOM. */
(function (root) {
  var REST = [[.2, .25], [.8, .25], [.2, .75], [.8, .75]];
  var TOL = 1.02;
  function create(o) {
    o = o || {};
    return { pegs: REST.map(function (p, i) { return { id: i, x: p[0], y: p[1] }; }),
      nodes: (o.nodes || [0, 1, 3, 2]).slice(), L: o.L || 4.2, assist: o.assist !== false,
      moves: 0, undo: [], redo: [] };
  }
  var dist = function (a, b) { return Math.hypot(a.x - b.x, a.y - b.y); };
  function taut(s, n) {
    n = n || s.nodes; var t = 0;
    for (var i = 0; i < n.length; i++) t += dist(s.pegs[n[i]], s.pegs[n[(i + 1) % n.length]]);
    return t;
  }
  function snap(s) { return { nodes: s.nodes.slice(), pos: s.pegs.map(function (p) { return [p.x, p.y]; }) }; }
  function load(s, k) { s.nodes = k.nodes.slice(); k.pos.forEach(function (p, i) { s.pegs[i].x = p[0]; s.pegs[i].y = p[1]; }); }
  function same(a, b) { return JSON.stringify(a) === JSON.stringify(b); }
  function collapse(n) { // adjacent duplicate wraps merge into one
    n = n.slice();
    for (var i = 0; i < n.length && n.length > 1;) { if (n[i] === n[(i + 1) % n.length]) n.splice(i, 1); else i++; }
    return n;
  }
  function valid(s) {
    var n = s.nodes, N = n.length;
    if (N < 2) return false;
    for (var i = 0; i < N; i++) if (n[i] === n[(i + 1) % N] || !s.pegs[n[i]]) return false;
    var t = taut(s);
    return isFinite(t) && t <= s.L * TOL && s.pegs.every(function (p) { return isFinite(p.x) && isFinite(p.y); });
  }
  function push(s, before) { s.undo.push(before); s.redo = []; s.moves++; }
  function fail(s, before, why) { load(s, before); return { ok: false, reason: why }; }
  function hook(s, peg, seg) {
    var before = snap(s), N = s.nodes.length;
    if (seg < 0 || seg >= N || !s.pegs[peg]) return { ok: false, reason: 'bad target' };
    if (s.nodes[seg] === peg || s.nodes[(seg + 1) % N] === peg) return { ok: false, reason: 'peg already holds that strand' };
    s.nodes.splice(seg + 1, 0, peg);
    if (!valid(s)) return fail(s, before, 'too much tension');
    push(s, before); return { ok: true };
  }
  function release(s, peg) {
    var before = snap(s), i = s.nodes.lastIndexOf(peg);
    if (i < 0) return { ok: false, reason: 'peg holds no string' };
    s.nodes.splice(i, 1); s.nodes = collapse(s.nodes);
    if (!valid(s)) return fail(s, before, 'string would fall off');
    push(s, before); return { ok: true };
  }
  function segHit(p, q, a, b) { // t along p->q where it properly crosses a->b
    var rx = q.x - p.x, ry = q.y - p.y, sx = b.x - a.x, sy = b.y - a.y, den = rx * sy - ry * sx;
    if (Math.abs(den) < 1e-12) return null;
    var t = ((a.x - p.x) * sy - (a.y - p.y) * sx) / den, u = ((a.x - p.x) * ry - (a.y - p.y) * rx) / den;
    return t > 0 && t < 1 && u > 0 && u < 1 ? t : null;
  }
  function inTri(r, a, b, c) {
    var d = function (p, q, w) { return (p.x - w.x) * (q.y - w.y) - (q.x - w.x) * (p.y - w.y); };
    var d1 = d(r, a, b), d2 = d(r, b, c), d3 = d(r, c, a);
    return !((d1 < 0 || d2 < 0 || d3 < 0) && (d1 > 0 || d2 > 0 || d3 > 0)) && d1 && d2 && d3;
  }
  // Live drag step. Does not touch undo: wrap with checkpoint()/commit().
  function movePeg(s, id, x, y) {
    var before = snap(s), p = s.pegs[id], p0 = { x: p.x, y: p.y }, clamped = false;
    if (!isFinite(x) || !isFinite(y)) return { ok: false, reason: 'bad input' };
    p.x = x; p.y = y;
    if (taut(s) > s.L) { // clamp along the path so the string stretches but never over-extends
      var lo = 0, hi = 1;
      for (var k = 0; k < 20; k++) { var m = (lo + hi) / 2; p.x = p0.x + (x - p0.x) * m; p.y = p0.y + (y - p0.y) * m; if (taut(s) > s.L) hi = m; else lo = m; }
      p.x = p0.x + (x - p0.x) * lo; p.y = p0.y + (y - p0.y) * lo; clamped = true;
    }
    var p1 = { x: p.x, y: p.y }, N = s.nodes.length, hooks = [];
    for (var i = 0; i < N; i++) {
      var a = s.nodes[i], b = s.nodes[(i + 1) % N];
      if (a === id || b === id) continue;
      if (segHit(p0, p1, s.pegs[a], s.pegs[b]) !== null) hooks.push(i);
    }
    if (hooks.length && !s.assist) return fail(s, before, 'string in the way');
    for (var j = 0; j < N; j++) { // string attached to this peg may not sweep over another peg
      if (s.nodes[j] !== id) continue;
      var nb = [s.nodes[(j + N - 1) % N], s.nodes[(j + 1) % N]];
      for (var q = 0; q < 2; q++) for (var r = 0; r < s.pegs.length; r++) {
        if (r === id || r === nb[q]) continue;
        if (inTri(s.pegs[r], s.pegs[nb[q]], p0, p1)) return fail(s, before, 'string would snag a finger');
      }
    }
    hooks.sort(function (m, n) { return n - m; }).forEach(function (i) { s.nodes.splice(i + 1, 0, id); });
    s.nodes = collapse(s.nodes);
    if (!valid(s)) return fail(s, before, 'too much tension');
    return { ok: true, clamped: clamped, hooked: hooks.length };
  }
  function checkpoint(s) { return snap(s); }
  function commit(s, before) { if (same(before, snap(s))) return false; push(s, before); return true; }
  function undo(s) { if (!s.undo.length) return false; s.redo.push(snap(s)); load(s, s.undo.pop()); s.moves = Math.max(0, s.moves - 1); return true; }
  function redo(s) { if (!s.redo.length) return false; s.undo.push(snap(s)); load(s, s.redo.pop()); s.moves++; return true; }
  function signature(n) { // canonical under rotation and reflection
    var best = null;
    [n, n.slice().reverse()].forEach(function (a) {
      for (var i = 0; i < a.length; i++) { var c = a.slice(i).concat(a.slice(0, i)).join(','); if (best === null || c < best) best = c; }
    });
    return best;
  }
  // Pattern data. APPROXIMATIONS: not verified against real string-figure references.
  var PATTERNS = [
    { id: 'opening-a', name: 'Opening A', start: [0, 1, 3, 2], steps: [] },
    { id: 'cats-cradle', name: "Cat's Cradle", from: 'opening-a', steps: [['hook', 0, 1], ['hook', 3, 4]] },
    { id: 'soldiers-bed', name: "Soldier's Bed", from: 'cats-cradle', steps: [['release', 0], ['hook', 2, 1]] }
  ];
  function pattern(id) { return PATTERNS.filter(function (p) { return p.id === id; })[0]; }
  function build(id, finished) {
    var p = pattern(id), s = create({ nodes: p.from ? build(p.from, true).nodes : p.start });
    if (finished) p.steps.forEach(function (st) { var r = st[0] === 'hook' ? hook(s, st[1], st[2]) : release(s, st[1]); if (!r.ok) throw new Error(id + ': ' + r.reason); });
    s.moves = 0; s.undo = []; return s;
  }

  // ---- Levels, solver, hints. Par = true shortest solution (BFS over hook/release). ----
  var FRAME = [0, 1, 3, 2], DEPTHS = [1, 1, 2, 2, 3, 3, 4, 4, 5, 5, 6, 6];
  function moves(s, nodes) {
    var out = [], N = nodes.length, t = { pegs: s.pegs, L: s.L }, p, i, c;
    for (i = 0; i < N; i++) for (p = 0; p < s.pegs.length; p++) {
      if (nodes[i] === p || nodes[(i + 1) % N] === p) continue;
      c = nodes.slice(); c.splice(i + 1, 0, p); t.nodes = c;
      if (valid(t)) out.push({ m: ['hook', p, i], nodes: c });
    }
    for (p = 0; p < s.pegs.length; p++) {
      i = nodes.lastIndexOf(p); if (i < 0) continue;
      c = nodes.slice(); c.splice(i, 1); c = collapse(c); t.nodes = c;
      if (valid(t)) out.push({ m: ['release', p], nodes: c });
    }
    return out;
  }
  function solve(s, from, tsig, max, cap) { // shortest move list from -> target signature, or null
    if (signature(from) === tsig) return [];
    var seen = {}, q = [{ n: from, path: [] }], h = 0; seen[signature(from)] = 1;
    while (h < q.length && q.length < cap) {
      var cur = q[h++]; if (cur.path.length >= max) continue;
      var mv = moves(s, cur.n);
      for (var i = 0; i < mv.length; i++) {
        var sg = signature(mv[i].nodes); if (seen[sg]) continue; seen[sg] = 1;
        var np = cur.path.concat([mv[i].m]); if (sg === tsig) return np;
        q.push({ n: mv[i].nodes, path: np });
      }
    }
    return null;
  }
  var cache = {};
  function setup(id) { // levels 'L1'..'L12' are generated deterministically; anything else is a library pattern
    if (cache[id]) return cache[id];
    var name, start, target, path, base = create();
    if (id.charAt(0) === 'L') {
      var n = +id.slice(1), D = DEPTHS[n - 1], seed = n * 7919, tries = 0;
      name = 'Level ' + n; start = FRAME.slice();
      do {
        var cur = FRAME;
        for (var k = 0; k < D; k++) { var mv = moves(base, cur); seed = (seed * 1664525 + 1013904223) >>> 0; cur = mv[seed % mv.length].nodes; }
        target = cur; path = solve(base, FRAME, signature(target), D + 1, 60000); tries++;
      } while ((!path || path.length !== D) && tries < 300);
    } else {
      var pt = pattern(id), st = build(id); name = pt.name; start = st.nodes.slice(); target = build(id, true).nodes;
      path = solve(st, start, signature(target), 9, 60000);
    }
    return (cache[id] = { name: name, start: start, target: target, par: path ? path.length : 0 });
  }
  var api = { moves: moves, solve: solve, setup: setup, DEPTHS: DEPTHS, FRAME: FRAME, create: create, taut: taut, valid: valid, hook: hook, release: release, movePeg: movePeg, checkpoint: checkpoint,
    commit: commit, undo: undo, redo: redo, signature: signature, PATTERNS: PATTERNS, pattern: pattern, build: build, snap: snap };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.CC = api;
})(this);
