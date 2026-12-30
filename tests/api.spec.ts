import { randomUUID } from 'node:crypto';
import { expect, test, type APIRequestContext } from '@playwright/test';

let ipSeq = 0;
const nextIp = () => `10.1.0.${++ipSeq}`;
const lead = (over: Record<string, unknown> = {}) => ({
  submissionId: randomUUID(), name: 'TESTE Fictícia Api', whatsapp: '(84) 99000-0001', instagram: '@teste.ficticio.api',
  state: 'RN', city: 'Natal', followers: 'Até 1.000', affiliate: 'Não', adult: true, contactConsent: true, elapsedMs: 9000,
  attribution: { utm_source: 'ig', utm_campaign: '=HYPERLINK("x")', cidade: 'recife' }, ...over,
});
const send = (request: APIRequestContext, data: unknown, ip = nextIp()) =>
  request.post('/api/creators/apply', { data: data as object, headers: { 'x-forwarded-for': ip } });
const rows = async (request: APIRequestContext) => (await request.get('http://localhost:4599/__rows')).json();
const mode = (request: APIRequestContext, m: string) => request.get(`http://localhost:4599/__mode?set=${m}`);

test.describe.configure({ mode: 'serial' });

test('grava, neutraliza fórmula e cria a linha de gestão', async ({ request }) => {
  const data = lead();
  const res = await send(request, data);
  expect(await res.json()).toEqual({ ok: true, conversion: { eventId: data.submissionId } });
  const { leads, ops } = await rows(request);
  const row = leads.find((r: string[]) => r[0] === data.submissionId);
  expect(row[3]).toBe("'+5584990000001");
  expect(row[7]).toBe('Natal'); // cidade informada
  expect(row[16]).toBe(`'=HYPERLINK("x")`);
  expect(row[22]).toBe('Recife'); // cidade do anúncio não substitui a informada
  expect(row[23]).toBeFalsy(); // Status é fórmula da planilha
  expect(row[25]).toBe('Não'); // sem consentimento de medição
  const mine = ops.filter((r: string[]) => r[0] === data.submissionId);
  expect(mine).toHaveLength(1);
  expect(mine[0][12]).toBe('Nova candidatura'); // coluna M
});

test('retry com o mesmo ID e duplicado por WhatsApp não criam linha', async ({ request }) => {
  const data = lead({ whatsapp: '(84) 99000-0002', instagram: '@teste.retry' });
  await send(request, data);
  const before = (await rows(request)).leads.length;
  expect((await (await send(request, data)).json()).conversion).toEqual({ eventId: data.submissionId });
  const dup = await send(request, lead({ whatsapp: '+55 84 99000-0002', instagram: '@outro.perfil' }));
  expect(await dup.json()).toEqual({ ok: true, conversion: null });
  expect((await rows(request)).leads.length).toBe(before);
});

test('falha do webhook não vira sucesso (500 e 200 sem confirmação)', async ({ request }) => {
  for (const m of ['down', 'html200']) {
    await mode(request, m);
    const res = await send(request, lead({ whatsapp: '(84) 99000-0003', instagram: '@teste.falha' }));
    expect(res.status()).toBe(502);
    expect((await res.json()).ok).toBe(false);
  }
  await mode(request, 'ok');
});

test('validação, honeypot, origem e rate limit', async ({ request }) => {
  const invalid = await send(request, lead({ adult: false, whatsapp: '1', city: 'Natal' }));
  expect(invalid.status()).toBe(422);
  expect(Object.keys((await invalid.json()).fields).sort()).toEqual(['adult', 'whatsapp']);
  expect((await send(request, lead({ state: 'PE', city: 'Natal' }))).status()).toBe(422);
  expect((await send(request, lead({ empresa: 'bot' }))).status()).toBe(400);
  expect((await send(request, lead({ elapsedMs: 100 }))).status()).toBe(400);
  const cross = await request.post('/api/creators/apply', { data: lead(), headers: { origin: 'https://exemplo.invalid' } });
  expect(cross.status()).toBe(403);
  const ip = nextIp();
  let last = 0;
  for (let i = 0; i < 9; i++) last = (await send(request, {}, ip)).status();
  expect(last).toBe(429);
});

test('Apps Script recusa assinatura inválida', async ({ request }) => {
  const res = await request.post('http://localhost:4599/exec', { data: JSON.stringify({ timestamp: String(Date.now()), data: '{}', signature: 'x' }) });
  expect(await res.json()).toEqual({ ok: false, error: 'unauthorized' });
});

test('QualifiedLead exige assinatura', async ({ request }) => {
  const res = await request.post('/api/creators/qualified', { data: { timestamp: String(Date.now()), data: '{}', signature: 'x' } });
  expect(res.status()).toBe(401);
});
