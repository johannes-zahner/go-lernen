/* Go – das bedienbare Brett. new Board(platz, größe, { tap, hover, sel }) zeichnet sich mit draw({...}) neu und meldet Tipper. */
class Board {
  constructor(host, n, on) {
    Object.assign(this, { host, n, on, b: null, ghost: null, key: -1, down: false, cell: 40 });
    host.innerHTML = `<svg class="bd" tabindex="0" role="application" aria-label="Go-Brett, ${n} mal ${n} Linien. Mit den Pfeiltasten bewegen, mit Enter setzen."><g data-l="plate"></g><g data-l="under"></g><g data-l="stones"></g><g data-l="gone"></g><g data-l="over"></g><g data-l="ghost"></g></svg>`;
    this.svg = host.firstChild; this.l = Object.fromEntries([...this.svg.children].map(g => [g.dataset.l, g])); this.v = {}; this.fit();
    const s = this.svg; s.addEventListener('pointerdown', e => { if (e.button) return; this.down = true; this.touch = e.pointerType !== 'mouse'; try { s.setPointerCapture(e.pointerId); } catch (x) {} this.move(e); });
    s.addEventListener('pointermove', e => { if (this.down || e.pointerType === 'mouse') this.move(e); });
    s.addEventListener('pointerup', e => { if (!this.down) return; this.down = false; const i = this.find(e); this.point(-1); if (i >= 0) { this.key = -1; this.on.tap(i, this.touch); } });
    s.addEventListener('pointercancel', () => { this.down = false; this.point(-1); }); s.addEventListener('pointerleave', () => { if (!this.down) this.point(-1); });
    s.addEventListener('keydown', e => {
      const d = { ArrowUp: -n, ArrowDown: n, ArrowLeft: -1, ArrowRight: 1 }[e.key];
      if (d) { e.preventDefault(); if (this.key < 0) this.key = (n * n - 1) / 2 | 0; else { const k = this.key + d; if (k >= 0 && k < n * n && !(Math.abs(d) === 1 && (k / n | 0) !== (this.key / n | 0))) this.key = k; } this.over(); if (this.on.say) this.on.say(this.key); }
      if ((e.key === 'Enter' || e.key === ' ') && this.key >= 0) { e.preventDefault(); this.on.tap(this.key, false); }
    });
    s.addEventListener('blur', () => { this.key = -1; this.over(); });
  }
  find(e) { const r = this.svg.getBoundingClientRect(), k = this.box[2] / r.width, x = Math.round((this.box[0] + (e.clientX - r.left) * k) / Art.Z), y = Math.round((this.box[1] + (e.clientY - r.top) * k) / Art.Z); return x >= 0 && y >= 0 && x < this.n && y < this.n ? y * this.n + x : -1; }
  move(e) { this.point(this.find(e)); }
  point(i) { if (this.at === i) return; this.at = i; this.shade(); }
  shade() {                                                               // der durchsichtige Stein unter dem Zeiger, beim Tippen mit Fadenkreuz
    const v = this.v, i = this.at >= 0 ? this.at : v.sel >= 0 ? v.sel : -1, ok = i >= 0 && v.turn && !(v.b && v.b[i]);
    this.l.ghost.innerHTML = ok ? (this.touch || v.sel === i ? Art.cross(this.n, i) : '') + `<g opacity="${v.sel === i && this.at < 0 ? 0.8 : 0.55}">${Art.stone(this.n, i, v.turn)}</g>` : '';
  }
  fit() {
    const w = this.host.clientWidth, h = this.host.clientHeight, lab = Set_.get('coords') !== false && Math.min(w, h) / (this.n + 1) > 25; if (!w || !h) return;
    if (lab !== this.lab) { this.lab = lab; const p = Art.plate(this.n, lab); this.box = p.box; this.l.plate.innerHTML = p.svg; this.svg.setAttribute('viewBox', p.box.join(' ')); }
    const s = Math.min(w / this.box[2], h / this.box[3], 2.2); this.cell = s * Art.Z; this.svg.style.width = this.box[2] * s + 'px'; this.svg.style.height = this.box[3] * s + 'px';
  }
  /* v: b, last, turn (Farbe des Schattensteins oder 0), sel, own, soft (Einschätzung −1…1), dead, atari, spots, tips, libs, no, hero, lab, zone (blau hinterlegt), pick (blau umringt), nums (Nummern der Flächen), still (ohne Bewegung) */
  draw(v) {
    const n = this.n, old = v.still ? null : this.b, D = new Set(v.dead || []); this.v = v; if (v.sel === undefined) v.sel = -1;
    this.l.stones.innerHTML = v.b.map((c, i) => c ? (D.has(i) ? `<g opacity=".42">${Art.stone(n, i, c)}</g>` : Art.stone(n, i, c, old && old[i] !== c ? 'new' : '')) : '').join('');
    this.l.gone.innerHTML = old ? old.map((c, i) => c && !v.b[i] ? Art.stone(n, i, c, 'gone') : '').join('') : '';
    this.b = v.b.slice(); this.over(); this.shade();
  }
  over() {
    const v = this.v, n = this.n, M = Art.mark, D = new Set(v.dead || []), o = []; if (!v.b) return; this.l.under.innerHTML = v.own ? Art.tint(n, v.own) : '';
    if (v.own) v.own.forEach((c, i) => { if (c && (!v.b[i] || D.has(i))) o.push(Art.land(n, i, c)); });
    if (v.soft) v.soft.forEach((x, i) => { if (!v.b[i] && Math.abs(x) > 0.2) o.push(Art.land(n, i, x > 0 ? 1 : 2, 0.35 + Math.abs(x) * 0.65)); });
    D.forEach(i => { if (!v.own || !v.own[i]) o.push(M.dead(n, i, v.b[i])); });
    if (v.last >= 0 && v.b[v.last] && !D.has(v.last)) o.push(M.last(n, v.last, v.b[v.last]));
    for (const [k, L] of [['zone', v.zone], ['atari', v.atari], ['hero', v.hero], ['spot', v.spots], ['lib', v.libs], ['tip', v.tips], ['no', v.no], ['pick', v.pick]]) (L || []).forEach(i => o.push(M[k](n, i, v.b[i])));
    if (v.lab) Object.entries(v.lab).forEach(([i, t]) => o.push(M.let(n, +i, t)));
    (v.nums || []).forEach(a => o.push(M.num(n, a.i, a.t, a.on)));
    if (this.key >= 0) o.push(M.key(n, this.key)); this.l.over.innerHTML = o.join('');
  }
}
