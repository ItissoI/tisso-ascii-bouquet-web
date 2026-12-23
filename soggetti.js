/* Carica i soggetti elencati in soggetti.json: fiori (codice) e foto (già convertite). */
(function (g) {
  const script = (src) => new Promise((ok, no) => {
    const s = document.createElement("script");
    s.src = src; s.onload = ok; s.onerror = () => no(new Error("Non trovato: " + src));
    document.head.appendChild(s);
  });
  const immagine = (src) => new Promise((ok, no) => {
    const i = new Image();
    i.onload = () => ok(i); i.onerror = () => no(new Error("Immagine non leggibile"));
    i.src = src;
  });

  /** base: percorso della cartella app/, con la barra finale. */
  g.Ascii.caricaSoggetti = async (base = "") => {
    let elenco;
    try {
      const r = await fetch(base + "soggetti.json");
      if (!r.ok) throw new Error(r.status);
      elenco = await r.json();
    } catch (e) {
      console.error("soggetti.json", e);
      elenco = [{ id: "gigli", nome: "Gigli", tipo: "fiore" }];
    }
    const esiti = await Promise.all(elenco.map(async (v) => {
      try {
        if (v.tipo === "foto") {
          const f = await (await fetch(`${base}foto/${v.id}.json`)).json();
          return g.Ascii.soggettoFoto(v.id, v.nome, await immagine(f.img));
        }
        if (!g.Ascii.fiori[v.id]) await script(`${base}fiori/${v.id}.js`);
        return g.Ascii.fiori[v.id];
      } catch (e) {
        console.error(v.id, e); // un soggetto rotto non blocca gli altri
        return null;
      }
    }));
    return esiti.filter(Boolean);
  };
})(window);
