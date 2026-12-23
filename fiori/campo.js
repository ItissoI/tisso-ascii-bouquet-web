/* Fiori misti: un mazzo di campo, fiori tutti diversi, legati da un nastro. Coordinate: x da 0 a 100, y verso il basso.
 *
 * p da 0 a 1 = cresce e sboccia; da 1 a 2 = i fiori diventano farfalle e volano via;
 * da 2 a 3 = sugli steli rimasti rinascono i fiori. A 3 è come a 1.
 */
(function () {
  const { rumore } = window.Ascii;
  const T = Math.PI * 2, NODO = [50, 85];
  const lim = (v) => Math.max(0, Math.min(1, v));
  const dolce = (v) => ((v = lim(v)), v * v * (3 - 2 * v));
  const mix = (a, b, k) => a + (b - a) * k;

  // tipo, posizione, raggio, colori [cuore, petalo vicino al cuore, punta, bottone], via = quando si apre.
  const FIORI = [
    { tipo: "stella", x: 24.5, y: 41, r: 7.5, c: ["#7a1238", "#b02058", "#e0609a", "#ffd070"], via: 0.7 },
    { tipo: "cosmea", x: 89, y: 47.5, r: 9.5, c: ["#8a1458", "#c8388c", "#ff9cd0", "#ffe08a"], via: 0.74 },
    { tipo: "cosmea", x: 11, y: 48, r: 9, c: ["#a03468", "#d870a4", "#ffd0e4", "#ffe08a"], via: 0.72 },
    { tipo: "margherita", x: 26, y: 24.5, r: 10, c: ["#c8c8c0", "#f0f0ea", "#ffffff", "#ffd23c"], via: 0.54 },
    { tipo: "cosmea", x: 38.5, y: 27, r: 9.5, c: ["#94285a", "#d05c94", "#ffb4d4", "#ffb060"], via: 0.58 },
    { tipo: "fiordaliso", x: 62, y: 25, r: 9.5, c: ["#1c3c9c", "#3a72dc", "#8cbcff", "#e4ecff"], via: 0.56 },
    { tipo: "ranuncolo", x: 78, y: 25, r: 8.8, c: ["#c8401c", "#f07848", "#ffd4b4", "#ffe070"], via: 0.62 },
    { tipo: "ranuncolo", x: 51, y: 9.5, r: 7.8, c: ["#d8482c", "#f48058", "#ffd8bc", "#fff08a"], via: 0.5 },
    { tipo: "ranuncolo", x: 39, y: 47.5, r: 6.6, c: ["#e06034", "#f49468", "#ffdcc0", "#ffe070"], via: 0.68 },
    { tipo: "stella", x: 50, y: 38, r: 8.5, c: ["#8c1460", "#cc3090", "#ff84c8", "#ffffff"], via: 0.52 },
    { tipo: "papavero", x: 25.5, y: 52, r: 9, c: ["#4c0804", "#b42410", "#f8542c", "#ffc890"], via: 0.66 },
    { tipo: "margherita", x: 82, y: 61, r: 5, c: ["#8890c0", "#c4c8f0", "#f4f4ff", "#ffffff"], via: 0.64 },
    { tipo: "giglio", x: 67, y: 41.5, r: 11, c: ["#c49878", "#f4ece4", "#ffffff", "#ffb040"], via: 0.6 },
    { tipo: "narciso", x: 78.5, y: 50.5, r: 9, c: ["#d8d4c8", "#f8f4ea", "#ffffff", "#ffc81c"], via: 0.68 },
  ];

  const stelo = (f, i) => {
    const b = 50 + (f.x - 50) * 0.07 + (rumore(i, 5) - 0.5) * 2;
    return [b, NODO[1], mix(b, f.x, 0.35), mix(NODO[1], f.y, 0.62), f.x, f.y];
  };
  const su = (g, k) => {
    const u = 1 - k;
    return [u * u * g[0] + 2 * u * k * g[2] + k * k * g[4], u * u * g[1] + 2 * u * k * g[3] + k * k * g[5]];
  };

  // Foglie sottili: fitte e in ombra vicino al nodo, rade verso l'alto.
  const VERDI = ["#2a6c34", "#4a9c50", "#78bc70", "#a4d090", "#3c9478", "#98bc60"];
  const FOGLIE = Array.from({ length: 74 }, (_, i) => {
    const lato = i % 2 ? 1 : -1, k = rumore(i, 11), alto = Math.pow(rumore(i, 12), 1.3);
    const ang = -Math.PI / 2 + lato * mix(1.42, 0.12, Math.pow(alto, 0.7)) * (0.75 + k * 0.3);
    return {
      x: 50 + lato * k * 6, y: 84 - alto * 16, ang, l: mix(17, 27, rumore(i, 13)) * mix(1, 0.85, alto),
      w: mix(1.6, 3, rumore(i, 14)), curva: lato * mix(-0.05, 0.28, rumore(i, 15)), v: Math.floor(rumore(i, 16) * VERDI.length), via: 0.08 + alto * 0.12 + k * 0.05,
    };
  });
  // Rametti che escono ai lati, con qualche fiorellino in cima.
  const RAMETTI = [[8, 65, "#ffe070"], [16, 60, "#b4f09c"], [92, 66, "#d8d8ff"], [70, 58, "#b4f09c"], [33, 57, "#a0b8ff"], [60, 55, "#9cf0d0"], [89, 58, "#b4f09c"]];

  function foglia(c, f, k, t) {
    if (k <= 0.02) return;
    const L = f.l * k, w = f.w * (0.4 + 0.6 * k);
    c.save();
    c.translate(f.x, f.y);
    c.rotate(f.ang + Math.sin(t * 0.7 + f.x + f.l) * 0.025);
    const g = c.createLinearGradient(0, 0, L, 0);
    g.addColorStop(0, "#163c1c"); g.addColorStop(0.45, VERDI[f.v]); g.addColorStop(0.85, VERDI[(f.v + 2) % 6]); g.addColorStop(1, "#cce8b8");
    c.fillStyle = g;
    c.beginPath();
    c.moveTo(0, -0.4);
    c.quadraticCurveTo(L * 0.5, -w * 0.5 + f.curva * L * 0.3, L, f.curva * L);
    c.quadraticCurveTo(L * 0.5, w * 0.6 + f.curva * L * 0.3, 0, 0.4);
    c.fill();
    c.restore();
  }

  function petalo(c, L, w, punta, col) {
    const g = c.createLinearGradient(0, 0, L, 0);
    g.addColorStop(0, col[0]); g.addColorStop(0.4, col[1]); g.addColorStop(1, col[2]);
    c.fillStyle = g;
    c.beginPath();
    c.moveTo(0, 0);
    c.bezierCurveTo(L * 0.3, -w, L * mix(1, 0.6, punta), -w * mix(1.1, 0.8, punta), L, 0);
    c.bezierCurveTo(L * mix(1, 0.6, punta), w * mix(1.1, 0.8, punta), L * 0.3, w, 0, 0);
    c.fill();
    c.lineWidth = 0.35;
    c.strokeStyle = "rgba(0,0,0,.45)";
    c.stroke();
  }
  const corolla = (c, n, L, w, punta, col, giro = 0) => {
    for (let i = 0; i < n; i++) {
      c.save();
      c.rotate(giro + (i / n) * T);
      petalo(c, L * (0.92 + rumore(i, n + L) * 0.12), w, punta, col);
      c.restore();
    }
  };
  const tondo = (c, r, colore, y = 0) => { c.fillStyle = colore; c.beginPath(); c.arc(0, y, r, 0, T); c.fill(); };

  const TIPI = {
    margherita(c, r, k) { corolla(c, 13, r, r * 0.13, 0.2, k); tondo(c, r * 0.3, k[3]); tondo(c, r * 0.12, "#c88414"); },
    cosmea(c, r, k) { corolla(c, 7, r, r * 0.33, 0.1, k); tondo(c, r * 0.17, k[3]); },
    stella(c, r, k) { corolla(c, 6, r, r * 0.25, 0.8, k, 0.3); corolla(c, 6, r * 0.7, r * 0.2, 0.8, k, 0.82); tondo(c, r * 0.16, k[3]); },
    fiordaliso(c, r, k) { corolla(c, 9, r, r * 0.17, -0.4, k); corolla(c, 7, r * 0.55, r * 0.16, 0.3, k, 0.3); tondo(c, r * 0.16, k[3]); },
    giglio(c, r, k) { corolla(c, 3, r, r * 0.3, 0.75, k, 0.5); corolla(c, 3, r, r * 0.34, 0.75, k, 0.5 + T / 6); for (let i = 0; i < 5; i++) { c.save(); c.rotate(i * 1.3); c.translate(r * 0.36, 0); tondo(c, r * 0.07, k[3]); c.restore(); } },
    narciso(c, r, k) { corolla(c, 6, r, r * 0.32, 0.5, k, 0.25); tondo(c, r * 0.46, "#c07c08"); tondo(c, r * 0.4, k[3]); tondo(c, r * 0.18, "#a86400"); },
    papavero(c, r, k) {
      corolla(c, 5, r, r * 0.62, 0, k, 0.4);
      const g = c.createRadialGradient(0, 0, 0, 0, 0, r * 0.75);
      g.addColorStop(0, "rgba(40,4,0,.8)"); g.addColorStop(1, "rgba(40,4,0,0)");
      tondo(c, r * 0.75, g);
      for (let i = 0; i < 6; i++) { c.save(); c.rotate(i * 1.05); c.translate(r * 0.2, 0); tondo(c, r * 0.05, k[3]); c.restore(); }
    },
    ranuncolo(c, r, k) { // petali fitti, uno sull'altro: chiari fuori, caldi dentro
      for (let j = 0; j < 5; j++) {
        const q = 1 - j * 0.19, n = 9 - j;
        const g = c.createRadialGradient(0, 0, r * q * 0.3, 0, 0, r * q);
        g.addColorStop(0, k[0]); g.addColorStop(0.55, j < 2 ? k[1] : k[0]); g.addColorStop(1, j < 2 ? k[2] : k[1]);
        c.fillStyle = g;
        c.beginPath();
        for (let i = 0; i <= n * 6; i++) {
          const a = (i / (n * 6)) * T + j * 0.7, d = r * q * (0.95 + 0.05 * Math.cos(a * n));
          c[i ? "lineTo" : "moveTo"](Math.cos(a) * d, Math.sin(a) * d);
        }
        c.fill();
        c.lineWidth = 0.3; c.strokeStyle = "rgba(90,16,0,.5)"; c.stroke();
      }
      tondo(c, r * 0.11, k[3]);
    },
  };

  function fiore(c, f, nasce, apre, t) {
    if (nasce <= 0.02) return;
    const fuori = Math.atan2(f.y - 72, f.x - 50);
    c.save();
    c.translate(f.x + Math.sin(t * 0.7 + f.y) * 0.4, f.y + Math.cos(t * 0.6 + f.x) * 0.25);
    if (apre < 0.98) { // bocciolo: chiaro in punta, verde alla base
      const r = f.r * 0.5 * nasce * (1 - apre * 0.5);
      c.save();
      c.rotate(fuori);
      const g = c.createLinearGradient(-r, 0, r, 0);
      g.addColorStop(0, "#4c9c48"); g.addColorStop(0.5, f.c[1]); g.addColorStop(1, f.c[2]);
      c.fillStyle = g;
      c.beginPath(); c.ellipse(0, 0, r, r * 0.55, 0, 0, T); c.fill();
      c.restore();
    }
    if (apre > 0.02) {
      const o = apre + Math.sin(apre * Math.PI) * 0.08 * apre;
      c.rotate(fuori); c.scale(mix(0.5, 0.92, o), 1); c.rotate(-fuori + (1 - o) * 0.6); // visto un po' di lato
      TIPI[f.tipo](c, f.r * mix(0.3, 1, o), f.c);
    }
    c.restore();
  }

  function farfalla(c, f, i, q, t) {
    // Prima si stacca restando sul posto, poi sale ondeggiando.
    const nasce = dolce(q / 0.22), sale = Math.pow(lim((q - 0.18) / 0.82), 1.5);
    const x = f.x + Math.sin(sale * 7 + i) * 9 * sale + (f.x - 50) * 0.5 * sale, y = f.y - sale * (f.y + 75);
    const batte = 0.25 + 0.75 * Math.abs(Math.cos(t * 5 + i * 1.7)), r = f.r * 0.95;
    c.save();
    c.translate(x, y);
    c.rotate(Math.sin(sale * 7 + i + 1.2) * 0.35);
    c.scale(mix(0.3, 1, nasce), mix(0.3, 1, nasce));
    for (const lato of [-1, 1]) {
      c.save();
      c.scale(lato * batte, 1);
      for (const [ax, ay, rx, ry, a] of [[0.55, 0.42, 0.42, 0.34, 0.6], [0.62, -0.38, 0.62, 0.42, -0.6]]) {
        const g = c.createRadialGradient(0, 0, 0, 0, 0, r * 1.2);
        g.addColorStop(0, f.c[0]); g.addColorStop(0.45, f.c[1]); g.addColorStop(1, f.c[2]);
        c.fillStyle = g;
        c.beginPath(); c.ellipse(ax * r, ay * r, rx * r, ry * r, a, 0, T); c.fill();
        c.lineWidth = 0.3; c.strokeStyle = "rgba(0,0,0,.5)"; c.stroke();
      }
      c.restore();
    }
    c.fillStyle = f.c[3];
    c.beginPath(); c.ellipse(0, 0, r * 0.08, r * 0.45, 0, 0, T); c.fill();
    c.restore();
  }

  window.Ascii.fiori.campo = {
    id: "campo",
    nome: "Misti",
    vista: [-1, 0, 102, 106],
    densita: 0.5,
    scala: " .,,::;;--~~==++**xxoO0#%@",
    corpo: 1.04,
    alone: 0.27,
    finale: 9000, // millisecondi del volo delle farfalle
    dipingi(c, p, t) {
      c.lineJoin = c.lineCap = "round";
      const volo = p > 2 ? 0 : lim(p - 1), fiori = p > 2 ? mix(0.26, 1, lim(p - 2)) : Math.min(1, p);
      p = Math.min(1, p);

      // Gambi sotto il nodo, tagliati dritti.
      const gambi = dolce(p / 0.12);
      for (let i = 0; i < 7; i++) {
        c.strokeStyle = i % 2 ? "#245c2a" : "#347c3a";
        c.lineWidth = 1.25;
        c.beginPath(); c.moveTo(46.4 + i * 1.2, 105); c.lineTo(mix(46.4 + i * 1.2, 47 + i, gambi), mix(105, NODO[1], gambi)); c.stroke();
      }
      // Steli fino ai fiori.
      FIORI.forEach((f, i) => {
        const k = dolce((p - 0.06 - (i % 5) * 0.012) / 0.24);
        if (k <= 0) return;
        const g = stelo(f, i);
        c.beginPath(); c.moveTo(g[0], g[1]);
        for (let j = 1; j <= 10; j++) c.lineTo(...su(g, (k * j) / 10));
        c.strokeStyle = i % 3 ? "#4c9850" : "#70b068"; c.lineWidth = 0.95; c.stroke();
      });
      RAMETTI.forEach(([x, y, colore], i) => {
        const k = dolce((p - 0.16 - i * 0.01) / 0.2);
        if (k <= 0) return;
        const g = [50, NODO[1] - 3, mix(50, x, 0.5), y + 9, x, y];
        c.strokeStyle = "#54b858"; c.lineWidth = 0.7;
        c.beginPath(); c.moveTo(g[0], g[1]);
        for (let j = 1; j <= 8; j++) c.lineTo(...su(g, (k * j) / 8));
        c.stroke();
        for (let j = 0; j < 7; j++) {
          const [a, b] = su(g, k * (0.62 + j * 0.06)), l = (rumore(i, j) - 0.5) * 5;
          c.fillStyle = j > 4 ? colore : "#7cdc74";
          c.beginPath(); c.ellipse(a + l * 0.5, b + l, 1.3, 0.7, l, 0, T); c.fill();
        }
      });
      FOGLIE.forEach((f) => foglia(c, f, dolce((p - f.via) / 0.18), t));

      // Nastro con fiocco.
      const n = dolce((p - 0.1) / 0.1);
      if (n > 0) {
        c.save();
        c.translate(50, NODO[1] + 1.5); c.scale(n, 1);
        c.fillStyle = "#d84c88"; c.beginPath(); c.roundRect(-5.6, -2.6, 11.2, 5.2, 1.2); c.fill();
        c.fillStyle = "#ffb0d0"; c.beginPath(); c.roundRect(-5.6, -1.9, 11.2, 1.3, 0.6); c.fill();
        for (const l of [-1, 1]) {
          c.fillStyle = "#f07cac"; c.beginPath(); c.ellipse(l * 2.9, 0.3, 2.7, 1.5, l * 0.35, 0, T); c.fill();
          c.strokeStyle = "#ffb8d4"; c.lineWidth = 0.8; c.beginPath(); c.moveTo(0, 1); c.quadraticCurveTo(l * 2.4, 4, l * 2.6, 7.5); c.stroke();
        }
        tondo(c, 1.1, "#ffffff", 0.3);
        c.restore();
      }

      FIORI.forEach((f, i) => {
        const q = lim((volo - ((i * 5) % 14) * 0.03) / 0.58);
        fiore(c, f, dolce((fiori - 0.26 - (i % 6) * 0.014) / 0.16) * (1 - dolce(q / 0.2)), dolce((fiori - 0.42 - (f.via - 0.5) * 1.2) / 0.24), t);
      });
      if (volo > 0) FIORI.forEach((f, i) => { const q = lim((volo - ((i * 5) % 14) * 0.03) / 0.58); if (q > 0 && q < 1) farfalla(c, f, i, q, t); });
    },
  };
})();
