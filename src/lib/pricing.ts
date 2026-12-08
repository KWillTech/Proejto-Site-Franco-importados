import type { CartLine, CartSummary, PricedLine } from './types';

const brl = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });

export function formatBRL(cents: number): string {
  return brl.format(cents / 100).replace(/\u00a0/g, ' ');
}

export function pixCents(cents: number, pixPercent: number | null): number {
  if (pixPercent === null) return cents;
  return Math.round(cents * (100 - pixPercent) / 100);
}

// Limite de parcelas do carrinho: o menor entre os produtos; produto sem parcelamento (null) ou carrinho vazio = 1.
export function maxInstallments(lines: { installments: number | null }[]): number {
  return lines.length ? Math.min(...lines.map((l) => l.installments ?? 1)) : 1;
}

export function summarize(lines: CartLine[]): CartSummary {
  const pieces = lines.reduce((sum, l) => sum + l.qty, 0);
  const priced: PricedLine[] = lines.map((l) => {
    return {
      ...l,
      unitCents: l.retailCents,
      subtotalCents: l.retailCents * l.qty,
      subtotalPixCents: pixCents(l.retailCents, l.pixPercent) * l.qty,
    };
  });

  return {
    pieces,
    lines: priced,
    totalCents: priced.reduce((sum, l) => sum + l.subtotalCents, 0),
    totalPixCents: priced.reduce((sum, l) => sum + l.subtotalPixCents, 0),
  };
}
