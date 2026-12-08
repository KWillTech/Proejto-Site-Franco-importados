-- Franco Importados: a loja deixa de ter preço de atacado. Só existe um preço por variação: retail_cents.
-- recalc_prices() volta a ser a da 0006 sem gravar wholesale_cents, e a coluna wholesale_cents sai de variants.
-- Não roda o recálculo: os preços gravados na aba Cálculo ficam como estão.
--
-- Rode inteiro no SQL Editor do Supabase, depois da 0006, e só depois de publicar o site sem atacado
-- (o site antigo lê wholesale_cents). Pode ser rodado de novo sem erro.

begin;

create or replace function public.recalc_prices()
returns void
language sql
security invoker
set search_path = ''
as $$
  update public.variants v
  set priced = coalesce(p.price > 0, false),
      retail_cents = coalesce(p.price, 0)
  from (
    select v2.id, round(c.cost_usd_cents * s.usd_rate)::int + c.margin_cents as price
    from public.variants v2
    left join public.variant_costs c on c.variant_id = v2.id
    left join public.settings s on s.id = 1
  ) p
  where p.id = v.id;
$$;
revoke execute on function public.recalc_prices() from public, anon;
grant execute on function public.recalc_prices() to authenticated, service_role;

alter table public.variants drop column if exists wholesale_cents;

commit;
