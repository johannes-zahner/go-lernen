// node tests/why.test.js – stimmen die Begründungen für Tipps und für die Flächen der Abrechnung?
const assert = require('assert'), Core = require('../js/core.js'), Why = require('../js/why.js'), AI = require('../js/ai.js')();
const P = rows => rows.join('').split('').map(x => ({ X: 1, O: 2 }[x] || 0)), plain = t => t.replace(/<[^>]+>/g, '');
const tip = (rows, i, c = 1, ev) => Why.tip({ b: P(rows), n: rows.length, cur: c }, { i, ...ev });
{ // jeder Grund an einer Stellung, in der er eindeutig ist
  const is = (kind, rows, i, re, c) => { const w = tip(rows, i, c); assert.equal(w.kinds[0], kind, `${kind}: ${w.kinds} ${w.t}`); assert.match(w.t, re); return w; };
  is('cap', ['.......', '.......', '..XXX..', '.XOOO..', '..XXX..', '.......', '.......'], 26, /schlägt 3 weiße Steine/);
  is('cap', ['.......', '.......', '...X...', '..XO...', '...X...', '.......', '.......'], 25, /schlägt einen weißen Stein\./);
  is('cap', ['..OXX..', '..XOOO.', '.......', '.......', '.......', '.......', '.......'], 1, /schlägt einen weißen Stein und rettet deine 2 Steine aus dem Atari/);
  is('save', ['.......', '.......', '...O...', '..OX...', '...O...', '.......', '.......'], 25, /Dein Stein steht im Atari\. Danach hat er 3 Freiheiten/);
  is('save', ['.......', '.......', '...X...', '..XO...', '...X...', '.......', '.......'], 25, /Danach hat er 3 Freiheiten/, 2);
  assert.deepEqual(is('trap', ['.........', '..XX.....', '.XO......', '.........', '.........', '.........', '.........', '.........', '.........'], 29, /Der weiße Stein sitzt in der Falle/).st, [20]);
  is('double', ['.......', '...X...', '..XO...', '.XO....', '.......', '.......', '.......'], 24, /Doppel-Atari: Weiß kann nicht beide/);
  is('hold', ['.........', '..OO.....', '.OX......', '.........', '.........', '.........', '.........', '.........', '.........'], 29, /schützt deinen Stein\. Lässt du ihn aus, kann Weiß ihn fangen/);
  is('join', ['.......', '.......', '...O...', '..X.X..', '...O...', '.......', '.......'], 24, /aus zwei Gruppen eine Kette/);
  is('open', Array(9).fill('.........'), 20, /Ecke ist noch frei/); is('open', Array(9).fill('.........'), 40, /nahe der Mitte/); is('open', Array(19).fill('.'.repeat(19)), 9 * 19 + 3, /An der Seite/);
  is('dame', ['...XO..', '...XO..', '...XO..', '..X.O..', '..XO...', '..XO...', '..XO...'], 24, /gehört noch niemandem/);
  // Leben und Tod und Land kommen aus dem Vergleich „du zuerst“ gegen „der Gegner zuerst“
  const L = ['OX...XO..', 'OXXXXXO..', '.OOOOO...', '.........', '.........', '.........', '.........', '.........', '.........'], b = P(L), a = b.map(v => v === 1 ? 0.9 : v ? -0.9 : 0), z = b.map(v => v ? -0.9 : 0), w = tip(L, 3, 1, { a, b: z });
  assert.equal(w.kinds[0], 'life'); assert.match(w.t, /Spielt Weiß zuerst hier, sind deine 7 Steine/); const v = tip(L, 3, 2, { a: z, b: a }); assert.equal(v.kinds[0], 'kill'); assert.match(v.t, /sind die 7 schwarzen Steine kaum noch zu retten/);
  assert.match(Why.pass({ cur: 1 }, { closed: true }), /im Land von Weiß/); assert.equal(Why.where(9, [0, 1, 9]), 'oben links'); assert.equal(Why.where(9, [40]), 'in der Mitte'); assert.equal(Why.where(9, [76]), 'unten');
}
{ // der ganze Weg vom Rechner zum Text: lebenswichtiger Punkt und fertiges Brett
  const vit = ['XO...OX..', 'XOOOOOXO.', 'XXXXXXXO.', '..X..XOO.', '.XXXXXO..', 'XXOOOOO..', 'OOO......', '.........', '.........'], q = { t: 'tip', n: 9, b: P(vit), cur: 1, last: -1, last2: -1, komi: -16, ban: [] }, r = AI.run(q); assert.equal(r.a.length, 81); assert.equal(r.b.length, 81);
  if (r.i === 3) assert(/kill|trap/.test(Why.tip(q, r).kinds), 'Leben und Tod nicht erkannt: ' + Why.tip(q, r).t);
  const e = { ...q, b: P(Array(9).fill('...XO....')), komi: 6.5, cur: 2, passed: true }, x = AI.run(e); assert.equal(x.i, -1); assert(x.closed); assert(x.d > 0); assert.match(Why.pass(e, x), /Alle Grenzen sind geschlossen.*Schwarz hat schon gepasst, und du liegst vorn/);
}
// Zufallsstellungen: Zu jedem erlaubten Zug gibt es einen Text, und was er behauptet, stimmt auf dem Brett
let tips = 0, areas = 0; const kinds = {};
for (const [n, games] of [[7, 60], [9, 40], [13, 6]]) for (let g = 0; g < games; g++) {
  let b = Array(n * n).fill(0), c = 1; const len = Math.random() * n * n * 1.1 | 0;
  for (let m = 0; m < len; m++) { const L = []; b.forEach((v, i) => { const x = !v && Core.place(b, n, i, c); if (x) L.push(x); }); if (L.length) b = L[Math.random() * L.length | 0].b; c = 3 - c; }
  for (let i = 0; i < n * n; i++) {
    const x = Core.place(b, n, i, c); if (!x) continue; const w = Why.tip({ b, n, cur: c }, { i }); tips++; w.kinds.forEach(k => { kinds[k] = (kinds[k] || 0) + 1; });
    assert(w.t && w.t.length < 190 && !/undefined|NaN/.test(w.t), w.t); w.st.forEach(j => assert(b[j], 'markierter Stein fehlt')); assert.equal(/schlägt (\d+|einen)/.test(w.t) && w.kinds.includes('cap'), w.kinds.includes('cap'));
    if (w.kinds.includes('cap')) assert.equal(+(/schlägt (\d+)/.exec(w.t) || [0, 1])[1], x.cap.length); else if (w.kinds[0] !== 'cap' && x.cap.length) assert.fail('Schlagen nicht erwähnt: ' + w.t);
    if (w.kinds.includes('atari')) assert(w.st.some(j => b[j] === 3 - c && Core.group(x.b, n, j).lib.length === 1));
  }
  // Flächen: jede leere Kreuzung und jeder tote Stein liegt in genau einer, die Summe stimmt mit der Zählung überein, die Mauer hat die richtige Farbe
  const dead = Core.groups(b, n).filter(() => Math.random() < 0.15).flatMap(x => x.st), r = Core.score(b, n, dead, 6.5), L = Why.areas(b, n, dead), D = new Set(dead), sum = [0, 0, 0]; areas += L.length;
  assert.deepEqual(L.flatMap(a => a.q).sort((x, y) => x - y), b.map((v, i) => i).filter(i => !b[i] || D.has(i)));
  L.forEach(a => {
    if (a.own) { sum[a.own] += a.q.length; assert(a.wall.length && a.wall.every(j => b[j] === a.own && !D.has(j))); } a.q.forEach(j => assert.equal(r.own[j], a.own)); assert(a.q.includes(a.at));
    const x = Why.area(b, n, a, { more: true }), t = plain(x.t); assert(!/undefined|NaN/.test(t)); assert(t.length < 310, t); assert.equal(x.h, a.own ? `gehört ${['', 'Schwarz', 'Weiß'][a.own]}` : 'gehört niemandem');
    if (a.own) { assert(t.includes(a.q.length === 1 ? '1 Punkt.' : `${a.q.length} Punkte.`)); assert.equal(/an den Rand/.test(t), a.q.some(i => Core.nb(n)[i].length < 4)); assert.equal(/tot/.test(t), a.dead.length > 0); }
  });
  assert.deepEqual([sum[1], sum[2]], [r.land[1], r.land[2]]);
  const s = b.findIndex((v, i) => v && !D.has(i)); if (s >= 0) assert.match(Why.stones(b, n, dead, s).t, /Punkt/);
}
assert.match(Why.area(Array(81).fill(0), 9, Why.areas(Array(81).fill(0), 9, [])[0]).t, /Kein lebender Stein/);
{ const b = P(['..XO.', '.OXO.', '..XO.', '..XO.', '..XO.']), a = Why.areas(b, 5, [6])[0]; assert.match(Why.area(b, 5, a).t, /Der blasse weiße Stein ist tot: eingeschlossen/); assert.match(Why.area(b, 5, a, { marked: [6] }).t, /von Hand als tot markiert/); }
console.log(`why ok, ${tips} Tipps und ${areas} Flächen geprüft`, kinds);
