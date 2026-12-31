/* Go – the computer player: Monte Carlo tree search with RAVE. AIEngine() needs nothing from outside, because its source text is also what runs in the
   background worker. Colours are 1 black, 2 white. The search uses a board with a border, so points are translated on the way in and out. */
function AIEngine() {
  'use strict';
  let N = 0, W = 0, MAX = 0, D4 = null, D8 = null, PTS = null, LINE = null;
  function size(n) {
    if (N === n) return; N = n; W = n + 1; MAX = W * (n + 2) + 1; D4 = [-W, -1, 1, W]; D8 = [-W, -1, 1, W, -W - 1, -W + 1, W - 1, W + 1];
    PTS = []; LINE = new Uint8Array(MAX); for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) { const p = (r + 1) * W + c + 1; PTS.push(p); LINE[p] = Math.min(r, c, n - 1 - r, n - 1 - c); }
  }
  const inP = i => i < 0 ? 0 : ((i / N | 0) + 1) * W + i % N + 1, outP = p => p ? ((p / W | 0) - 1) * N + p % W - 1 : -1;
  let sd = (Math.random() * 4294967296) >>> 0 || 1;
  const rnd = m => { sd ^= sd << 13; sd ^= sd >>> 17; sd ^= sd << 5; return ((sd >>> 0) * m / 4294967296) | 0; };

  /* ---------- the board: chains with counted pseudo-liberties; one real liberty is left when count * sum of squares = sum² ---------- */
  class Board {
    constructor() { this.col = new Uint8Array(MAX); this.id = new Int16Array(MAX); this.nx = new Int16Array(MAX); this.sz = new Int16Array(MAX); this.pl = new Int16Array(MAX); this.s1 = new Int32Array(MAX); this.s2 = new Float64Array(MAX); this.em = new Int16Array(N * N); this.ei = new Int16Array(MAX); this.ne = 0; this.ko = 0; this.last = 0; this.last2 = 0; }
    clear() { this.col.fill(3); this.id.fill(0); this.pl.fill(0); this.s1.fill(0); this.s2.fill(0); this.ne = 0; for (const p of PTS) { this.col[p] = 0; this.ei[p] = this.ne; this.em[this.ne++] = p; } this.ko = this.last = this.last2 = 0; }
    copy(o) { this.col.set(o.col); this.id.set(o.id); this.nx.set(o.nx); this.sz.set(o.sz); this.pl.set(o.pl); this.s1.set(o.s1); this.s2.set(o.s2); this.em.set(o.em); this.ei.set(o.ei); this.ne = o.ne; this.ko = o.ko; this.last = o.last; this.last2 = o.last2; }
    atari(g) { return this.pl[g] > 0 && this.pl[g] * this.s2[g] === this.s1[g] * this.s1[g]; }
    lib(g) { return this.s1[g] / this.pl[g]; }                            // the last liberty of a chain in atari
    legal(p, c) {
      if (this.col[p] || p === this.ko) return false;
      for (let k = 0; k < 4; k++) { const q = p + D4[k], x = this.col[q]; if (!x) return true; if (x === 3) continue; const a = this.atari(this.id[q]); if (x === c ? !a : a) return true; }
      return false;
    }
    eye(p, c) {
      for (let k = 0; k < 4; k++) { const x = this.col[p + D4[k]]; if (x !== c && x !== 3) return false; }
      let e = 0, b = 0; for (let k = 4; k < 8; k++) { const x = this.col[p + D8[k]]; if (x === 3) b = 1; else if (x === 3 - c) e++; }
      return e + b < 2;
    }
    play(p, c) {
      this.last2 = this.last; this.last = p; this.ko = 0; if (!p) return 0;
      const col = this.col, id = this.id, nx = this.nx, pl = this.pl, s1 = this.s1, s2 = this.s2, sz = this.sz;
      const i = this.ei[p], l = this.em[--this.ne]; this.em[i] = l; this.ei[l] = i;
      col[p] = c; id[p] = p; nx[p] = p; sz[p] = 1; pl[p] = 0; s1[p] = 0; s2[p] = 0; let g = p, cap = 0, cp = 0;
      for (let k = 0; k < 4; k++) { const q = p + D4[k], x = col[q]; if (!x) { pl[g]++; s1[g] += q; s2[g] += q * q; } else if (x !== 3) { const h = id[q]; pl[h]--; s1[h] -= p; s2[h] -= p * p; } }
      for (let k = 0; k < 4; k++) {
        const q = p + D4[k]; if (col[q] !== c) continue; let h = id[q]; if (h === g) continue;
        if (sz[h] > sz[g]) { const t = h; h = g; g = t; }
        let s = h; do { id[s] = g; s = nx[s]; } while (s !== h);
        const t = nx[g]; nx[g] = nx[h]; nx[h] = t; sz[g] += sz[h]; pl[g] += pl[h]; s1[g] += s1[h]; s2[g] += s2[h];
      }
      for (let k = 0; k < 4; k++) { const q = p + D4[k]; if (col[q] === 3 - c && !pl[id[q]]) { cp = q; cap += this.take(id[q]); } }
      if (cap === 1 && sz[g] === 1 && pl[g] === 1) this.ko = cp;
      return cap;
    }
    take(g) {
      const col = this.col, id = this.id, nx = this.nx; let s = g, n = 0; const L = [];
      do { L.push(s); s = nx[s]; } while (s !== g);
      for (const q of L) { col[q] = 0; this.ei[q] = this.ne; this.em[this.ne++] = q; n++; }
      for (const q of L) for (let k = 0; k < 4; k++) { const r = q + D4[k], x = col[r]; if (x === 1 || x === 2) { const h = id[r]; this.pl[h]++; this.s1[h] += q; this.s2[h] += q * q; } }
      return n;
    }
    libsAfter(p, c, lim) {                                                // liberties of the chain that a move would make, counted up to lim
      const L = [], G = []; for (let k = 0; k < 4; k++) { const q = p + D4[k], x = this.col[q]; if (!x) { if (!L.includes(q)) L.push(q); } else if (x === 3 - c) { if (this.atari(this.id[q])) { if (!L.includes(q)) L.push(q); if (this.sz[this.id[q]] > 1) return lim; } } else if (x === c && !G.includes(this.id[q])) G.push(this.id[q]); }
      if (L.length >= lim) return lim;
      for (const g of G) { let s = g; do { for (let k = 0; k < 4; k++) { const q = s + D4[k]; if (!this.col[q] && q !== p && !L.includes(q)) { L.push(q); if (L.length >= lim) return lim; } } s = this.nx[s]; } while (s !== g); }
      return L.length;
    }
    chain(p, c) { let n = 1; const G = []; for (let k = 0; k < 4; k++) { const q = p + D4[k]; if (this.col[q] === c && !G.includes(this.id[q])) { G.push(this.id[q]); n += this.sz[this.id[q]]; } } return n; }
  }

  /* ---------- 3×3 patterns that are worth playing next to the last move (hane, cut, push, edge) ---------- */
  const PAT = (() => {
    // X, O = the two colours (either may be to move), x = not X, o = not O, . = empty, # = edge, ? = anything
    const src = ['XOX...???', 'XO....?.?', 'XO?X..x.?', '.O.X.....', 'XO?O.o?o?', 'XO?O.X???', '?X?O.Oooo', 'OX?o.O???', 'X.?O.?###', 'OX?X.O###', '?X?x.O###', '?XOx.x###', '?OXX.O###'];
    const T = [null, new Uint8Array(65536), new Uint8Array(65536)], ok = { X: [1], O: [2], x: [0, 2, 3], o: [0, 1, 3], '.': [0], '#': [3], '?': [0, 1, 2, 3] };
    const rot = s => [6, 3, 0, 7, 4, 1, 8, 5, 2].map(i => s[i]).join(''), flip = s => [2, 1, 0, 5, 4, 3, 8, 7, 6].map(i => s[i]).join('');
    const all = new Set(); src.forEach(s => { let t = s; for (let k = 0; k < 4; k++) { all.add(t); all.add(flip(t)); t = rot(t); } });
    // index order as in D8: up, left, right, down, up-left, up-right, down-left, down-right
    const O = [1, 3, 5, 7, 0, 2, 6, 8];
    all.forEach(s => { const go = (k, a, b) => { if (k === 8) { T[1][a] = T[2][a] = T[1][b] = T[2][b] = 1; return; } for (const v of ok[s[O[k]]]) go(k + 1, a | v << 2 * k, b | (v === 1 ? 2 : v === 2 ? 1 : v) << 2 * k); }; go(0, 0, 0); });
    return T;
  })();
  const pat = (B, p, c) => { let v = 0; for (let k = 0; k < 8; k++) v |= B.col[p + D8[k]] << 2 * k; return PAT[c][v]; };

  /* ---------- a quick game to the end ---------- */
  const cand = new Int16Array(64);
  function local(B, c) {                                                  // an answer to the last move, or 0
    const l = B.last; if (!l || B.col[l] !== 3 - c) return 0; let n = 0;
    if (B.atari(B.id[l])) { const p = B.lib(B.id[l]); if (B.legal(p, c)) return p; }
    for (let k = 0; k < 4; k++) {                                         // own chains in atari next to it: capture the attacker or run
      const q = l + D4[k]; if (B.col[q] !== c) continue; const g = B.id[q]; if (!B.atari(g)) continue;
      let s = g; do { for (let j = 0; j < 4 && n < 60; j++) { const r = s + D4[j]; if (B.col[r] === 3 - c && B.atari(B.id[r])) { const p = B.lib(B.id[r]); if (B.legal(p, c)) cand[n++] = p; } } s = B.nx[s]; } while (s !== g && n < 60);
      const p = B.lib(g); if (n < 60 && B.legal(p, c) && B.libsAfter(p, c, 2) > 1) cand[n++] = p;
    }
    if (n && rnd(10)) return cand[rnd(n)]; n = 0;
    for (let k = 0; k < 8; k++) { const p = l + D8[k]; if (!B.col[p] && pat(B, p, c) && B.legal(p, c) && B.libsAfter(p, c, 2) > 1) cand[n++] = p; }
    if (n && rnd(10)) return cand[rnd(n)];
    return 0;
  }
  function random(B, c) {
    const n = B.ne; if (!n) return 0; const s = rnd(n);
    for (let k = 0; k < n; k++) { let i = s + k; if (i >= n) i -= n; const p = B.em[i]; if (!B.legal(p, c) || B.eye(p, c)) continue; if (B.libsAfter(p, c, 2) < 2 && (B.chain(p, c) > 2 || rnd(4))) { if (B.chain(p, c) > 5 || rnd(8)) continue; } return p; }
    for (let k = 0; k < n; k++) { const p = B.em[(s + k) % n]; if (B.legal(p, c) && !B.eye(p, c) && B.chain(p, c) < 6) return p; }
    return 0;
  }
  function playout(B, c, seen) {                                    // seen: who was first on a point (for RAVE)
    let pass = B.last ? 0 : 1; const lim = N * N * 2.5;
    for (let m = 0; m < lim && pass < 2; m++) { const p = local(B, c) || random(B, c); if (p) { pass = 0; if (seen && !seen[p]) seen[p] = c; } else pass++; B.play(p, c); c = 3 - c; }
  }
  function count(B, own) {                                                // area for black minus white; own collects who holds each point
    let s = 0; for (const p of PTS) { let x = B.col[p]; if (!x) { let t = 0; for (let k = 0; k < 4; k++) { const y = B.col[p + D4[k]]; if (y !== 3) t |= y || 4; } x = t === 1 ? 1 : t === 2 ? 2 : 0; } if (x) { const v = x === 1 ? 1 : -1; s += v; if (own) own[p] += v; } } return s;
  }

  /* ---------- the search tree ---------- */
  class Node { constructor(m) { this.m = m; this.v = 0; this.w = 0; this.rv = 0; this.rw = 0; this.pv = 0; this.pw = 0; this.k = null; } }
  function near(B, p) { let a = 9; for (const q of [B.last, B.last2]) if (q) { const dr = Math.abs((p / W | 0) - (q / W | 0)), dc = Math.abs(p % W - q % W); a = Math.min(a, dr + dc + Math.max(dr, dc) + (q === B.last ? 0 : 1)); } return a; }
  function lonely(B, p) { const r = p / W | 0, c = p % W; for (let y = Math.max(1, r - 3); y <= Math.min(N, r + 3); y++) for (let x = Math.max(1, c - 3); x <= Math.min(N, c + 3); x++) if (Math.abs(y - r) + Math.abs(x - c) < 4 && B.col[y * W + x]) return false; return true; }
  function expand(B, c, ban) {
    const K = [];
    for (let i = 0; i < B.ne; i++) {
      const p = B.em[i]; if (!B.legal(p, c) || B.eye(p, c) || (ban && ban.has(p))) continue;
      const k = new Node(p); let good = 5, bad = 5; const L = B.libsAfter(p, c, 3);
      let cap = 0, save = 0, hit = 0; for (let j = 0; j < 4; j++) { const q = p + D4[j], x = B.col[q]; if (x !== 1 && x !== 2) continue; const g = B.id[q]; if (B.atari(g)) { if (x === c) save = Math.max(save, B.sz[g]); else cap = Math.max(cap, B.sz[g]); } else if (x !== c && B.pl[g] <= 4) hit = Math.max(hit, 1); }
      if (cap) good += cap > 1 ? 32 : 14; if (save && L > 1) good += save > 1 ? 26 : 12; if (hit && L > 2) good += 4;
      if (L < 2) bad += B.chain(p, c) > 1 ? 24 : 12;
      if (pat(B, p, c)) good += 8;
      const d = near(B, p); if (d < 3) good += 14; else if (d < 5) good += 10; else if (d < 7) good += 4;
      if (LINE[p] < (N < 9 ? 1 : 3) && lonely(B, p)) { if (LINE[p] < 2) bad += 14; else good += 9; }
      k.pv = good + bad; k.pw = good; K.push(k);
    }
    for (let i = K.length - 1; i > 0; i--) { const j = rnd(i + 1), t = K[i]; K[i] = K[j]; K[j] = t; }
    const k = new Node(0); k.pv = 12; k.pw = B.last === 0 && B.last2 !== -1 ? 4 : 1; K.push(k); return K;
  }
  function pick(nd) {
    let b = null, bv = -1;
    for (const k of nd.k) { const v = k.v + k.pv, e = (k.w + k.pw) / v; let u = e; if (k.rv) { const be = k.rv / (k.rv + v + k.rv * v / 2500); u = be * k.rw / k.rv + (1 - be) * e; } if (u > bv) { bv = u; b = k; } }
    return b;
  }
  function load(q) {                                                      // q: { n, b, cur, last, ko, passed, komi, ban }
    size(q.n); const R = new Board(); R.clear(); q.b.forEach((c, i) => { if (c) R.play(inP(i), c); });
    R.last = q.last >= 0 ? inP(q.last) : 0; R.last2 = q.last2 >= 0 ? inP(q.last2) : 0; R.ko = 0; return R;
  }
  function search(q, sims, ms) {
    const R = load(q), own = new Float64Array(MAX), ban = new Set((q.ban || []).map(inP)), root = new Node(0), B = new Board(), seen = new Uint8Array(MAX), t0 = Date.now();
    root.k = expand(R, q.cur, ban); let n = 0;
    for (; n < sims; n++) {
      if ((n & 15) === 0 && Date.now() - t0 > ms) break;
      B.copy(R); seen.fill(0); let c = q.cur, nd = root, pass = q.passed ? 1 : 0; const path = [root], cols = [3 - c];
      while (nd.k && pass < 2) { const k = pick(nd); path.push(k); cols.push(c); if (k.m) { pass = 0; if (!seen[k.m]) seen[k.m] = c; } else pass++; B.play(k.m, c); c = 3 - c; nd = k; if (!nd.k && nd.v >= 2 && path.length < 60) nd.k = expand(B, c, null); }
      if (pass < 2) playout(B, c, seen);
      const s = count(B, own) - q.komi, e = 0.5 + 0.5 * Math.tanh(s / (N * 1.2)), v1 = 0.88 * (s > 0 ? 1 : 0) + 0.12 * e;
      for (let i = 0; i < path.length; i++) {
        const x = path[i], cc = cols[i], v = cc === 1 ? v1 : 1 - v1; x.v++; x.w += v;
        if (x.k && i < path.length) { const me = 3 - cc, r = me === 1 ? v1 : 1 - v1; for (const k of x.k) if (k.m && seen[k.m] === me) { k.rv++; k.rw += r; } }
      }
    }
    return { R, root, own, n, ms: Date.now() - t0 };
  }

  /* ---------- the moves of the four opponents ---------- */
  const LV = [null, [24, 500], [160, 900], [1400, 1800], [60000, 3600]];
  function move(q) {
    const [sims, ms] = q.sims || LV[q.lv], A = search(q, q.sims ? sims : sims * q.n * q.n / 81, ms), { R, root, n } = A, c = q.cur, me = c === 1 ? 1 : -1;
    const K = root.k.slice().sort((a, b) => b.v - a.v), wr = K[0].v ? K[0].w / K[0].v : 0.5, info = { wr, n, ms: A.ms };
    const real = K.filter(k => k.m); if (!real.length) return { i: -1, ...info };
    // from separate quick games: in the search itself a point looks safe just because the right move there is always found
    const m2 = N > 13 ? 120 : 240, own2 = estimate(q, m2).raw, h2 = p => me * own2[p] / m2;
    // at the end: pass or fill a neutral point, unless the move found by the search is really worth something
    const F = finish(R, own2, m2, q.komi), L = K[0].m ? K : real;
    if (q.passed && F.fenced && me * F.d > 0 && !F.dame.some(p => R.legal(p, c) && R.libsAfter(p, c, 2) > 1)) return { i: -1, ...info };
    if (F.closed) {
      const after = p => { const g = after1(R, p, c), o = 3 - c; const A2 = search({ ...q, b: g, cur: o, last: p ? outP(p) : -1, last2: -1, passed: false, ban: [] }, N > 13 ? 160 : 400, 1500), T = A2.root.k.reduce((a, b) => a.v > b.v ? a : b); return 1 - T.w / Math.max(1, T.v); };
      const dame = F.dame.filter(p => R.legal(p, c) && R.libsAfter(p, c, 2) > 1 && !(q.ban || []).includes(outP(p))), alt = dame.length ? dame[rnd(dame.length)] : 0;
      if (!K[0].m || alt === K[0].m || after(alt) >= after(K[0].m) - 0.05) return { i: alt ? outP(alt) : -1, ...info };
    } else if (!K[0].m) return { i: -1, ...info };
    if (q.lv === 1) {                                                     // the beginner often plays the first thing that comes to mind
      const near2 = real.filter(k => near(R, k.m) < 6 && R.libsAfter(k.m, c, 2) > 1 && Math.abs(h2(k.m)) < 0.9), any = real.filter(k => R.libsAfter(k.m, c, 2) > 1 && LINE[k.m] > 0 && Math.abs(h2(k.m)) < 0.9), r = rnd(100);
      if (r < 28 && near2.length) return { i: outP(near2[rnd(near2.length)].m), ...info }; if (r < 42 && any.length) return { i: outP(any[rnd(any.length)].m), ...info };
      const T = L.filter(k => k.m).slice(0, 3); return { i: outP(T[rnd(T.length)].m), ...info };
    }
    if (q.lv === 2 && rnd(100) < 12 && L[1] && L[1].m) return { i: outP(L[1].m), ...info };
    return { i: outP(L[0].m || real[0].m), ...info };
  }
  function estimate(q, n = 300) {                                         // who will hold each point, from n quick games: +1 black, -1 white
    const R = load(q), B = new Board(), raw = new Float64Array(MAX); for (let i = 0; i < n; i++) { B.copy(R); playout(B, i & 1 ? 3 - q.cur : q.cur, null); count(B, raw); } return { raw, own: PTS.map(p => raw[p] / n) };
  }
  // the position as it would be counted: which groups can't live, who surrounds what, and whether everything is fenced in
  function finish(R, own, n, komi) {
    const col = R.col.slice(), D = [], area = (stop, from, seen) => { const Q = [from]; seen.add(from); for (let i = 0; i < Q.length; i++) for (const d of D4) { const r = Q[i] + d; if (col[r] !== 3 && !stop(col[r]) && !seen.has(r)) { seen.add(r); Q.push(r); } } return Q; };
    let sure = true, stones = 0; const live = [0, 0, 0], edge = Q => { let t = 0; for (const p of Q) for (const d of D4) { const x = col[p + d]; if (x === 1 || x === 2) t |= x; } return t; };
    for (const c of [1, 2]) {                                             // room that the other side can't enter: two eyes, or one large one
      const seen = new Set(), s2 = new Set();
      for (const p of PTS) {
        if (R.col[p] !== c || seen.has(p)) continue; const room = area(x => x === 3 - c, p, seen); let eyes = 0; for (const e of room) if (!col[e] && !s2.has(e)) { const Q = area(x => x !== 0, e, s2); if (edge(Q) === c) eyes += Q.length > 6 ? 2 : 1; }
        const done = new Set(); for (const p2 of room) { if (R.col[p2] !== c || done.has(R.id[p2])) continue; done.add(R.id[p2]); const L = []; let s = p2, t = 0; do { L.push(s); t += own[s] * (c === 1 ? 1 : -1) / n; s = R.nx[s]; } while (s !== p2); stones += L.length; if (t / L.length < (eyes > 1 ? -0.4 : 0.3)) { D.push(...L); if (t > 0) sure = false; } else live[c] += L.length; }
      }
    }
    for (const p of D) col[p] = 0; const seen = new Set(), dame = [], full = stones / (N * N); let d = -komi, big = false, closed = sure && full > 0.2 && (full > 0.5 || (live[1] > 4 && live[2] > 4));
    for (const p of PTS) { if (col[p]) { d += col[p] === 1 ? 1 : -1; continue; } if (seen.has(p)) continue; const Q = area(x => x !== 0, p, seen), t = edge(Q); if (Q.length > N * N * 0.36) big = true; if (t === 1) d += Q.length; else if (t === 2) d -= Q.length; else { if (Q.length > 4) closed = false; dame.push(...Q.filter(x => !R.col[x])); } }
    return { dead: D, d, fenced: closed, closed: closed && !big, dame };
  }
  function after1(R, p, c) { const B = new Board(); B.copy(R); if (p) B.play(p, c); return PTS.map(x => B.col[x]); }
  function dead(q) { const n = q.n > 13 ? 200 : 400, E = estimate(q, n); return finish(load(q), E.raw, n, q.komi).dead.map(outP); }
  // a suggestion with what is needed to explain it: who will hold each point if you play there (a), and if the other side does (b)
  function tip(q) {
    const r = move({ ...q, lv: 3 }), R = load(q), c = q.cur, o = 3 - c;
    if (r.i < 0) { const n = q.n > 13 ? 200 : 400, F = finish(R, estimate(q, n).raw, n, q.komi); return { ...r, closed: F.fenced, d: c === 1 ? F.d : -F.d }; }
    const p = inP(r.i), sims = 1200 * Math.max(1, q.n * q.n / 169), look = (b, cur) => { const A = search({ ...q, b, cur, last: r.i, last2: -1, passed: false, ban: [] }, sims, 700); return PTS.map(x => A.own[x] / A.n); };
    return { ...r, a: look(after1(R, p, c), o), b: R.legal(p, o) ? look(after1(R, p, o), c) : look(q.b, o) };
  }
  function run(q) { return q.t === 'move' ? move(q) : q.t === 'tip' ? tip(q) : q.t === 'dead' ? { d: dead(q) } : { own: estimate(q, q.n > 13 ? 200 : 400).own }; }
  return { run, move, tip, estimate, dead, search, load, Board, size, inP, outP, playout, count };
}
if (typeof module !== 'undefined') module.exports = AIEngine;
