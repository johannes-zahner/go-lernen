/* Go – the rules. No drawing and no texts in here, so it also runs in Node for the tests.
   A game is one plain JSON object S. Core.act(S, c, a) checks and carries out action a of colour c (1 black, 2 white).
   Points are numbers: row * size + column, counted from the top left. */
const Core = (() => {
  const NB = {};
  function nb(n) {                                                        // the neighbours of every point, along the lines
    if (!NB[n]) NB[n] = Array.from({ length: n * n }, (_, i) => { const r = i / n | 0, c = i % n, o = []; if (r) o.push(i - n); if (c) o.push(i - 1); if (c < n - 1) o.push(i + 1); if (r < n - 1) o.push(i + n); return o; });
    return NB[n];
  }
  function group(b, n, i) {                                               // the chain a stone belongs to, and its liberties
    const c = b[i], N = nb(n), seen = new Set([i]), lib = new Set(), st = [i];
    for (let k = 0; k < st.length; k++) for (const j of N[st[k]]) { if (!b[j]) lib.add(j); else if (b[j] === c && !seen.has(j)) { seen.add(j); st.push(j); } }
    return { st, lib: [...lib] };
  }
  function groups(b, n) { const done = new Set(), o = []; b.forEach((c, i) => { if (c && !done.has(i)) { const g = group(b, n, i); g.c = c; g.st.forEach(j => done.add(j)); o.push(g); } }); return o; }
  function place(b, n, i, c) {                                            // the board after the move and what it captured; null if it can't be played
    if (b[i]) return null;
    const x = b.slice(), cap = []; x[i] = c;
    for (const j of nb(n)[i]) if (x[j] === 3 - c) { const g = group(x, n, j); if (!g.lib.length) g.st.forEach(k => { x[k] = 0; cap.push(k); }); }
    if (!cap.length && !group(x, n, i).lib.length) return null;
    return { b: x, cap };
  }
  function hash(b) {                                                      // a short fingerprint of a position (cyrb53)
    let h = 0xdeadbeef, k = 0x41c6ce57;
    for (const v of b) { h = Math.imul(h ^ (v + 7), 2654435761); k = Math.imul(k ^ (v + 7), 1597334677); }
    h = Math.imul(h ^ (h >>> 16), 2246822507) ^ Math.imul(k ^ (k >>> 13), 3266489909); k = Math.imul(k ^ (k >>> 16), 2246822507) ^ Math.imul(h ^ (h >>> 13), 3266489909);
    return 4294967296 * (2097151 & k) + (h >>> 0);
  }
  const lineOf = n => n < 7 ? 1 : n < 13 ? 2 : 3;
  function stars(n) {
    if (n < 7) return n % 2 ? [(n * n - 1) / 2] : [];
    const a = lineOf(n), z = n - 1 - a, m = (n - 1) / 2, at = (r, c) => r * n + c, o = [at(a, z), at(z, a), at(z, z), at(a, a)];
    if (n % 2) { o.push(at(m, m)); if (n > 13) o.push(at(m, a), at(m, z), at(a, m), at(z, m)); }
    return o;
  }
  function handicap(n, k) {                                               // where the stones given in advance are placed
    if (k < 2) return []; const s = stars(n), a = lineOf(n), z = n - 1 - a, m = (n - 1) / 2, side = [m * n + a, m * n + z, a * n + m, z * n + m], mid = m * n + m;
    const o = s.slice(0, Math.min(4, k)); if (k >= 6) o.push(side[0], side[1]); if (k >= 8) o.push(side[2], side[3]); if (k > 4 && k % 2) o.push(mid); return o;
  }
  const maxHc = n => n < 13 ? 5 : 9;
  const KOMI = 6.5;

  function newGame(o) {
    const n = o.n, b = Array(n * n).fill(0), hc = o.hc > 1 ? handicap(n, o.hc) : []; hc.forEach(i => { b[i] = 1; });
    return { v: 1, gid: o.gid, n, komi: hc.length ? 0.5 : KOMI, hc, players: o.players, b, cur: hc.length ? 2 : 1, mv: [], cap: [0, 0, 0], pos: [hash(b)], ph: 'play', dead: [], ok: [0, 0, 0], res: null, id: 0, tag: o.tag || null };
  }
  function why(S, i, c = S.cur) {                                         // why a point can't be played, or '' if it can
    if (S.b[i]) return 'taken'; const r = place(S.b, S.n, i, c); if (!r) return 'suicide';
    return r.cap.length && S.pos.includes(hash(r.b)) ? 'ko' : '';
  }
  function put(S, i, c) { const r = place(S.b, S.n, i, c); S.b = r.b; S.cap[c] += r.cap.length; S.mv.push({ c, i, x: r.cap.length }); S.pos.push(hash(r.b)); S.cur = 3 - c; return r; }
  function rebuild(S, mv) { S.b = Array(S.n * S.n).fill(0); S.hc.forEach(i => { S.b[i] = 1; }); S.cur = S.hc.length ? 2 : 1; S.cap = [0, 0, 0]; S.pos = [hash(S.b)]; S.mv = []; mv.forEach(m => { if (m.i < 0) { S.mv.push({ ...m }); S.cur = 3 - m.c; } else put(S, m.i, m.c); }); }
  function at(S, k) { const x = { n: S.n, hc: S.hc }; rebuild(x, S.mv.slice(0, k)); return x; }           // the position after k moves
  function score(b, n, dead, komi) {                                      // area: living stones plus surrounded land, komi for white
    const x = b.slice(), own = Array(n * n).fill(0), N = nb(n), stones = [0, 0, 0], land = [0, 0, 0]; (dead || []).forEach(i => { x[i] = 0; });
    const seen = new Set();
    x.forEach((c, i) => {
      if (c) { stones[c]++; own[i] = c; return; } if (seen.has(i)) return;
      const q = [i]; let t = 0; seen.add(i);
      for (let k = 0; k < q.length; k++) for (const j of N[q[k]]) { if (x[j]) t |= x[j]; else if (!seen.has(j)) { seen.add(j); q.push(j); } }
      if (t === 1 || t === 2) { land[t] += q.length; q.forEach(j => { own[j] = t; }); }
    });
    const tot = [0, stones[1] + land[1], stones[2] + land[2] + komi]; return { own, stones, land, tot, d: tot[1] - tot[2] };
  }
  function region(b, n, dead, i) {                                        // the empty area around a point; t: 1 black, 2 white, 3 both sides touch it, 0 nobody; wall: the living stones around it
    const x = b.slice(); (dead || []).forEach(k => { x[k] = 0; }); if (x[i]) return null; const q = [i], seen = new Set(q), wall = new Set(); let t = 0;
    for (let k = 0; k < q.length; k++) for (const j of nb(n)[q[k]]) { if (x[j]) { t |= x[j]; wall.add(j); } else if (!seen.has(j)) { seen.add(j); q.push(j); } } return { q, t, wall: [...wall] };
  }
  function act(S, c, a) {
    if (S.ph === 'over') return false; S.id++;
    const no = () => { S.id--; return false; };
    if (a.t === 'resign') { S.ph = 'over'; S.res = { w: 3 - c, by: 'resign' }; return true; }
    if (S.ph === 'play') {
      if (c !== S.cur) return no();
      if (a.t === 'play') { if (!(a.i >= 0 && a.i < S.n * S.n) || why(S, a.i)) return no(); put(S, a.i, c); return true; }
      if (a.t === 'pass') { const l = S.mv[S.mv.length - 1]; S.mv.push({ c, i: -1, x: 0 }); S.cur = 3 - c; if (l && l.i < 0) { S.ph = 'score'; S.dead = []; S.ok = [0, 0, 0]; } return true; }
      return no();
    }
    if (a.t === 'mark') { S.dead = a.d.filter(i => S.b[i]); return true; }                               // the proposal made by the computer
    if (a.t === 'dead') { if (!S.b[a.i]) return no(); const g = group(S.b, S.n, a.i).st, on = S.dead.includes(a.i); S.dead = on ? S.dead.filter(i => !g.includes(i)) : S.dead.concat(g); S.ok = [0, 0, 0]; return true; }
    if (a.t === 'resume') { S.ph = 'play'; S.dead = []; S.ok = [0, 0, 0]; return true; }
    if (a.t === 'ok') { S.ok[c] = 1; if (S.ok[1] && S.ok[2]) { const r = score(S.b, S.n, S.dead, S.komi); S.ph = 'over'; S.res = { w: r.d > 0 ? 1 : 2, by: 'points', d: Math.abs(r.d) }; } return true; }
    return no();
  }
  function undo(S, k) { if (S.ph !== 'play' || !S.mv.length) return false; const id = S.id + 1; rebuild(S, S.mv.slice(0, Math.max(0, S.mv.length - k))); S.id = id; return true; }
  const COLS = 'ABCDEFGHJKLMNOPQRST', name = (n, i) => i < 0 ? '–' : COLS[i % n] + (n - (i / n | 0));
  return { nb, group, groups, place, hash, stars, handicap, maxHc, KOMI, newGame, why, at, score, region, act, undo, name, COLS };
})();
if (typeof module !== 'undefined') module.exports = Core;
