// Blížící se termíny: naléhavost, texty a odkazy. Bez práce se stránkou, aby šly testovat v Node.
// Řádky dodá databáze (funkce roz_terminy, viz supabase/terminy.sql).
(function (root, tovarna) {
  if (typeof module !== "undefined" && module.exports) module.exports = tovarna();
  else root.TerminyVypocty = tovarna();
})(typeof self !== "undefined" ? self : this, function () {
  const WEB = "https://jakubpechoucek-glitch.github.io/";
  const DEN = 86400000, HORI_DNI = 7;

  // druh → ikona, název, aplikace a místo v ní
  const DRUHY = {
    konec:      { ikona: "🏢", nazev: "Konec nájmu", app: "bytykpronajmu/", kam: (id) => "#/najem/" + id },
    skoncil:    { ikona: "🏢", nazev: "Nájem skončil", app: "bytykpronajmu/", kam: (id) => "#/najem/" + id },
    dolozka:    { ikona: "🏢", nazev: "Odeslat zvýšení nájmu", app: "bytykpronajmu/", kam: (id) => "#/najem/" + id },
    fixace:     { ikona: "🏢", nazev: "Konec fixace hypotéky", app: "bytykpronajmu/", kam: (id) => "#/byt/" + id },
    doklad:     { ikona: "🪪", app: "osobni_doklady/", kam: (id) => "#doklad/" + id },
    pripominka: { ikona: "🚗", app: "car-log/", kam: (id) => "#pripominka-" + id },
    doplnit:    { ikona: "🚗", nazev: "Doplnit STK a pojištění", app: "car-log/", kam: () => "#pripominka" },
  };
  const PORADI = { hori: 0, resit: 1, pozdeji: 2, doplnit: 3 };

  const cas = (iso) => Date.UTC(+iso.slice(0, 4), +iso.slice(5, 7) - 1, +iso.slice(8, 10));
  const dnuDo = (iso, dnes) => Math.round((cas(iso) - cas(dnes)) / DEN);
  const datum = (iso) => `${+iso.slice(8, 10)}. ${+iso.slice(5, 7)}. ${iso.slice(0, 4)}`;
  const sklonuj = (n, jeden, dva, pet) => `${n} ${n === 1 ? jeden : n < 5 ? dva : pet}`;
  // Dnešek podle hodin v zařízení, ne UTC: jinak by po půlnoci platil včerejšek.
  function dnesISO(ted) {
    const d = ted || new Date();
    return [d.getFullYear(), String(d.getMonth() + 1).padStart(2, "0"), String(d.getDate()).padStart(2, "0")].join("-");
  }

  function zaKdy(dni) {
    if (dni === 0) return "dnes";
    if (dni === 1) return "zítra";
    if (dni === -1) return "včera";
    if (dni < 0) return dni >= -60 ? `před ${-dni} dny` : `před ${Math.round(-dni / 30.44)} měsíci`;
    return "za " + (dni <= 60 ? sklonuj(dni, "den", "dny", "dní") : sklonuj(Math.round(dni / 30.44), "měsíc", "měsíce", "měsíců"));
  }
  const km = (n) => String(Math.abs(n)).replace(/\B(?=(\d{3})+$)/g, "\u00a0") + "\u00a0km";

  function polozka(r, dnes, demo) {
    const d = DRUHY[r.druh];
    if (!d) return null;                                   // druh, který tahle verze stránky ještě nezná
    const dni = r.datum ? dnuDo(r.datum, dnes) : null;
    const kmDni = r.zbyva_km == null ? null : r.zbyva_km / 35;   // 1 km ≈ 1/35 dne, stejně jako Car-log
    const podleKm = kmDni !== null && (dni === null || kmDni < dni);
    const naleha = Math.min(dni ?? Infinity, kmDni ?? Infinity);
    const resit = Boolean(r.resit_od) && r.resit_od <= dnes;
    const stav = r.druh === "doplnit" ? "doplnit" : !resit ? "pozdeji" : (dni !== null && dni <= HORI_DNI) || (kmDni !== null && kmDni < 0) ? "hori" : "resit";
    return {
      stav, naleha, ikona: d.ikona, nazev: d.nazev || r.nazev, koho: r.koho || "",
      datum: r.datum ? datum(r.datum) : "",
      stitek: stav === "doplnit" ? "chybí" : podleKm ? (r.zbyva_km < 0 ? "přejeto o " : "zbývá ") + km(r.zbyva_km) : zaKdy(dni),
      odkaz: WEB + d.app + (demo ? "?demo" : d.kam(encodeURIComponent(r.id))),
    };
  }

  // Seřazené položky: co hoří, co je čas řešit, co přijde později, co chybí doplnit.
  function priprav(radky, dnes, demo) {
    const vse = radky.map((r) => polozka(r, dnes, demo)).filter(Boolean)
      .sort((a, b) => PORADI[a.stav] - PORADI[b.stav] || (a.naleha === b.naleha ? 0 : a.naleha - b.naleha));
    const kResi = vse.filter((p) => p.stav === "hori" || p.stav === "resit");
    return { vse, kResi, hori: vse.filter((p) => p.stav === "hori").length, dalsi: vse.find((p) => p.stav === "pozdeji") || vse.find((p) => p.stav === "doplnit") || null };
  }

  return { priprav, polozka, zaKdy, dnuDo, dnesISO };
});
