/* Go – das Tutorial: Übersicht aller Lektionen und die Schritte zum Mitspielen (Inhalte in lessons.js). */
const Learn = (() => {
  let L = null;                                                           // der laufende Schritt
  const prog = () => store.get('learn') || {}, isOk = (l, k) => !!(prog()[l.id] || [])[k], done = l => l.steps.every((_, k) => isOk(l, k)), some = l => l.steps.some((_, k) => isOk(l, k));
  function tick(l, k) { const p = prog(); p[l.id] = p[l.id] || []; p[l.id][k] = 1; store.set('learn', p); }
  const next = () => { const i = LESSONS.findIndex(l => !done(l)); return { i: Math.max(0, i), all: i < 0, done: LESSONS.some(some) }; };
  function parse(s) {
    const n = s.size || s.b.length, b = Array(n * n).fill(0), P = {}, hero = [];
    if (s.b) s.b.forEach((r, y) => [...r].forEach((x, c) => { const i = y * n + c; b[i] = x === 'X' || x === '#' ? 1 : x === 'O' || x === '@' ? 2 : 0; if (x === '#' || x === '@') hero.push(i); if (/[a-w]/.test(x)) P[x] = i; }));
    if (s.set) { s.set.X.forEach(([r, c]) => { b[r * n + c] = 1; }); s.set.O.forEach(([r, c]) => { b[r * n + c] = 2; }); }
    Object.entries(s.pts || {}).forEach(([k, [r, c]]) => { P[k] = r * n + c; }); return { n, b, P, hero };
  }
  function land(b, n, terr) {                                             // wem welche Kreuzung gehört; als Zahl nur Flächen bis zu dieser Größe
    const own = Core.score(b, n, [], 0).own; if (terr === true || terr === 1) return own; const seen = new Set();
    b.forEach((c, i) => { if (c || seen.has(i)) return; const q = [i]; seen.add(i); for (let k = 0; k < q.length; k++) for (const j of Core.nb(n)[q[k]]) if (!b[j] && !seen.has(j)) { seen.add(j); q.push(j); } if (q.length > terr) q.forEach(j => { own[j] = 0; }); }); return own;
  }

  /* ---------- Übersicht ---------- */
  function page() {
    const nx = next(), card = (l, i) => {
      const s = l.steps.find(x => x.b && x.b.join('').match(/[XO#@]/)) || l.steps[0], p = parse(s), d = done(l);
      return `<button class="le panel" data-les="${i}">${`<span class="mini">${Art.picture(p.n, p.b)}</span>`}<span><b><span class="no">${i + 1}.</span> ${l.name}</b><small>${l.sub}</small><span class="pips" role="img" aria-label="${l.steps.filter((_, k) => isOk(l, k)).length} von ${l.steps.length} Schritten geschafft">${l.steps.map((_, k) => `<i class="${isOk(l, k) ? 'on' : ''}"></i>`).join('')}${d ? '<em>Geschafft</em>' : ''}</span></span></button>`;
    };
    S = null; show(`<div class="page"><div id="learn"><header><h2>Go lernen</h2><button class="ib" data-do="home">Zur Startseite</button></header><p class="hint">${nx.all ? 'Du hast alle Lektionen geschafft. Wiederhole, was du möchtest.' : 'Der Reihe nach oder kreuz und quer: Du kannst jede Lektion einzeln öffnen.'}</p>
      ${LGROUPS.map((g, k) => `<h3>${g}</h3><div class="les">${LESSONS.map((l, i) => l.g === k ? card(l, i) : '').join('')}</div>`).join('')}</div></div><div class="foot"><button class="btn" data-les="${nx.i}">${nx.done && !nx.all ? `Weiter mit Lektion ${nx.i + 1}` : 'Mit Lektion 1 beginnen'}</button></div>`, 'learn');
  }

  /* ---------- ein Schritt ---------- */
  function open(li, si) {
    const l = LESSONS[li]; if (si === undefined) { si = l.steps.findIndex((_, k) => !isOk(l, k)); if (si < 0) si = 0; }
    if (UI.screen !== 'lesson' || !L || L.li !== li) { S = null; show(`<div id="game"><div id="area"></div><div id="side"><div id="head"><div id="top"><b>${l.name}<small>Lektion ${li + 1} von ${LESSONS.length}</small></b><button class="ib" data-do="learn">Lektionen</button><button class="ib" data-do="menu">Menü</button></div><nav class="dots" aria-label="Schritte"></nav></div><section id="hand" class="panel"></section></div></div>`, 'lesson'); }
    const s = l.steps[si], p = parse(s); L = { li, si, l, s, ...p, tk: {}, b0: p.b }; UI.hh = 0; $('#area').innerHTML = ''; BD = new Board($('#area'), p.n, { tap, say: i => live(Core.name(L.n, i) + ' ' + ['frei', 'schwarz', 'weiß'][L.b[i]]) }); reset();
  }
  function reset() {
    const s = L.s; L.me = s.c || 1; L.G = Core.newGame({ gid: 'l', n: L.n, players: [null, {}, {}] }); L.G.b = L.b0.slice(); L.G.cur = L.me; L.G.pos = [Core.hash(L.b0)]; if (s.ko) L.G.pos.push(Core.hash(Core.place(L.b0, L.n, L.P[s.ko], L.me).b));
    Object.assign(L, { tk: {}, b: L.G.b, node: s.go, hs: s.h, why: '', hit: new Set(), st: 'open', msg: '', last: -1, tips: [], no: [], busy: false, left: s.free || 0 }); draw(true);
  }
  const later = (f, ms = 620) => { const t = L.tk; L.busy = true; TT = setTimeout(() => { if (UI.screen !== 'lesson' || !L || L.tk !== t) return; L.busy = false; f(); }, ms); };
  function put(i, c) { L.G.cur = c; const ok = Core.act(L.G, c, { t: 'play', i }); if (!ok) return null; L.b = L.G.b; L.last = i; const x = L.G.mv[L.G.mv.length - 1].x; click(1 + x); return { x }; }
  const good = () => { L.st = 'good'; L.msg = L.s.y || ''; tick(L.l, L.si); L.tips = []; draw(); live('Richtig. ' + $('#hand .fb').textContent); };
  const fail = m => { L.st = 'bad'; L.msg = m; L.tips = []; draw(); live($('#hand .fb').textContent); };
  const note = m => { L.msg = m; draw(); live(m); };
  const kind = s => ['all', 'free', 'go', 'chase', 'try', 'ask', 'pass', 'cap', 'match'].find(k => s[k] !== undefined) || 'info';

  const ZONE = {
    corner(i) { const n = L.n, r = i / n | 0, c = i % n, y = Math.min(r, n - 1 - r), x = Math.min(c, n - 1 - c), my = r < n / 2, mx = c < n / 2; return (y === 2 || y === 3) && (x === 2 || x === 3) && !L.b.some((v, j) => v && (j / n | 0) < n / 2 === my && j % n < n / 2 === mx); },
    side(i) { const n = L.n, r = i / n | 0, c = i % n, y = Math.min(r, n - 1 - r), x = Math.min(c, n - 1 - c); return ((y === 2 || y === 3) && x > 5) || ((x === 2 || x === 3) && y > 5); },
    middle(i) { const n = L.n, r = i / n | 0, c = i % n; return r > 1 && r < n - 2 && c > 1 && c < n - 2 && !(Math.min(r, n - 1 - r) === 2 && Math.min(c, n - 1 - c) === 2); },
  };
  function answer() {                                                     // Antwort von Weiß bei freien Zügen
    const E = L.b.map((c, i) => i).filter(i => !L.b[i]); if (L.s.reply === 'corner') return Core.stars(L.n).find(ZONE.corner);
    const m = E.filter(i => Core.nb(L.n)[i].length === 4 && Core.nb(L.n)[i].every(j => !L.b[j])); return (m.length ? m : E)[Math.random() * (m.length || E.length) | 0];
  }
  function tap(i) {
    const s = L.s, k = kind(s); if (L.st !== 'open' || L.busy) return; L.tips = []; L.msg = L.why = '';
    if (k === 'all') {
      const w = [...s.all].map(x => L.P[x]); if (!w.includes(i)) return note(s.no ? s.no : s.libs ? (L.b[i] ? 'Dort liegt schon ein Stein. Freiheiten sind immer leer.' : 'Dieser Punkt ist keine Freiheit der markierten Steine. Er muss über eine Linie direkt daneben liegen.') : s.put ? 'Das ist keine Ecke. Ganz außen, wo sich zwei Randlinien treffen.' : L.b[i] ? 'Dieser Stein lebt, er gehört zur Mauer.' : 'Dort liegt kein Stein.');
      if (L.hit.has(i)) return; L.hit.add(i); if (s.put) put(i, 1); else click(); return L.hit.size === w.length ? good() : draw();
    }
    if (k === 'try') { if (![...s.try].some(x => L.P[x] === i)) return note('Probiere den rot markierten Punkt.'); L.no = [i]; return good(); }
    if (k === 'ask' || k === 'info' || k === 'match') return;
    if (L.b[i]) return note('Dort liegt schon ein Stein.');
    const w = Core.why(Object.assign(L.G, { cur: L.me }), i); if (w) return note(w === 'ko' ? 'Das ist Ko: Diese Stellung gab es gerade erst. Spiele zuerst woanders.' : 'Dort hätte dein Stein keine Freiheit. Das ist verboten.');
    if (k === 'pass') { put(i, L.me); return fail(s.el); }
    if (k === 'free') {
      if (s.zone && !ZONE[s.zone](i)) return note(s.el); put(i, L.me); L.left--; if (!s.reply) return L.left ? draw() : good();
      draw(); return later(() => { put(answer(), 3 - L.me); L.left ? draw() : good(); });
    }
    const m = put(i, L.me);
    if (k === 'cap') {
      if (m.x) return good(); draw(); return later(() => { const p = Mini.capMove(L.b, L.n, 2, s.cap.skill), r = p >= 0 && put(p, 2); if (r && r.x) return fail('Diesmal war Weiß schneller. Achte darauf, dass keiner deiner Steine nur eine Freiheit hat.'); draw(); });
    }
    if (k === 'chase') {
      const t = L.hero[0]; if (!L.b[t]) return good(); const ok = Mini.caught(L.b, L.n, t, false); draw();
      return later(() => { const p = Mini.flee(L.b, L.n, t); if (p >= 0) put(p, 2); if (!ok) return fail('So entkommt Weiß. Überlege, auf welche Seite Weiß nach deinem Zug laufen kann.'); draw(); }, 450);
    }
    const key = Object.keys(L.node).find(x => L.P[x] === i);              // k === 'go'
    if (key) {
      const v = L.node[key]; if (!v.go) return good(); draw(); return later(() => { if (v.w) put(L.P[v.w], 3 - L.me); L.node = v.go; L.hs = v.h || ''; L.msg = v.y || ''; draw(); live(L.msg); });
    }
    const bad = L.node === s.go && Object.entries(s.bad || {}).find(([x]) => L.P[x] === i), v = bad ? bad[1] : null, r = v ? v.w : L.node === s.go ? s.else : null; draw();
    if (r && !L.b[L.P[r]]) return later(() => { put(L.P[r], 3 - L.me); fail((v && v.y) || s.el); }); return fail((v && v.y) || s.el);
  }
  function hint() {
    const s = L.s, k = kind(s); if (L.st !== 'open' || L.busy) return; L.tips = [];
    if (k === 'all') { const x = [...s.all].map(y => L.P[y]).find(i => !L.hit.has(i)); L.tips = [x]; } if (k === 'go') L.tips = Object.keys(L.node).map(x => L.P[x]); if (k === 'try') L.tips = [L.P[s.try[0]]];
    if (k === 'cap') L.tips = [Mini.capMove(L.b, L.n, 1, 2)];
    if (k === 'chase') { const t = L.hero[0], E = [...Core.group(L.b, L.n, t).lib, ...L.b.map((c, i) => i)], p = E.find(i => { const x = Core.place(L.b, L.n, i, 1); return x && (!x.b[t] || Mini.caught(x.b, L.n, t, false)); }); if (p !== undefined) L.tips = [p]; }
    if (k === 'free') { const E = L.b.map((c, i) => i).filter(i => !L.b[i] && (!s.zone || ZONE[s.zone](i))), st = E.filter(i => Core.stars(L.n).includes(i)); L.tips = [(st.length ? st : E)[0]]; }
    L.why = s.libs ? 'Dieser Punkt ist leer und liegt auf einer Linie direkt neben den markierten Steinen. Also ist er eine Freiheit.' : L.hs || '';
    if (k === 'cap' && L.tips[0] >= 0) { const w = Why.tip({ b: L.b, n: L.n, cur: 1 }, { i: L.tips[0] }); if (w && w.kinds[0] !== 'any' && w.kinds[0] !== 'open') L.why = w.t; }
    if (k === 'chase' && L.tips.length) { const x = Core.place(L.b, L.n, L.tips[0], 1); if (x.cap.length) L.why = 'Das ist die letzte Freiheit. Damit ist Weiß geschlagen.'; else if (L.G.mv.length && Core.group(x.b, L.n, L.hero[0]).lib.length === 1) L.why = 'Damit steht Weiß wieder im Atari und muss weiterlaufen, ohne mehr Luft zu bekommen.'; }
    draw(); live('Tipp: ' + L.why);
  }
  function draw(still) {
    const s = L.s, k = kind(s), own = s.terr || (s.count && L.st === 'good') ? land(L.b, L.n, s.terr || 1).map((c, i) => s.count || !L.b[i] ? c : 0) : null, open = L.st === 'open';
    const spots = open && k === 'try' ? [...s.try].map(x => L.P[x]) : [], hits = k === 'all' && !s.put ? [...L.hit] : [], lab = {}; [...(s.lab || '')].forEach(x => { const i = L.P[x]; if (!L.b[i]) lab[i] = x.toUpperCase(); });
    BD.draw({ b: L.b, still, last: L.last, turn: open && !L.busy && !['ask', 'info', 'match', 'pass'].includes(k) && !(k === 'all' && !s.put) ? L.me : 0, own, spots, libs: hits.filter(i => !L.b[i]), dead: hits.filter(i => L.b[i]), tips: L.tips, no: L.no, hero: L.hero.filter(i => L.b[i] === L.b0[i]), lab });
    $('.dots').innerHTML = L.l.steps.map((_, i) => `<button data-step="${i}" class="${isOk(L.l, i) ? 'ok' : ''}" ${i === L.si ? 'aria-current="step"' : ''} aria-label="Schritt ${i + 1}${isOk(L.l, i) ? ', geschafft' : ''}"><i></i></button>`).join('');
    $('#hand').innerHTML = panel(k); keep();
  }
  function panel(k) {
    const s = L.s, last = L.si === L.l.steps.length - 1, nl = LESSONS[L.li + 1], go = last ? (nl ? `Nächste Lektion` : 'Alle Lektionen') : 'Weiter';
    const nav = (main, cls = '') => `<button class="btn ${cls}" data-les-do="next">${main}</button>`;
    if (L.st === 'good') return `<div class="tx"><div class="fb good"><b>${k === 'info' ? '' : ['Richtig!', 'Genau!', 'Gut gemacht!'][(L.li + L.si) % 3]}</b>${L.msg}</div>${last ? `<p style="margin-top:12px"><b>${done(L.l) ? 'Lektion geschafft.' : 'Das war der letzte Schritt.'}</b>${nl ? ` Als Nächstes: ${nl.name}.` : ''}</p>` : ''}</div><div class="bts"><button class="btn lt" data-les-do="reset">Nochmal</button>${nav(go)}</div>`;
    if (L.st === 'bad') return `<div class="tx"><div class="fb bad"><b>Noch nicht.</b>${L.msg}</div></div><div class="bts"><button class="btn lt" data-les-do="skip">Überspringen</button><button class="btn" data-les-do="reset">Nochmal versuchen</button></div>`;
    const t = `<div class="tx${L.why ? ' hinted' : ''}"><div>${L.node && L.node !== s.go ? L.msg : s.t}</div>${L.why || (L.msg && !(L.node && L.node !== s.go)) ? `<div class="fb" style="margin-top:10px">${L.why || L.msg}</div>` : ''}</div>`;
    if (k === 'info') return t + `<div class="bts">${nav(go)}</div>`;
    if (k === 'ask') return t + `<div class="bts">${s.ask.map((a, i) => `<button class="btn lt" data-ans="${i}">${a}</button>`).join('')}</div>`;
    if (k === 'match') return t + '<div class="bts"><button class="btn" data-les-do="match">Partie starten</button></div>';
    return t + `<div class="bts"><button class="btn lt" data-les-do="skip">Überspringen</button>${k === 'pass' ? '<button class="btn" data-les-do="pass">Passen</button>' : '<button class="btn lt" data-les-do="hint">Tipp</button>'}</div>`;
  }
  const ACT = {
    next() { if (kind(L.s) === 'info') tick(L.l, L.si); ACT.skip(); }, skip() { if (L.si < L.l.steps.length - 1) open(L.li, L.si + 1); else if (LESSONS[L.li + 1]) open(L.li + 1, 0); else page(); },
    reset() { clearTimeout(TT); reset(); }, hint, pass: () => good(),
    match() { const m = L.s.match; startGame({ n: m.n, hc: m.hc, tag: L.l.id, players: [null, { name: 'Du', cpu: 0 }, { name: 'Computer', cpu: m.lv }] }); },
  };
  function click_(q) {
    let b; if ((b = q('[data-les]'))) return open(+b.dataset.les); if (UI.screen !== 'lesson') return;
    if ((b = q('[data-step]'))) return open(L.li, +b.dataset.step); if ((b = q('[data-les-do]'))) return ACT[b.dataset.lesDo]();
    if ((b = q('[data-ans]'))) return +b.dataset.ans === L.s.r ? good() : fail(L.s.f);
  }
  const finish = id => { const l = LESSONS.find(x => x.id === id); if (l) tick(l, l.steps.length - 1); };
  return { page, open, next, finish, click: click_, get L() { return L; } };
})();

/* ---------- Start ---------- */
$('#defs').innerHTML = Art.defs;
home(); Offline.start();
if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { if (BD) keep(); });
