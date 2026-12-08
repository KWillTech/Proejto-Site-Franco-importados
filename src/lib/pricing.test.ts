import { expect, test } from 'vitest';
import { formatBRL, maxInstallments, pixCents, summarize } from './pricing';
import { iphone, khamrah } from './test-fixtures';

test('formatBRL', () => { expect(formatBRL(899000)).toBe('R$ 8.990,00'); expect(formatBRL(21990)).toBe('R$ 219,90'); expect(formatBRL(0)).toBe('R$ 0,00'); });
test('pixCents arredonda por unidade', () => { expect(pixCents(21990, 10)).toBe(19791); expect(pixCents(21990, null)).toBe(21990); expect(pixCents(999, 33)).toBe(669); });
test('maxInstallments: menor entre os produtos; sem parcelas em algum ou carrinho vazio = 1', () => {
  expect(maxInstallments([iphone, { ...iphone, installments: 3 }])).toBe(3);
  expect(maxInstallments([iphone])).toBe(12);
  expect(maxInstallments([iphone, khamrah])).toBe(1);
  expect(maxInstallments([])).toBe(1);
});
test('linha usa o preço de venda em qualquer quantidade', () => {
  const s = summarize([iphone, khamrah]);                       // 12 peças
  expect(s.pieces).toBe(12);
  expect(s.lines[0].unitCents).toBe(967072); expect(s.lines[1].unitCents).toBe(34990);
  expect(s.totalCents).toBe(2284044); expect(s.totalPixCents).toBe(2055640);
});
test('carrinho vazio', () => { const s = summarize([]); expect(s.pieces).toBe(0); expect(s.totalCents).toBe(0); });
