import { CalculoTable, type PriceRow } from '@/components/admin/CalculoTable';
import { requireUser } from '@/lib/auth';
import { fetchAll } from '@/lib/fetch-all';
import { createClient } from '@/lib/supabase/server';

type ProductRow = {
  name: string;
  variants: Array<{ id: string; option_values: string[] | null; retail_cents: number; wholesale_cents: number; position: number }>;
};

// Painel lê a sessão a cada requisição: bloqueia no servidor em vez de mostrar um esqueleto.
export const instant = false;

export default async function CalculoPage() {
  await requireUser();
  const supabase = await createClient();
  const products = await fetchAll((from, to) => supabase.from('products')
    .select('id, name, option_names, variants(id, option_values, retail_cents, wholesale_cents, position)')
    .order('name').order('id').range(from, to).overrideTypes<ProductRow[], { merge: false }>());

  const rows: PriceRow[] = products.flatMap((p) =>
    [...p.variants].sort((a, b) => a.position - b.position).map((v) => ({
      variantId: v.id,
      productName: p.name,
      variantLabel: v.option_values?.length ? v.option_values.join(', ') : 'Única',
      retailCents: v.retail_cents,
      wholesaleCents: v.wholesale_cents,
    })));

  return <CalculoTable rows={rows} />;
}
