/* Go – Startseite, Partie, Dialoge. S ist die laufende Partie (siehe core.js), UI der Zustand der Ansicht. Das Tutorial steht in learn.js. */
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const store = {
  get(k) { try { return JSON.parse(localStorage.getItem('go-' + k)); } catch (e) { return null; } },
  set(k, v) { try { localStorage.setItem('go-' + k, JSON.stringify(v)); } catch (e) {} },
  del(k) { try { localStorage.removeItem('go-' + k); } catch (e) {} },
};
const Set_ = { get: k => { const s = store.get('settings') || {}; return s[k]; }, put(k, v) { const s = store.get('settings') || {}; s[k] = v; store.set('settings', s); } };
const LV = ['', 'Anfänger', 'Leicht', 'Mittel', 'Schwer'], CN = ['', 'Schwarz', 'Weiß'], num = x => String(x).replace('.', ','), N = (n, a, b) => `${n} ${n === 1 ? a : b}`;
let S = null, UI = { screen: 'home' }, BD = null;

/* ---------- der Rechner im Hintergrund: ein Worker aus dem Quelltext der KI, damit es auch per Doppelklick auf index.html geht ---------- */
const Brain = (() => {
  let w = null, own = null, id = 0; const wait = new Map();
  const here = q => new Promise(f => setTimeout(() => { own = own || AIEngine(); f(own.run(q)); }, 30));
  const fail = () => { if (w) w.terminate(); w = false; wait.forEach(o => here(o.q).then(o.f)); wait.clear(); };
  function start() {
    try { w = new Worker(URL.createObjectURL(new Blob([`const E=(${AIEngine})();onmessage=m=>postMessage({id:m.data.id,r:E.run(m.data.q)})`], { type: 'text/javascript' }))); w.onmessage = m => { const o = wait.get(m.data.id); if (o) { wait.delete(m.data.id); o.f(m.data.r); } }; w.onerror = fail; } catch (e) { w = false; }
  }
  return q => { if (w === null) start(); if (!w) return here(q); return new Promise(f => { wait.set(++id, { f, q }); w.postMessage({ id, q }); }); };
})();
function ask(t, more) {                                                   // die Stellung für den Rechner
  const l = S.mv.length, m = k => l >= k ? S.mv[l - k].i : -1, ban = []; if (t === 'move' || t === 'tip') for (let i = 0; i < S.n * S.n; i++) if (!S.b[i] && Core.why(S, i) === 'ko') ban.push(i);
  return Brain({ t, n: S.n, b: S.b, cur: S.cur, last: m(1), last2: m(2), passed: l > 0 && m(1) < 0, komi: S.komi, ban, ...more });
}

/* ---------- Klang ---------- */
let AC = null;
function click(k = 1) {
  if (Set_.get('sound') === false) return;
  try {
    AC = AC || new (window.AudioContext || window.webkitAudioContext)(); if (AC.state === 'suspended') AC.resume();
    for (let j = 0; j < Math.min(k, 4); j++) { const t = AC.currentTime + j * 0.055, n = AC.sampleRate * 0.05 | 0, B = AC.createBuffer(1, n, AC.sampleRate), d = B.getChannelData(0); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.exp(-i / n * 9); const s = AC.createBufferSource(), f = AC.createBiquadFilter(), g = AC.createGain(); s.buffer = B; f.type = 'bandpass'; f.frequency.value = 1500 + Math.random() * 500; f.Q.value = 1.6; g.gain.value = 0.55; s.connect(f).connect(g).connect(AC.destination); s.start(t); }
  } catch (e) {}
}

/* ---------- Grundgerüst ---------- */
let TT = 0, toT = 0, backTo = null;
function show(html, screen) { clearTimeout(TT); $('#toast').hidden = true; UI = { screen, sel: -1 }; BD = null; $('#app').innerHTML = html; window.scrollTo(0, 0); }
function toast(t) { const e = $('#toast'); const a = $('#area'); e.innerHTML = t; e.hidden = false; if (a) { const r = a.getBoundingClientRect(); e.style.top = r.top + 6 + 'px'; e.style.left = r.left + r.width / 2 + 'px'; } else e.style.top = e.style.left = ''; clearTimeout(toT); toT = setTimeout(() => { e.hidden = true; }, 3000); }
const live = t => { $('#live').textContent = t; };
function sheet(html, x = true) { $('#toast').hidden = true; const s = $('#sheet'); if ($('#ov').hidden) backTo = document.activeElement; s.innerHTML = (x ? '<button class="btn lt sm x" data-do="close">Schließen</button>' : '') + html; $('#ov').hidden = false; s.scrollTop = 0; s.focus(); }
function closeSheet() { $('#ov').hidden = true; $('#sheet').innerHTML = ''; if (backTo && backTo.isConnected) backTo.focus(); }

/* ---------- ohne Internet: sw.js legt alles auf dem Gerät ab, hier steht, ob es schon so weit ist ---------- */
const Offline = {
  st: '',
  show() { const e = $('#off'); if (e) e.textContent = this.st; },
  set(t) { this.st = t; this.show(); },
  async start() {
    if (!('serviceWorker' in navigator) || !location.protocol.startsWith('http')) return;
    try {
      if (!navigator.serviceWorker.controller) this.set('Wird für offline gespeichert …');
      await navigator.serviceWorker.register('sw.js'); await navigator.serviceWorker.ready; this.set('Offline spielbar');
      if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});             // der Browser soll die Kopie nicht von sich aus löschen
    } catch (e) { this.set(navigator.serviceWorker.controller ? 'Offline spielbar' : ''); }
  },
};

/* ---------- Startseite ---------- */
const DECO = ['...................', '...................', '...O..X...X.OO.....', '..OX.........OX.X..', '..OX..X......OX....', '...................', '..X...........X....', '...................', '..X................', '.........X......O..', '...................', '................O..', '..O................', '...O.........X..O..', '..OXX.........X.OX.', '..OX.X.......XOOX..', '...OX...O..O..XX...', '...................', '...................'];
function home() {
  S = null; const sv = store.get('save'), can = sv && sv.v === 1 && sv.ph !== 'over', L = Learn.next();
  show(`<div id="home"><div class="deco">${Art.picture(19, DECO.join('').split('').map(x => '.XO'.indexOf(x)))}</div><div class="txt"><h1>Go</h1>
    <div class="bs"><button class="btn" data-do="new">Spielen<span class="sv">Gegen den Computer oder zu zweit</span></button>
    ${can ? `<button class="btn lt" data-do="cont">Partie fortsetzen<span class="sv">${esc(sv.players[1].name)} gegen ${esc(sv.players[2].name)}, ${sv.n}×${sv.n}</span></button>` : ''}
    <button class="btn lt" data-do="learn">Go lernen<span class="sv">${L.done ? (L.all ? 'Alle Lektionen geschafft' : `Weiter mit Lektion ${L.i + 1}: ${LESSONS[L.i].name}`) : '13 kurze Lektionen zum Mitspielen'}</span></button></div>
    <p class="sub"><button class="ib" data-do="rules">Regeln</button><span id="off" role="status"></span></p></div></div>`, 'home'); Offline.show();
}

/* ---------- neue Partie ---------- */
let SET = null;
const HC = () => SET.hc > Core.maxHc(SET.n) ? Core.maxHc(SET.n) : SET.hc;
function setupPage() {
  SET = SET || Object.assign({ vs: 'cpu', lv: 1, me: 1, n: 9, hc: 0, a: '', b: '' }, store.get('setup'));
  const seg = (k, L, name) => `<div class="seg" role="group" aria-label="${name}">${L.map(([v, t]) => `<button data-set="${k}" data-v="${v}" aria-pressed="${String(SET[k]) === String(v)}">${t}</button>`).join('')}</div>`, h = HC();
  show(`<div class="page mid"><div class="panel"><h2>Neue Partie</h2>
    <div class="fld"><b>Gegner</b>${seg('vs', [['cpu', 'Computer'], ['two', 'Zu zweit hier']], 'Gegner')}</div>
    ${SET.vs === 'cpu' ? `<div class="fld"><b>Stärke</b>${seg('lv', [1, 2, 3, 4].map(i => [i, LV[i]]), 'Stärke')}<span class="hint">${['', 'Übersieht viel. Gut für die ersten Partien.', 'Kennt die Grundlagen, macht aber noch Fehler.', 'Bestraft unverbundene Steine.', 'Denkt ein paar Sekunden nach. Auf 9×9 am stärksten.'][SET.lv]}</span></div>
    <div class="fld"><b>Du spielst</b>${seg('me', [[1, 'Schwarz'], [2, 'Weiß'], [0, 'Zufall']], 'Deine Farbe')}</div>` : `<div class="fld"><b>Namen</b><div class="nms"><label>Schwarz<input type="text" id="na" maxlength="14" value="${esc(SET.a)}" placeholder="Schwarz" autocomplete="off"></label><label>Weiß<input type="text" id="nb" maxlength="14" value="${esc(SET.b)}" placeholder="Weiß" autocomplete="off"></label></div></div>`}
    <div class="fld"><b>Brett</b>${seg('n', [[9, '9×9'], [13, '13×13'], [19, '19×19']], 'Brettgröße')}<span class="hint">${{ 9: 'Klein und schnell, etwa 15 Minuten. Ideal zum Lernen.', 13: 'Der Schritt dazwischen, etwa 30 Minuten.', 19: 'Das klassische große Brett. Nimm dir Zeit.' }[SET.n]}</span></div>
    <div class="fld"><b>Vorgabe</b><div class="step"><button data-hc="-1" aria-label="weniger Vorgabe" ${h ? '' : 'disabled'}>−</button><output>${h ? h + ' Steine' : 'keine'}</output><button data-hc="1" aria-label="mehr Vorgabe" ${h < Core.maxHc(SET.n) ? '' : 'disabled'}>+</button></div><span class="hint">${h ? `Schwarz bekommt ${h} Steine Vorsprung, dafür beginnt Weiß.` : 'Ausgeglichene Partie. Weiß bekommt 6,5 Punkte, weil Schwarz beginnt.'}</span></div>
    </div></div><div class="foot"><button class="btn lt" data-do="home">Zurück</button><button class="btn" data-do="start">Partie starten</button></div>`, 'setup');
}
function startGame(o) {
  if (!o) {
    store.set('setup', SET); const me = SET.vs === 'cpu' ? +SET.me || 1 + (Math.random() * 2 | 0) : 0, cpu = { name: 'Computer', cpu: +SET.lv }, you = { name: 'Du', cpu: 0 };
    o = { n: +SET.n, hc: HC(), players: me ? [null, me === 1 ? you : cpu, me === 1 ? cpu : you] : [null, { name: SET.a.trim() || 'Schwarz', cpu: 0 }, { name: SET.b.trim() || 'Weiß', cpu: 0 }] };
  }
  S = Core.newGame({ gid: Date.now().toString(36), ...o }); save(); gamePage();
}
const save = () => { if (S) { if (S.ph === 'over') store.del('save'); else store.set('save', S); } };

/* ---------- die Partie ---------- */
const solo = () => S.players[1].cpu || S.players[2].cpu, mine = () => S.ph === 'play' && !S.players[S.cur].cpu, who = c => solo() ? (S.players[c].cpu ? 'Der Computer' : 'Du') : esc(S.players[c].name);
function gamePage() {
  show(`<div id="game" class="duel"><div id="area"></div><div id="side"><div id="head"><div id="top"><b>${S.tag ? 'Deine erste Partie' : 'Go'}<small>${S.n}×${S.n}${solo() ? `, Stufe ${LV[solo()]}` : ''}${S.hc.length ? `, ${S.hc.length} Steine Vorgabe` : ''}</small></b><button class="ib rl" data-do="rules">Regeln</button><button class="ib" data-do="menu">Menü</button></div><div id="pls"></div></div><section id="hand" class="panel"></section></div></div>`, 'game');
  BD = new Board($('#area'), S.n, { tap, say: i => live(Core.name(S.n, i) + ' ' + ['frei', 'schwarz', 'weiß'][S.b[i]]) }); render(true); BD.fit(); tick();
}
const wantsOk = touch => { const s = Set_.get('confirm'); return s === true || (s !== false && touch && BD.cell < 34); };
function tap(i, touch) {
  if (!S || UI.screen !== 'game') return; if (UI.view !== undefined) return;
  if (S.ph === 'score') { if (UI.busy) return; if (S.b[i] && !UI.ar) { if (Core.act(S, 1, { t: 'dead', i })) { save(); render(); } } else explain(i); return; }
  if (S.ph === 'over') { if (S.res.by === 'points') explain(i); return; }
  if (S.b[i]) { const g = Core.group(S.b, S.n, i); UI.libs = UI.libs && UI.lg === g.st[0] ? null : g.lib; UI.lg = g.st[0]; UI.sel = -1; render(); if (UI.libs) toast(`${N(g.st.length, 'Stein', 'Steine')}, ${N(g.lib.length, 'Freiheit', 'Freiheiten')}`); return; }
  if (!mine()) return;
  const w = Core.why(S, i); if (w) { toast(w === 'ko' ? 'Ko: Diese Stellung gab es gerade schon. Spiele erst woanders.' : 'Selbstmord ist verboten: Der Stein hätte keine Freiheit.'); return; }
  if (wantsOk(touch) && UI.sel !== i) { UI.sel = i; UI.libs = null; render(); return; }
  play(i);
}
function clean() { Object.assign(UI, { ar: null, sel: -1, libs: null, tip: -1, why: null, soft: null, est: null }); }
function play(i) { const c = S.cur; if (!Core.act(S, c, i < 0 ? { t: 'pass' } : { t: 'play', i })) return; clean(); const m = S.mv[S.mv.length - 1]; if (i >= 0) click(1 + m.x); live(`${CN[c]} ${i < 0 ? 'passt' : Core.name(S.n, i)}${m.x ? `, schlägt ${m.x}` : ''}`); after(); }
function after() { save(); render(); if (S.ph === 'score') return judge(); if (S.ph === 'over') return endSheet(); tick(); }
const same = (g, id) => S && S.gid === g && S.id === id && UI.screen === 'game';
function tick() {                                                         // der Computer ist dran
  clearTimeout(TT); if (!S || S.ph !== 'play' || !S.players[S.cur].cpu) return; const g = S.gid, id = S.id, t0 = Date.now();
  ask('move', { lv: S.players[S.cur].cpu }).then(r => { if (!same(g, id)) return; TT = setTimeout(() => { if (same(g, id) && S.ph === 'play') play(r.i >= 0 && Core.why(S, r.i) ? -1 : r.i); }, Math.max(0, 550 - (Date.now() - t0))); });
}
function judge() { UI.busy = true; render(); const g = S.gid, id = S.id; ask('dead').then(r => { if (!same(g, id) || S.ph !== 'score') return; Core.act(S, 1, { t: 'mark', d: r.d }); UI.jd = r.d; UI.busy = false; save(); render(); }); }
function undo() {                                                         // gegen den Computer: bis man selbst wieder dran ist
  let k = 1; const L = S.mv.length; if (solo()) { while (k <= L && S.players[S.mv[L - k].c].cpu) k++; if (k > L) return toast('Es gibt noch keinen Zug von dir.'); } if (!Core.undo(S, k)) return; clean(); save(); render(); tick();
}

const atari = () => Set_.get('atari') === false || S.ph !== 'play' ? [] : Core.groups(S.b, S.n).filter(g => g.lib.length === 1).flatMap(g => g.st);
function render(still) {
  if (!S || UI.screen !== 'game') return; const rv = UI.view !== undefined, x = rv ? Core.at(S, UI.view) : S, l = x.mv[x.mv.length - 1], sc = S.ph !== 'play' && !rv && !UI.busy && !(S.res && S.res.by === 'resign') ? Core.score(S.b, S.n, S.dead, S.komi) : null;
  const ar = sc && UI.ar, g = ar && ar.L[ar.k];                             // die Fläche, die gerade erklärt wird
  $('#pls').innerHTML = [1, 2].map(c => `<div class="pl ${S.ph === 'play' && x.cur === c ? 'on' : ''}">${Art.icon(c)}<div><div class="nm">${esc(S.players[c].name)}</div><div class="st">Geschlagen: ${x.cap[c]}</div></div>${sc ? `<div class="pt" aria-label="Punkte">${num(sc.tot[c])}</div>` : ''}</div>`).join('');
  BD.draw({ b: x.b, still: still || rv, last: l ? l.i : -1, turn: !rv && mine() ? S.cur : 0, sel: UI.sel, own: sc && sc.own, soft: UI.soft, dead: sc ? S.dead : [], atari: rv ? [] : atari(), libs: UI.libs, tips: UI.tip >= 0 ? [UI.tip] : [], pick: g ? g.wall : ar ? ar.s.st : UI.why ? UI.why.st : [], zone: g ? g.q : UI.why ? UI.why.zone : [],
    nums: ar ? ar.L.map((a, k) => ({ i: a.at, t: k + 1, on: k === ar.k })).filter(a => a.on || BD.cell > 23) : [] });
  $('#hand').innerHTML = panel(sc); keep(); if (rv) { const r = $('#rng'); r.oninput = () => { UI.view = +r.value; const y = Core.at(S, UI.view), m = y.mv[y.mv.length - 1]; BD.draw({ b: y.b, still: true, last: m ? m.i : -1, turn: 0 }); $('#rt').textContent = rtext(); }; }
}
// hochkant soll das Brett nicht springen, wenn der Text darunter länger oder kürzer wird
// (nur wenn eine Erklärung aufgeht oder zugeht, bekommt es den Platz, den sie braucht oder frei macht)
function keep() {
  const h = $('#hand'); if (!h || !BD) return; const md = UI.ar ? 'ar' : UI.why ? 'why' : S ? S.ph + !!UI.busy : ''; if (md !== UI.md) { UI.md = md; UI.hh = 0; }
  if (innerWidth > innerHeight) { h.style.minHeight = ''; UI.hh = 0; BD.fit(); return; } h.style.minHeight = ''; UI.hh = Math.max(UI.hh || 0, h.offsetHeight); h.style.minHeight = UI.hh + 'px'; BD.fit();
}
const rtext = () => { const m = S.mv[UI.view - 1]; return `Zug ${UI.view} von ${S.mv.length}${m ? `: ${CN[m.c]} ${m.i < 0 ? 'passt' : Core.name(S.n, m.i)}` : ''}`; };
function sum(r, komi, n, brief) {                                                // die Rechnung in Worten
  const row = (c, k) => `<div>${Art.icon(c)}<span><b>${CN[c]}</b> ${N(r.stones[c], 'Stein', 'Steine')} + ${r.land[c]} umzäunt${k ? ` + ${num(k)} Komi` : ''}</span><strong>${num(r.tot[c])}</strong></div>`, free = n * n - r.stones[1] - r.stones[2] - r.land[1] - r.land[2], w = r.d > 0 ? 1 : 2;
  return `<div class="cnt">${row(1)}${row(2, komi)}${brief ? '' : `<p>${CN[w]} liegt ${num(Math.abs(r.d))} Punkte vorn.${free ? ` ${N(free, 'Kreuzung gehört', 'Kreuzungen gehören')} niemandem.` : ''}</p>`}</div>`;
}
/* ---------- die Abrechnung erklärt: jede Fläche hat eine Nummer, mit „Weiter“ oder durch Antippen kommt man zu ihrer Begründung ---------- */
const byHand = () => S.dead.filter(i => !(UI.jd || S.dead).includes(i));
const areaText = () => { const { L, k, s } = UI.ar, a = L[k] && Why.area(S.b, S.n, L[k], { marked: byHand(), more: S.ph === 'score' }); return a ? { h: `Fläche ${k + 1} von ${L.length} ${a.h}`, t: a.t } : s; };
function toArea(k, s) { const L = UI.ar ? UI.ar.L : Why.areas(S.b, S.n, S.dead); if (!L.length && !s) return; UI.ar = { L, k: s ? -1 : (k + L.length) % L.length, s }; render(true); const a = areaText(); live(`${a.h}. ${a.t.replace(/<[^>]+>/g, '')}`); }
function explain(i) { const k = (UI.ar ? UI.ar.L : Why.areas(S.b, S.n, S.dead)).findIndex(g => g.q.includes(i)); if (k >= 0) toArea(k); else toArea(-1, Why.stones(S.b, S.n, S.dead, i)); }
function areaStep(d) { toArea(UI.ar.k < 0 ? (d > 0 ? 0 : -1) : UI.ar.k + d); const b = $(`[data-do=${d > 0 ? 'anext' : 'aprev'}]`); if (b) b.focus({ preventScroll: true }); }
function result() { const w = S.res.w, you = solo() && !S.players[w].cpu; return { t: solo() ? (you ? 'Du gewinnst!' : 'Der Computer gewinnt.') : `${esc(S.players[w].name)} gewinnt!`, s: S.res.by === 'resign' ? `${CN[3 - w]} hat aufgegeben.` : `${CN[w]} liegt ${num(S.res.d)} Punkte vorn.` }; }
function panel(sc) {
  if (UI.view !== undefined) return `<div class="tx"><h2>Partie ansehen</h2><p id="rt">${rtext()}</p></div><input type="range" id="rng" min="0" max="${S.mv.length}" value="${UI.view}" aria-label="Zugnummer"><div class="bts"><button class="btn lt sm" data-view="-1" aria-label="ein Zug zurück">Zurück</button><button class="btn lt sm" data-view="1" aria-label="ein Zug vor">Vor</button><button class="btn sm" data-do="end">Fertig</button></div>`;
  if (UI.ar && sc) { const a = areaText(); return `<div class="tx"><h2>${a.h}</h2><p>${a.t}</p></div><div class="bts three"><button class="btn lt" data-do="aprev" aria-label="vorige Fläche">Zurück</button><button class="btn lt" data-do="anext" aria-label="nächste Fläche">Weiter</button><button class="btn" data-do="aend">Fertig</button></div>`; }
  if (S.ph === 'over') { const r = result(); return `<div class="tx"><h2>${r.t}</h2><p>${r.s}${sc ? ' Tippe auf eine Fläche, um zu sehen, warum sie wem gehört.' : ''}</p></div><div class="bts"><button class="btn" data-do="end">Ergebnis</button>${sc ? '<button class="btn lt" data-do="areas">Flächen erklären</button>' : ''}<button class="btn lt" data-do="replay">Partie ansehen</button></div>`; }
  if (S.ph === 'score') return UI.busy ? '<div class="tx"><h2>Beide haben gepasst</h2><p>Das Brett wird ausgezählt …</p></div>' : `<div class="tx"><h2>${CN[sc.d > 0 ? 1 : 2]} liegt ${num(Math.abs(sc.d))} Punkte vorn</h2><p>Stimmt das? Tippe auf Steine, die tot sind oder doch leben.<span class="xt"> Dunkel gehört Schwarz, hell gehört Weiß.</span></p></div>${sum(sc, S.komi, S.n, true)}<div class="bts two"><button class="btn" data-do="ok">Stimmt</button><button class="btn lt" data-do="areas">Flächen erklären</button><button class="btn lt" data-do="resume">Weiterspielen</button><button class="btn lt" data-do="count">Zählregeln</button></div>`;
  const l = S.mv[S.mv.length - 1], c = S.cur, cpu = S.players[c].cpu;
  if (UI.sel >= 0) return `<div class="tx"><h2>Auf ${Core.name(S.n, UI.sel)} setzen?</h2><p>Tippe noch einmal auf den Punkt oder auf „Setzen“.</p></div><div class="bts"><button class="btn" data-do="put">Setzen</button><button class="btn lt" data-do="unsel">Abbrechen</button></div>`;
  const h = cpu ? 'Der Computer überlegt …' : solo() ? 'Du bist am Zug' : `${esc(S.players[c].name)} ist am Zug`; let t = '';
  const my = Core.groups(S.b, S.n).filter(g => g.c === c && g.lib.length === 1).reduce((a, g) => a + g.st.length, 0);
  if (UI.est) t = UI.est; else if (UI.why) t = UI.why.t;
  else if (l && l.i < 0) t = `${who(3 - c)} ${who(3 - c) === 'Du' ? 'hast' : 'hat'} gepasst.${cpu ? '' : ' Passt du auch, wird gezählt.'}`;
  else if (!cpu && my && Set_.get('atari') !== false) t = `<span class="warn">Atari!</span> ${my === 1 ? 'Ein Stein von dir ist' : my + ' deiner Steine sind'} in Gefahr.`;
  else if (l && l.x) t = `${CN[l.c]} hat ${N(l.x, 'Stein', 'Steine')} geschlagen.`; else if (l) t = `Letzter Zug: ${CN[l.c]} ${Core.name(S.n, l.i)}`; else t = S.hc.length ? 'Die Vorgabesteine liegen schon. Weiß beginnt.' : 'Schwarz beginnt.';
  if (!solo() && !cpu && my) t = t.replace('von dir ', 'von ' + CN[c] + ' ').replace('deiner Steine', 'Steine von ' + CN[c]);
  const d = cpu || UI.think ? 'disabled' : '';
  return `<div class="tx"><h2>${UI.think || (UI.why ? `Tipp${solo() ? '' : ' für ' + CN[c]}: ${UI.tip < 0 ? 'Passen' : Core.name(S.n, UI.tip)}` : h)}</h2><p>${t}</p></div><div class="bts four"><button class="btn lt sm" data-do="tip" ${d}>Tipp</button><button class="btn lt sm" data-do="lead" ${d}>Wer führt?</button><button class="btn lt sm" data-do="undo" ${S.mv.length ? '' : 'disabled'}>Zurück</button><button class="btn lt sm" data-do="pass" ${cpu ? 'disabled' : ''}>Passen</button></div>`;
}
function endSheet() {
  const r = result(), sc = S.res.by === 'points' ? Core.score(S.b, S.n, S.dead, S.komi) : null; if (S.tag) Learn.finish(S.tag);
  sheet(`<div class="win">${Art.icon(S.res.w)}<div><h2>${r.t}</h2><p>${r.s}</p></div></div>${sc ? sum(sc, S.komi, S.n) : ''}${S.tag ? '<p style="margin-top:14px"><b>Du hast eine ganze Partie Go gespielt.</b> Für die nächste nimm eine Vorgabe weniger oder eine Stufe mehr.</p>' : ''}<div class="bts" style="margin-top:20px"><button class="btn" data-do="again">Noch eine Partie</button>${sc ? '<button class="btn lt" data-do="areas">Flächen erklären</button>' : '<button class="btn lt" data-do="close">Brett ansehen</button>'}<button class="btn lt" data-do="replay">Partie ansehen</button><button class="btn lt" data-do="${S.tag ? 'learn' : 'home'}">${S.tag ? 'Zu den Lektionen' : 'Zur Startseite'}</button></div>`, false);
}

/* ---------- Menü und Regeln ---------- */
const sw = (k, on, L = ['An', 'Aus']) => `<div class="seg"><button data-opt="${k}" data-v="1" aria-pressed="${on}">${L[0]}</button><button data-opt="${k}" data-v="0" aria-pressed="${!on}">${L[1]}</button></div>`;
function menuSheet() {
  const g = UI.screen === 'game', cf = Set_.get('confirm');
  sheet(`<h2>Menü</h2>
    <div class="mrow"><span><b>Töne</b></span>${sw('sound', Set_.get('sound') !== false)}</div>
    <div class="mrow"><span><b>Atari anzeigen</b><small>Ein roter Ring um Steine mit nur einer Freiheit</small></span>${sw('atari', Set_.get('atari') !== false)}</div>
    <div class="mrow"><span><b>Züge bestätigen</b><small>Erst zeigen, dann setzen. Hilft auf großen Brettern gegen Vertippen.</small></span>${sw('confirm', cf === undefined ? !!BD && BD.cell < 34 && matchMedia('(pointer:coarse)').matches : cf)}</div>
    <div class="mrow"><span><b>Buchstaben und Zahlen am Rand</b></span>${sw('coords', Set_.get('coords') !== false)}</div>
    ${g && S.ph === 'play' ? '<div class="mrow"><span><b>Aufgeben</b><small>Die Partie endet sofort, die andere Seite gewinnt.</small></span><button class="btn lt sm" data-do="resign">Aufgeben …</button></div>' : ''}
    <div class="mrow"><span class="hint">${g ? 'Die Partie wird auf diesem Gerät gespeichert.' : 'Dein Fortschritt wird auf diesem Gerät gespeichert.'}</span><button class="btn lt sm" data-do="rules">Regeln</button><button class="btn sm" data-do="home">Zur Startseite</button></div>`);
}
function countSheet() {
  const pic = (rows, dead = []) => { const b = rows.join('').split('').map(x => '.XO'.indexOf(x)), n = rows.length; return Art.picture(n, b, { dead, own: Core.score(b, n, dead, 0).own }); }, sc = S && S.ph !== 'play' && !UI.busy && !(S.res && S.res.by === 'resign') ? Core.score(S.b, S.n, S.dead, S.komi) : null;
  sheet(`<h2>Wie wird gezählt?</h2><p>Deine Punkte sind die Fläche, die du besitzt: <b>deine Steine plus die leeren Kreuzungen, die nur du umzäunst.</b> Mehr zählt nicht, auch keine geschlagenen Steine.</p>
  <div class="how"><div>${pic(['..XO.', '..XO.', '..XO.', '..XO.', '..XO.'])}<p><b>Umzäunt</b>Gehe von einer leeren Kreuzung die Linien entlang. Stößt du nur auf Schwarz oder den Brettrand, gehört die Fläche Schwarz. Hier: 5 Steine + 10 Kreuzungen = 15 Punkte.</p></div>
  <div>${pic(['..XO.', '..XO.', '.X.O.', '.XO..', '.XO..'])}<p><b>Niemandes Land</b>Die Kreuzung in der Mitte berührt beide Farben. Sie bleibt ungefärbt und zählt für niemanden.</p></div>
  <div>${pic(['..XO.', '.OXO.', '..XO.', '..XO.', '..XO.'], [6])}<p><b>Tote Steine</b>Der blasse weiße Stein ist nicht mehr zu retten. Er kommt weg, und seine Kreuzung zählt für Schwarz.</p></div></div>
  <h3>Komi</h3><p>Weil Schwarz anfangen darf, bekommt Weiß 6,5 Punkte dazu, bei Vorgabe nur 0,5. Im ersten Bild steht es also 15 für Schwarz gegen 10 + 6,5 = 16,5 für Weiß: Weiß gewinnt.</p>
  ${sc ? `<h3>In deiner Partie</h3>${sum(sc, S.komi, S.n)}` : ''}`);
}
function rulesSheet() {
  sheet(`<h2>Regeln</h2><p><b>Das Ziel:</b> Am Ende mehr vom Brett besitzen als die andere Seite.</p>
  <h3>Setzen</h3><p>Schwarz beginnt, dann wird abgewechselt. Steine kommen auf freie Kreuzungen und werden nicht mehr verschoben. Statt zu setzen, darf man passen.</p>
  <h3>Schlagen</h3><p>Freie Kreuzungen direkt neben einem Stein sind seine Freiheiten. Entlang der Linien verbundene Steine teilen sie sich. Wer einer Gruppe die letzte Freiheit nimmt, nimmt sie vom Brett.</p>
  <h3>Verbotene Züge</h3><p><b>Selbstmord:</b> Ein Stein darf nicht ohne Freiheit dastehen, außer er schlägt gerade etwas.</p><p><b>Ko:</b> Ein Zug darf keine Stellung wiederholen, die es in der Partie schon gab.</p>
  <h3>Ende und Zählen</h3><p>Passen beide nacheinander, ist Schluss. Steine, die im fremden Gebiet nicht leben können, gelten als tot und kommen weg. Dann zählt jeder seine Steine auf dem Brett und die Kreuzungen, die nur er umzäunt. Weiß bekommt 6,5 Punkte Komi dazu, bei Vorgabe nur 0,5.</p><button class="btn lt sm" data-do="count" style="margin-top:10px">Mit Bildern erklärt</button>
  <h3>Vorgabe</h3><p>Zum Ausgleich legt Schwarz vorab zwei oder mehr Steine auf die markierten Punkte. Dafür macht Weiß den ersten Zug.</p>
  <h3>Gut zu wissen</h3><p>Dieses Spiel zählt nach Fläche (chinesisch). In vielen Vereinen zählt man nach Gebiet (japanisch): nur umzäunte Kreuzungen und Gefangene. Das Ergebnis ist fast immer gleich, höchstens ein Punkt Unterschied.</p>
  <p>Tippe in einer Partie auf einen Stein, um die Freiheiten seiner Gruppe zu sehen.</p>`);
}

/* ---------- Knöpfe ---------- */
const DO = {
  close: closeSheet, rules: rulesSheet, count: countSheet, menu: menuSheet, end() { if (UI.view !== undefined) { delete UI.view; render(true); } endSheet(); },
  home() { closeSheet(); home(); }, new() { setupPage(); }, start() { startGame(); }, cont() { S = store.get('save'); gamePage(); if (S.ph === 'score') judge(); },
  learn() { closeSheet(); Learn.page(); },
  pass() { if (mine()) play(-1); }, undo, put() { if (UI.sel >= 0) play(UI.sel); }, unsel() { UI.sel = -1; render(); },
  tip() { if (!mine()) return; const g = S.gid, id = S.id; UI.think = 'Ich suche einen guten Zug …'; UI.est = UI.why = null; UI.tip = -1; render(); ask('tip').then(r => { if (UI.screen !== 'game') return; UI.think = null; if (same(g, id)) { const q = { b: S.b, n: S.n, cur: S.cur, passed: S.mv.length > 0 && S.mv[S.mv.length - 1].i < 0 }; UI.tip = r.i; UI.why = r.i < 0 ? { t: Why.pass(q, r), st: [], zone: [] } : Why.tip(q, r); UI.soft = null; live(`Tipp: ${r.i < 0 ? 'Passen' : Core.name(S.n, r.i)}. ${UI.why.t}`); } render(); }); },
  areas() { closeSheet(); UI.ar = null; toArea(0); }, anext() { areaStep(1); }, aprev() { areaStep(-1); }, aend() { UI.ar = null; render(true); },
  lead() { if (UI.soft) { UI.soft = UI.est = null; return render(); } const g = S.gid, id = S.id; UI.think = 'Ich schätze den Stand …'; render(); ask('own').then(r => { if (UI.screen !== 'game') return; UI.think = null; if (same(g, id)) { const d = r.own.reduce((a, b) => a + b, 0) - S.komi; UI.soft = r.own; UI.tip = -1; UI.why = null; UI.est = Math.abs(d) < 3 ? 'Es steht ungefähr gleich.' : `${CN[d > 0 ? 1 : 2]} führt mit etwa ${Math.round(Math.abs(d))} Punkten. Das ist nur eine Schätzung.`; } render(); }); },
  resign() { sheet('<h2>Wirklich aufgeben?</h2><p>Die Partie ist dann zu Ende und lässt sich nicht fortsetzen.</p><div class="bts" style="margin-top:18px"><button class="btn" data-do="resign2">Aufgeben</button><button class="btn lt" data-do="close">Weiterspielen</button></div>', false); },
  resign2() { closeSheet(); const c = solo() ? (S.players[1].cpu ? 2 : 1) : S.cur; Core.act(S, c, { t: 'resign' }); clean(); save(); render(); endSheet(); },
  ok() { Core.act(S, 1, { t: 'ok' }); Core.act(S, 2, { t: 'ok' }); after(); }, resume() { Core.act(S, 1, { t: 'resume' }); clean(); after(); },
  replay() { closeSheet(); UI.view = S.mv.length; UI.hh = 0; render(true); },
  again() { closeSheet(); if (S.tag) return setupPage(); const o = { n: S.n, hc: S.hc.length, players: S.players }; startGame(o); },
};
document.addEventListener('click', e => {
  const q = s => e.target.closest(s); let b; if (e.target.id === 'ov') return closeSheet();
  if ((b = q('[data-do]'))) { const f = DO[b.dataset.do]; if (f) f(b); return; }
  if ((b = q('[data-set]'))) { const v = b.dataset.v; SET[b.dataset.set] = /^\d+$/.test(v) ? +v : v; setupPage(); const x = $(`[data-set="${b.dataset.set}"][data-v="${v}"]`); if (x) x.focus({ preventScroll: true }); return; }
  if ((b = q('[data-hc]'))) { let h = HC() + +b.dataset.hc; if (h === 1) h = +b.dataset.hc > 0 ? 2 : 0; SET.hc = h; const d = b.dataset.hc; setupPage(); const x = $(`[data-hc="${d}"]`); if (x) x.focus({ preventScroll: true }); return; }
  if ((b = q('[data-opt]'))) { Set_.put(b.dataset.opt, b.dataset.v === '1'); menuSheet(); if (BD) { BD.lab = null; BD.fit(); if (UI.screen === 'game') render(true); } return; }
  if ((b = q('[data-view]'))) { UI.view = Math.max(0, Math.min(S.mv.length, UI.view + +b.dataset.view)); render(true); return; }
  Learn.click(q);
});
document.addEventListener('input', e => { if (e.target.id === 'na') SET.a = e.target.value; if (e.target.id === 'nb') SET.b = e.target.value; });
document.addEventListener('keydown', e => {
  if (e.key === 'Escape') { if (!$('#ov').hidden) closeSheet(); else if (UI.screen === 'game' && UI.sel >= 0) DO.unsel(); }
  if (e.key === 'Tab' && !$('#ov').hidden) { const L = $$('#sheet button'), a = document.activeElement; if (L.length) { if (e.shiftKey && (a === L[0] || a === $('#sheet'))) { e.preventDefault(); L[L.length - 1].focus(); } else if (!e.shiftKey && a === L[L.length - 1]) { e.preventDefault(); L[0].focus(); } } }
});
window.addEventListener('resize', () => { UI.hh = 0; keep(); });
