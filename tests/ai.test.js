// node tests/ai.test.js [Größe StufeA StufeB Partien] – ohne Angaben: Taktik und Tempo; sonst spielen zwei Stufen gegeneinander
const assert = require('assert'), Core = require('../js/core.js'), AI = require('../js/ai.js')();
function ask(S, lv, sims) { const l = S.mv.length, m = k => l >= k ? S.mv[l - k].i : -1, ban = []; for (let i = 0; i < S.n * S.n; i++) if (Core.why(S, i) === 'ko') ban.push(i); return AI.run({ t: 'move', n: S.n, b: S.b, cur: S.cur, last: m(1), last2: m(2), passed: l > 0 && m(1) < 0, komi: S.komi, ban, lv, sims }); }
function game(n, a, b, scale = 1) {
  const S = Core.newGame({ gid: 'x', n, players: [null, {}, {}] }); const lv = [0, a, b], T = [0, 0, 0];
  const SIMS = [0, 24, 160, 1400, Math.round(9000 * scale)];
  while (S.ph === 'play' && S.mv.length < n * n * 3) { const c = S.cur, r = ask(S, lv[c], [SIMS[lv[c]], 6000]); T[c]++; if (r.i < 0) Core.act(S, c, { t: 'pass' }); else assert(Core.act(S, c, { t: 'play', i: r.i }), 'verbotener Zug'); }
  if (S.ph === 'score') S.dead = AI.run({ t: 'dead', n, b: S.b, cur: 1, last: -1, last2: -1, komi: S.komi }).d;
  return { S, r: Core.score(S.b, n, S.dead, S.komi) };
}
const show = S => { let o = ''; for (let i = 0; i < S.b.length; i++) o += (S.dead.includes(i) ? ' xo' : '.XO')[S.b[i]] + ((i + 1) % S.n ? ' ' : '\n'); return o; };
const [n, a, b, k] = process.argv.slice(2).map(Number);
if (n) {
  let w = 0; const L = []; for (let g = 0; g < k; g++) { const f = g % 2, { S, r } = game(n, f ? b : a, f ? a : b, n > 9 ? 0.2 : 0.4), win = (r.d > 0) !== !!f; w += win; if (!g) console.log(show(S)); L.push(S.mv.length); } console.log(`${n}x${n}: Stufe ${a} gewinnt ${w}/${k} gegen Stufe ${b}, Züge ${L}`);
} else {
  const P = rows => rows.join('').split('').map(x => ({ X: 1, O: 2 }[x] || 0));
  const mv = (rows, c, lv = 3, komi = 6.5) => { const n = rows.length; return AI.run({ t: 'move', n, b: P(rows), cur: c, last: -1, last2: -1, komi, ban: [], lv, sims: [3000, 8000] }).i; };
  const hit = (name, want, f) => { let k = 0; for (let i = 0; i < 5; i++) k += want.includes(f()); console.log(name, k + '/5'); return k; };
  // Leben und Tod entscheidet die Partie: auf dem lebenswichtigen Punkt töten oder retten
  const vit = ['XO...OX..', 'XOOOOOXO.', 'XXXXXXXO.', '..X..XOO.', '.XXXXXO..', 'XXOOOOO..', 'OOO......', '.........', '.........'];
  assert(hit('töten', [3], () => mv(vit, 1, 3, -16)) >= 4); assert(hit('retten', [3], () => mv(vit, 2, 3, -16)) >= 4);
  // tote Steine und fertiges Brett
  const end = ['...XO....', '...XO....', '.O.XO....', '...XO..X.', '...XO....', '...XO....', '...XO....', '...XO....', '...XO....'];
  assert.deepEqual(AI.run({ t: 'dead', n: 9, b: P(end), cur: 1, last: -1, last2: -1, komi: 6.5 }).d.sort((a, b) => a - b), [19, 34]);
  for (const lv of [1, 2, 3, 4]) assert.equal(AI.run({ t: 'move', n: 9, b: P(['...XO....', '...XO....', '...XO....', '...XO....', '...XO....', '...XO....', '...XO....', '...XO....', '...XO....']), cur: 2, last: -1, last2: -1, passed: true, komi: 6.5, ban: [], lv }).i, -1, 'passt nicht, Stufe ' + lv);
  for (const s of [9, 13, 19]) { const r = AI.run({ t: 'move', n: s, b: Array(s * s).fill(0), cur: 1, last: -1, last2: -1, komi: 6.5, ban: [], lv: 4, sims: [1e6, 1500] }); console.log(`${s}x${s}: ${Math.round(r.n / r.ms * 1000)} Partien/s, erster Zug ${Core.name(s, r.i)}`); }
  console.log('ai ok');
}
module.exports = { ask };
