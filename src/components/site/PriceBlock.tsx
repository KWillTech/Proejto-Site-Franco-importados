import { formatBRL, pixCents } from '@/lib/pricing';
import styles from './PriceBlock.module.css';

type Props = {
  retailCents: number;
  pixPercent: number | null; installments: number | null;
  from?: boolean;
};

export function PriceBlock({ retailCents, pixPercent, installments, from }: Props) {
  const prefix = from ? 'a partir de ' : '';
  const main = pixPercent === null
    ? `${prefix}${formatBRL(retailCents)}`
    : `${prefix}${formatBRL(pixCents(retailCents, pixPercent))} com Pix`;
  return (
    <div>
      <div className={styles.price}>{main}</div>
      {installments && <div className={styles.inst}>em até {installments}x</div>}
    </div>
  );
}
