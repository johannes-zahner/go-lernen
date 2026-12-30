/* Go – kleine Rechner für das Tutorial: Lässt sich eine Gruppe fangen (Treppe, Netz)? Wohin flieht sie? Und der Gegner beim Fang-Go. */
const Mini = (() => {
  const C = typeof Core !== 'undefined' ? Core : require('./core.js');
  const outs = (b, n, t) => {                                             // was die verfolgte Gruppe tun kann: verlängern oder einen Verfolger schlagen
    const g = C.group(b, n, t), o = new Set(g.lib), c = b[t];
    for (const s of g.st) for (const j of C.nb(n)[s]) if (b[j] === 3 - c) { const h = C.group(b, n, j); if (h.lib.length === 1) o.add(h.lib[0]); }
    return [...o];
  };
  function caught(b, n, t, att, deep = 40, memo = new Map()) {            // att: der Verfolger ist am Zug
    const g = C.group(b, n, t), c = b[t]; if (g.lib.length > 3 || deep < 0) return false; if (att && g.lib.length > 2) return false;
    const key = (att ? 'a' : 'd') + b.join(''); if (memo.has(key)) return memo.get(key); memo.set(key, false); let r;
    if (att) r = g.lib.length === 1 ? !!C.place(b, n, g.lib[0], 3 - c) : g.lib.some(p => { const x = C.place(b, n, p, 3 - c); return x && caught(x.b, n, t, false, deep - 1, memo); });
    else r = (g.lib.length < 2 || caught(b, n, t, true, deep - 1, memo)) && outs(b, n, t).every(p => { const x = C.place(b, n, p, c); return !x || caught(x.b, n, t, true, deep - 1, memo); });
    memo.set(key, r); return r;
  }
  function flee(b, n, t) {                                                // der beste Fluchtzug, oder -1
    const c = b[t], L = outs(b, n, t).map(p => ({ p, x: C.place(b, n, p, c) })).filter(o => o.x); if (!L.length) return -1;
    const free = L.find(o => !caught(o.x.b, n, t, true)); if (free) return free.p;
    return L.sort((a, d) => C.group(d.x.b, n, t).lib.length - C.group(a.x.b, n, t).lib.length)[0].p;
  }
  function capMove(b, n, c, skill, rnd = Math.random) {                   // Fang-Go: wer zuerst schlägt, gewinnt
    const L = []; for (let i = 0; i < n * n; i++) { const x = C.place(b, n, i, c); if (x) L.push({ i, x }); } if (!L.length) return -1;
    const win = L.find(o => o.x.cap.length); if (win) return win.i;
    let best = null, bv = -1e9;
    for (const o of L) {
      let v = rnd() * (skill > 1 ? 1.2 : 5); const G = C.groups(o.x.b, n), mine = C.group(o.x.b, n, o.i);
      for (const g of G) { const k = g.lib.length; if (g.c === c) v -= k === 1 ? 60 : k === 2 ? 5 : 8 / k / k; else v += k === 1 ? 7 : k === 2 ? 4 : 6 / k / k; }
      v += Math.min(mine.lib.length, 5) * 0.8; const r = o.i / n | 0, q = o.i % n; v -= (r === 0 || q === 0 || r === n - 1 || q === n - 1 ? 2.5 : 0) + (Math.abs(r - (n - 1) / 2) + Math.abs(q - (n - 1) / 2)) * 0.25;
      if (skill > 1) for (const g of G) if (g.lib.length < 3) { if (g.c !== c && g.lib.length === 1 && caught(o.x.b, n, g.st[0], false)) v += 30; if (g.c === c && caught(o.x.b, n, g.st[0], true)) v -= 40; }
      if (v > bv) { bv = v; best = o; }
    }
    return best.i;
  }
  return { caught, flee, capMove, outs };
})();
if (typeof module !== 'undefined') module.exports = Mini;
