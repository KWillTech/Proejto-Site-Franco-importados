import { beforeEach, describe, expect, it, vi } from 'vitest';

const requireUser = vi.fn();
const createClient = vi.fn();
const revalidatePath = vi.fn();
vi.mock('@/lib/auth', () => ({ requireUser: () => requireUser() }));
vi.mock('@/lib/supabase/server', () => ({ createClient: () => createClient() }));
vi.mock('next/cache', () => ({ revalidatePath: (...a: unknown[]) => revalidatePath(...a) }));

import { savePrices } from './actions';

const A = '11111111-1111-4111-8111-111111111111';
const B = '22222222-2222-4222-8222-222222222222';

function db(error: unknown = null) {
  const updates: Array<{ table: string; values: unknown; id: unknown }> = [];
  const client = {
    from: (table: string) => ({
      update: (values: unknown) => ({
        eq: async (_col: string, id: unknown) => { updates.push({ table, values, id }); return { error }; },
      }),
    }),
  };
  createClient.mockResolvedValue(client);
  return updates;
}

beforeEach(() => {
  requireUser.mockReset().mockResolvedValue({ id: 'u1' });
  createClient.mockReset();
  revalidatePath.mockReset();
});

describe('savePrices', () => {
  it('grava varejo e atacado e põe na vitrine', async () => {
    const updates = db();
    expect(await savePrices([{ variantId: A, retailCents: 432300, wholesaleCents: 400000 }])).toEqual({ ok: true });
    expect(updates).toEqual([
      { table: 'variants', values: { retail_cents: 432300, wholesale_cents: 400000, priced: true }, id: A },
    ]);
    expect(revalidatePath).toHaveBeenCalledWith('/', 'layout');
  });

  it('atacado vazio (0) grava o mesmo valor do varejo', async () => {
    const updates = db();
    await savePrices([{ variantId: A, retailCents: 5000, wholesaleCents: 0 }]);
    expect(updates[0].values).toEqual({ retail_cents: 5000, wholesale_cents: 5000, priced: true });
  });

  it('atacado maior que o varejo é aceito', async () => {
    const updates = db();
    await savePrices([{ variantId: A, retailCents: 5000, wholesaleCents: 6000 }]);
    expect(updates[0].values).toEqual({ retail_cents: 5000, wholesale_cents: 6000, priced: true });
  });

  it('varejo vazio tira da vitrine mesmo com atacado preenchido', async () => {
    const updates = db();
    await savePrices([{ variantId: A, retailCents: 0, wholesaleCents: 4000 }]);
    expect(updates[0].values).toEqual({ retail_cents: 0, wholesale_cents: 4000, priced: false });
  });

  it('preço 0 (campo vazio) grava 0 e tira da vitrine', async () => {
    const updates = db();
    await savePrices([{ variantId: B, retailCents: 0, wholesaleCents: 0 }]);
    expect(updates[0].values).toEqual({ retail_cents: 0, wholesale_cents: 0, priced: false });
  });

  it('valor inválido não grava nada', async () => {
    const updates = db();
    const r = await savePrices([{ variantId: A, retailCents: 100, wholesaleCents: 100 }, { variantId: B, retailCents: -1, wholesaleCents: 0 }]);
    expect(r.ok).toBe(false);
    expect(updates).toEqual([]);
  });

  it('exige login antes de gravar', async () => {
    const updates = db();
    requireUser.mockRejectedValue(new Error('redirect'));
    await expect(savePrices([{ variantId: A, retailCents: 100, wholesaleCents: 100 }])).rejects.toThrow('redirect');
    expect(updates).toEqual([]);
  });

  it('erro do banco devolve SAVE_FAILED e não revalida', async () => {
    db({ message: 'x' });
    expect(await savePrices([{ variantId: A, retailCents: 100, wholesaleCents: 100 }])).toEqual({
      ok: false, errors: { form: 'Não foi possível salvar. Tente de novo.' },
    });
    expect(revalidatePath).not.toHaveBeenCalled();
  });
});
