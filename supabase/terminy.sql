-- Blížící se termíny pro Rozcestník. Jen čte, nic neukládá.
-- Běží s právy přihlášeného (security invoker), platí tedy pravidla „jen člen rodiny“ u všech tabulek.
-- Pravidla jsou převzatá z aplikací Byty (js/najem.js), Osobní doklady a Car-log (vypocty.js).
-- Když se změní tam, je potřeba upravit je i tady.
--   datum     den, do kdy to má být hotové
--   resit_od  den, od kterého je čas to řešit
create or replace function public.roz_terminy(p_dnes date default current_date)
returns table (druh text, id text, nazev text, koho text, datum date, resit_od date, zbyva_km integer)
language sql
stable
security invoker
set search_path = ''
as $$
  with
  -- u bytu rozhoduje nejpozdější konec ze všech smluv: navazující smlouva termín sama zruší
  najem as (
    select b.id, b.nazev, coalesce(b.k_prodeji, false) as k_prodeji, max(coalesce(p."do", 'infinity'::date)) as konec
    from public.byty b join public.pronajmy p on p.byt_id = b.id
    group by b.id
  ),
  -- bez vyplněného „Zvýšení lze uplatnit od“ platí rok od začátku smlouvy
  dolozka as (
    select distinct on (p.byt_id) p.byt_id, p."do" as konec, coalesce(p.zvyseni_od, (p.od + interval '1 year')::date) as plati_od
    from public.pronajmy p
    where p.inflacni_dolozka and (p."do" is null or p."do" >= p_dnes)
    order by p.byt_id, p.od
  ),
  auto as (
    select v.id, v.nazev, greatest(v.pocatecni_km,
      (select max(t.km) from public.auto_tankovani t where t.vozidlo_id = v.id),
      (select max(n.km) from public.auto_naklady n where n.vozidlo_id = v.id)) as km
    from public.auto_vozidla v
    where v.aktivni
  ),
  vse as (
    select 'konec' as druh, n.id, null::text as nazev, n.nazev as koho, n.konec as datum, n.konec - 120 as resit_od, null::integer as zbyva_km
    from najem n
    where n.konec >= p_dnes and n.konec < 'infinity'::date

    union all
    select 'skoncil', n.id, null, n.nazev, n.konec, n.konec, null
    from najem n
    where n.konec < p_dnes and n.konec >= p_dnes - 60 and not n.k_prodeji

    union all
    select 'dolozka', b.id, null, b.nazev, d.plati_od - 30, d.plati_od - 60, null
    from dolozka d join public.byty b on b.id = d.byt_id
    where (d.konec is null or d.plati_od <= d.konec)
      and d.plati_od >= p_dnes - 60
      and not exists (select 1 from public.najem_navrhy v where v.byt_id = d.byt_id and v.plati_od = d.plati_od and v.stav in ('schvaleno', 'odeslano'))
      and not exists (select 1 from public.pronajmy p where p.byt_id = d.byt_id and p.od = d.plati_od)

    union all
    select 'fixace', b.id, null, b.nazev, h.konec_fixace, h.konec_fixace - 180, null
    from public.hypoteky h join public.byty b on b.id = h.byt_id
    where not h.splacena and h.konec_fixace >= p_dnes - 60

    union all
    select 'doklad', d.id::text, t.nazev, o.display_name, d.platnost_do,
      (d.platnost_do - make_interval(months => coalesce(d.predstih_mesicu, t.predstih_mesicu, 0)))::date, null
    from public.dok_doklady d
    join public.dok_typy t on t.id = d.typ_id
    join public.travel_people o on o.id = d.osoba_id
    where d.stav = 'platny' and d.platnost_do is not null and o.active

    union all
    select 'pripominka', p.id::text, p.nazev, a.nazev, p.termin_datum,
      least(p.termin_datum - p.predstih_dni, case when nullif(p.termin_km, 0) - a.km <= p.predstih_km then p_dnes end),
      nullif(p.termin_km, 0) - a.km
    from public.auto_pripominky p join auto a on a.id = p.vozidlo_id
    where not p.hotovo
  )
  select v.druh, v.id, v.nazev, v.koho, v.datum, v.resit_od, v.zbyva_km
  from vse v
  where v.resit_od <= p_dnes + 365

  union all
  -- auto bez jediné připomínky: jinak by „nic nehoří“ zakrylo, že STK nikdo nehlídá
  select 'doplnit', a.id::text, null, a.nazev, null, null, null
  from auto a
  where not exists (select 1 from public.auto_pripominky p where p.vozidlo_id = a.id and not p.hotovo);
$$;

revoke all on function public.roz_terminy(date) from public, anon;
grant execute on function public.roz_terminy(date) to authenticated;
