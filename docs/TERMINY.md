# Blížící se termíny na Rozcestníku (návrh)

Stav: **návrh, čeká na rozhodnutí. Nic z toho ještě není postavené.**

## K čemu to je
Po otevření Rozcestníku na první pohled vidět, co je potřeba řešit, a jedním klepnutím se dostat na správné místo v aplikaci. Aplikace termíny hlídají už dnes, ale jen když je člověk otevře.

## Co by se hlídalo
Pravidla se přebírají z aplikací, aby Rozcestník netvrdil něco jiného než ony.

| Termín | Odkud | Kdy se ukáže | Kdy zmizí | Kam vede |
|---|---|---|---|---|
| Konec nájemní smlouvy | Byty | 120 dní předem | zapsaná navazující smlouva nebo dodatek | podklad pro nový nájem |
| Smlouva skončila a nic nenavazuje | Byty | 60 dní po konci | dtto; byty označené k prodeji se nehlídají | podklad pro nový nájem |
| Zvýšení nájmu podle doložky | Byty | 60 dní předem, odeslat 30 dní předem | návrh schválený nebo odeslaný | podklad pro nový nájem |
| Konec fixace hypotéky | Byty | 180 dní předem | hypotéka splacená nebo nové datum | detail bytu |
| Vyřídit nový doklad | Osobní doklady | podle předstihu u dokladu | „vyřizuje se“ nebo nový doklad | detail dokladu |
| STK, pojištění, dálniční známka, servis | Car-log | podle předstihu u připomínky (data i km) | „Hotovo“ v Car-logu | připomínka |

Barvy: **červená** = po termínu nebo do 7 dnů, **žlutá** = už je čas řešit, **zelená** = nic nehoří.

## Co se ukázalo v datech
- **Byty:** smlouvy mají vyplněné konce, dá se na ně spolehnout. Pole „Zvýšení lze uplatnit od“ bývá prázdné, aplikace pak počítá rok od začátku smlouvy. Stejně to musí počítat i Rozcestník.
- **Osobní doklady:** data jsou úplná.
- **Car-log:** připomínky jsou zatím prázdné. STK ani pojištění by se tedy neukázalo, dokud se nezapíšou.
- **Vyúčtování záloh:** u starších let často chybí datum odeslání, dělalo by falešné poplachy. Nezařazovat.

## Kde to bude na stránce
1. **Jeden řádek pod hledáním (doporučeno).** Na mobilu nejbližší termín a počet dalších, na počítači tři vedle sebe. Klepnutím se rozbalí celý seznam. Když nic nehoří, řekne to a ukáže nejbližší další termín. Má stálou výšku, takže stránka při načtení neposkočí.
2. **Rozbalený seznam.** Vidět je všechno hned, ale na mobilu odsune aplikace dolů.
3. **Štítky na dlaždicích.** Nezabírají místo, ale neřeknou, o co jde, a níž na stránce se přehlédnou.

## Jak by to bylo postavené
- Seznam připraví databáze jedním dotazem (název, datum, naléhavost, odkaz). Do stránky se nepřenáší jména nájemníků, částky ani čísla dokladů.
- Dotaz běží s právy přihlášeného, platí tedy stávající pravidla „jen člen rodiny“. Nepřihlášený neuvidí nic.
- Nic se neukládá a nic se neodškrtává dvakrát: termín zmizí sám, jakmile se věc vyřeší v aplikaci.
- Při výpadku se ukáže „Termíny se nepodařilo načíst“ a nový pokus, ne falešné „nic nehoří“.
- Režim `?demo` se smyšlenými termíny.
- Pravidla budou na dvou místech (aplikace a databáze). Test je proto porovná na smyšlených datech.

## K rozhodnutí
| Otázka | Doporučení |
|---|---|
| Která podoba? | 1, jeden řádek |
| Kdo termíny uvidí? | Všichni členové rodiny stejně, do těch aplikací mají přístup už teď |
| Přidat i rutinu (měsíční uzávěrka financí, čtvrtletní tržní data k bytům)? | Zatím ne. Svítilo by to skoro pořád a skutečně důležité věci by zanikly |
| Přidat harmonogram stavby? | Zatím ne, má vlastní přehled ve Financování RD |

Mimo dosah: Lukas University a Zdravotní přehled mají vlastní databázi mimo společnou, termíny z nich teď číst nejde.

## Před spuštěním
Zapsat do Car-logu připomínky k autům, které se používají: STK, povinné ručení, dálniční známka, servis.
