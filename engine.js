/* Motore ASCII.
 *
 * Un "soggetto" sa dipingersi su un canvas normale: soggetto.dipingi(ctx, p, t)
 *   p = crescita da 0 (niente) a 1 (fiorito), t = secondi, per il movimento leggero.
 * Il motore lo dipinge in piccolo (pochi pixel per carattere), sceglie un carattere
 * per ogni cella in base alla luce e lo colora. Così fiori e foto usano lo stesso codice.
 *
 * Un soggetto può avere uno stile suo:
 *   densita = righe di testo rispetto al normale (0.5 = metà, lettere grandi il doppio)
 *   righe = in alternativa, quante righe è alto il soggetto: le lettere restano uguali
 *           rispetto al disegno in ogni formato
 *   scala = caratteri dal più leggero al più pieno, corpo = grandezza delle lettere nella riga
 *   alone = quanto splende il colore dietro le lettere, da 0 a 1
 */
(function (g) {
  const SCALA = " .,:-~=+czxosaeam"; // lettere basse: ogni riga resta un tratto, con il nero in mezzo
  const SS = 2; // campioni per lato in ogni cella
  const FORMA = 0.56; // larghezza / altezza di una cella

  const rumore = (x, y) => {
    const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
    return n - Math.floor(n);
  };

  class Motore {
    constructor(canvas) {
      this.canvas = canvas;
      this.ctx = canvas.getContext("2d");
      this.campione = document.createElement("canvas");
      this.cctx = this.campione.getContext("2d", { willReadFrequently: true });
      this.colori = document.createElement("canvas");
      this.kctx = this.colori.getContext("2d");
      this.densita = 1;
      this.fisse = 0; // righe volute dal soggetto, 0 = le decide la misura
    }

    /** w, h in pixel CSS; righe facoltativo: quante righe di testo. */
    misura(w, h, dpr, righe) {
      this.misure = [w, h, dpr, righe];
      this.righe = this.fisse || Math.round((righe || Math.max(80, Math.min(190, h / 3.6))) * this.densita);
      this.ch = (h * dpr) / this.righe;
      this.colonne = Math.max(1, Math.floor((w * dpr) / (this.ch * FORMA)));
      this.cw = (w * dpr) / this.colonne;
      this.canvas.width = Math.round(w * dpr);
      this.canvas.height = Math.round(h * dpr);
      this.campione.width = this.colonne * SS;
      this.campione.height = this.righe * SS;
      this.colori.width = this.colonne;
      this.colori.height = this.righe;
      this.pixel = this.kctx.createImageData(this.colonne, this.righe);
      const c = this.ctx;
      c.font = `700 100px Consolas, Menlo, "DejaVu Sans Mono", monospace`;
      this.avanzo = c.measureText("M").width / 100;
      // Le stelle stanno in posizioni fisse, scelte una volta sola.
      this.stelle = [];
      const n = Math.round((this.colonne * this.righe) / 190);
      for (let i = 0; i < n; i++)
        this.stelle.push({
          x: Math.floor(rumore(i, 1) * this.colonne),
          y: Math.floor(rumore(i, 2) * this.righe),
          f: rumore(i, 3) * 6.28,
        });
    }

    disegna(soggetto, p, t, margine = 0.04) {
      const densita = soggetto.densita || 1, scala = soggetto.scala || SCALA;
      const W = this.canvas.width, H = this.canvas.height;
      const v = soggetto.vista; // [x, y, larghezza, altezza]
      const m = Math.min(W, H) * margine;
      const k = Math.min((W - 2 * m) / v[2], (H - 2 * m) / v[3]);
      const fisse = soggetto.righe ? Math.round((soggetto.righe * H) / (v[3] * k)) : 0;
      if (densita !== this.densita || fisse !== this.fisse) { this.densita = densita; this.fisse = fisse; this.misura(...this.misure); }
      const { colonne: C, righe: R, cctx: s } = this;
      const ox = (W - v[2] * k) / 2 - v[0] * k;
      const oy = H - m - (v[1] + v[3]) * k - ((H - 2 * m - v[3] * k) / 2) * (soggetto.centra ? 1 : 0.5);
      s.setTransform(1, 0, 0, 1, 0, 0);
      s.clearRect(0, 0, C * SS, R * SS);
      s.setTransform((k * SS) / this.cw, 0, 0, (k * SS) / this.ch, (ox * SS) / this.cw, (oy * SS) / this.ch);
      soggetto.dipingi(s, p, t);

      const d = s.getImageData(0, 0, C * SS, R * SS).data;
      const o = this.pixel.data;
      const testo = [];
      for (let y = 0; y < R; y++) {
        let riga = "";
        for (let x = 0; x < C; x++) {
          let r = 0, gg = 0, b = 0, a = 0;
          for (let j = 0; j < SS; j++)
            for (let i = 0; i < SS; i++) {
              const q = ((y * SS + j) * C * SS + x * SS + i) * 4, al = d[q + 3];
              r += d[q] * al; gg += d[q + 1] * al; b += d[q + 2] * al; a += al;
            }
          const z = (y * C + x) * 4;
          if (a < 130) { o[z + 3] = 0; riga += " "; continue; }
          r /= a; gg /= a; b /= a;
          const copertura = Math.min(1, a / (255 * SS * SS));
          const luce = (Math.max(r, gg, b) * 0.55 + (r * 0.3 + gg * 0.59 + b * 0.11) * 0.45) / 255;
          let n = Math.pow(luce, 0.8) * (0.45 + 0.55 * copertura) + (rumore(x, y) - 0.5) * 0.16;
          n = Math.max(1, Math.min(scala.length - 1, Math.round(n * scala.length)));
          riga += scala[n];
          // Le lettere coprono solo parte della cella: si compensa con più luce e saturazione.
          const med = (r + gg + b) / 3, viva = (v) => Math.max(0, med + (v - med) * 1.18) * 1.5 + 14;
          const vr = viva(r), vg = viva(gg), vb = viva(b), tetto = Math.min(1, 255 / Math.max(vr, vg, vb)); // schiarisce senza cambiare tinta
          o[z] = vr * tetto; o[z + 1] = vg * tetto; o[z + 2] = vb * tetto; o[z + 3] = 255;
        }
        testo.push(riga);
      }

      if (soggetto.alone) {
        // Il colore rimpicciolito e poi ingrandito diventa una sfocatura che costa pochissimo.
        const a = (this.velo ??= document.createElement("canvas"));
        a.width = Math.ceil(C / 4); a.height = Math.ceil(R / 2);
        this.kctx.putImageData(this.pixel, 0, 0);
        a.getContext("2d").drawImage(this.colori, 0, 0, a.width, a.height);
      }

      // Puntini luminosi: entrano alla fine e solo dove è rimasto vuoto.
      const cielo = Math.max(0, Math.min(1, (p - 0.8) / 0.2));
      if (cielo > 0 && soggetto.stelle !== false)
        for (const st of this.stelle) {
          const z = (st.y * C + st.x) * 4;
          if (o[z + 3]) continue;
          const l = cielo * (0.5 + 0.5 * (0.5 + 0.5 * Math.sin(t * 1.3 + st.f)));
          o[z] = 235 * l; o[z + 1] = 228 * l; o[z + 2] = 205 * l; o[z + 3] = 255;
          testo[st.y] = testo[st.y].slice(0, st.x) + "." + testo[st.y].slice(st.x + 1);
        }

      // Prima tutte le righe in bianco, poi il colore attraverso le lettere.
      this.kctx.putImageData(this.pixel, 0, 0);
      const c = this.ctx, corpo = this.ch * (soggetto.corpo || 1.36);
      c.setTransform(1, 0, 0, 1, 0, 0);
      c.globalCompositeOperation = "source-over";
      c.clearRect(0, 0, W, H);
      c.font = `700 ${corpo}px Consolas, Menlo, "DejaVu Sans Mono", monospace`;
      c.textBaseline = "middle";
      c.fillStyle = "#fff";
      const sx = this.cw / (corpo * this.avanzo);
      for (let y = 0; y < R; y++) {
        c.setTransform(sx, 0, 0, 1, 0, (y + 0.5) * this.ch);
        c.fillText(testo[y], 0, 0);
      }
      c.setTransform(1, 0, 0, 1, 0, 0);
      c.globalCompositeOperation = "source-in";
      c.imageSmoothingEnabled = false;
      c.drawImage(this.colori, 0, 0, W, H);
      if (soggetto.alone) {
        c.globalCompositeOperation = "destination-over";
        c.globalAlpha = soggetto.alone;
        c.imageSmoothingEnabled = true;
        c.imageSmoothingQuality = "high";
        c.drawImage(this.velo, 0, 0, W, H);
        c.globalAlpha = 1;
      }
      c.globalCompositeOperation = "source-over";
    }
  }

  /** Una foto (immagine già caricata) come soggetto: i caratteri compaiono dal basso. */
  function soggettoFoto(id, nome, img) {
    const w = 100, h = (100 * img.naturalHeight) / img.naturalWidth;
    const N = 60, M = Math.max(1, Math.round((N * h) / w));
    return {
      id, nome, vista: [0, 0, w, h], centra: true, stelle: false,
      dipingi(c, p) {
        if (p >= 1) return void c.drawImage(img, 0, 0, w, h);
        const dw = w / N, dh = h / M;
        c.save();
        c.beginPath();
        for (let y = 0; y < M; y++)
          for (let x = 0; x < N; x++)
            if (p > (1 - y / M) * 0.55 + rumore(x, y) * 0.45) c.rect(x * dw, y * dh, dw * 1.02, dh * 1.02);
        c.clip();
        c.drawImage(img, 0, 0, w, h);
        c.restore();
      },
    };
  }

  g.Ascii = { Motore, soggettoFoto, rumore, fiori: {} };
})(window);
