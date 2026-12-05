'use client';

import { useState, useTransition, type FormEvent } from 'react';
import { savePrices } from '@/app/admin/(painel)/calculo/actions';
import { parseMoney } from '@/lib/validation';
import c from './CalculoTable.module.css';

export type PriceRow = { variantId: string; productName: string; variantLabel: string; retailCents: number; wholesaleCents: number };

// Chaves `r:id` (varejo) e `w:id` (atacado). Variação criada depois do primeiro render (revalidatePath) não tem entrada: vale ''.
const toMoney = (cents: number) => (cents === 0 ? '' : (cents / 100).toFixed(2).replace('.', ','));
const fold = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
/** Vazio = 0 (fora da vitrine); texto que não é dinheiro = undefined (inválido). */
const read = (s: string) => (s.trim() === '' ? 0 : parseMoney(s) ?? undefined);
type Filter = 'all' | 'on' | 'off';

export function CalculoTable({ rows }: { rows: PriceRow[] }) {
  const initial = () => Object.fromEntries(rows.flatMap((r) => [[`r:${r.variantId}`, toMoney(r.retailCents)], [`w:${r.variantId}`, toMoney(r.wholesaleCents)]]));
  const [saved, setSaved] = useState<Record<string, string>>(initial);
  const [values, setValues] = useState<Record<string, string>>(initial);
  const [query, setQuery] = useState('');
  const [pending, startTransition] = useTransition();
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [ok, setOk] = useState(false);

  const [filter, setFilter] = useState<Filter>('all');

  const isDirty = (id: string) => ['r', 'w'].some((k) => (values[`${k}:${id}`] ?? '') !== (saved[`${k}:${id}`] ?? ''));
  const priceOf = (id: string) => read(values[`r:${id}`] ?? '');
  const wholesaleOf = (id: string) => read(values[`w:${id}`] ?? '');
  const isOn = (id: string) => (priceOf(id) ?? 0) > 0; // priced: mesma regra da action (preço > 0)
  const onCount = rows.filter((r) => isOn(r.variantId)).length;
  const pendingCount = rows.filter((r) => isDirty(r.variantId)).length;
  const invalidCount = rows.reduce((n, r) => n + +(priceOf(r.variantId) === undefined) + +(wholesaleOf(r.variantId) === undefined), 0);

  const q = fold(query.trim());
  const visible = rows.filter((r) => {
    if (q && !fold(r.productName).includes(q)) return false;
    if (filter === 'all') return true;
    return isOn(r.variantId) === (filter === 'on');
  });
  const set = (id: string, v: string) => setValues((s) => ({ ...s, [id]: v }));

  function submit(e: FormEvent) {
    e.preventDefault();
    setOk(false);
    const payload = rows.filter((r) => isDirty(r.variantId))
      .map((r) => ({ variantId: r.variantId, retailCents: priceOf(r.variantId), wholesaleCents: wholesaleOf(r.variantId) }));
    if (payload.some((p) => p.retailCents === undefined || p.wholesaleCents === undefined)) {
      setErrors({ form: 'Corrija os valores inválidos. Use o formato 1.234,56.' });
      return;
    }
    if (payload.length === 0) {
      setErrors({});
      setOk(true);
      return;
    }
    const sent = { ...values };
    startTransition(async () => {
      try {
        const r = await savePrices(payload);
        setErrors(r.ok ? {} : r.errors);
        if (r.ok) setSaved(sent);
        setOk(r.ok);
      } catch {
        setErrors({ form: 'Não foi possível salvar. Tente de novo.' });
      }
    });
  }

  const errorMsg = errors.form ?? Object.values(errors)[0];
  const chips: [Filter, string, number][] = [['all', 'Todos', rows.length], ['on', 'Na vitrine', onCount], ['off', 'Fora da vitrine', rows.length - onCount]];

  return (
    <form className={c.page} onSubmit={submit} noValidate>
      <header className={c.intro}>
        <h1>Cálculo</h1>
        <p>Preço de varejo e de atacado de cada variação. Atacado vazio usa o preço de varejo. Sem varejo, o produto fica fora da vitrine.</p>
      </header>

      <div className={c.stats}>
        <div className={c.stat}><span>Na vitrine</span><strong>{onCount}</strong><i className={c.barOn} style={{ width: `${rows.length ? (onCount / rows.length) * 100 : 0}%` }} /></div>
        <div className={c.stat}><span>Fora da vitrine</span><strong>{rows.length - onCount}</strong></div>
        <div className={c.stat}><span>Alterações pendentes</span><strong className={pendingCount ? c.gold : undefined}>{pendingCount}</strong></div>
      </div>

      <section className={c.card}>
        <div className={c.tools}>
          <label className={c.search}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true"><circle cx="11" cy="11" r="6.5" /><path d="M16 16l4.5 4.5" /></svg>
            <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Buscar produto..." aria-label="Buscar produto" />
          </label>
          <div className={c.chips} role="group" aria-label="Filtrar">
            {chips.map(([k, label, n]) => (
              <button key={k} type="button" className={filter === k ? c.chipOn : c.chip} aria-pressed={filter === k} onClick={() => setFilter(k)}>
                {label} <span>{n}</span>
              </button>
            ))}
          </div>
        </div>

        <div className={c.tableWrap}>
          <table className={c.table}>
            <thead>
              <tr><th>Produto</th><th>Variação</th><th className={c.right}>Varejo (R$)</th><th className={c.right}>Atacado (R$)</th></tr>
            </thead>
            <tbody>
              {visible.map((r) => {
                const price = priceOf(r.variantId);
                const wholesale = wholesaleOf(r.variantId);
                const name = `${r.productName} (${r.variantLabel})`;
                return (
                  <tr key={r.variantId} className={isDirty(r.variantId) ? c.changed : undefined}>
                    <td className={c.product}>{r.productName}</td>
                    <td><span className={c.variant}>{r.variantLabel}</span></td>
                    <td className={c.right}>
                      <span className={c.priceCell}>
                        {!isOn(r.variantId) && price !== undefined && <span className={c.offPill}>fora da vitrine</span>}
                        <span className={`${c.money} ${price === undefined ? c.invalid : ''}`}>
                          <em>R$</em>
                          <input value={values[`r:${r.variantId}`] ?? ''} onChange={(e) => set(`r:${r.variantId}`, e.target.value)} inputMode="decimal"
                            placeholder="0,00" aria-label={`Varejo de ${name}`} aria-invalid={price === undefined} />
                        </span>
                      </span>
                    </td>
                    <td className={c.right}>
                      <span className={`${c.money} ${wholesale === undefined ? c.invalid : ''}`}>
                        <em>R$</em>
                        <input value={values[`w:${r.variantId}`] ?? ''} onChange={(e) => set(`w:${r.variantId}`, e.target.value)} inputMode="decimal"
                          placeholder={toMoney(price ?? 0) || '0,00'} aria-label={`Atacado de ${name}`} aria-invalid={wholesale === undefined} />
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          {visible.length === 0 && <p className={c.empty}>Nenhum produto encontrado.</p>}
        </div>
      </section>

      <div className={c.bar}>
        <span className={c.status} role="status">
          {errorMsg ? <span className={c.error} role="alert">{errorMsg}</span>
            : invalidCount ? <span className={c.error}>Valor inválido em {invalidCount} campo{invalidCount > 1 ? 's' : ''}. Use o formato 1.234,56.</span>
            : pendingCount ? <><i className={c.dotWarn} />{pendingCount} alteraç{pendingCount > 1 ? 'ões' : 'ão'} não salva{pendingCount > 1 ? 's' : ''}</>
            : ok ? <><i className={c.dotOk} />Tudo salvo</> : 'Nenhuma alteração'}
        </span>
        <button type="submit" className={c.save} disabled={pending}>{pending ? 'Salvando…' : 'Salvar alterações'}</button>
      </div>
    </form>
  );
}
