// node tests/lessons.test.js – spielt jede Aufgabe des Tutorials nach und prüft, was der Text behauptet
const Core = require('../js/core.js'), Mini = require('../js/mini.js'), { LESSONS } = require('../js/lessons.js');
let bad = 0, n = 0; const check = (ok, w, t) => { n++; if (!ok) { bad++; console.log('FEHLER', w, '–', t); } };
function parse(s) { const N = s.b.length, b = [], P = {}, mk = []; s.b.forEach((r, y) => [...r].forEach((x, c) => { const i = y * N + c; b.push(x === 'X' || x === '#' ? 1 : x === 'O' || x === '@' ? 2 : 0); if (x === '#' || x === '@') mk.push(i); if (/[a-w]/.test(x)) P[x] = i; })); Object.entries(s.pts || {}).forEach(([k, [r, c]]) => { P[k] = r * N + c; }); return { N, b, P, mk }; }
// Löser: kann der Angreifer die Gruppe schlagen? Gespielt wird nur im Innenraum.
function kills(b, N, t, room, att, turn) {
  const memo = new Map(), go = (b, turn, pass, hist, d) => {
    if (b[t] !== 3 - att) return true; if (pass > 1 || d > 26) return false; const key = b.join('') + turn + pass; if (memo.has(key)) return memo.get(key);
    const L = room.filter(p => !b[p]).map(p => Core.place(b, N, p, turn)).filter(x => x && !hist.includes(x.b.join('')));
    const r = turn === att ? L.some(x => go(x.b, 3 - turn, 0, [...hist, b.join('')], d + 1)) || go(b, 3 - turn, pass + 1, hist, d + 1) : L.every(x => go(x.b, 3 - turn, 0, [...hist, b.join('')], d + 1)) && go(b, 3 - turn, pass + 1, hist, d + 1);
    if (!hist.length || d > 0) memo.set(key, r); return r;
  }; return go(b, turn, 0, [], 0);
}
const ids = new Set();
LESSONS.forEach((L, li) => { check(!ids.has(L.id), L.id, 'doppelte Kennung'); ids.add(L.id); check(L.name && L.sub && L.steps.length, L.id, 'Angaben fehlen'); L.steps.forEach((s, si) => {
  const w = `${li + 1}.${si + 1} ${L.name}`; check(s.t && s.t.length < 420 || s.match || !s.y, w, 'Text fehlt oder ist zu lang: ' + s.t.length);
  const kinds = ['all', 'free', 'go', 'chase', 'try', 'ask', 'pass', 'cap', 'match'].filter(k => s[k] !== undefined); check(kinds.length < 2, w, 'mehrere Aufgaben ' + kinds); if (kinds.length) check(s.y, w, 'Text nach der Lösung fehlt');
  // zu jedem Tipp gehört ein Grund, auch zu späteren Zügen im Zugbaum
  if (['all', 'free', 'go', 'chase', 'try', 'cap'].some(k => s[k] !== undefined) && !s.libs) check(s.h && s.h.length < 135, w, 'Grund für den Tipp fehlt oder ist zu lang');
  { const deep = t => Object.values(t).forEach(v => { if (v.go) { check(v.h && v.h.length < 135, w, 'Grund für den zweiten Zug fehlt'); deep(v.go); } }); if (s.go) deep(s.go); }
  if (s.size) return check(s.zone && s.el, w, 'Bereich fehlt');
  const { N, b, P, mk } = parse(s), me = s.c || 1; check(s.b.every(r => r.length === N), w, 'Diagramm nicht quadratisch: ' + s.b.map(r => r.length));
  Core.groups(b, N).forEach(g => check(g.lib.length, w, 'Gruppe ohne Freiheit'));
  if (s.libs) check([...s.all].map(x => P[x]).sort((a, b) => a - b).join() === Core.group(b, N, mk[0]).lib.sort((a, b) => a - b).join(), w, 'Freiheiten stimmen nicht');
  if (s.all && !s.libs) check([...s.all].every(x => P[x] !== undefined), w, 'Punkt fehlt');
  if (s.ask) check(s.r < s.ask.length && s.f, w, 'Antwort fehlt');
  if (s.lab) [...s.lab].forEach(x => check(P[x] !== undefined, w, 'Beschriftung ' + x));
  const G = () => { const S = Core.newGame({ gid: 't', n: N, players: [null, {}, {}] }); S.b = b.slice(); S.cur = me; S.pos = [Core.hash(b)]; if (s.ko) S.pos.push(Core.hash(Core.place(b, N, P[s.ko], me).b)); return S; };
  if (s.try) [...s.try].forEach(x => check(Core.why(G(), P[x]) === (s.ko ? 'ko' : 'suicide'), w, 'Punkt ' + x + ' ist gar nicht verboten'));
  if (s.go) {
    const walk = (S, t, path) => Object.entries(t).forEach(([k, v]) => {
      const S2 = JSON.parse(JSON.stringify(S)), at = w + ' ' + path + k; if (!Core.act(S2, me, { t: 'play', i: P[k] })) return check(0, at, 'Zug nicht möglich: ' + Core.why(S, P[k]));
      if (v.w) { if (!Core.act(S2, 3 - me, { t: 'play', i: P[v.w] })) return check(0, at, 'Antwort nicht möglich'); check(v.go, at, 'nach der Antwort fehlt ein Zug'); }
      if (v.go) return walk(S2, v.go, path + k + '>');
      if (s.hits) check(S2.cap[me] === s.hits, at, `schlägt ${S2.cap[me]} statt ${s.hits}`);
      if (s.atari) check(Core.group(S2.b, N, mk[0]).lib.length === 1, at, 'kein Atari');
      if (s.safe) check(Core.group(S2.b, N, mk.find(i => b[i] === me)).lib.length >= s.safe, at, 'nicht gerettet');
      if (s.one) check(Core.groups(S2.b, N).filter(g => g.c === me).length === 1, at, 'nicht alles verbunden');
      if (s.solve) { const room = Object.values(P), big = i => Core.group(S2.b, N, i).st.length, own = s.solve === 'live' ? me : 3 - me; const t = S2.b.map((c, i) => i).filter(i => S2.b[i] === own && Core.nb(N)[i].some(j => room.includes(j)) && !room.includes(i)).sort((a, b) => big(b) - big(a))[0]; const dead = kills(S2.b, N, t, room, 3 - own, 3 - me); check(dead === (s.solve === 'kill'), at, 'Löser widerspricht: ' + (dead ? 'tot' : 'lebt'));
        Object.keys(P).filter(x => !(x in t0)).forEach(x => { const X = Core.place(b, N, P[x], me); if (X) { const d = kills(X.b, N, t, room, 3 - own, 3 - me); check(d !== (s.solve === 'kill'), w + ' ' + x, 'auch dieser Zug löst die Aufgabe'); } }); }
    }), t0 = s.go; walk(G(), s.go, '');
    Object.entries(s.bad || {}).forEach(([k, v]) => { check(!(k in s.go), w, 'falsch und richtig: ' + k); const S = G(); check(Core.act(S, me, { t: 'play', i: P[k] }), w + ' ' + k, 'nicht möglich'); if (v.w) check(Core.act(S, 3 - me, { t: 'play', i: P[v.w] }), w + ' ' + k, 'Widerlegung nicht möglich'); check(v.y || s.el, w, 'Text fehlt'); });
    check(s.el || Object.keys(P).length === 0, w, 'Text für andere Züge fehlt');
    if (s.else) { const S = G(); S.cur = 3 - me; check(!Core.why(S, P[s.else]), w, 'Antwort nach falschem Zug nicht möglich'); if (/schlägt/.test(s.el)) { const x = Core.place(b, N, P[s.else], 3 - me); check(x.cap.length, w, 'Text sagt „schlägt“, das stimmt nicht'); } }
  }
  if (s.solve && s.ask) { const room = Object.values(P), t = 0; check(kills(b, N, t, room, 1, s.solve === 'alive' ? 1 : 2) === (s.solve === 'dead'), w, 'Löser widerspricht'); }
  if (s.ladder === 0) { const t = 2 * N + 2; Core.group(b, N, t).lib.forEach(p => check(!Mini.caught(Core.place(b, N, p, 1).b, N, t, false), w, 'die Treppe geht doch')); }
  if (s.show) check(Mini.caught(b, N, mk[0], false), w, 'der Stein kann doch entkommen');
  if (s.chase) {
    const good = []; b.forEach((c, i) => { const x = Core.place(b, N, i, 1); if (x && Mini.caught(x.b, N, mk[0], false)) good.push(i); }); check(good.length === 1 && good[0] === P.a, w, 'richtige Anfangszüge: ' + good.map(i => Core.name(N, i)));
    let x = b, m = 0; while (x[mk[0]] && m < 60) { const p = [...Core.group(x, N, mk[0]).lib, ...Array(N * N).keys()].find(i => { const y = Core.place(x, N, i, 1); return y && (!y.b[mk[0]] || Mini.caught(y.b, N, mk[0], false)); }); if (p === undefined) break; x = Core.place(x, N, p, 1).b; m++; if (!x[mk[0]]) break; const f = Mini.flee(x, N, mk[0]); if (f >= 0) x = Core.place(x, N, f, 2).b; } check(!x[mk[0]], w, 'Fang gelingt nicht'); console.log(`  ${w}: gefangen nach ${m} Zügen`);
  }
  if (s.terr || s.count) { const r = Core.score(b, N, [], 6.5); console.log(`  ${w}: schwarz ${r.stones[1]}+${r.land[1]}, weiß ${r.stones[2]}+${r.land[2]}`); }
}); });
{ let w = [0, 0, 0]; for (let g = 0; g < 60; g++) for (const sk of [1, 2]) { const N = 7; let b = Array(49).fill(0), c = 1; for (let m = 0; m < 60; m++) { const i = Mini.capMove(b, N, c, c === 2 ? sk : 2); if (i < 0) break; const x = Core.place(b, N, i, c); b = x.b; if (x.cap.length) { if (c === 1) w[sk]++; break; } c = 3 - c; } } console.log(`Fang-Go: Stufe 2 schlägt Stufe 1 in ${w[1]}/60, Stufe 2 in ${w[2]}/60`); }
console.log(bad ? bad + ' Fehler' : `lessons ok, ${LESSONS.length} Lektionen, ${LESSONS.reduce((a, l) => a + l.steps.length, 0)} Schritte, ${n} Prüfungen`); process.exitCode = bad ? 1 : 0;
