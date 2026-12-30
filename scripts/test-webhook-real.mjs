// Teste de ponta a ponta contra o Apps Script REAL: formulário no navegador → planilha.
// Grava UM registro fictício (nome começa com TESTE). Apague-o depois.
// Uso: npm run build && node --env-file=.env.local scripts/test-webhook-real.mjs
import { spawn } from 'node:child_process';
import { chromium } from '@playwright/test';

if (!process.env.GOOGLE_SHEETS_WEBHOOK_URL || !process.env.GOOGLE_SHEETS_WEBHOOK_SECRET) throw new Error('Faltam URL ou segredo do webhook em .env.local');
const base = 'http://localhost:4191';
const server = spawn('node', ['scripts/start-standalone.mjs'], { env: { ...process.env, PORT: '4191', NEXT_PUBLIC_SITE_URL: base, NEXT_PUBLIC_META_PIXEL_ID: '', META_CAPI_ACCESS_TOKEN: '' }, stdio: ['ignore', 'ignore', 'inherit'] });
const phone = `849900${String(Date.now()).slice(-5)}`;
const handle = `teste.ficticio.${phone.slice(-5)}`;
// PLATFORM="TikTok" | "Instagram" | "Instagram e TikTok"
const platform = process.env.PLATFORM || 'Instagram';
let browser;
try {
  for (let i = 0; i < 40; i++) { if (await fetch(`${base}/api/health`).then((r) => r.ok, () => false)) break; await new Promise((r) => setTimeout(r, 250)); }
  browser = await chromium.launch({ channel: 'chrome' });
  const page = await browser.newPage();
  await page.goto(`${base}/?cidade=recife&utm_source=teste&utm_campaign=validacao`);
  await page.getByLabel('Nome completo').fill('TESTE Ficticia Webhook');
  await page.getByLabel('WhatsApp com DDD').pressSequentially(phone);
  await page.getByRole('radio', { name: platform, exact: true }).check();
  if (platform !== 'TikTok') {
    await page.getByLabel('Seu Instagram (@)').fill(`@${handle}`);
    await page.getByRole('group', { name: /no Instagram/ }).getByRole('radio', { name: '1 a 5 mil' }).check();
  }
  if (platform !== 'Instagram') {
    await page.getByLabel('Seu TikTok (@)').fill(`@${handle}`);
    await page.getByRole('group', { name: /no TikTok/ }).getByRole('radio', { name: '5 a 10 mil' }).check();
  }
  await page.getByLabel('Estado').selectOption('PE');
  await page.getByLabel('Cidade', { exact: true }).selectOption('Recife');
  await page.getByRole('group', { name: 'Já trabalhou como afiliada?' }).getByRole('radio', { name: 'Sim' }).check();
  await page.getByRole('checkbox', { name: 'Tenho 18 anos ou mais.' }).check();
  await page.waitForTimeout(2700);
  const sent = page.waitForRequest((r) => r.url().endsWith('/api/creators/apply'));
  await page.getByRole('button', { name: 'Enviar minha candidatura' }).click();
  const payload = (await sent).postDataJSON();
  await page.waitForURL(/\/obrigado$/, { timeout: 45_000 });
  console.log('1. formulário gravado e /obrigado exibido. Lead ID:', payload.submissionId);
  const post = (data) => fetch(`${base}/api/creators/apply`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) }).then(async (r) => [r.status, await r.json()]);
  console.log('2. reenvio do mesmo ID (esperado 200, mesmo eventId):', JSON.stringify(await post(payload)));
  console.log('3. mesmo WhatsApp, novo ID (esperado conversion null):', JSON.stringify(await post({ ...payload, submissionId: crypto.randomUUID() })));
} finally {
  await browser?.close();
  server.kill();
}
