import { expect, test } from '@playwright/test';

test('pedido chega ao WhatsApp com os dados do cliente', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('link', { name: /Lattafa Khamrah EDP 100ml/ }).first().click();
  await page.getByRole('spinbutton', { name: 'Quantidade' }).fill('2');
  await page.getByRole('button', { name: 'Adicionar ao carrinho' }).click();

  await page.goto('/carrinho');
  await expect(page.getByText('R$ 349,90 cada')).toBeVisible();

  await page.getByRole('button', { name: 'Aumentar quantidade' }).click();
  await expect(page.getByText('R$ 1.049,70').first()).toBeVisible();

  await page.getByLabel('Nome').fill('Teste');
  await page.getByLabel('Cidade').fill('Goiânia');
  await expect(page.getByText('Escolha a forma de pagamento.')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Enviar pedido' })).toBeDisabled();
  // O Khamrah do seed não tem parcelamento: crédito só à vista.
  await page.getByLabel('Crédito').check();
  await expect(page.getByLabel('Parcelas').locator('option')).toHaveText(['1x']);
  const href = await page.getByRole('link', { name: 'Enviar pedido' }).getAttribute('href');
  expect(href).toMatch(/^https:\/\/wa\.me\//);
  const text = decodeURIComponent(href!);
  expect(text).toContain('Peças: 3');
  expect(text).toContain('3 x R$ 349,90 = R$ 1.049,70');
  expect(text).toContain('Nome: Teste');
  expect(text).toContain('Pagamento: Crédito à vista');
});
