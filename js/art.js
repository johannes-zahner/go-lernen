/* Go – alles Gezeichnete: Brett, Steine, Markierungen. Eine Kreuzung liegt alle 40 Einheiten. */
const Art = (() => {
  const Z = 40, f = n => +n.toFixed(1);
  const defs = `<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>
    <linearGradient id="wood" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#e8c07a"/><stop offset=".55" stop-color="#deb164"/><stop offset="1" stop-color="#d3a251"/></linearGradient>
    <radialGradient id="gB" cx=".36" cy=".3" r=".78"><stop offset="0" stop-color="#6d7276"/><stop offset=".38" stop-color="#34383b"/><stop offset="1" stop-color="#121416"/></radialGradient>
    <radialGradient id="gW" cx=".36" cy=".3" r=".82"><stop offset="0" stop-color="#fff"/><stop offset=".6" stop-color="#f4f3ec"/><stop offset="1" stop-color="#cfccbe"/></radialGradient>
    <g id="s1"><ellipse cx="1.8" cy="3" rx="18.6" ry="18.2" fill="#4a3208" opacity=".34"/><circle r="18.7" fill="url(#gB)"/></g>
    <g id="s2"><ellipse cx="1.8" cy="3" rx="18.6" ry="18.2" fill="#4a3208" opacity=".34"/><circle r="18.7" fill="url(#gW)"/><circle r="18.4" fill="none" stroke="#8f8a78" stroke-width=".7"/></g>
  </defs></svg>`;
  const rnd = s => () => { s = s * 16807 % 2147483647; return s / 2147483647; };
  function plate(n, labels) {                                             // Holz, Maserung, Linien, Sternpunkte, Koordinaten
    const m = labels ? 41 : 30, a = -m, w = (n - 1) * Z + 2 * m, R = rnd(n * 97 + 5); let g = '';
    for (let x = a + 6; x < a + w - 4; x += 5 + R() * 13) { const d = (R() - 0.5) * 9, e = (R() - 0.5) * 9; g += `M${f(x)} ${a + 2}C${f(x + d)} ${f(a + w * 0.3)} ${f(x + e)} ${f(a + w * 0.7)} ${f(x + d - e)} ${a + w - 2}`; }
    let l = ''; for (let i = 1; i < n - 1; i++) l += `M0 ${i * Z}H${(n - 1) * Z}M${i * Z} 0V${(n - 1) * Z}`;
    let o = `<rect x="${a + 3}" y="${a + 9}" width="${w - 2}" height="${w}" rx="5" fill="#2f3a22" opacity=".22"/><rect x="${a}" y="${a + 6}" width="${w}" height="${w}" rx="4" fill="#a87a33"/><rect class="plate" x="${a}" y="${a}" width="${w}" height="${w}" rx="4" fill="url(#wood)"/><path d="${g}" fill="none" stroke="#a9782d" stroke-width="1.1" opacity=".22"/>
      <path d="${l}" stroke="#4a3412" stroke-width="1.15" fill="none"/><rect width="${(n - 1) * Z}" height="${(n - 1) * Z}" fill="none" stroke="#4a3412" stroke-width="2"/><g fill="#4a3412">${Core.stars(n).map(i => `<circle cx="${i % n * Z}" cy="${(i / n | 0) * Z}" r="3.8"/>`).join('')}</g>`;
    if (labels) { o += '<g fill="#5d4214" font-size="13.5" text-anchor="middle">'; for (let i = 0; i < n; i++) o += `<text x="${i * Z}" y="${(n - 1) * Z + 36}">${Core.COLS[i]}</text><text x="-30.5" y="${i * Z + 4.6}">${n - i}</text>`; o += '</g>'; }
    return { svg: o, box: [a - 3, a - 3, w + 8, w + 17] };
  }
  const xy = (n, i) => [i % n * Z, (i / n | 0) * Z], at = (n, i, h, c = '') => { const [x, y] = xy(n, i); return `<g transform="translate(${x} ${y})"${c}>${h}</g>`; };
  const stone = (n, i, c, k = '') => at(n, i, `<use href="#s${c}"${k ? ` class="${k}"` : ''}/>`);
  const land = (n, i, c, s = 1) => at(n, i, `<rect x="${-7 * s}" y="${-7 * s}" width="${14 * s}" height="${14 * s}" rx="1.5" fill="${c === 1 ? '#1d2022' : '#fbfaf4'}" stroke="${c === 1 ? '#fbfaf4' : '#4a3412'}" stroke-width="${c === 1 ? 0.8 : 1.1}"/>`);
  const tint = (n, own) => [1, 2].map(c => `<path d="${own.map((o, i) => { const [x, y] = xy(n, i); return o === c ? `M${x - 20} ${y - 20}h40v40h-40z` : ''; }).join('')}" fill="${c === 1 ? '#15181a' : '#fff'}" fill-opacity="${c === 1 ? 0.4 : 0.58}"/>`).join('');   // ganze Flächen einfärben
  const RED = '#c23121';
  const mark = {
    last: (n, i, c) => at(n, i, `<circle r="8" fill="none" stroke="${c === 1 ? '#fff' : '#1d2022'}" stroke-width="2.4"/>`),
    atari: (n, i) => at(n, i, `<circle r="15.6" fill="none" stroke="${RED}" stroke-width="3.2"/>`),
    hero: (n, i, c) => at(n, i, `<circle r="7" fill="${c === 1 ? '#fff' : '#1d2022'}"/>`),
    spot: (n, i) => at(n, i, `<circle r="9" fill="#fbfaf4" stroke="${RED}" stroke-width="3"/>`),
    tip: (n, i) => at(n, i, `<circle r="15" fill="#2c6b41" fill-opacity=".28" stroke="#2c6b41" stroke-width="3.4" class="tip"/>`),
    lib: (n, i) => at(n, i, `<circle r="8.5" fill="#2c6b41" stroke="#fbfaf4" stroke-width="1.6"/>`),
    pick: (n, i) => at(n, i, '<circle r="14" fill="none" stroke="#fff" stroke-width="6"/><circle r="14" fill="none" stroke="#1f5fa8" stroke-width="3.6"/>'),
    zone: (n, i) => at(n, i, '<rect x="-20" y="-20" width="40" height="40" fill="#2a7ae0" fill-opacity=".42"/>'),
    num: (n, i, t, on) => at(n, i, `<circle r="${on ? 16 : 13}" fill="${on ? '#1f5fa8' : '#e4bb72'}"/><text y="7" font-size="${t > 9 ? 18 : 21}" text-anchor="middle" fill="${on ? '#fff' : '#2b1d05'}">${t}</text>`),
    no: (n, i) => at(n, i, `<path d="M-10-10 10 10M10-10-10 10" stroke="${RED}" stroke-width="5" stroke-linecap="round"/>`),
    dead: (n, i, c) => at(n, i, `<path d="M-7.5-7.5 7.500 7.500M7.500-7.500-7.500 7.500" stroke="${c === 1 ? '#fff' : '#1d2022'}" stroke-width="3" stroke-linecap="round"/>`),
    let: (n, i, t) => at(n, i, `<circle r="13" fill="#e4bb72"/><text y="7" font-size="21" text-anchor="middle" fill="#2b1d05">${t}</text>`),
    key: (n, i) => at(n, i, `<rect x="-19" y="-19" width="38" height="38" rx="5" fill="none" stroke="#1f5fa8" stroke-width="3"/>`),
  };
  const cross = (n, i) => { const [x, y] = xy(n, i), e = (n - 1) * Z; return `<path d="M0 ${y}H${e}M${x} 0V${e}" stroke="#1f5fa8" stroke-width="2.6" opacity=".7"/>`; };
  const icon = c => `<svg viewBox="-21 -21 42 43" aria-hidden="true"><use href="#s${c}"/></svg>`;
  // ein fertiges Bild ohne Bedienung: Startseite und Lektionskarten
  function picture(n, b, o = {}) { const p = plate(n, false), dead = o.dead || []; return `<svg viewBox="${(o.box || p.box).join(' ')}" aria-hidden="true" class="${o.cls || ''}">${p.svg}${o.own ? tint(n, o.own) : ''}${b.map((c, i) => c ? (dead.includes(i) ? `<g opacity=".42">${stone(n, i, c)}</g>` : stone(n, i, c)) : '').join('')}${(o.own || []).map((c, i) => c && (!b[i] || dead.includes(i)) ? land(n, i, c) : '').join('')}</svg>`; }
  return { Z, defs, plate, xy, stone, land, tint, mark, cross, icon, picture };
})();
