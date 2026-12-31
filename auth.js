// Společné přihlášení rodiny pro všechny weby na jakubpechoucek-glitch.github.io.
//
// Weby sdílejí jeden origin, takže přihlášení uložené tady (localStorage)
// vidí všechny. Chráněný web načte:
//   <script src="/rozcestnik/vendor/supabase-js-2.45.4.js"></script>
//   <script src="/rozcestnik/auth.js"></script>
// a zavolá  await RodinaAuth.vyzadujPrihlaseni()  – nepřihlášeného pošle na
// Rozcestník a po přihlášení ho vrátí zpět.
//
// Klíč níže je veřejný „anon/publishable" klíč Supabase – smí být v kódu,
// data chrání pravidla v databázi (jen členové rodiny z tabulky clenove).
(function () {
  "use strict";

  const SUPABASE_URL = "https://unoefgbzymlwwehgzusf.supabase.co";
  const SUPABASE_KEY = "sb_publishable_0slnWPDezyFgiOmUGDal4Q_B5ZGz7i_";  // veřejný publishable klíč

  const LOGIN_URL = "/rozcestnik/";
  // Přišel uživatel z e-mailového odkazu na obnovu hesla? (zjistit dřív,
  // než klient Supabase token z adresy zpracuje a smaže)
  const zOdkazuNaObnovu = /type=recovery/.test(location.hash);
  const nastaveno = Boolean(SUPABASE_URL && SUPABASE_KEY && window.supabase);
  const client = nastaveno
    ? window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY, {
        auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true, storageKey: "rodina-auth" },
      })
    : null;

  // { session, clen, jmeno, email, nedostupne } – clen = je e-mail v tabulce clenove
  // nedostupne = databáze neodpověděla (výpadek, bez internetu), takže o členství nic nevíme.
  // Nesmí se to zaměnit s „není člen rodiny“. Po první chybě se to jednou zkusí znovu.
  async function stav() {
    if (!client) return { session: null, clen: false };
    const { data, error } = await client.auth.getSession();
    const session = data.session;
    if (!session) return { session: null, clen: false, nedostupne: Boolean(error && error.name === "AuthRetryableFetchError") };
    const dotaz = () => Promise.all([client.rpc("je_clen"), client.rpc("moje_jmeno")]);
    let [c, j] = await dotaz();
    if (c.error) { await new Promise((ok) => setTimeout(ok, 1200)); [c, j] = await dotaz(); }
    if (c.error) console.error("Ověření člena rodiny selhalo:", c.error.message || c.error);
    return { session, clen: c.data === true, nedostupne: Boolean(c.error), jmeno: j.data || session.user.email, email: session.user.email };
  }

  async function prihlasit(email, heslo) {
    const { error } = await client.auth.signInWithPassword({ email: email.trim(), password: heslo });
    if (error) throw new Error(error.message === "Invalid login credentials" ? "Špatný e-mail nebo heslo." : error.message);
  }

  // Přihlášení Google účtem; po návratu z Googlu se pokračuje na téže adrese
  // (včetně ?next=). Pustí jen e-maily z tabulky clenove.
  async function prihlasitGoogle() {
    const { error } = await client.auth.signInWithOAuth({ provider: "google", options: { redirectTo: location.href } });
    if (error) throw error;
  }

  // Smaže přihlášení jen v tomto prohlížeči. Nespoléháme na odpověď serveru: relace tam už nemusí existovat
  // (zrušilo ji odhlášení jinde) a server pak odpoví 403, po kterém knihovna lokální relaci nesmaže.
  async function zrusMistniRelaci() {
    try { if (client) await client.auth.signOut({ scope: "local" }); } catch (e) {}
    try { localStorage.removeItem("rodina-auth"); } catch (e) {}
  }

  // Odhlášení jen na tomto zařízení. Dřívější „global“ rušilo relace na všech zařízeních a na ostatních zůstávaly
  // neplatné relace, ze kterých se pak nešlo odhlásit ani se přihlásit k webům na jiné doméně.
  async function odhlasit() {
    await zrusMistniRelaci();
    location.href = LOGIN_URL;
  }

  // Přístupový token bývá časově platný i po zrušení relace na serveru (odhlášení na jiném zařízení): server
  // pak odpovídá 403 session_not_found. Relaci proto ověříme dotazem na server a neplatnou smažeme.
  // Při síťové chybě nic nerušíme (nejsme si jisti). Vrací true, pokud je relace v pořádku.
  async function platnaRelace() {
    if (!client) return false;
    const { data } = await client.auth.getSession();
    if (!data.session) return false;
    try {
      const { error } = await client.auth.getUser();
      if (error && (error.status === 401 || error.status === 403)) { await zrusMistniRelaci(); return false; }
    } catch (e) { /* bez spojení */ }
    return true;
  }

  // ---- Záznam přístupů (kdo kdy otevřel kterou aplikaci), viz docs/ADMIN-STATISTIKY.md ----
  // Čtou je jen správci; zapisuje se na pozadí a chyba nikdy nesmí rozbít stránku.
  let tokenCache = null;
  if (client) client.auth.onAuthStateChange((ev, sess) => { tokenCache = (sess && sess.access_token) || null; });

  // Krátký název projektu z adresy: první část cesty na github.io, jinak první část domény.
  function projektZUrl(adresa) {
    try {
      const u = new URL(adresa, location.href);
      const cast = u.hostname.endsWith("github.io") ? u.pathname.split("/")[1] || "" : u.hostname.split(".")[0];
      return cast.toLowerCase().replace(/[^a-z0-9_-]/g, "-").slice(0, 60);
    } catch (e) { return ""; }
  }

  function druhZarizeni() {
    try { return window.matchMedia("(max-width: 820px)").matches ? "mobil" : "pocitac"; } catch (e) { return "neznamo"; }
  }

  // Naposledy otevřené aplikace pro zkratky na Rozcestníku. Zůstává to jen v tomto prohlížeči.
  function zapamatuj(projekt) {
    try {
      const n = JSON.parse(localStorage.getItem("naposledy") || "{}") || {};
      n[projekt] = Date.now();
      localStorage.setItem("naposledy", JSON.stringify(n));
    } catch (e) {}
  }

  // zdroj: "dlazdice" (kliknutí na Rozcestníku), "aplikace" (vstup do chráněné aplikace)
  // nebo "navrat" (návrat do už otevřené aplikace v jiný den).
  function zapisPristup(projekt, zdroj, token) {
    try {
      if (new URLSearchParams(location.search).has("demo")) return;      // ukázky se nepočítají
      if (!/^[a-z0-9_-]{1,60}$/.test(projekt) || projekt === "rozcestnik") return;
      zapamatuj(projekt);
      const jwt = token || tokenCache;
      if (!nastaveno || !jwt) return;
      fetch(SUPABASE_URL + "/rest/v1/pristupy", {
        method: "POST",
        keepalive: true,                                                  // dokončí se i při přechodu na jinou stránku
        headers: { apikey: SUPABASE_KEY, Authorization: "Bearer " + jwt, "Content-Type": "application/json", Prefer: "return=minimal" },
        body: JSON.stringify({ projekt, zdroj, zarizeni: druhZarizeni() }),
      }).then((r) => { if (!r.ok) console.warn("Záznam přístupu se nepodařilo uložit (HTTP " + r.status + ")."); })
        .catch((e) => console.warn("Záznam přístupu se nepodařilo uložit:", e));
    } catch (e) { console.warn("Záznam přístupu selhal:", e); }
  }

  async function obnovaHesla(email) {
    const { error } = await client.auth.resetPasswordForEmail(email.trim(), { redirectTo: location.origin + LOGIN_URL });
    if (error) throw error;
  }

  async function noveHeslo(heslo) {
    const { error } = await client.auth.updateUser({ password: heslo });
    if (error) throw error;
  }

  // Bezpečný návrat jen na stránku ve stejném originu (žádný open redirect)
  function bezpecnyNavrat(next) {
    if (!next) return null;
    try {
      const u = new URL(next, location.origin);
      return u.origin === location.origin ? u.href : null;
    } catch (e) {
      return null;
    }
  }

  // Weby na jiné doméně (nevidí náš localStorage), kterým smíme předat
  // přihlášení. Jen tyto pevné adresy – token nikdy nepošleme jinam.
  const SSO_CILE = {
    lukas: "https://lukas-university.onrender.com/",
    zdravi: "https://health-dashboard-5621.onrender.com/",
  };

  // Adresa cílového webu s aktuálním přístupovým tokenem v části za #
  // (cíl si ho ověří u Supabase a z adresy ho hned smaže). Bez přihlášení null.
  async function odkazSPrihlasenim(cil) {
    const url = SSO_CILE[cil];
    if (!url || !client) return null;
    if (!(await platnaRelace())) return null;          // nikdy nepředat token zrušené relace
    const { data } = await client.auth.getSession();
    const token = data.session?.access_token;
    return token ? url + "#sso=" + encodeURIComponent(token) : null;
  }

  const esc = (t) => String(t).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

  // Celostránkové hlášení místo obsahu (nenastaveno / bez oprávnění)
  function hlaska(nadpis, text, tlacitka) {
    document.documentElement.classList.remove("auth-ceka");
    document.body.innerHTML = `
      <div style="min-height:100vh;display:grid;place-items:center;padding:16px;font:16px/1.5 Inter,system-ui,sans-serif;background:#f4f2ee;color:#1c1c1e">
        <div style="max-width:420px;text-align:center">
          <div style="font-size:2.4rem">🔒</div>
          <h1 style="font:600 1.6rem Fraunces,Georgia,serif;margin:8px 0">${nadpis}</h1>
          <p style="color:#66656b">${text}</p>
          <p>${tlacitka || `<a href="${LOGIN_URL}" style="color:inherit">Na Rozcestník</a>`}</p>
        </div>
      </div>`;
  }

  // Strážce chráněné stránky. Vrací stav přihlášení, nebo přesměruje.
  async function vyzadujPrihlaseni() {
    if (!nastaveno) {
      hlaska("Přihlášení není nastavené", "Chybí připojení k Supabase (soubor rozcestnik/auth.js).");
      return null;
    }
    const s = await stav();
    if (s.nedostupne) {
      hlaska("Databáze teď neodpovídá", "Přihlášení se nepodařilo ověřit. Zkontroluj internet a zkus to za chvíli znovu.",
        `<button onclick="location.reload()" style="font:inherit;min-height:44px;padding:8px 20px;border-radius:999px;border:0;background:#1c1c1e;color:#fff;cursor:pointer">Zkusit znovu</button>
         <a href="${LOGIN_URL}" style="color:inherit;margin-left:12px">Na Rozcestník</a>`);
      return null;
    }
    if (!s.session) {
      location.replace(LOGIN_URL + "?next=" + encodeURIComponent(location.href));
      return null;
    }
    if (!s.clen) {
      hlaska("Nemáte přístup", `Účet ${esc(s.email)} není mezi členy rodiny.`,
        `<button onclick="RodinaAuth.odhlasit()" style="font:inherit;padding:8px 16px;border-radius:999px;border:0;background:#1c1c1e;color:#fff;cursor:pointer">Odhlásit</button>`);
      return null;
    }
    document.documentElement.classList.remove("auth-ceka");
    const projekt = projektZUrl(location.href);
    zapisPristup(projekt, "aplikace", s.session && s.session.access_token);
    oznacDen(projekt);
    hlidejNavrat(projekt);
    return s;
  }

  // ---- Návrat do už otevřené aplikace (přepnutí panelu, appka z pozadí na mobilu) ----
  // Zapíše se nejvýš jednou za den za aplikaci; den, kdy se aplikace načetla, se už nezapisuje.
  const dnes = () => { const d = new Date(); return d.getFullYear() + "-" + (d.getMonth() + 1) + "-" + d.getDate(); };
  function oznacDen(projekt) { try { localStorage.setItem("pristup-den:" + projekt, dnes()); } catch (e) {} }
  function uzDnes(projekt) { try { return localStorage.getItem("pristup-den:" + projekt) === dnes(); } catch (e) { return false; } }
  let hlidaNavrat = false;
  function hlidejNavrat(projekt) {
    if (hlidaNavrat || !client) return;
    hlidaNavrat = true;
    document.addEventListener("visibilitychange", async () => {
      if (document.visibilityState !== "visible" || uzDnes(projekt)) return;
      try {
        const { data } = await client.auth.getSession();                  // obnoví prošlý token
        const token = data.session && data.session.access_token;
        if (!token) return;
        oznacDen(projekt);
        zapisPristup(projekt, "navrat", token);
      } catch (e) { console.warn("Záznam návratu selhal:", e); }
    });
  }

  window.RodinaAuth = {
    client, nastaveno, LOGIN_URL, zOdkazuNaObnovu,
    stav, platnaRelace, prihlasit, prihlasitGoogle, odhlasit, obnovaHesla, noveHeslo, bezpecnyNavrat, vyzadujPrihlaseni,
    SSO_CILE, odkazSPrihlasenim, zapisPristup, projektZUrl,
  };
})();
