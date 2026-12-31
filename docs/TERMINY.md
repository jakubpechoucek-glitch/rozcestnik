# Blížící se termíny na Rozcestníku

Stav: **postaveno podle varianty 1 (jeden řádek pod hledáním).**

## K čemu to je
Po otevření Rozcestníku na první pohled vidět, co je potřeba řešit, a jedním klepnutím se dostat na správné místo v aplikaci. Aplikace termíny hlídají už dnes, ale jen když je člověk otevře.

## Co se hlídá
Pravidla se přebírají z aplikací, aby Rozcestník netvrdil něco jiného než ony.

| Termín | Odkud | Kdy se ukáže | Kdy zmizí | Kam vede |
|---|---|---|---|---|
| Konec nájemní smlouvy | Byty | 120 dní předem | zapsaná navazující smlouva nebo dodatek | podklad pro nový nájem |
| Smlouva skončila a nic nenavazuje | Byty | 60 dní po konci | dtto; byty označené k prodeji se nehlídají | podklad pro nový nájem |
| Zvýšení nájmu podle doložky | Byty | 60 dní předem, odeslat 30 dní předem | návrh schválený nebo odeslaný | podklad pro nový nájem |
| Konec fixace hypotéky | Byty | 180 dní předem | hypotéka splacená nebo nové datum | detail bytu |
| Vyřídit nový doklad | Osobní doklady | podle předstihu u dokladu | „vyřizuje se“ nebo nový doklad | detail dokladu |
| STK, pojištění, dálniční známka, servis | Car-log | podle předstihu u připomínky (data i km) | „Hotovo“ v Car-logu | připomínka |

Barvy: **červená** = po termínu nebo do 7 dnů, **žlutá** = už je čas řešit, **šedá** = přijde později (nejvýš rok dopředu).

Když na byt navazuje další smlouva, počítá se až konec té poslední. Aktivní auto bez jediné připomínky se v seznamu ukáže šedě jako „Doplnit STK a pojištění“, aby „Nic nehoří“ nezakrylo, že ho nikdo nehlídá.

## Co se ukázalo v datech
- **Byty:** smlouvy mají vyplněné konce, dá se na ně spolehnout. Pole „Zvýšení lze uplatnit od“ bývá prázdné, aplikace pak počítá rok od začátku smlouvy. Stejně to musí počítat i Rozcestník.
- **Osobní doklady:** data jsou úplná.
- **Car-log:** připomínky jsou zatím prázdné. STK ani pojištění by se tedy neukázalo, dokud se nezapíšou.
- **Vyúčtování záloh:** u starších let často chybí datum odeslání, dělalo by falešné poplachy. Nezařazovat.

## Kde to je na stránce
1. **Jeden řádek pod hledáním (vybráno).** Na mobilu nejbližší termín a počet dalších, na iPadu dva a na počítači tři vedle sebe. Klepnutím se rozbalí celý seznam. Když nic nehoří, řekne to a ukáže nejbližší další termín. Má stálou výšku, takže stránka při načtení neposkočí.
2. Rozbalený seznam. Vidět je všechno hned, ale na mobilu odsune aplikace dolů.
3. Štítky na dlaždicích. Nezabírají místo, ale neřeknou, o co jde, a níž na stránce se přehlédnou.

## Jak je to postavené
- Seznam připraví databáze funkcí `roz_terminy(p_dnes)` (`supabase/terminy.sql`): druh, název, koho se týká, datum a od kdy řešit. Dnešní datum posílá zařízení, aby po půlnoci neplatil včerejšek.
- Naléhavost, texty a odkazy počítá `terminy.js`, vykreslení je v `index.html`.
- Do stránky se nepřenáší jména nájemníků, částky ani čísla dokladů.
- Dotaz běží s právy přihlášeného, platí tedy stávající pravidla „jen člen rodiny“. Nepřihlášený nesmí funkci ani zavolat, cizí přihlášený účet dostane prázdný seznam.
- Nic se neukládá a nic se neodškrtává dvakrát: termín zmizí sám, jakmile se věc vyřeší v aplikaci.
- Při výpadku se ukáže „Termíny se nepodařilo načíst“ a nový pokus, ne falešné „nic nehoří“.
- Režim `?demo` se smyšlenými termíny.
- Po návratu na stránku se seznam načte znovu.
- **Pravidla jsou na dvou místech** (v aplikaci a v `roz_terminy`). Při změně v Bytech (`js/najem.js`), Osobních dokladech nebo Car-logu (`vypocty.js`) je potřeba upravit i databázi. Při stavbě se obě místa porovnala na smyšlených datech (60 náhodných sad, tři různé dny, přes 5 000 porovnání) bez rozdílu.

## Rozhodnuto
| Otázka | Rozhodnutí |
|---|---|
| Která podoba? | 1, jeden řádek |
| Kdo termíny uvidí? | Všichni členové rodiny stejně, do těch aplikací mají přístup už teď |
| Přidat i rutinu (měsíční uzávěrka financí, čtvrtletní tržní data k bytům)? | Zatím ne. Svítilo by to skoro pořád a skutečně důležité věci by zanikly |
| Přidat harmonogram stavby? | Zatím ne, má vlastní přehled ve Financování RD |

Mimo dosah: Lukas University a Zdravotní přehled mají vlastní databázi mimo společnou, termíny z nich teď číst nejde.

## Co ještě doplnit
Zapsat do Car-logu připomínky k autům, které se používají: STK, povinné ručení, dálniční známka, servis.
