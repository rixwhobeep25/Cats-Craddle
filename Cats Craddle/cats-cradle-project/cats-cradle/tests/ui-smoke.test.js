// Mocked DOM + canvas smoke test: boots the page script, walks every mode, does one real drag-hook through the event handlers.
const fs = require('fs'), vm = require('vm'), assert = require('assert');
const html = fs.readFileSync(__dirname + '/../www/index.html', 'utf8'), scripts = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m => m[1]);
const els = {}; class El { constructor() { this.dataset = {}; this.style = {}; this.l = {}; this.textContent = ''; this.value = ''; this.hidden = false; }
  addEventListener(n, f) { this.l[n] = f; } setPointerCapture() {} getContext() { const c = new Proxy({}, { get: (t, k) => k === 'createRadialGradient' ? () => ({ addColorStop() {} }) : (...a) => c, set: () => true }); return c; } }
const doc = { getElementById: id => els[id] || (els[id] = new El()), addEventListener() {} };
let frames = 0; const ctx = vm.createContext({ document: doc, window: {}, innerWidth: 400, innerHeight: 800, devicePixelRatio: 1, navigator: {},
  localStorage: { getItem: () => null, setItem() {} }, addEventListener() {}, setInterval() {}, requestAnimationFrame: f => { if (frames++ < 3) f(); }, console, Math, Date, JSON, Map, isFinite });
vm.runInContext(scripts[0] + '\nthis.CC = CC;', ctx); vm.runInContext(scripts[1], ctx);
const pick = v => { els.pat.value = v; els.pat.onchange.call(els.pat); };
for (let i = 1; i <= 12; i++) pick('L' + i); ['opening-a', 'cats-cradle', 'soldiers-bed'].forEach(pick); pick('');
['hint', 'timer', 'two', 'mode', 'undo', 'redo', 'reset'].forEach(b => els[b].onclick.call(els[b])); els.two.onclick.call(els.two); els.mode.onclick.call(els.mode); // two players and strict back off
pick('L1'); els.hint.onclick.call(els.hint); assert(/Hint: drag finger/.test(els.msg.textContent), els.msg.textContent);
const cv = els.c.l; cv.pointerdown({ pointerId: 1, clientX: 89.6, clientY: 318 }); cv.pointermove({ pointerId: 1, clientX: 200, clientY: 557 }); cv.pointerup({ pointerId: 1 });
assert(/Moves 1/.test(els.moves.textContent), els.moves.textContent); console.log('ui smoke ok: all modes, hint, and a real drag-hook through the handlers');
