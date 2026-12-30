import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

const rows = async (page: Page) => (await page.request.get('http://localhost:4599/__rows')).json();

// O pixel é substituído por um stub: nada é enviado à Meta durante os testes.
async function stubPixel(page: Page, consent: 'yes' | 'no' = 'yes') {
  await page.route('https://connect.facebook.net/**', (r) => r.fulfill({
    contentType: 'text/javascript',
    body: `(function(){var f=window.fbq;window.__events=JSON.parse(sessionStorage.__ev||'[]');function log(a){window.__events.push(a);sessionStorage.__ev=JSON.stringify(window.__events)}f.queue.forEach(log);f.callMethod=function(){log([].slice.call(arguments))}})()`,
  }));
  await page.addInitScript((c) => localStorage.setItem('sc_consent', c), consent);
}
const leadEvents = (page: Page) => page.evaluate(() => JSON.parse(sessionStorage.__ev || '[]').filter((e: unknown[]) => e[1] === 'Lead'));

async function fill(page: Page, suffix: string) {
  await page.getByLabel('Nome completo').fill('TESTE Fictícia Navegador');
  await page.getByLabel('WhatsApp com DDD').pressSequentially(`849910000${suffix}`);
  await page.getByRole('radio', { name: 'Instagram', exact: true }).check();
  await page.getByLabel('Seu Instagram (@)').fill(`@teste.e2e.${suffix}`);
  await page.getByLabel('Estado').selectOption('PE');
  await page.getByLabel('Cidade', { exact: true }).selectOption('Recife');
  await page.getByRole('radio', { name: '1 a 5 mil' }).check();
  await page.getByRole('group', { name: 'Já trabalhou como afiliada?' }).getByRole('radio', { name: 'Não' }).check();
  await page.getByRole('checkbox', { name: 'Tenho 18 anos ou mais.' }).check();
  await page.waitForTimeout(2600); // tempo mínimo antispam
}

test('candidatura completa: grava, mostra obrigado e dispara Lead uma vez', async ({ page }) => {
  await stubPixel(page);
  await page.goto('/?cidade=recife&utm_source=ig&utm_campaign=teste');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Recife, queremos criar com você.');
  await fill(page, '11');
  await expect(page.getByLabel('WhatsApp com DDD')).toHaveValue('(84) 99100-0011');
  await page.getByRole('button', { name: 'Enviar minha candidatura' }).dblclick();
  await expect(page).toHaveURL(/\/obrigado$/);
  await expect(page.getByRole('heading', { name: 'O começo de algo lindo.' })).toBeVisible();
  await expect.poll(async () => (await leadEvents(page)).length).toBe(1);
  const { leads } = await rows(page);
  const mine = leads.filter((r: string[]) => r[4] === "'@teste.e2e.11");
  expect(mine).toHaveLength(1); // duplo clique não duplica
  expect(mine[0][14]).toBe('ig');
  expect((await leadEvents(page))[0][3].eventID).toBe(mine[0][0]);
  await page.reload();
  await page.waitForTimeout(600);
  expect(await leadEvents(page)).toHaveLength(1); // refresh não gera nova conversão
});

test('campos seguem a rede escolhida e TikTok sozinho envia', async ({ page }) => {
  await stubPixel(page);
  await page.goto('/');
  await fill(page, '33');
  await expect(page.getByLabel('Seu TikTok (@)')).toHaveCount(0);
  await page.getByRole('radio', { name: 'Instagram e TikTok' }).check();
  await expect(page.getByLabel('Seu Instagram (@)')).toBeVisible();
  await expect(page.getByLabel('Seu TikTok (@)')).toBeVisible();
  await page.getByRole('radio', { name: 'TikTok', exact: true }).check();
  await expect(page.getByLabel('Seu Instagram (@)')).toHaveCount(0);
  await page.getByLabel('Seu TikTok (@)').fill('@teste.e2e.tt');
  await page.getByRole('group', { name: 'Quantos seguidores você tem no TikTok?' }).getByRole('radio', { name: '10 a 30 mil' }).check();
  const sent = page.waitForRequest('**/api/creators/apply');
  await page.getByRole('button', { name: 'Enviar minha candidatura' }).click();
  const body = (await sent).postDataJSON();
  expect(Object.keys(body)).not.toContain('instagram');
  expect(Object.keys(body)).not.toContain('instagramFollowers');
  await expect(page).toHaveURL(/\/obrigado$/);
  await expect.poll(async () => (await leadEvents(page)).length).toBe(1);
  await expect(page.getByRole('link', { name: 'Conheça nosso Instagram' })).toHaveAttribute('href', 'https://www.instagram.com/santtorini.co/');
  await expect(page.getByRole('link', { name: 'Conheça a Santtorini' })).toHaveAttribute('href', 'https://santtorini.com');
});

test('acesso direto a /obrigado não gera Lead', async ({ page }) => {
  await stubPixel(page);
  await page.goto('/obrigado');
  await page.waitForTimeout(600);
  expect(await leadEvents(page)).toHaveLength(0);
});

test('sem consentimento o pixel não carrega', async ({ page }) => {
  let hits = 0;
  page.on('request', (r) => { if (r.url().includes('facebook')) hits++; });
  await stubPixel(page, 'no');
  await page.goto('/');
  await page.locator('#candidatura').scrollIntoViewIfNeeded();
  await page.waitForTimeout(600);
  expect(hits).toBe(0);
});

test('falha no envio preserva os dados e permite tentar de novo', async ({ page }) => {
  await stubPixel(page);
  await page.goto('/');
  await fill(page, '22');
  await page.request.get('http://localhost:4599/__mode?set=down');
  await page.getByRole('button', { name: 'Enviar minha candidatura' }).click();
  await expect(page.locator('.form-failure')).toContainText('não foi salvo', { timeout: 20_000 });
  await expect(page.getByLabel('Nome completo')).toHaveValue('TESTE Fictícia Navegador');
  await page.request.get('http://localhost:4599/__mode?set=ok');
  await page.getByRole('button', { name: 'Enviar minha candidatura' }).click();
  await expect(page).toHaveURL(/\/obrigado$/);
});

test('erros amigáveis e parâmetro arbitrário não é renderizado', async ({ page }) => {
  await page.goto('/?cidade=%3Cb%3EHackeado');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('O Nordeste tem voz. E a gente quer criar com você.');
  await expect(page.locator('body')).not.toContainText('Hackeado');
  await page.getByRole('button', { name: 'Enviar minha candidatura' }).click();
  await expect(page.getByText('Escreve seu nome e sobrenome.')).toBeVisible();
  await expect(page.getByLabel('Nome completo')).toBeFocused();
});

for (const path of ['/', '/obrigado', '/privacidade']) {
  test(`acessibilidade sem violações graves em ${path}`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto(path);
    const { violations } = await new AxeBuilder({ page }).analyze();
    const serious = violations.filter((v) => v.impact === 'serious' || v.impact === 'critical');
    expect(serious.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(' | ')}`)).toEqual([]);
  });
}

for (const width of [320, 375, 390, 430, 768, 1440]) {
  test(`layout em ${width}px: sem rolagem horizontal e CTA na primeira dobra`, async ({ page }) => {
    const height = width >= 768 ? 900 : width === 320 ? 568 : 740;
    await page.setViewportSize({ width, height });
    await page.addInitScript(() => localStorage.setItem('sc_consent', 'no'));
    await page.goto('/');
    await page.evaluate(async () => {
      for (const img of document.images) img.loading = 'eager';
      await Promise.all([...document.images].map((i) => i.decode().catch(() => {})));
      await document.fonts.ready;
    });
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    const cta = await page.getByRole('link', { name: 'Quero me candidatar' }).boundingBox();
    expect(cta!.y + cta!.height).toBeLessThanOrEqual(height);
    await page.screenshot({ path: `test-results/screenshots/landing-${width}-dobra.png` });
    await page.screenshot({ path: `test-results/screenshots/landing-${width}.png`, fullPage: true, animations: 'disabled' });
  });
}
