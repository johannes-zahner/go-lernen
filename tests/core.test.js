// node tests/core.test.js – Regeln, Zählen und die interne Brettdarstellung der KI
const assert = require('assert'), Core = require('../js/core.js'), AI = require('../js/ai.js')();
const P = rows => rows.join('').split('').map(x => ({ X: 1, O: 2 }[x] || 0));
const G = (n, rows, cur) => { const S = Core.newGame({ gid: 't', n, players: [null, {}, {}] }); if (rows) { S.b = P(rows); S.pos = [Core.hash(S.b)]; } if (cur) S.cur = cur; return S; };
{ // schlagen, Selbstmord, Ko
  let S = G(5, ['.X...', 'XO...', '.X...', '.....', '.....']); assert(Core.act(S, 1, { t: 'play', i: 7 })); assert.equal(S.b[6], 0); assert.equal(S.cap[1], 1);
  S = G(5, ['.O...', 'O....', '.....', '.....', '.....']); assert.equal(Core.why(S, 0), 'suicide'); assert(!Core.act(S, 1, { t: 'play', i: 0 }));
  S = G(5, ['.XO..', 'XO.O.', '.XO..', '.....', '.....']); assert(Core.act(S, 1, { t: 'play', i: 7 })); assert.equal(Core.why(S, 6), 'ko'); assert(!Core.act(S, 2, { t: 'play', i: 6 }));
  assert(Core.act(S, 2, { t: 'play', i: 24 })); assert(Core.act(S, 1, { t: 'play', i: 20 })); assert.equal(Core.why(S, 6), '');
  assert(!Core.act(S, 1, { t: 'play', i: 10 }), 'nicht am Zug');
}
{ // zählen, tote Steine, neutrale Punkte
  const b = P(['.XO..', '.XO..', '.XO.X', '.XO..', '.X.O.']), r = Core.score(b, 5, [14], 6.5);
  assert.deepEqual([r.stones[1], r.land[1], r.stones[2]], [5, 5, 5]); assert.equal(r.own[22], 0); assert.equal(r.tot[2], 5 + r.land[2] + 6.5);
}
{ // Partieende, Zurücknehmen, Vorgabe
  const S = G(9); Core.act(S, 1, { t: 'play', i: 40 }); Core.act(S, 2, { t: 'pass' }); Core.act(S, 1, { t: 'pass' }); assert.equal(S.ph, 'score'); Core.act(S, 1, { t: 'ok' }); Core.act(S, 2, { t: 'ok' });
  assert.equal(S.ph, 'over'); assert.equal(S.res.w, 1); assert.equal(S.res.d, 81 - 6.5);
  const H = Core.newGame({ gid: 'h', n: 9, hc: 4, players: [null, {}, {}] }); assert.equal(H.cur, 2); assert.equal(H.b.filter(Boolean).length, 4); Core.act(H, 2, { t: 'play', i: 40 }); Core.act(H, 1, { t: 'play', i: 41 }); Core.undo(H, 2); assert.equal(H.cur, 2); assert.equal(H.b.filter(Boolean).length, 4);
  for (const n of [9, 13, 19]) for (let k = 2; k <= Core.maxHc(n); k++) assert.equal(new Set(Core.handicap(n, k)).size, k);
}
// Zufallspartien: KI-Brett und Regelwerk müssen immer dasselbe sagen
let moves = 0;
for (const n of [5, 9, 13]) for (let g = 0; g < (n < 13 ? 60 : 12); g++) {
  AI.size(n); const B = new AI.Board(); B.clear(); let b = Array(n * n).fill(0), c = 1, ko = -1;
  for (let m = 0; m < n * n * 2; m++) {
    const L = []; for (let i = 0; i < n * n; i++) { const r = i === ko ? null : Core.place(b, n, i, c), l = B.legal(AI.inP(i), c); assert.equal(l, !!r, `legal n=${n} i=${i}`); if (r) L.push(i); }
    if (!L.length) { c = 3 - c; ko = -1; B.play(0, 3 - c); continue; }
    const i = L[Math.random() * L.length | 0], r = Core.place(b, n, i, c); B.play(AI.inP(i), c); b = r.b; moves++;
    const gr = Core.group(b, n, i); ko = r.cap.length === 1 && gr.st.length === 1 && gr.lib.length === 1 ? r.cap[0] : -1;
    b.forEach((v, j) => assert.equal(B.col[AI.inP(j)], v)); Core.groups(b, n).forEach(x => { const id = B.id[AI.inP(x.st[0])]; assert.equal(B.atari(id), x.lib.length === 1); assert.equal(B.sz[id], x.st.length); if (x.lib.length === 1) assert.equal(AI.outP(B.lib(id)), x.lib[0]); });
    c = 3 - c;
  }
}
console.log('core ok,', moves, 'Zufallszüge verglichen');
