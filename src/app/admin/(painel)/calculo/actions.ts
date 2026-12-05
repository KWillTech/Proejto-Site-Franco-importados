'use server';

import { revalidatePath } from 'next/cache';
import { requireUser } from '@/lib/auth';
import { createClient } from '@/lib/supabase/server';
import { fieldErrors, pricesSchema, SAVE_FAILED } from '@/lib/validation';

type Result = { ok: true } | { ok: false; errors: Record<string, string> };

export async function savePrices(input: unknown): Promise<Result> {
  await requireUser();
  const parsed = pricesSchema.safeParse(input);
  if (!parsed.success) return { ok: false, errors: fieldErrors(parsed.error) };
  const supabase = await createClient();
  // Atacado 0 (vazio) = mesmo valor do varejo, pois a vitrine lê wholesale_cents direto. Varejo 0 = fora da vitrine.
  // shortcut: um update por variação alterada, trocar por RPC em lote se o envio ficar lento
  for (const r of parsed.data) {
    const { error } = await supabase.from('variants')
      .update({ retail_cents: r.retailCents, wholesale_cents: r.wholesaleCents || r.retailCents, priced: r.retailCents > 0 })
      .eq('id', r.variantId);
    if (error) return SAVE_FAILED;
  }
  revalidatePath('/', 'layout'); // preços e produtos que entram/saem da vitrine
  return { ok: true };
}
