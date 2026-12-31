# Rozcestník: stav projektu

## Hotovo
- Nové rozvržení úvodní stránky: horní lišta s hledáním a účtem, naposledy otevřené aplikace, 4 sekce, na mobilu dva sloupce.
- Hledání podle běžných slov a názvu sekce (`data-hledej` u dlaždice).
- Výpadek databáze se už nezaměňuje s „není člen rodiny“ (`auth.js`, platí pro všechny chráněné aplikace).
- Backlog nápadů je v databázi (`roz_napady`), v kódu stránky už není.
- Přístupy rodiny: doplněný Car-log, sloučené Směnné kurzy, přepínač Otevření/Dny ukazuje výběr.
- Ikona pro uložení na plochu, větší tlačítka, režim `?demo`.
- Stavební deník je z Rozcestníku i dokumentace vyřazený.
- Dokumentace projektů: sbalené karty, hledání v celém textu, „Rozbalit vše“, odkazy `#karta` a `?q=slovo`. Na mobilu 3 obrazovky místo 36.
- Blížící se termíny: jeden řádek pod hledáním, klepnutím se rozbalí seznam. Pravidla a rozhodnutí v `docs/TERMINY.md`, dotaz v `supabase/terminy.sql`, výpočty v `terminy.js`.

## Zbývá
- Zapsat do Car-logu připomínky (STK, povinné ručení, dálniční známka, servis), aby se v termínech ukázaly.
- Při změně pravidel v Bytech, Osobních dokladech nebo Car-logu upravit i databázovou funkci `roz_terminy`.

## Datový model
`roz_napady`: `id`, `text` (1–500 znaků), `druh`, `hotovo`, `vytvoreno`, `puvodni_id` (id ze starého úložiště v prohlížeči, brání dvojímu převodu).
Čtení, vložení, úprava a smazání jen pro členy rodiny (`je_clen()`), nepřihlášený nemá k tabulce žádné oprávnění.

## Převod starého backlogu
Nápady přidané ve staré verzi žily jen v prohlížeči (`rozcestnik-backlog`). Při prvním přihlášení se z každého zařízení samy přenesou do databáze a v prohlížeči zůstane záloha `rozcestnik-backlog-zaloha`.
