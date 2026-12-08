import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { PriceBlock } from './PriceBlock';

afterEach(cleanup);

const base = { retailCents: 967072, pixPercent: 10, installments: 12 };

describe('PriceBlock', () => {
  it('mostra Pix e parcelas', () => {
    render(<PriceBlock {...base} />);
    expect(screen.getByText('R$ 8.703,65 com Pix')).toBeTruthy();
    expect(screen.getByText('em até 12x')).toBeTruthy();
  });

  it('sem Pix e sem parcelas mostra só o preço', () => {
    const { container } = render(<PriceBlock {...base} pixPercent={null} installments={null} />);
    expect(container.textContent).toBe('R$ 9.670,72');
  });

  it('com from começa com "a partir de"', () => {
    const { container } = render(<PriceBlock {...base} from />);
    expect(container.textContent?.startsWith('a partir de')).toBe(true);
  });
});
