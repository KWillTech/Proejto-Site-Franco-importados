import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { savePrices } from '@/app/admin/(painel)/calculo/actions';
import { CalculoTable, type PriceRow } from './CalculoTable';

vi.mock('@/app/admin/(painel)/calculo/actions', () => ({ savePrices: vi.fn(async () => ({ ok: true })) }));

afterEach(cleanup);
beforeEach(() => vi.mocked(savePrices).mockClear());

const row = (variantId: string, retailCents: number): PriceRow => ({
  variantId, productName: `Produto ${variantId.slice(0, 1)}`, variantLabel: 'Único', retailCents,
});
const A = '11111111-1111-4111-8111-111111111111';
const B = '22222222-2222-4222-8222-222222222222';
const input = (n: string) => screen.getByLabelText(`Preço de venda de Produto ${n} (Único)`) as HTMLInputElement;
const save = () => fireEvent.click(screen.getByRole('button', { name: 'Salvar alterações' }));

describe('CalculoTable', () => {
  it('mostra o preço atual no campo; preço 0 fica vazio e fora da vitrine', () => {
    render(<CalculoTable rows={[row(A, 432300), row(B, 0)]} />);
    expect(input('1').value).toBe('4323,00');
    expect(input('2').value).toBe('');
    expect(screen.getAllByText('fora da vitrine')).toHaveLength(1);
  });

  it('salva só a linha alterada, com o preço em centavos', () => {
    render(<CalculoTable rows={[row(A, 100), row(B, 0)]} />);
    fireEvent.change(input('2'), { target: { value: '1.234,56' } });
    save();
    expect(savePrices).toHaveBeenCalledWith([{ variantId: B, retailCents: 123456 }]);
  });

  it('apagar o preço envia 0 (fora da vitrine)', () => {
    render(<CalculoTable rows={[row(A, 100)]} />);
    fireEvent.change(input('1'), { target: { value: '' } });
    expect(screen.getByText('fora da vitrine')).toBeTruthy();
    save();
    expect(savePrices).toHaveBeenCalledWith([{ variantId: A, retailCents: 0 }]);
  });

  it('valor inválido não envia e avisa', () => {
    render(<CalculoTable rows={[row(A, 100)]} />);
    fireEvent.change(input('1'), { target: { value: 'abc' } });
    save();
    expect(savePrices).not.toHaveBeenCalled();
    expect(screen.getByRole('alert').textContent).toMatch(/inválidos/);
  });

  it('variação nova vinda do revalidate não quebra a tela nem o envio', () => {
    const { rerender } = render(<CalculoTable rows={[row(A, 100)]} />);
    rerender(<CalculoTable rows={[row(A, 100), row(B, 0)]} />);
    expect(screen.getByText('fora da vitrine')).toBeTruthy();
    fireEvent.change(input('2'), { target: { value: '1,00' } });
    save();
    expect(savePrices).toHaveBeenCalledWith([{ variantId: B, retailCents: 100 }]);
  });

  it('filtros separam o que está na vitrine e mostram a contagem', () => {
    render(<CalculoTable rows={[row(A, 500), row(B, 0)]} />);
    fireEvent.click(screen.getByRole('button', { name: /Na vitrine/ }));
    expect(screen.queryByText('fora da vitrine')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: /Fora da vitrine/ }));
    expect(screen.getByText('fora da vitrine')).toBeTruthy();
    expect(screen.queryByLabelText('Preço de venda de Produto 1 (Único)')).toBeNull();
  });
});
