/* Bouquet di gigli. Coordinate: x da 0 a 100, y verso il basso, base degli steli a y = 130.
 *
 * Ogni petalo è una piccola superficie curva in 3D, divisa in riquadri: la luce arriva
 * dall'alto a sinistra e un fiore si apre cambiando la curva dei petali, non la loro scala.
 */
(function () {
  const { rumore } = window.Ascii;
  const T = Math.PI * 2;
  const LUCE = [-0.5, -0.6, 0.624]; // z verso chi guarda

  const lim = (v) => Math.max(0, Math.min(1, v));
  const dolce = (v) => ((v = lim(v)), v * v * (3 - 2 * v));
  const mix = (a, b, k) => a + (b - a) * k;
  const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const fondi = (a, b, k) => [mix(a[0], b[0], k), mix(a[1], b[1], k), mix(a[2], b[2], k)];
  const css = (c, l) => `rgb(${Math.min(255, c[0] * l) | 0},${Math.min(255, c[1] * l) | 0},${Math.min(255, c[2] * l) | 0})`;

  const intero = (c, l) => (255 << 24) | (Math.min(255, c[2] * l) << 16) | (Math.min(255, c[1] * l) << 8) | Math.min(255, c[0] * l);

  /* I petali sono migliaia di riquadri minuscoli: colorarli direttamente nei pixel
   * costa molto meno che chiedere al browser di riempirli uno per uno. */
  const lastra = document.createElement("canvas"), lctx = lastra.getContext("2d");
  let foglio, pixel, scala;
  function apriLastra(c) {
    const { width: w, height: h } = c.canvas;
    if (!foglio || lastra.width !== w || lastra.height !== h) {
      lastra.width = w; lastra.height = h;
      foglio = lctx.createImageData(w, h);
      pixel = new Int32Array(foglio.data.buffer);
    } else pixel.fill(0);
    scala = c.getTransform();
  }
  function chiudiLastra(c) {
    lctx.putImageData(foglio, 0, 0);
    c.save();
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.drawImage(lastra, 0, 0);
    c.restore();
  }
  /** Riempie un poligono convesso: punti = [x0, y0, x1, y1, ...] in coordinate del disegno. */
  const vertici = new Float64Array(8);
  function riempi(punti, colore) {
    const W = lastra.width, H = lastra.height, n = punti.length;
    let su = Infinity, giu = -Infinity;
    for (let i = 0; i < n; i += 2) {
      vertici[i] = punti[i] * scala.a + scala.e;
      const y = (vertici[i + 1] = punti[i + 1] * scala.d + scala.f);
      if (y < su) su = y;
      if (y > giu) giu = y;
    }
    // Un piccolo margine evita fessure tra un riquadro e l'altro.
    const y0 = Math.max(0, Math.ceil(su - 0.75)), y1 = Math.min(H - 1, Math.floor(giu - 0.25));
    for (let y = y0; y <= y1; y++) {
      const yc = Math.max(su, Math.min(giu, y + 0.5));
      let a = Infinity, b = -Infinity;
      for (let i = 0; i < n; i += 2) {
        const j = (i + 2) % n, ya = vertici[i + 1], yb = vertici[j + 1];
        if ((ya < yc && yb < yc) || (ya > yc && yb > yc)) continue;
        const k = ya === yb ? 0 : (yc - ya) / (yb - ya), x = vertici[i] + (vertici[j] - vertici[i]) * k;
        if (x < a) a = x;
        if (x > b) b = x;
        if (ya === yb) { if (vertici[j] < a) a = vertici[j]; if (vertici[j] > b) b = vertici[j]; }
      }
      const x0 = Math.max(0, Math.ceil(a - 0.75)), x1 = Math.min(W - 1, Math.floor(b - 0.25));
      if (x1 >= x0) pixel.fill(colore, y * W + x0, y * W + x1 + 1);
    }
  }

  // [cuore, tono medio, punta, orlo]
  const TINTE = Object.fromEntries(Object.entries({
    rosso: ["#4a0c08", "#c80f1c", "#ff2a34", "#ff4a50"],
    rosa: ["#8e1a34", "#b42ca0", "#e07ce2", "#ffe6fa"],
    bianco: ["#7d9020", "#aba091", "#ffece2", "#fff4ee"],
    crema: ["#9c7a38", "#b3a48e", "#ffeadc", "#fff2e8"],
    pesca: ["#b4500c", "#cf8a44", "#ffd6c4", "#ffe2d6"],
    oro: ["#8a440c", "#c07f10", "#f0c81e", "#f8dc4c"],
    giallo: ["#86661a", "#b89c14", "#ecd424", "#f4e25a"],
    porpora: ["#3c0a20", "#961e5e", "#d44c9c", "#f6b4dc"],
    granata: ["#220004", "#5e060c", "#97131a", "#a82228"],
  }).map(([k, v]) => [k, v.map(rgb)]));
  const ACERBO = rgb("#66663f"), ANTERA = rgb("#ffb52e"), FILO = rgb("#fff0cf");

  // Dal fondo al primo piano. vx, vy = verso dove guarda il fiore; via = quando inizia ad aprirsi.
  // petali = [gradi, lunghezza] di ognuno; senza, si dispongono da soli partendo da giro.
  const FIORI = [
    { x: 48, y: 13.5, r: 17, vx: 0.05, vy: -0.72, tinta: "pesca", via: 0.7, giro: 0.5 },
    { x: 26, y: 24, r: 17.5, vx: -0.42, vy: -0.42, tinta: "crema", via: 0.62, giro: 0.3 },
    { x: 71.5, y: 22.5, r: 18, vx: 0.42, vy: -0.38, tinta: "giallo", via: 0.64, giro: 0.15 },
    { x: 20, y: 47, r: 19.5, vx: -0.5, vy: -0.05, tinta: "oro", via: 0.52, giro: 0.22 },
    { x: 76, y: 49, r: 21, vx: 0.5, vy: -0.08, tinta: "porpora", via: 0.53, giro: 0.72 },
    { x: 15, y: 90, r: 19, vx: -0.5, vy: 0.22, tinta: "giallo", via: 0.6, giro: 0.5 },
    { x: 77, y: 96, r: 20, vx: 0.55, vy: 0.05, tinta: "granata", via: 0.6, giro: 0.45 },
    { x: 45.5, y: 37, r: 26, vx: 0, vy: -0.06, tinta: "rosso", via: 0.44,
      petali: [[2, 1], [60, 1], [125, 0.95], [181, 1.05], [242, 0.98], [308, 1]] },
    { x: 32, y: 64.5, r: 25.5, vx: -0.1, vy: 0, tinta: "rosa", via: 0.42,
      petali: [[5, 0.86], [50, 0.8], [104, 1.15], [153, 1.1], [216, 0.98], [288, 1]] },
    { x: 60.5, y: 68.5, r: 28, vx: 0.1, vy: 0.02, tinta: "bianco", via: 0.43,
      petali: [[-8, 1.08], [44, 1.1], [108, 0.9], [168, 0.92], [228, 0.98], [296, 0.96]] },
    { x: 46.5, y: 88, r: 27, vx: 0, vy: 0.1, tinta: "pesca", via: 0.47,
      petali: [[-6, 0.85], [47, 1.08], [104, 1.1], [158, 0.98], [220, 0.92], [287, 0.86]] },
  ];
  // Restano chiusi.
  const BOCCIOLI = [
    { x: 36.5, y: 9, r: 8, vx: -0.05, tinta: "giallo", verde: 0.75 },
    { x: 62, y: 8.5, r: 8, vx: 0.2, tinta: "porpora", verde: 0.1 },
    { x: 12, y: 33, r: 6.5, vx: -0.7, tinta: "pesca", verde: 0.2 },
    { x: 84, y: 34.5, r: 6.5, vx: 0.75, tinta: "giallo", verde: 0.8 },
  ];
  // Foglie: base, punto di controllo, punta, larghezza, quanto è argentata, quando nasce.
  const FOGLIE = [
    [40, 106, 27, 92, 17, 109, 7.5, 0.95, 0.1], [56, 106, 68, 92, 78, 108, 8, 0.95, 0.11],
    [38, 122, 24, 116, 13.5, 128, 5.5, 0.9, 0.08], [55, 124, 70, 113, 85, 115.5, 3.6, 0.35, 0.09],
    [52, 128, 66, 124, 79, 128, 3.2, 0.4, 0.07], [36, 116, 29, 111, 22, 113.5, 3.4, 0.5, 0.1],
    [41, 118, 33, 100, 25, 97, 5.5, 0.1, 0.09], [54, 118, 58, 99, 66, 96, 5.5, 0.15, 0.1],
        [38, 93, 28, 80, 17, 83, 6, 0.55, 0.14], [58, 92, 68, 82, 75, 80, 6.5, 0.3, 0.15],
    [41, 74, 34, 60, 29, 72, 6.5, 0.9, 0.16], [45, 68, 38, 48, 50, 47, 6.5, 0.85, 0.17],
    [50, 52, 52, 42, 60, 35, 4.5, 0.15, 0.17], [66, 66, 65, 48, 56, 45, 6, 0.1, 0.18],
    [64, 78, 62, 62, 77, 74, 5.5, 0.12, 0.17], [47, 80, 44, 70, 54, 60, 5, 0.2, 0.17],
  ];

  const base = (f) => 46.5 + (f.x - 47) * 0.27;
  const gambo = (f) => { const b = base(f); return [b, 130, mix(b, f.x, 0.45), mix(130, f.y, 0.5), f.x, f.y]; };
  const sulGambo = (g, k) => {
    const u = 1 - k;
    return [u * u * g[0] + 2 * u * k * g[2] + k * k * g[4], u * u * g[1] + 2 * u * k * g[3] + k * k * g[5]];
  };

  function stelo(c, g, k) {
    if (k <= 0) return;
    for (const [largo, colore] of [[2, "#06200a"], [1.05, "#58d834"]]) {
      c.beginPath();
      c.moveTo(g[0], g[1]);
      for (let i = 1; i <= 12; i++) c.lineTo(...sulGambo(g, (k * i) / 12));
      c.lineWidth = largo;
      c.strokeStyle = colore;
      c.stroke();
    }
  }

  // Foglia larga che si piega: metà in luce e metà in ombra, argentata verso la punta.
  const VERDE = [rgb("#12560f"), rgb("#4cc426"), rgb("#dcefcf"), rgb("#7f9f78")];
  function foglia(c, [x0, y0, x1, y1, x2, y2, largo, argento], k, vento) {
    if (k <= 0.02) return;
    const N = 12, g = [x0, y0, x1 + vento * 0.5, y1, x2 + vento, y2];
    const asse = [];
    for (let i = 0; i <= N; i++) {
      const u = i / N, a = sulGambo(g, u * k), b = sulGambo(g, Math.min(1, u * k + 0.02)), z = sulGambo(g, Math.max(0, u * k - 0.02));
      const dx = b[0] - z[0], dy = b[1] - z[1], l = Math.hypot(dx, dy) || 1;
      const w = largo * 0.5 * k * Math.pow(Math.sin(Math.PI * Math.min(1, 0.06 + u * 0.94)), 0.75);
      asse.push([a[0], a[1], (-dy / l) * w, (dx / l) * w]);
    }
    for (const lato of [-1, 1])
      for (let i = 0; i < N; i++) {
        const u = i / N, a = asse[i], b = asse[i + 1];
        const alto = (a[3] * lato < 0 ? 1 : 0) * 0.75 + 0.25; // il lato rivolto in alto prende luce
        const verde = fondi(VERDE[0], VERDE[1], lim(0.25 + u * 0.5 + alto * 0.45));
        const chiaro = fondi(VERDE[3], VERDE[2], alto);
        c.fillStyle = c.strokeStyle = css(fondi(verde, chiaro, argento * dolce(u * 1.5) * mix(0.55, 1, alto)), 1);
        c.beginPath();
        c.moveTo(a[0], a[1]);
        c.lineTo(a[0] + a[2] * lato, a[1] + a[3] * lato);
        c.lineTo(b[0] + b[2] * lato, b[1] + b[3] * lato);
        c.lineTo(b[0], b[1]);
        c.closePath();
        c.fill();
        c.lineWidth = 0.15;
        c.stroke();
      }
    c.beginPath();
    asse.forEach((a, i) => (i ? c.lineTo(a[0], a[1]) : c.moveTo(a[0], a[1])));
    c.lineWidth = 0.45;
    c.strokeStyle = "rgba(8,50,10,.75)";
    c.stroke();
  }

  const NERO = intero([1, 1, 1], 1), STACCO = 0.9; // il filo di nero che separa un petalo da ciò che ha dietro
  const PASSI = 11, FASCE = [-1, -0.82, -0.45, -0.055, 0.055, 0.45, 0.82, 1];
  const LARGO = Array.from({ length: PASSI + 1 }, (_, i) => {
    const u = i / PASSI;
    return Math.pow(Math.max(0, Math.sin(Math.PI * Math.pow(u, 0.94))), 1.08) + 0.26 * Math.pow(1 - u, 4);
  });

  /** f = fiore, n = grandezza da 0 a 1, o = apertura da 0 a 1, verde = quanto è acerbo. */
  function giglio(f, n, o, verde, t) {
    if (n <= 0.02) return;
    const tinta = TINTE[f.tinta], petali = [], stami = [];
    const L = f.r * n * mix(0.98, 1, o);
    const cx = f.x + Math.sin(t * 0.7 + f.y) * 0.35, cy = f.y + Math.cos(t * 0.6 + f.x) * 0.25;
    // Base di vettori: A guarda fuori dal fiore, U e V sono il piano dei petali.
    // I boccioli di lato puntano in fuori e si girano verso chi guarda mentre si aprono.
    const inclina = Math.hypot(f.vx, f.vy), sporge = inclina > 0.2 ? mix(0.93 / inclina, 1, o) : 1;
    const vx = f.vx * sporge + Math.sin(t * 0.8 + f.x) * 0.03, vy = f.vy * sporge + Math.cos(t * 0.65 + f.y) * 0.03;
    const vz = Math.sqrt(Math.max(0.02, 1 - vx * vx - vy * vy)), q = 1 / (1 + vz);
    const A = [vx, vy, vz], U = [1 - vx * vx * q, -vx * vy * q, -vx], V = [-vx * vy * q, 1 - vy * vy * q, -vy];

    for (let i = 0; i < 6; i++) {
      const dentro = i % 2, th = f.petali ? (f.petali[i][0] * T) / 360 : f.giro + (i / 6) * T + (rumore(i, f.x) - 0.5) * 0.34;
      const co = Math.cos(th), se = Math.sin(th);
      const e = [0, 1, 2].map((j) => co * U[j] + se * V[j]), g = [0, 1, 2].map((j) => -se * U[j] + co * V[j]);
      const lung = L * (f.petali ? f.petali[i][1] : 0.96 + rumore(i, f.y) * 0.18), w = L * mix(0.3, (dentro ? 0.235 : 0.2) * (0.94 + rumore(i, f.r) * 0.14), o);
      const arco = 1.42 + rumore(f.x, i) * 0.42;
      const piega = mix(0.4, -0.16, o);
      let rad = 0, alt = 0;
      const griglia = [];
      for (let s = 0; s <= PASSI; s++) {
        const u = s / PASSI;
        // Angolo del petalo rispetto all'asse: da chiuso fa un uovo, da aperto una stella.
        const fi = mix(mix(1.02, -1.02, u), mix(0.6, arco, Math.pow(u, 0.6)), o);
        const sf = Math.sin(fi), cf = Math.cos(fi);
        if (s) { rad += (sf * lung) / PASSI; alt += (cf * lung) / PASSI; }
        const lw = LARGO[s] * w;
        griglia.push(FASCE.map((v) => {
          const lato = v * lw, su = piega * v * v * lw + Math.sin(u * 9 + v * 3 + i) * 0.012 * L * Math.abs(v) * o;
          const r = rad - cf * su, q = alt + sf * su;
          return [e[0] * r + A[0] * q + g[0] * lato, e[1] * r + A[1] * q + g[1] * lato, e[2] * r + A[2] * q + g[2] * lato];
        }));
      }
      // Contorno: gli stessi bordi del petalo, spostati in fuori.
      const pezzi = [], stacco = STACCO * n * mix(0.5, 1, o), orlo = griglia.map((r, s) => {
        const mezzo = (q) => { const z = griglia[Math.max(0, Math.min(PASSI, q))]; return [(z[3][0] + z[4][0]) / 2, (z[3][1] + z[4][1]) / 2]; };
        const p = mezzo(s - 1), d = mezzo(s + 1), dx = d[0] - p[0], dy = d[1] - p[1], l = Math.hypot(dx, dy) || 1, a = r[0], b = r[FASCE.length - 1];
        const verso = (b[0] - a[0]) * -dy + (b[1] - a[1]) * dx < 0 ? -1 : 1, x = (-dy / l) * stacco * verso, y = (dx / l) * stacco * verso, e = s === PASSI ? stacco / l : 0;
        return [a[0] - x + dx * e, a[1] - y + dy * e, b[0] + x + dx * e, b[1] + y + dy * e];
      });
      let fondo = 0;
      for (let s = 0; s < PASSI; s++)
        for (let k = 0; k < FASCE.length - 1; k++) {
          const a = griglia[s][k], b = griglia[s][k + 1], d = griglia[s + 1][k + 1], h = griglia[s + 1][k];
          const px = d[0] - a[0], py = d[1] - a[1], pz = d[2] - a[2], rx = h[0] - b[0], ry = h[1] - b[1], rz = h[2] - b[2];
          let nx = py * rz - pz * ry, ny = pz * rx - px * rz, nz = px * ry - py * rx;
          const l = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1, verso = nz < 0 ? -1 : 1;
          nx *= verso / l; ny *= verso / l; nz *= verso / l;
          const u = (s + 0.5) / PASSI, v = Math.abs(FASCE[k] + FASCE[k + 1]) / 2;
          let col = u < 0.42 ? fondi(tinta[0], tinta[1], dolce((u - 0.04) / 0.38)) : fondi(tinta[1], tinta[2], dolce((u - 0.36) / 0.56));
          if (v > 0.85) col = fondi(col, tinta[3], 0.75 * lim(u * 1.7 - 0.3));
          // Da chiuso si vede il dorso del petalo: più spento e uniforme.
          if (o < 1) col = fondi(col, fondi(tinta[1], tinta[2], u * u * 0.8), (1 - o) * 0.85);
          if (verde) col = fondi(col, ACERBO, verde * 0.85);
          let luce = 0.3 + 1.12 * Math.max(0, nx * LUCE[0] + ny * LUCE[1] + nz * LUCE[2]);
          luce *= mix(0.68, 1, Math.max(o, u * u));
          if (v < 0.05 && u > 0.12 && u < 0.8) luce *= 0.6; // venatura
          fondo += a[2] + d[2];
          pezzi.push([a[2] + b[2] + d[2] + h[2], intero(col, luce), a, b, d, h]);
        }
      // Puntini scuri verso il cuore.
      if (o > 0.45)
        for (let j = 0; j < 6; j++) {
          const s = 1 + Math.floor(rumore(i * 9 + j, f.x) * PASSI * 0.45), k = 1 + Math.floor(rumore(j, i + f.y) * (FASCE.length - 2));
          const a = griglia[s][k];
          pezzi.push([4 * a[2] + 0.24 * L, intero(tinta[0], 0.55), a]);
        }
      petali.push({ fondo: fondo / (2 * PASSI * (FASCE.length - 1)) + dentro * 0.12 * L, pezzi: pezzi.sort((a, b) => a[0] - b[0]), orlo });
    }

    // Stami: filo chiaro e antera arancio, un trattino orizzontale come nel testo.
    const st = dolce((o - 0.5) / 0.5);
    if (st > 0)
      for (let i = 0; i < 6; i++) {
        const th = (f.giro || 0) + 0.5 + (i / 6) * T, co = Math.cos(th), se = Math.sin(th);
        const punti = [];
        for (let s = 1; s <= 7; s++) {
          const u = (s / 7) * st, ra = L * 0.4 * Math.pow(u, 1.25), al = L * 0.62 * u;
          punti.push([0, 1, 2].map((j) => (co * U[j] + se * V[j]) * ra + A[j] * al));
        }
        punti.forEach((a, s) => { if (s < 6 && s % 2) stami.push([0, intero(FILO, 0.95), a, 0.12]); });
        stami.push([0, intero(ANTERA, 1), punti[6], 1]);
      }

    petali.sort((a, b) => a.fondo - b.fondo);
    // Aperto: un petalo alla volta, ognuno con il suo contorno. Da chiuso i petali si incrociano: contorni sotto, poi i riquadri dal fondo.
    const strati = o > 0.75 ? petali : [...petali.map((p) => ({ pezzi: [], orlo: p.orlo })), { pezzi: petali.flatMap((p) => p.pezzi).sort((a, b) => a[0] - b[0]), orlo: [] }];
    for (const { pezzi, orlo } of [...strati, { pezzi: stami, orlo: [] }]) {
      for (let s = 1; s < orlo.length; s++) {
        const a = orlo[s - 1], b = orlo[s];
        riempi([cx + a[0], cy + a[1], cx + a[2], cy + a[3], cx + b[2], cy + b[3], cx + b[0], cy + b[1]], NERO);
      }
      for (const [, colore, a, b, d, h] of pezzi) {
      if (d) { // un riquadro di petalo
        riempi([cx + a[0], cy + a[1], cx + b[0], cy + b[1], cx + d[0], cy + d[1], cx + h[0], cy + h[1]], colore);
        continue;
      }
      const antera = b === 1, m = antera ? 0.85 : b || 0.15, q = antera ? 0.3 : m, x = cx + a[0], y = cy + a[1];
      riempi([x - m, y - q, x + m, y - q, x + m, y + q, x - m, y + q], colore);
      }
    }
  }

  window.Ascii.fiori.gigli = {
    id: "gigli",
    nome: "Gigli",
    vista: [0, 0, 94, 131],
    righe: 63, // lettere grandi e alone, come i fiori misti
    scala: " .,,::;;--~~==++**xxoO0#%@",
    corpo: 1.04,
    alone: 0.27,
    dipingi(c, p, t) {
      c.lineJoin = c.lineCap = "round";
      const vento = Math.sin(t * 0.5) * 0.5;
      const foglie = (quali) => FOGLIE.forEach((f, i) => quali(f) && foglia(c, f, dolce((p - f[8]) / 0.17), vento * (i % 2 ? 1 : 0.6)));
      foglie((f) => f[1] >= 100); // il ciuffo in basso sta dietro agli steli
      [...BOCCIOLI, ...FIORI].forEach((f, i) => stelo(c, gambo(f), dolce((p - (i % 5) * 0.012) / 0.24)));
      foglie((f) => f[1] < 100);
      apriLastra(c);
      BOCCIOLI.forEach((f, i) => {
        const n = dolce((p - 0.24 - i * 0.02) / 0.2);
        giglio({ ...f, vy: -Math.sqrt(Math.max(0, 0.93 - f.vx * f.vx)), giro: 0.3 }, n, 0, mix(1, f.verde, n), t);
      });
      FIORI.forEach((f, i) => {
        const n = dolce((p - 0.24 - (i % 6) * 0.012) / 0.24), k = lim((p - f.via) / 0.29);
        const o = dolce(k) + Math.sin(k * Math.PI) * 0.05 * k;
        giglio(f, n, o, 1 - dolce((p - 0.32) / 0.16), t);
      });
      chiudiLastra(c);
    },
  };
})();
