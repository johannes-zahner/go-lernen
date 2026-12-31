/* Go – Begründungen in Worten: warum ein Tipp gut ist und warum eine Fläche am Ende wem gehört. Hier wird nur gerechnet und formuliert, nichts gezeichnet.
   Ein Grund wird nur genannt, wenn er auf dem Brett nachgerechnet ist (schlagen, Atari, verbinden …) oder wenn der Computer ihn beim Vergleich
   „du spielst zuerst hier“ gegen „der Gegner spielt zuerst hier“ deutlich gesehen hat (Leben und Tod, Land). */
const Why = (() => {
  const C = typeof Core !== 'undefined' ? Core : require('./core.js'), M = typeof Mini !== 'undefined' ? Mini : require('./mini.js');
  const CN = ['', 'Schwarz', 'Weiß'], AD = ['', 'schwarz', 'weiß'], one = (L, a, b) => L === 1 ? a : b;
  const mean = (L, v) => L.reduce((a, i) => a + v[i], 0) / (L.length || 1);
  function where(n, L) {                                                  // „oben links“, „unten“, „in der Mitte“
    const y = L.reduce((a, i) => a + (i / n | 0), 0) / L.length / (n - 1), x = L.reduce((a, i) => a + i % n, 0) / L.length / (n - 1);
    return [y < 0.36 ? 'oben' : y > 0.64 ? 'unten' : '', x < 0.36 ? 'links' : x > 0.64 ? 'rechts' : ''].filter(Boolean).join(' ') || 'in der Mitte';
  }

  // ist die Gruppe auf t verloren, obwohl ihre Seite am Zug ist? Anders als in mini.js zählt hier jede Antwort in der Nähe, nicht nur Weglaufen und Schlagen
  function doomed(b, n, t) {
    if (!M.caught(b, n, t, false)) return false; const S = C.group(b, n, t).st, near = p => S.some(s => Math.abs((s / n | 0) - (p / n | 0)) + Math.abs(s % n - p % n) < 6);
    return b.every((v, p) => { const y = !v && (n < 10 || near(p)) && C.place(b, n, p, b[t]); return !y || M.caught(y.b, n, t, true); });
  }

  /* ---------- warum dieser Zug? q: { b, n, cur }, r: { i, a, b } – a und b sagen für jede Kreuzung, wem sie am Ende gehört (1 Schwarz … −1 Weiß),
     wenn du hier spielst (a) oder der Gegner (b). Ohne a und b zählt nur, was sich nachrechnen lässt.
     Zurück kommen der Text, die Steine und die leeren Kreuzungen, um die es geht. ---------- */
  function tip(q, r) {
    const { b, n, cur: c } = q, i = r.i, e = 3 - c, E = CN[e], R = [], x = C.place(b, n, i, c); if (!x) return null;
    const me = c === 1 ? 1 : -1, ev = !!(r.a && r.b), A = ev && r.a.map(v => v * me), B = ev && r.b.map(v => v * me);
    const G = C.groups(b, n), my = G.filter(g => g.c === c), en = G.filter(g => g.c === e && b[g.st[0]] && x.b[g.st[0]]), flat = L => L.flatMap(g => g.st);
    const add = (kind, w, t, st, zone) => R.push({ kind, w, t, st: st || [], zone: zone || [] }), mine = C.group(x.b, n, i), next = g => g.st.some(s => C.nb(n)[i].includes(s));
    const loose = L => L.some((g, k) => L.some((h, j) => j > k && !g.lib.some(p => p !== i && h.lib.includes(p))));     // hängen nur über diesen Punkt zusammen
    const yours = k => one(k, 'deinen Stein', `deine ${k} Steine`), foes = k => one(k, `einen ${AD[e]}en Stein`, `${k} ${AD[e]}e Steine`), theirs = k => one(k, `Der ${AD[e]}e Stein`, `Die ${k} ${AD[e]}en Steine`);

    // schlagen und retten
    const freed = flat(my.filter(g => g.lib.length === 1 && C.group(x.b, n, g.st[0]).lib.length > 1 && !M.caught(x.b, n, g.st[0], true))), k = x.cap.length, f = freed.length;
    const held = flat(my.filter(g => g.lib.length === 2 && M.caught(b, n, g.st[0], true) && !M.caught(x.b, n, g.st[0], true) && g.lib.some(p => { const y = C.place(b, n, p, e); return y && doomed(y.b, n, g.st[0]); }) && (!ev || mean(g.st, A) > 0))), h = held.length;
    if (k) add('cap', 99, `Der Zug schlägt ${foes(k)}${f ? ` und rettet ${yours(f)} aus dem Atari` : h ? ` und schützt damit ${yours(h)}` : ''}.`, x.cap.concat(f ? freed : held));      // geschlagen wird immer zuerst genannt
    else if (f) add('save', 26 + 4 * f, `${one(f, 'Dein Stein steht', `Deine ${f} Steine stehen`)} im Atari. Danach ${one(f, 'hat er', 'haben sie')} ${C.group(x.b, n, freed[0]).lib.length} Freiheiten statt einer.`, freed);
    if (h && (f || !k)) add('hold', 18 + 4 * h, `Der Zug schützt ${yours(h)}. Lässt du ihn aus, kann ${E} ${one(h, 'ihn', 'sie')} fangen.`, held);

    // angreifen: nur was vorher noch entkommen wäre
    const open = en.filter(g => !M.caught(b, n, g.st[0], false)), at = open.filter(g => g.lib.length > 1 && C.group(x.b, n, g.st[0]).lib.length === 1);
    const lost = open.filter(g => (!ev || mean(g.st, A) > 0.3) && doomed(x.b, n, g.st[0])), risk = open.filter(g => !lost.includes(g) && !at.includes(g) && M.caught(x.b, n, g.st[0], false)), both = at.length > 1 && !b.some((v, p) => { const y = C.place(x.b, n, p, e); return y && at.every(g => { const z = C.group(y.b, n, g.st[0]); return z.lib.length > 1; }); });
    if (both) add('double', 24 + 3 * flat(at).length, `Doppel-Atari: ${E} kann nicht ${at.length === 2 ? 'beide' : `alle ${at.length}`} Gruppen retten.`, flat(at));
    else if (lost.length) { const L = flat(lost), m = L.length; add('trap', 20 + 4 * m, `${theirs(m)} ${one(m, 'sitzt', 'sitzen')} in der Falle: Was ${E} auch tut, du kannst ${one(m, 'ihn', 'sie')} schlagen.`, L); }
    else if (at.length) { const L = flat(at), m = L.length; add('atari', 11 + 2 * m, `Der Zug setzt ${foes(m)} ins Atari. ${E} muss reagieren, sonst schlägst du ${one(m, 'ihn', 'sie')}.`, L); }
    else if (risk.length) { const L = flat(risk), m = L.length; add('threat', 9 + 2 * m, `Der Zug bedroht ${foes(m)}: Ohne gute Antwort fängst du ${one(m, 'ihn', 'sie')}.`, L); }

    // verbinden und schneiden
    const mj = my.filter(next), ej = en.filter(next), y = C.place(b, n, i, e), cutters = y && !M.caught(y.b, n, i, true);
    if (mj.length > 1 && loose(mj) && cutters && mine.lib.length > 1 && (!ev || mean(flat(mj), A) > 0)) add('join', 13 + Math.min(8, flat(mj).length), `Der Stein macht aus ${mj.length === 2 ? 'zwei' : mj.length} Gruppen eine Kette. Sonst könnte ${E} hier schneiden.`, flat(mj));
    if (ej.length > 1 && !both && !lost.length && loose(ej) && !M.caught(x.b, n, i, true) && (!ev || ej.filter(g => mean(g.st, B) < 0).length > 1)) add('cut', 12 + Math.min(8, flat(ej).length), `Der Stein trennt ${ej.length === 2 ? 'zwei' : ej.length} ${AD[e]}e Gruppen. Einzeln sind sie schwächer.`, flat(ej));

    // Leben und Tod, Land: was sich ändert, je nachdem, wer hier zuerst spielt
    const stones = b.filter(Boolean).length; let zone = [], value = '';
    if (ev) {
      const said = new Set(R.flatMap(o => o.st)), life = flat(my.filter(g => { const a = mean(g.st, A), z = mean(g.st, B); return a > 0.25 && z < 0 && a - z > 0.6; })), kill = flat(en.filter(g => { const a = mean(g.st, A), z = mean(g.st, B); return a > 0.1 && z < -0.25 && a - z > 0.6; }));
      if (life.length && !life.some(s => said.has(s))) add('life', 19 + 3 * life.length, `Leben und Tod: Spielt ${E} zuerst hier, ${one(life.length, 'ist dein Stein', `sind deine ${life.length} Steine`)} kaum noch zu retten.`, life);
      if (kill.length && !kill.some(s => said.has(s))) add('kill', 18 + 3 * kill.length, `Leben und Tod: Nach deinem Zug ${one(kill.length, `ist der ${AD[e]}e Stein`, `sind die ${kill.length} ${AD[e]}en Steine`)} kaum noch zu retten.`, kill);
      zone = b.map((v, j) => j).filter(j => !b[j] && j !== i && A[j] - B[j] > 0.35); const worth = A.reduce((s, v, j) => s + v - B[j], 0), a = mean(zone, A), z = mean(zone, B), w = zone.length ? where(n, zone) : '';
      if (worth >= 3 && stones > n) value = ` Der Zug ist etwa ${Math.round(worth)} Punkte wert.`;
      if (zone.length > 1) add('land', 6 + Math.min(14, zone.length), (a > 0.25 && z < -0.25 ? `Um das Land ${w} streiten beide. Mit diesem Zug bekommst du es, sonst ${E}.` : a > 0.25 ? `Der Zug sichert dir Land ${w}.` : z < -0.25 ? `Der Zug hindert ${E} daran, ${w} Land zu umzäunen.` : `Der Zug verbessert deine Aussichten auf das Land ${w}.`), [], zone);
    }

    // die ersten Züge
    const row = i / n | 0, col = i % n, dy = Math.min(row, n - 1 - row), dx = Math.min(col, n - 1 - col);
    if (stones < n * n * 0.1) {
      const L = b.map((v, j) => j).filter(j => b[j] && ((j / n | 0) * 2 < n - 1) === (row * 2 < n - 1) && (j % n * 2 < n - 1) === (col * 2 < n - 1)), hue = L.reduce((t, j) => t | b[j], 0), far = Math.min(4, (n - 1) / 2 - 1);
      if (dy > 1 && dx > 1 && dy <= far && dx <= far) {
        if (!L.length) add('open', 17, 'Diese Ecke ist noch frei. Hier brauchst du die wenigsten Steine für einen Zaun, denn der Rand übernimmt zwei Seiten.');
        else if (hue === c) add('open', 14, 'Hier steht schon ein Stein von dir. Zusammen machen sie die Ecke zu deinem Land.', L);
        else if (hue === e) add('open', 14, `${E} hat diese Ecke noch nicht sicher. Dein Stein macht ${E} das Land dort streitig.`, L);
      } else if (n < 13 && dy > 2 && dx > 2) add('open', 14, 'Auf dem kleinen Brett wirkt ein Stein nahe der Mitte in alle Richtungen.');
      else if (n > 9 && Math.min(dx, dy) > 1 && Math.min(dx, dy) < 5) add('open', 10, 'An der Seite hilft dir der Rand beim Umzäunen, und hier ist noch viel Platz.');
    }
    const g = C.region(b, n, [], i);
    if (!R.length && g.t === 3 && g.q.length < 5) add('dame', 1, 'Diese Kreuzung gehört noch niemandem. Dein Stein macht daraus einen Punkt für dich.');
    if (!R.length) {                                                      // kleine Vorteile: dem Gegner Luft nehmen, selbst Luft bekommen
      const p = ej.map(g => ({ g, l: C.group(x.b, n, g.st[0]).lib.length })).filter(o => o.l < 5 && o.l < o.g.lib.length).sort((a, z) => a.l - z.l)[0], o = mj.filter(g => mine.lib.length > g.lib.length).sort((a, z) => a.lib.length - z.lib.length)[0];
      if (p) { const m = p.g.st.length; add('press', 4, `Der Zug nimmt ${one(m, `dem ${AD[e]}en Stein`, `${m} ${AD[e]}en Steinen`)} Luft: ${one(m, 'Er hat', 'Sie haben')} nur noch ${p.l} Freiheiten.`, p.g.st); }
      if (o && o.lib.length < 5) add('air', 3, `Der Zug gibt ${one(o.st.length, 'deinem Stein', `deinen ${o.st.length} Steinen`)} mehr Luft: ${mine.lib.length} statt ${o.lib.length} Freiheiten.`, o.st);
    }
    if (!R.length) add('any', 0, 'Der Computer hat viele Fortsetzungen durchgespielt. Nach diesem Zug ging es am häufigsten gut für dich aus.');
    R.sort((a, z) => z.w - a.w); const S = [R[0]], z = R.find(o => o !== R[0] && o.t.length + R[0].t.length < 125 && !(o.kind === 'open' || R[0].kind === 'open' && o.kind === 'land')); if (z) S.push(z);
    let t = S.map(o => o.t).join(' Außerdem: '); if (t.length < 110) t += value;                                              // kurz genug für ein kleines Telefon
    return { t, st: [...new Set(S.flatMap(o => o.st))].filter(j => b[j]), zone: S.flatMap(o => o.zone), kinds: S.map(o => o.kind) };
  }
  function pass(q, r) {                                                   // r: closed – alle Grenzen sind zu, d – so viele Punkte liegt man dann vorn
    const E = CN[3 - q.cur]; if (!r.closed) return 'Der Computer findet keinen Zug mehr, der dir etwas einbringt.';
    return `Alle Grenzen sind geschlossen. In deinem eigenen Land bringt ein Stein nichts dazu, im Land von ${E} würde er geschlagen.${q.passed && r.d > 0 ? ` ${E} hat schon gepasst, und du liegst vorn.` : ''}`;
  }

  /* ---------- die Abrechnung: jede Fläche mit Nummer, Besitzer und Begründung ---------- */
  function areas(b, n, dead) {                                            // erst die Flächen mit Besitzer, die größten zuerst, dann Niemandsland
    const seen = new Set(), D = new Set(dead), L = [];
    b.forEach((v, i) => {
      if (seen.has(i) || (v && !D.has(i))) return; const g = C.region(b, n, dead, i); g.q.forEach(j => seen.add(j)); g.dead = g.q.filter(j => b[j]); g.own = g.t === 1 || g.t === 2 ? g.t : 0;
      const free = g.q.filter(j => !b[j]), P = free.length ? free : g.q, y = P.reduce((a, j) => a + (j / n | 0), 0) / P.length, x = P.reduce((a, j) => a + j % n, 0) / P.length, d = j => ((j / n | 0) - y) ** 2 + (j % n - x) ** 2; g.at = P.reduce((a, j) => d(j) < d(a) ? j : a); L.push(g);
    });
    return L.sort((a, z) => !a.own - !z.own || z.q.length - a.q.length || a.at - z.at);
  }
  function area(b, n, g, o = {}) {                                        // o: marked – Steine, die nicht der Computer, sondern die Spieler für tot erklärt haben, more – man kann noch weiterspielen
    const k = g.q.length, c = g.own, e = 3 - c, rim = g.q.some(i => C.nb(n)[i].length < 4);
    if (!g.t) return { h: 'gehört niemandem', t: 'Kein lebender Stein grenzt an diese Fläche. Sie zählt für keine Seite.' };
    if (!c) return { h: 'gehört niemandem', t: `<b>${one(k, 'Eine Kreuzung', k + ' Kreuzungen')}, 0 Punkte.</b> Auf den Linien kommt man von hier zu schwarzen <b>und</b> weißen Steinen (blau). Niemand hat sie allein umzäunt.${o.more && k > 4 ? ' Mit „Weiterspielen“ lässt sich die Grenze noch schließen.' : ''}` };
    let t = `<b>${one(k, 'Eine Kreuzung, 1 Punkt.', `${k} Kreuzungen, ${k} Punkte.`)}</b> Auf den Linien kommt man von hier nur zu ${AD[c]}en Steinen (blau)${rim ? ' oder an den Rand' : ''}.`;
    const foe = g.dead.filter(i => b[i] === e), own = g.dead.length - foe.length, m = foe.length, by = foe.some(i => (o.marked || []).includes(i));
    if (m) t += by ? ` ${one(m, `Der blasse ${AD[e]}e Stein wurde`, `Blasse ${AD[e]}e Steine darin wurden`)} von Hand als tot markiert und ${one(m, 'zählt', 'zählen')} nicht.`
      : ` ${one(m, `Der blasse ${AD[e]}e Stein ist tot`, `Die ${m} blassen ${AD[e]}en Steine sind tot`)}: eingeschlossen, ohne Platz für zwei Augen.`;
    if (own) t += ` ${one(own, `Der blasse ${AD[c]}e Stein gilt`, `${own} blasse ${AD[c]}e Steine gelten`)} auch als tot, die Fläche bleibt trotzdem bei ${CN[c]}.`;
    return { h: `gehört ${CN[c]}`, t };
  }
  function stones(b, n, dead, i) {                                        // eine lebende Kette
    const c = b[i], g = C.group(b, n, i), k = g.st.length, L = areas(b, n, dead).filter(a => a.own === c && a.wall.some(j => g.st.includes(j))).length;
    return { st: g.st, h: `${one(k, 'Ein Stein', k + ' Steine')} von ${CN[c]}`, t: `<b>${one(k, '1 Punkt', k + ' Punkte')}.</b> Jeder lebende Stein zählt selbst einen Punkt, zusätzlich zum umzäunten Land.${L ? ` ${one(k, 'Er grenzt', 'Sie grenzen')} an ${one(L, 'eine eigene Fläche', L + ' eigene Flächen')}.` : ''}` };
  }
  return { tip, pass, areas, area, stones, where };
})();
if (typeof module !== 'undefined') module.exports = Why;
