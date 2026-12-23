/* Bouquet di gigli. Coordinate: x da 0 a 100, y verso il basso, base degli steli in (50, 124). */
(function () {
  const { rumore } = window.Ascii;
  const BASE = [50, 125];
  const T = Math.PI * 2;

  // [ombra al centro, tono medio, luce sulla punta, puntini e venature]
  const TINTE = {
    rosso: ["#8d0a18", "#e01c30", "#ff4048", "#3d0008"],
    rosa: ["#8d1f7c", "#dc62d2", "#ff9df0", "#6b0f57"],
    bianco: ["#8f9c62", "#dcd5c6", "#fffaf0", "#7d7a52"],
    pesca: ["#b0562c", "#f0a878", "#ffd9b8", "#8c3a17"],
    giallo: ["#b06c08", "#f0c818", "#fff04a", "#7d4604"],
    bordeaux: ["#6a0a38", "#c02a6c", "#ee5c9e", "#2c0214"],
    granata: ["#5a0610", "#b01824", "#e04040", "#240004"],
    crema: ["#9a8a4a", "#e6d6b0", "#fff6da", "#7a6428"],
  };

  // Dal fondo al primo piano. via = momento in cui inizia a sbocciare.
  const FIORI = [
    { x: 51, y: 13, r: 13, a: 0.15, tinta: "pesca", via: 0.62, giro: 0.25, piega: 0.8 },
    { x: 31, y: 23, r: 14.5, a: -0.35, tinta: "crema", via: 0.56, giro: 0.1, piega: 0.85 },
    { x: 72, y: 23, r: 15.5, a: 0.4, tinta: "giallo", via: 0.57, giro: 0.5, piega: 0.85 },
    { x: 21, y: 45, r: 15, a: -0.75, tinta: "giallo", via: 0.52, giro: 0.35, piega: 0.8 },
    { x: 81, y: 47, r: 16, a: 0.7, tinta: "bordeaux", via: 0.53, giro: 0.0, piega: 0.82 },
    { x: 20, y: 83, r: 14.5, a: -1.0, tinta: "giallo", via: 0.55, giro: 0.6, piega: 0.85 },
    { x: 82, y: 82, r: 14.5, a: 1.0, tinta: "granata", via: 0.56, giro: 0.2, piega: 0.85 },
    { x: 49, y: 34, r: 23, a: 0.0, tinta: "rosso", via: 0.44, giro: 0.42, piega: 0.95 },
    { x: 34, y: 60, r: 21.5, a: -0.3, tinta: "rosa", via: 0.46, giro: 0.05, piega: 0.93 },
    { x: 65, y: 62, r: 22, a: 0.3, tinta: "bianco", via: 0.48, giro: 0.3, piega: 0.93 },
    { x: 51, y: 84, r: 21.5, a: 0.05, tinta: "pesca", via: 0.5, giro: 0.55, piega: 0.95 },
  ];
  // Boccioli che restano chiusi in cima.
  const BOCCIOLI = [
    { x: 41, y: 5, a: -0.1, tinta: "crema", r: 7 },
    { x: 64, y: 4, a: 0.2, tinta: "bordeaux", r: 7.5 },
    { x: 13, y: 31, a: -0.5, tinta: "pesca", r: 6 },
    { x: 89, y: 32, a: 0.55, tinta: "giallo", r: 6 },
  ];

  const lim = (v) => Math.max(0, Math.min(1, v));
  const dolce = (v) => ((v = lim(v)), v * v * (3 - 2 * v));
  const molla = (v) => { const e = dolce(v); return e + Math.sin(e * Math.PI) * 0.1 * e; }; // supera appena e torna
  const mix = (a, b, k) => a + (b - a) * k;

  const gambo = (f) => {
    // Curva dalla base al fiore: parte quasi verticale, poi si apre a ventaglio.
    const bx = BASE[0] + (f.x - 50) * 0.13;
    return [bx, BASE[1], mix(bx, f.x, 0.42), mix(BASE[1], f.y, 0.55), f.x, f.y];
  };
  const sulGambo = (g, k) => {
    const u = 1 - k;
    return [u * u * g[0] + 2 * u * k * g[2] + k * k * g[4], u * u * g[1] + 2 * u * k * g[3] + k * k * g[5]];
  };

  function stelo(c, g, k, largo) {
    if (k <= 0) return;
    c.beginPath();
    c.moveTo(g[0], g[1]);
    for (let i = 1; i <= 14; i++) c.lineTo(...sulGambo(g, (k * i) / 14));
    c.lineWidth = largo;
    c.lineCap = "round";
    c.strokeStyle = "#4fa03c";
    c.stroke();
    c.lineWidth = largo * 0.4;
    c.strokeStyle = "#a5e07a";
    c.stroke();
  }

  // Foglia lanceolata che si incurva: base, direzione, lunghezza, curva.
  function foglia(c, x, y, ang, lung, curva, k, chiaro) {
    if (k <= 0.02) return;
    const L = lung * k, w = L * 0.15;
    c.save();
    c.translate(x, y);
    c.rotate(ang);
    const px = L, py = curva * L;
    c.beginPath();
    c.moveTo(0, 0);
    c.bezierCurveTo(L * 0.25, -w, L * 0.65, py * 0.25 - w, px, py);
    c.bezierCurveTo(L * 0.6, py * 0.45 + w * 0.8, L * 0.25, w, 0, 0);
    const gr = c.createLinearGradient(0, 0, px, py);
    gr.addColorStop(0, "#174d1b");
    gr.addColorStop(0.55, chiaro ? "#5fbd48" : "#2f8a2f");
    gr.addColorStop(1, chiaro ? "#e6fbcb" : "#8fdc6c");
    c.fillStyle = gr;
    c.fill();
    c.beginPath();
    c.moveTo(L * 0.06, 0);
    c.quadraticCurveTo(L * 0.55, py * 0.22, px, py);
    c.lineWidth = 0.6;
    c.strokeStyle = "#0f3a14";
    c.stroke();
    c.lineWidth = 0.5;
    c.stroke();
    c.restore();
  }

  function petalo(c, L, w, t, scuro) {
    c.beginPath();
    c.moveTo(0, 0);
    c.bezierCurveTo(L * 0.12, -w * 0.55, L * 0.4, -w * 1.3, L * 0.66, -w * 0.7);
    c.quadraticCurveTo(L * 0.84, -w * 0.26, L, 0);
    c.quadraticCurveTo(L * 0.84, w * 0.26, L * 0.66, w * 0.7);
    c.bezierCurveTo(L * 0.4, w * 1.3, L * 0.12, w * 0.55, 0, 0);
    const gr = c.createLinearGradient(0, 0, L, 0);
    gr.addColorStop(0, t[0]);
    gr.addColorStop(0.3, t[1]);
    gr.addColorStop(0.8, t[2]);
    gr.addColorStop(1, t[2]);
    c.fillStyle = gr;
    c.fill();
    if (scuro) { c.fillStyle = `rgba(0,0,0,${scuro})`; c.fill(); }
    // Bordo in ombra: separa un petalo dall'altro quando diventa testo.
    c.lineWidth = 0.95;
    c.strokeStyle = "rgba(0,0,0,0.85)";
    c.stroke();
    // Venatura centrale e due laterali.
    c.lineWidth = 0.6;
    c.strokeStyle = t[3] + "d0";
    c.beginPath(); c.moveTo(L * 0.08, 0); c.lineTo(L * 0.86, 0); c.stroke();
    c.lineWidth = 0.35;
    c.strokeStyle = t[3] + "60";
    for (const s of [-1, 1]) {
      c.beginPath(); c.moveTo(L * 0.15, s * w * 0.12);
      c.quadraticCurveTo(L * 0.5, s * w * 0.75, L * 0.82, s * w * 0.25); c.stroke();
    }
  }

  function bocciolo(c, r, t, verde) {
    // Fuso rivolto verso +x.
    const w = r * 0.32;
    c.beginPath();
    c.moveTo(0, 0);
    c.bezierCurveTo(r * 0.1, -w * 1.3, r * 0.75, -w * 1.2, r, 0);
    c.bezierCurveTo(r * 0.75, w * 1.2, r * 0.1, w * 1.3, 0, 0);
    const gr = c.createLinearGradient(0, 0, r, 0);
    gr.addColorStop(0, "#5a8a3c");
    gr.addColorStop(0.35, verde > 0.5 ? "#7f9a58" : t[1]);
    gr.addColorStop(1, verde > 0.5 ? "#b8bd8a" : t[2]);
    c.fillStyle = gr;
    c.fill();
    c.lineWidth = 0.5;
    c.strokeStyle = t[3] + "a0";
    c.beginPath(); c.moveTo(r * 0.1, 0); c.lineTo(r * 0.95, 0); c.stroke();
  }

  function giglio(c, f, nasce, apre, t) {
    if (nasce <= 0) return;
    const tinta = TINTE[f.tinta];
    const respiro = Math.sin(t * 0.9 + f.x) * 0.035;
    const su = -Math.PI / 2 + f.a; // direzione del bocciolo
    c.save();
    c.translate(f.x + Math.sin(t * 0.7 + f.y) * 0.45, f.y + Math.cos(t * 0.6 + f.x) * 0.25);
    if (apre <= 0.02) {
      c.rotate(su + respiro);
      bocciolo(c, f.r * 0.62 * nasce, tinta, 1 - nasce);
      c.restore();
      return;
    }
    const o = molla(apre), chiuso = 1 - o;
    c.scale(1, mix(1, f.piega, o));
    const L = f.r * mix(0.62, 1.16, o);
    // Tre petali dietro, tre davanti.
    for (const strato of [0, 1])
      for (let i = 0; i < 3; i++) {
        const n = i * 2 + strato;
        const aperto = (n / 6) * T + f.giro + respiro;
        // Da chiuso i petali puntano tutti verso l'alto, poi ruotano fino al loro posto.
        let delta = ((aperto - su + Math.PI) % T + T) % T - Math.PI;
        const ang = su + delta * mix(0.12, 1, o);
        const corto = 1 - 0.25 * chiuso * Math.abs(delta / Math.PI);
        c.save();
        c.rotate(ang);
        petalo(c, L * corto * (strato ? 0.97 : 1), f.r * mix(0.17, strato ? 0.27 : 0.22, o), tinta, strato ? 0 : 0.2);
        c.restore();
      }
    // Puntini vicino al centro.
    if (o > 0.5) {
      c.fillStyle = tinta[3];
      for (let i = 0; i < 34; i++) {
        const a = rumore(i, f.x) * T, d = (0.14 + rumore(i, f.y) * 0.32) * f.r;
        c.globalAlpha = (o - 0.5) * 1.5 > 1 ? 1 : (o - 0.5) * 1.5;
        c.fillRect(Math.cos(a) * d - 0.3, Math.sin(a) * d - 0.3, 0.6, 0.6);
      }
      c.globalAlpha = 1;
      // Gola verde e stami.
      c.fillStyle = "#93a83e";
      c.beginPath(); c.arc(0, 0, f.r * 0.07, 0, T); c.fill();
      const s = dolce((o - 0.55) / 0.45);
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * T + f.giro + 0.5, d = f.r * 0.4 * s;
        const ex = Math.cos(a) * d, ey = Math.sin(a) * d - f.r * 0.06 * s;
        c.lineWidth = 0.5;
        c.strokeStyle = "#d8dc9a";
        c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(ex * 0.5, ey * 0.5 - 1, ex, ey); c.stroke();
        c.lineWidth = 1.15;
        c.strokeStyle = f.tinta === "granata" || f.tinta === "bordeaux" ? "#ffb347" : "#7a2c08";
        c.beginPath();
        c.moveTo(ex - Math.sin(a) * 1.3, ey + Math.cos(a) * 1.3);
        c.lineTo(ex + Math.sin(a) * 1.3, ey - Math.cos(a) * 1.3);
        c.stroke();
      }
    }
    c.restore();
  }

  window.Ascii.fiori.gigli = {
    id: "gigli",
    nome: "Gigli",
    vista: [3, -4, 94, 130],
    dipingi(c, p, t) {
      c.lineJoin = "round";
      const tutti = [...BOCCIOLI, ...FIORI];
      const vento = Math.sin(t * 0.5) * 0.03;

      // 1. Steli
      tutti.forEach((f, i) => stelo(c, gambo(f), dolce((p - (i % 5) * 0.012) / 0.27), 1.15));

      // 2. Foglie lungo gli steli
      tutti.forEach((f, i) => {
        const g = gambo(f), verso = f.x < 50 ? -1 : 1;
        (i % 3 ? [0.4, 0.64] : [0.5]).forEach((k, j) => {
          const [x, y] = sulGambo(g, k), lato = j % 2 ? -verso : verso;
          const ang = lato > 0 ? -1.12 + j * 0.15 : Math.PI + 1.12 - j * 0.15;
          foglia(c, x, y, ang + vento * lato, 18 - j * 3, 0.42 * lato, dolce((p - 0.13 - k * 0.2 - (i % 4) * 0.015) / 0.2), (i + j) % 2);
        });
      });

      // 3. Ciuffo alla base
      for (let i = 0; i < 13; i++) {
        const k = i / 12, lato = k < 0.5 ? -1 : 1, l = 23 + rumore(i, 7) * 11;
        const apertura = Math.abs(k - 0.5) * 2;
        const ang = lato > 0 ? -1.4 + apertura * 0.92 : Math.PI + 1.4 - apertura * 0.92;
        foglia(c, 50 + (k - 0.5) * 11, 125 - rumore(i, 9) * 11, ang + vento * lato, l, 0.3 * lato, dolce((p - 0.1 - rumore(i, 4) * 0.08) / 0.24), i % 2);
      }

      // 4. Boccioli e fiori
      BOCCIOLI.forEach((f, i) => {
        const n = dolce((p - 0.27 - i * 0.02) / 0.2);
        if (n <= 0) return;
        c.save();
        c.translate(f.x, f.y);
        c.rotate(-Math.PI / 2 + f.a + vento);
        bocciolo(c, f.r * n, TINTE[f.tinta], 1 - n);
        c.restore();
      });
      FIORI.forEach((f, i) => giglio(c, f, dolce((p - 0.27 - (i % 6) * 0.012) / 0.17), lim((p - f.via) / 0.28), t));
    },
  };
})();
