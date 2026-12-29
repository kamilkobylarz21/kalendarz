// Animacje techniki ćwiczeń. Każde ćwiczenie to funkcja u -> pozycja, gdzie 0 = mięsień rozciągnięty, 1 = napięty.
// Tempo z planu, np. 2011: opuszczanie 2 s, pauza w rozciągnięciu 0 s, wysiłek 1 s, zatrzymanie w napięciu 1 s.
window.Technika = (() => {
  const L = { tor: 74, ua: 40, fa: 38, th: 58, sh: 56 };
  const rad = Math.PI / 180, f = x => Math.round(x * 10) / 10, mix = (a, b, u) => a + (b - a) * u;
  const go = (p, len, deg) => [p[0] + len * Math.cos(deg * rad), p[1] + len * Math.sin(deg * rad)];
  const mp = (a, b, u) => [mix(a[0], b[0], u), mix(a[1], b[1], u)], add = (p, x, y) => [p[0] + x, p[1] + y];
  // Kinematyka odwrotna: położenie łokcia albo kolana między a i b; side wybiera stronę zgięcia.
  const ik = (a, b, l1, l2, side) => {
    const dx = b[0] - a[0], dy = b[1] - a[1], d = Math.min(Math.hypot(dx, dy) || .01, l1 + l2 - .01), x = (l1 * l1 - l2 * l2 + d * d) / (2 * d), h = Math.sqrt(Math.max(0, l1 * l1 - x * x)), ux = dx / Math.hypot(dx, dy), uy = dy / Math.hypot(dx, dy);
    return [a[0] + ux * x - uy * h * side, a[1] + uy * x + ux * h * side];
  };
  const arm = (s, h, side) => ik(s, h, L.ua, L.fa, side), leg = (h, a, side) => ik(h, a, L.th, L.sh, side);

  // ---- rysowanie
  const cap = (a, b, r1, r2, c) => {
    const d = Math.hypot(b[0] - a[0], b[1] - a[1]) || .01, nx = -(b[1] - a[1]) / d, ny = (b[0] - a[0]) / d;
    return `<path class="${c}" d="M${f(a[0] + nx * r1)} ${f(a[1] + ny * r1)}L${f(b[0] + nx * r2)} ${f(b[1] + ny * r2)}A${r2} ${r2} 0 0 0 ${f(b[0] - nx * r2)} ${f(b[1] - ny * r2)}L${f(a[0] - nx * r1)} ${f(a[1] - ny * r1)}A${r1} ${r1} 0 0 0 ${f(a[0] + nx * r1)} ${f(a[1] + ny * r1)}Z"/>`;
  };
  const line = (a, b, w, c = 'q') => `<path class="${c}" style="stroke-width:${w}" d="M${f(a[0])} ${f(a[1])}L${f(b[0])} ${f(b[1])}"/>`;
  const poly = (p, w, c = 'q') => `<path class="${c}" style="stroke-width:${w}" d="M${p.map(x => f(x[0]) + ' ' + f(x[1])).join('L')}"/>`;
  const dot = (p, r, c) => `<circle class="${c}" cx="${f(p[0])}" cy="${f(p[1])}" r="${r}"/>`;
  const plate = (p, r) => dot(p, r, 'pl') + dot(p, 4, 'qf');
  const db = p => dot(p, 12, 'pl') + dot(p, 3.5, 'qf');
  const floor = (y = 271) => line([-60, y], [420, y], 3, 'fl');
  const pad = (a, b, w = 14) => line(a, b, w, 'pad');
  // Mięsień: plama przy jednej krawędzi segmentu a-b, od t1 do t2 jego długości.
  const mus = (a, b, t1, t2, off, r) => { const d = Math.hypot(b[0] - a[0], b[1] - a[1]) || .01, n = [-(b[1] - a[1]) / d * off, (b[0] - a[0]) / d * off]; return cap(add(mp(a, b, t1), ...n), add(mp(a, b, t2), ...n), r, r * .8, 'mu'); };
  const M = {
    klatka: p => mus(p.hip, p.sh, .62, .88, 8, 7.5), plecy: p => mus(p.hip, p.sh, .42, .9, -8, 7.5), posladki: p => dot(add(p.hip, ...p.back(8)), 11, 'mu'),
    bark: p => dot(p.sh, 10.5, 'mu'), tylbark: p => dot(add(p.sh, ...p.back(4)), 9, 'mu'),
    biceps: p => mus(p.sh, p.el, .3, .8, p.flip * 3.4, 4.6), triceps: p => mus(p.sh, p.el, .25, .85, p.flip * -3.4, 4.6),
    czworo: p => mus(p.hip, p.kn, .25, .85, -4.5, 6.5), dwugl: p => mus(p.hip, p.kn, .25, .85, 5, 6), lydka: p => mus(p.kn, p.an, .12, .5, 3.6, 5.4)
  };
  // Postać z boku. Druga ręka i noga są przesunięte i ciemniejsze, chyba że podano je osobno.
  function side(p, muscles, mid = '') {
    const o = q => add(q, 7, -3), ta = Math.atan2(p.sh[1] - p.hip[1], p.sh[0] - p.hip[0]) / rad;
    p.back = n => [Math.cos((ta - 90) * rad) * n, Math.sin((ta - 90) * rad) * n]; p.flip = p.flip || 1;
    const F = p.far || {}, kn2 = F.kn || o(p.kn), an2 = F.an || o(p.an), el2 = F.el || o(p.el), ha2 = F.ha || o(p.ha), hip2 = o(p.hip), sh2 = o(p.sh);
    const foot = (an, toe) => cap(an, toe, 6, 4.5, 'shoe'), toe = p.toe || add(p.an, 21, 5), toe2 = F.toe || (F.an ? add(F.an, 21, 5) : o(toe));
    const legs = (h, k, a, t, c) => cap(k, a, 10, 6.5, c) + foot(a, t) + cap(h, k, 14, 10.5, c);
    const arms = (s, e, h, c) => cap(s, e, 9.5, 7.5, c) + cap(e, h, 7.5, 5.5, c) + dot(h, 6.5, c);
    const hd = go(p.sh, 27, p.head ?? ta), nk = go(p.sh, 14, p.head ?? ta);
    const m = k => muscles.filter(x => k.includes(x)).map(x => M[x](p)).join('');
    return arms(sh2, el2, ha2, 'bd') + legs(hip2, kn2, an2, toe2, 'bd') + (p.farGear || '')
      + cap(p.sh, nk, 8, 7, 'bo') + dot(hd, 14, 'bo') + cap(p.hip, p.sh, 15, 18, 'bo') + m(['klatka', 'plecy', 'posladki'])
      + cap(p.hip, p.kn, 15.6, 12.1, 'ol') + cap(p.kn, p.an, 11.6, 8.1, 'ol') + legs(p.hip, p.kn, p.an, toe, 'bo') + cap(p.hip, mp(p.hip, p.kn, .5), 14.6, 12.8, 'short') + m(['czworo', 'dwugl', 'lydka']) + mid
      + cap(p.sh, p.el, 11.2, 9.2, 'ol') + cap(p.el, p.ha, 9.2, 7.2, 'ol') + dot(p.ha, 8.2, 'ol') + arms(p.sh, p.el, p.ha, 'bo') + m(['bark', 'tylbark', 'biceps', 'triceps']);
  }
  // Postać z przodu albo z tyłu, symetryczna względem x = cx.
  function front(cx, sy, el, ha, o = {}) {
    const hy = sy + L.tor, m = p => [2 * cx - p[0], p[1]], two = g => g(q => q) + g(m), sh = [cx + 27, sy + 4], hip = [cx + 12, hy], kn = o.kn || [cx + 15, hy + 57], an = o.an || [cx + 16, hy + 112];
    return two(s => cap(s(kn), s(an), 10, 6.5, 'bo') + cap(s(an), s(add(an, 4, 7)), 6.5, 6, 'shoe') + cap(s(hip), s(kn), 14, 10.5, 'bo') + cap(s(hip), s(mp(hip, kn, .5)), 14.6, 12.8, 'short'))
      + cap([cx, sy], [cx, sy - 12], 8, 7, 'bo') + dot([cx, sy - 26], 14, 'bo')
      + `<path class="bo" d="M${cx - 30} ${sy - 3}Q${cx} ${sy - 12} ${cx + 30} ${sy - 3}L${cx + 19} ${sy + 48}L${cx + 24} ${hy + 6}H${cx - 24}L${cx - 19} ${sy + 48}Z"/>`
      + (o.lats ? two(s => cap(s([cx + 19, sy + 16]), s([cx + 11, sy + 46]), 8.5, 5, 'mu')) : '')
      + two(s => cap(s(sh), s(el), 11, 9, 'ol') + cap(s(el), s(ha), 9, 7, 'ol') + cap(s(sh), s(el), 9.5, 7.5, 'bo') + cap(s(el), s(ha), 7.5, 5.5, 'bo') + dot(s(ha), 6.5, 'bo') + (o.bic ? cap(s(mp(sh, el, .35)), s(mp(sh, el, .8)), 4.6, 4, 'mu') : '') + (o.del ? dot(s(sh), 10.5, 'mu') : ''));
  }
  const stand = (x = 170) => ({ hip: [x, 149], sh: [x + 1, 75], an: [x, 262], kn: leg([x, 149], [x, 262], -1) });
  const stack = (x, y, u, h = 26) => `<path class="pad2" d="M${x - 13} ${y - 60}h26v120h-26z"/>` + `<path class="pl" d="M${x - 13} ${f(y + 60 - h - 44 * u)}h26v${h}h-26z"/>`;

  const E = {
    incline: { n: 'Wyciskanie hantli na skosie', m: ['klatka', 'bark', 'triceps'], mt: 'Góra klatki, przedni bark, triceps', v: 'Wyciśnij', vb: [40, 40, 270, 240],
      c: ['Łopatki ściągnięte i wciśnięte w ławkę przez całą serię.', 'Łokcie ok. 45-60° od tułowia, nie prosto w bok.', 'Opuszczaj do poziomu klatki, nadgarstek nad łokciem.'],
      d: u => { const hip = [190, 207], sh = go(hip, L.tor, -150), an = [252, 262], ha = mp([143, 142], [130, 92], u), el = mp([141, 178], [129, 131], u);
        return floor() + line([190, 236], [190, 268], 8) + line([112, 196], [112, 268], 8) + pad(add(hip, 14, 22), add(sh, -28, 6)) + side({ hip, sh, an, kn: leg(hip, an, -1), ha, el, farGear: db(add(ha, 7, -3)) }, ['klatka', 'bark', 'triceps']) + db(ha); } },
    row: { n: 'Wiosłowanie na wyciągu, wąski chwyt', m: ['plecy', 'tylbark', 'biceps'], mt: 'Najszerszy grzbietu, środek pleców, biceps', v: 'Przyciągnij', vb: [60, 60, 290, 230],
      c: ['Zacznij ruch łopatkami, dopiero potem zegnij łokcie.', 'Ciągnij uchwyt do brzucha, łokcie blisko ciała.', 'Tułów prawie nieruchomy, bez bujania.'],
      d: u => { const hip = [130, 214], sh = go(hip, L.tor, mix(-80, -95, u)), an = [232, 226], ha = mp([214, 172], add(hip, 28, -30), u), el = arm(sh, ha, 1);
        return floor() + pad([96, 238], [158, 238]) + line([126, 244], [126, 268], 8) + line([316, 90], [316, 268], 8) + line([252, 196], [246, 250], 8) + line([316, 180], ha, 2.5) + dot([316, 180], 8, 'pl') + side({ hip, sh, an, kn: leg(hip, an, -1), toe: add(an, 7, -21), ha, el, head: -88, flip: -1 }, ['plecy', 'tylbark', 'biceps']) + line(add(ha, 3, -9), add(ha, 3, 9), 5); } },
    ohp: { n: 'Wyciskanie nad głowę', m: ['bark', 'triceps'], mt: 'Barki, triceps, góra klatki', v: 'Wyciśnij', vb: [10, -45, 320, 325],
      c: ['Brzuch i pośladki napięte, żebra w dół, bez wyginania lędźwi.', 'Cofnij głowę, gdy sztanga mija twarz, potem wróć pod nią.', 'Na górze sztanga nad środkiem stopy.'],
      d: u => { const p = stand(), k = Math.max(0, (u - .45) / .55), ha = [mix(192, 174, k * k * (3 - 2 * k)), mix(72, -1, u)], el = arm(p.sh, ha, 1);
        return floor() + plate(add(ha, 7, -3), 24) + side({ ...p, ha, el, head: mix(-98, -84, k) }, ['bark', 'triceps']) + plate(ha, 24); } },
    pullup: { n: 'Podciąganie', m: [], mt: 'Najszerszy grzbietu, biceps', v: 'Podciągnij', vb: [40, -52, 280, 330], view: 'widok z tyłu',
      c: ['Startuj z prawie prostych rąk, najpierw ściągnij łopatki w dół.', 'Prowadź łokcie do żeber, klatka do drążka.', 'Bez kopania nogami. Opuszczaj się pod kontrolą.'],
      d: u => { const sy = mix(72, 12, u), ha = [236, 0], sh = [207, sy + 4], el = arm(sh, ha, 1);
        return line([70, 0], [290, 0], 7) + line([70, 0], [70, -50], 7) + line([290, 0], [290, -50], 7) + front(180, sy, el, ha, { lats: 1, bic: 1, kn: [194, sy + 130], an: [190, sy + 168] }) + dot(ha, 7, 'bo') + dot([124, 0], 7, 'bo'); } },
    lateral: { n: 'Unoszenie hantli bokiem', m: [], mt: 'Boczny bark', v: 'Unieś', vb: [30, 20, 300, 262], view: 'widok z przodu',
      c: ['Unoś łokcie, nie dłonie, i zatrzymaj na wysokości barków.', 'Ręce lekko ugięte i minimalnie przed tułowiem.', 'Barki z dala od uszu, bez zamachu.'],
      d: u => { const a = mix(80, -2, u), sh = [207, 80], el = go(sh, L.ua, a), ha = go(el, L.fa, a - 10); return floor() + front(180, 76, el, ha, { del: 1 }) + db(ha) + db([360 - ha[0], ha[1]]); } },
    inclcurl: { n: 'Uginanie z hantlami na skosie', m: ['biceps'], mt: 'Biceps w pełnym rozciągnięciu', v: 'Ugnij', vb: [40, 80, 260, 202],
      c: ['Ramię wisi pionowo i zostaje w miejscu, pracuje tylko łokieć.', 'Na dole prawie pełny wyprost.', 'Barki oparte o ławkę, nie wysuwaj ich do przodu.'],
      d: u => { const hip = [165, 207], sh = go(hip, L.tor, -124), an = [236, 262], el = go(sh, L.ua, 88), ha = go(el, L.fa, mix(84, -50, u));
        return floor() + line([160, 238], [160, 268], 8) + pad(add(hip, -20, 14), add(sh, -30, -14)) + pad([150, 232], [192, 228]) + side({ hip, sh, an, kn: leg(hip, an, -1), ha, el, farGear: db(add(ha, 7, -3)), flip: -1 }, ['biceps']) + db(ha); } },
    ohtri: { n: 'Prostowanie ramion nad głową', m: ['triceps'], mt: 'Triceps, głowa długa', v: 'Wyprostuj', vb: [40, -20, 300, 300],
      c: ['Łokcie skierowane w przód i nieruchome.', 'Opuść dłonie za głowę, aż poczujesz rozciągnięcie.', 'Brzuch napięty, nie wyginaj lędźwi.'],
      d: u => { const hip = [160, 152], sh = go(hip, L.tor, -72), el = go(sh, L.ua, -62), ha = go(el, L.fa, mix(-192, -56, u)), an = [196, 262], a2 = [118, 258];
        return floor() + line([62, -10], [62, 268], 9) + line([62, 92], ha, 2.5) + dot([62, 92], 8, 'pl') + side({ hip, sh, an, kn: leg(hip, an, -1), ha, el, far: { an: a2, kn: leg(add(hip, 7, -3), a2, -1) }, flip: -1 }, ['triceps']) + dot(ha, 5, 'qf'); } },
    hack: { n: 'Hack squat', m: ['czworo', 'posladki'], mt: 'Czworogłowy uda, pośladki', v: 'Wypchnij', vb: [40, 60, 270, 222],
      c: ['Plecy i biodra cały czas na oparciu.', 'Schodź, dopóki miednica się nie podwija.', 'Kolana w linii palców, nie blokuj ich na górze.'],
      d: u => { const an = [228, 246], d = mix(50, 105, u), hip = add([210, 258], -.574 * d, -.819 * d), sh = go(hip, L.tor, -125), ha = add(sh, 24, 6), n = [-19, 13];
        return floor() + line([228, 285], [78, 71], 6) + line([206, 268], [268, 225], 8) + pad(add(hip, n[0] + 6, n[1] + 8), add(sh, n[0] - 14, n[1] - 20)) + pad(add(sh, -24, -8), add(sh, 14, -34), 9) + side({ hip, sh, an, toe: add(an, 18, -13), kn: leg(hip, an, -1), ha, el: arm(sh, ha, 1) }, ['czworo', 'posladki']); } },
    smith: { n: 'Przysiad na suwnicy Smitha', m: ['czworo', 'posladki'], mt: 'Czworogłowy uda, pośladki', v: 'Wstań', vb: [30, 25, 300, 257],
      c: ['Sztanga na górze pleców, nie na szyi.', 'Biodra w dół i lekko w tył, cała stopa na ziemi.', 'Kolana w linii palców, brzuch napięty przez całą serię.'],
      d: u => { const hip = mp([137, 212], [178, 149], u), sh = go(hip, L.tor, mix(-55, -88, u)), an = [186, 262], ba = add(sh, -9, -9), ha = add(sh, 3, -5);
        return floor() + line([171, 30], [171, 268], 6) + plate(add(ba, 7, -3), 24) + side({ hip, sh, an, kn: leg(hip, an, -1), ha, el: go(sh, 35, mix(110, 104, u)) }, ['czworo', 'posladki']) + plate(ba, 24); } },
    rdl: { n: 'Rumuński martwy ciąg', m: ['dwugl', 'posladki'], mt: 'Dwugłowy uda, pośladki, prostowniki', v: 'Wstań', vb: [20, 25, 320, 257],
      c: ['Cofaj biodra, kolana tylko lekko ugięte.', 'Sztanga sunie po udach, plecy proste.', 'Schodź do rozciągnięcia z tyłu uda, nie do podłogi za wszelką cenę.'],
      d: u => { const hip = mp([126, 167], [172, 149], u), sh = go(hip, L.tor, mix(-16, -88, u)), an = [172, 262], x = mix(192, 186, u), ha = [x, sh[1] + Math.sqrt(77 * 77 - (x - sh[0]) ** 2)];
        return floor() + plate(add(ha, 7, -3), 24) + side({ hip, sh, an, kn: leg(hip, an, -1), ha, el: arm(sh, ha, 1), head: mix(-24, -88, u) }, ['dwugl', 'posladki']) + plate(ha, 24); } },
    legext: { n: 'Prostowanie nóg', m: ['czworo'], mt: 'Czworogłowy uda', v: 'Wyprostuj', vb: [50, 70, 260, 212],
      c: ['Kolano w osi obrotu maszyny.', 'Zatrzymaj na sekundę przy pełnym wyproście.', 'Biodra przyklejone do siedziska, opuszczaj wolno.'],
      d: u => { const hip = [140, 190], sh = go(hip, L.tor, -102), kn = [197, 186], an = go(kn, L.sh, mix(102, 4, u)), a = Math.atan2(an[1] - kn[1], an[0] - kn[0]) / rad, ha = [152, 204];
        return floor() + line([140, 216], [140, 268], 10) + pad([122, 211], [186, 207]) + pad([116, 200], [102, 122]) + side({ hip, sh, kn, an, toe: go(an, 20, a - 80), ha, el: arm(sh, ha, 1) }, ['czworo'], line(kn, go(kn, 46, a), 5) + dot(add(go(kn, 46, a), ...go([0, 0], 14, a - 90)), 9, 'pl')); } },
    legcurl: { n: 'Uginanie nóg na maszynie', m: ['dwugl'], mt: 'Dwugłowy uda', v: 'Ugnij', vb: [50, 70, 260, 212],
      c: ['Kolano w osi obrotu maszyny, udo dociśnięte.', 'Pięty ciągnij pod siedzisko.', 'Wracaj wolno, bez odbijania na końcu ruchu.'],
      d: u => { const hip = [140, 190], sh = go(hip, L.tor, -102), kn = [197, 186], an = go(kn, L.sh, mix(8, 112, u)), a = Math.atan2(an[1] - kn[1], an[0] - kn[0]) / rad, ha = [168, 168];
        return floor() + line([140, 216], [140, 268], 10) + pad([122, 211], [176, 207]) + pad([116, 200], [102, 122]) + side({ hip, sh, kn, an, toe: go(an, 20, a - 80), ha, el: arm(sh, ha, 1) }, ['dwugl'], line(kn, go(kn, 46, a), 5) + dot(add(go(kn, 46, a), ...go([0, 0], 14, a + 90)), 9, 'pl') + pad([172, 164], [190, 163], 12)); } },
    calf: { n: 'Wspięcia na palce, stojąc', m: ['lydka'], mt: 'Łydki', v: 'Wespnij się', vb: [30, 0, 300, 282],
      c: ['Pięta schodzi poniżej podestu, do pełnego rozciągnięcia.', 'Na górze zatrzymaj się na dużym palcu.', 'Kolana prawie proste, bez sprężynowania.'],
      d: u => { const t = [196, 246], an = add(t, mix(-23, -15, u), mix(3, -19, u)), hip = add(an, 4, -112), sh = add(hip, 1, -74), ha = add(sh, 26, 6);
        return floor() + `<path class="pad2" d="M184 253h60v18h-60z"/>` + line([128, 10], [128, 268], 7) + line([128, sh[1] - 21], add(sh, 4, -21), 6) + pad(add(sh, -22, -20), add(sh, 22, -20), 9) + side({ hip, sh, an, toe: t, kn: leg(hip, an, -1), ha, el: arm(sh, ha, 1) }, ['lydka']); } },
    reardelt: { n: 'Odwrotne rozpiętki na maszynie', m: [], mt: 'Tylny bark, środek pleców', v: 'Rozłóż', vb: [40, 30, 280, 225], view: 'widok z góry',
      c: ['Klatka na oparciu, lekkie ugięcie w łokciach bez zmian.', 'Ruch prowadź łokciami, na boki i do linii barków.', 'Barki nisko. Nie dociągaj na siłę łopatkami.'],
      d: u => { const a = mix(-86, 4, u), s = [211, 156], e = go(s, L.ua, a), h = go(e, L.fa, a - 12), m = p => [360 - p[0], p[1]], two = g => g(q => q) + g(m);
        return `<path class="pad2" d="M156 108h48v16h-48z"/>` + line([180, 108], [180, 40], 8) + two(k => `<path class="arc" d="M${f(k([216, 78])[0])} 78A78 78 0 0 ${k([1, 0])[0] === 1 ? 1 : 0} ${f(k([288, 150])[0])} 150"/>`)
          + `<ellipse class="bo" cx="180" cy="158" rx="36" ry="19"/>` + two(k => cap(k(s), k(e), 10, 8, 'bo') + cap(k(e), k(h), 8, 6, 'bo') + dot(k(h), 7, 'bo') + dot(k(add(s, -1, 5)), 10, 'mu') + line(k(add(h, 0, -9)), k(add(h, 0, 9)), 5)) + dot([180, 150], 16, 'bo') + dot([180, 153], 13, 'hair'); } },
    legpress: { n: 'Wypychanie nogami na suwnicy', m: ['czworo', 'posladki'], mt: 'Czworogłowy uda, pośladki', v: 'Wypchnij', vb: [30, 50, 300, 232],
      c: ['Miednica i lędźwie cały czas na oparciu.', 'Zejdź tak nisko, jak pozwala nieruchoma miednica.', 'Kolana w linii palców, na górze nie blokuj ich.'],
      d: u => { const hip = [142, 226], sh = go(hip, L.tor, -146), an = add(hip, ...go([0, 0], mix(62, 109, u), -45)), t = add(an, -15, -15), ha = [150, 238], w = add(an, 9, 1);
        return floor() + line([160, 262], [312, 110], 6) + pad(add(hip, 20, 22), add(hip, -12, 20)) + pad(add(hip, -14, 14), add(sh, -28, 2)) + line([110, 238], [110, 268], 8) + side({ hip, sh, an, toe: t, kn: leg(hip, an, -1), ha, el: arm(sh, ha, 1) }, ['czworo', 'posladki']) + line(add(w, -24, -24), add(w, 20, 20), 8) + plate(add(w, 22, -18), 22); } },
    dips: { n: 'Dipy na poręczach', m: ['klatka', 'triceps'], mt: 'Dół klatki, triceps, przedni bark', v: 'Wypchnij się', vb: [40, 15, 290, 268],
      c: ['Lekko pochyl tułów, łokcie w tył, nie na boki.', 'Schodź, aż ramię będzie mniej więcej równolegle do ziemi.', 'Barki z dala od uszu. Jeśli bark ciągnie, skróć zakres.'],
      d: u => { const sh = mp([204, 126], [184, 76], u), hip = go(sh, L.tor, mix(116, 101, u)), kn = go(hip, L.th, mix(78, 84, u)), an = go(kn, L.sh, 172), ha = [186, 152], el = arm(sh, ha, 1);
        return floor(282) + line([110, 155], [270, 155], 7) + line([254, 155], [254, 280], 7) + side({ hip, sh, kn, an, toe: add(an, -6, 20), ha, el, head: mix(-72, -84, u), flip: -1 }, ['klatka', 'triceps']); } },
    tbar: { n: 'Wiosłowanie T-bar, wąski chwyt', m: ['plecy', 'tylbark', 'biceps'], mt: 'Najszerszy grzbietu, środek pleców, biceps', v: 'Przyciągnij', vb: [20, 50, 300, 232],
      c: ['Kąt tułowia ustaw raz i trzymaj do końca serii.', 'Plecy proste, brzuch napięty.', 'Ciągnij łokciami w tył, uchwyt do brzucha.'],
      d: u => { const hip = [128, 172], sh = go(hip, L.tor, -42), an = [152, 262], t = mix(20.5, 33.5, u) * rad, at = r => [42 + r * Math.cos(t), 262 - r * Math.sin(t)], ha = at(170), b = at(214);
        return floor() + plate(add(b, 7, -3), 21) + side({ hip, sh, an, kn: leg(hip, an, -1), ha, el: arm(sh, ha, 1), head: -52, flip: -1 }, ['plecy', 'tylbark', 'biceps'], line([42, 262], at(236), 6)) + plate(b, 21) + dot([42, 262], 6, 'qf'); } },
    hammer: { n: 'Wyciskanie na maszynie Hammer', m: ['klatka', 'triceps', 'bark'], mt: 'Klatka, triceps, przedni bark', v: 'Wyciśnij', vb: [40, 20, 280, 262],
      c: ['Uchwyty na wysokości środka klatki, ustaw siedzisko.', 'Łopatki ściągnięte, klatka wysoko.', 'Nie odrywaj pleców i nie blokuj mocno łokci.'],
      d: u => { const hip = [136, 206], sh = go(hip, L.tor, -97), an = [200, 262], a = mix(99, 77, u), pv = [178, 32], ha = go(pv, 114, a), el = arm(sh, ha, 1);
        return floor() + line([136, 230], [136, 268], 10) + pad([118, 228], [180, 228]) + pad([113, 214], [103, 118]) + line([96, 40], [96, 268], 8) + line([96, 34], pv, 8) + side({ hip, sh, an, kn: leg(hip, an, -1), ha, el }, ['klatka', 'triceps', 'bark']) + line(pv, ha, 6) + plate(go(pv, 60, a - 14), 20) + dot(pv, 6, 'qf') + dot(ha, 6.5, 'bo'); } },
    cablecurl: { n: 'Uginanie z drążkiem na wyciągu', m: ['biceps'], mt: 'Biceps', v: 'Ugnij', vb: [30, 20, 300, 262],
      c: ['Łokcie przy tułowiu i nieruchome.', 'Nadgarstki proste, na górze mocno napnij biceps.', 'Stój prosto, bez odchylania się w tył.'],
      d: u => { const p = stand(150), el = go(p.sh, L.ua, 84), ha = go(el, L.fa, mix(72, -58, u));
        return floor() + line([290, 30], [290, 268], 9) + stack(290, 150, u) + line([276, 256], ha, 2.5) + dot([276, 256], 8, 'pl') + side({ ...p, ha, el, flip: -1 }, ['biceps']) + dot(ha, 5, 'qf'); } },
    pushdown: { n: 'Prostowanie ramion na wyciągu', m: ['triceps'], mt: 'Triceps', v: 'Wyprostuj', vb: [30, -5, 300, 287],
      c: ['Łokcie przy tułowiu i nieruchome.', 'Pełny wyprost i sekunda napięcia na dole.', 'Barki w dół, nie dopychaj ciężarem ciała.'],
      d: u => { const p = stand(150), sh = go(p.hip, L.tor, -80), el = go(sh, L.ua, 98), ha = go(el, L.fa, mix(-44, 72, u));
        return floor() + line([290, 0], [290, 268], 9) + line([290, 10], [222, 10], 7) + stack(290, 150, u) + line([222, 10], ha, 2.5) + dot([222, 10], 8, 'pl') + side({ ...p, sh, ha, el, flip: -1 }, ['triceps']) + dot(ha, 5, 'qf'); } }
  };
  // Nazwa z planu -> animacje. Pierwszy pasujący wzór wygrywa, "Hack / Smith" daje obie.
  const RE = [['hack', /hack/], ['smith', /smith/], ['reardelt', /reverse (butterfly|fly|pec)|rear delt|odwrotn/], ['inclcurl', /incline.*curl|uginanie.*skos/], ['ohtri', /overhead.*(tricep|extension)|francusk/], ['pushdown', /push ?down|prostowanie ramion/], ['legext', /leg ext|prostowanie n/], ['legcurl', /leg ?s? curl|uginanie n/],
    ['calf', /calf|lydk|wspiecia/], ['legpress', /leg press|suwnic/], ['rdl', /\brdl\b|romanian|rumunsk/], ['tbar', /\bt-? ?bar/], ['row', /cable row|seated.*row|wioslowanie.*wyciag/], ['pullup', /pull-? ?up|chin-? ?up|podciag/], ['lateral', /lateral raise|bokiem/], ['dips', /\bdip/], ['hammer', /hammer.*(press|chest)|chest press/], ['ohp', /\bohp\b|overhead press|military|nad glowe/], ['incline', /incline.*(press|bench)|hantli na skosie/], ['cablecurl', /(cable|bar).*curl|uginanie ramion/]];
  function find(name) {
    const s = String(name || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ł/g, 'l'), hit = RE.filter(([, r]) => r.test(s)).map(x => x[0]);
    return hit[0] === 'hack' && hit.includes('smith') ? ['hack', 'smith'] : hit.slice(0, 1);
  }
  const parse = t => { const m = String(t || '').trim().match(/^\d{4}$/); return (m ? m[0] : '2010').split('').map(Number); };
  const ease = x => x < .5 ? 2 * x * x : 1 - (2 - 2 * x) ** 2 / 2;
  // Zwraca pozycję i fazę dla czasu t (sekundy). Kolejność: opuszczanie, rozciągnięcie, wysiłek, napięcie.
  function at(tempo, t) {
    const d = tempo.map((x, i) => x || (i % 2 ? .12 : .8)), all = d.reduce((a, b) => a + b, 0); let x = t % all;
    for (let i = 0; i < 4; i++) { if (x < d[i]) { const k = ease(x / d[i]); return { i, u: [1 - k, 0, k, 1][i] }; } x -= d[i]; }
    return { i: 3, u: 1 };
  }
  const frame = (id, u) => { const e = E[id], b = e.vb; return `<svg viewBox="${b.join(' ')}" role="img" aria-label="Animacja: ${e.n}">${e.d(u)}</svg>`; };
  // Uruchamia animację w elemencie. onPhase dostaje numer fazy. Zwraca sterowanie.
  function play(el, id, tempo, onPhase) {
    const T = parse(tempo); let t = 0, last = 0, run = !matchMedia('(prefers-reduced-motion: reduce)').matches, raf = 0, ph = -1;
    const paint = () => { const s = at(T, t); el.innerHTML = frame(id, s.u); if (s.i !== ph) { ph = s.i; onPhase?.(ph); } };
    const tick = n => { if (!el.isConnected) return; if (last) t += Math.min(.1, (n - last) / 1000); last = n; paint(); raf = requestAnimationFrame(tick); };
    paint(); if (run) raf = requestAnimationFrame(tick);
    return { get on() { return run; }, toggle() { run = !run; last = 0; run ? raf = requestAnimationFrame(tick) : cancelAnimationFrame(raf); }, stop() { cancelAnimationFrame(raf); } };
  }
  return { E, find, play, parse, frame };
})();
