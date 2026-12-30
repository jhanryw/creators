import { createHmac, randomUUID } from 'node:crypto';
import { expect, test, type APIRequestContext } from '@playwright/test';
import { createFakeGas, SECRET } from './support/fake-gas.mjs';

let ipSeq = 0;
const nextIp = () => `10.1.0.${++ipSeq}`;
const lead = (over: Record<string, unknown> = {}) => ({
  submissionId: randomUUID(), name: 'TESTE Fictícia Api', whatsapp: '(84) 99000-0001', platform: 'Instagram', instagram: '@teste.ficticio.api', instagramFollowers: 'Até 1 mil',
  state: 'RN', city: 'Natal', affiliate: 'Não', adult: true, elapsedMs: 9000,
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

test('só TikTok, só Instagram e as duas redes, sem valores residuais', async ({ request }) => {
  const tt = lead({ whatsapp: '(84) 99000-0010', platform: 'TikTok', instagram: '@residuo', instagramFollowers: '10 a 30 mil', tiktok: 'https://www.tiktok.com/@Teste.TT', tiktokFollowers: '5 a 10 mil' });
  const tt2 = lead({ whatsapp: '(84) 99000-0011', platform: 'TikTok', instagram: undefined, instagramFollowers: undefined, tiktok: '@teste.tt2', tiktokFollowers: 'Até 1 mil' });
  const both = lead({ whatsapp: '(84) 99000-0012', platform: 'Instagram e TikTok', instagram: '@teste.duas', instagramFollowers: '1 a 5 mil', tiktok: '@teste.duas', tiktokFollowers: '30 a 50 mil' });
  for (const data of [tt, tt2, both]) {
    expect((await (await send(request, data)).json()).conversion).toEqual({ eventId: data.submissionId });
  }
  const { leads } = await rows(request);
  const row = (id: string) => leads.find((r: string[]) => r[0] === id);
  // E, I, L, AA..AD
  const pick = (r: string[]) => [r[4] ?? '', r[8], r[11], r[26], r[27] ?? '', r[28] ?? '', r[29] ?? ''];
  expect(pick(row(tt.submissionId))).toEqual(['', '5 a 10 mil', 'Não solicitado', 'TikTok', '', "'@teste.tt", '5 a 10 mil']);
  expect(row(tt2.submissionId)).toBeTruthy(); // Instagram vazio não vira duplicado
  expect(pick(row(both.submissionId))).toEqual(["'@teste.duas", '30 a 50 mil', 'Não solicitado', 'Instagram e TikTok', '1 a 5 mil', "'@teste.duas", '30 a 50 mil']);
  const dup = await send(request, lead({ whatsapp: '(84) 99000-0013', platform: 'TikTok', tiktok: '@TESTE.TT', tiktokFollowers: 'Até 1 mil' }));
  expect((await dup.json()).conversion).toBeNull();
});

test('cada rede exige só os próprios campos', async ({ request }) => {
  const fields = async (over: Record<string, unknown>) => Object.keys((await (await send(request, lead({ instagram: undefined, instagramFollowers: undefined, ...over }))).json()).fields).sort();
  expect(await fields({ platform: 'TikTok' })).toEqual(['tiktok', 'tiktokFollowers']);
  expect(await fields({ platform: 'Instagram' })).toEqual(['instagram', 'instagramFollowers']);
  expect(await fields({ platform: 'Instagram e TikTok' })).toEqual(['instagram', 'instagramFollowers', 'tiktok', 'tiktokFollowers']);
  expect(await fields({ platform: '' })).toEqual(['platform']);
});

test('Apps Script ainda aceita o formato anterior do site', async () => {
  const gas = createFakeGas();
  const post = (data: object) => {
    const json = JSON.stringify(data);
    const timestamp = String(Date.now());
    const signature = createHmac('sha256', SECRET).update(`${timestamp}.${json}`).digest('base64');
    return JSON.parse(gas.post(JSON.stringify({ timestamp, data: json, signature })));
  };
  const old = { leadId: randomUUID(), name: 'TESTE Antigo', whatsapp: "'+5584990000099", instagram: "'@antigo", followers: 'Até 1.000', adult: 'Sim', contactConsent: 'Sim' };
  expect(post(old).status).toBe('created');
  expect(gas.sheets.Candidaturas.rows[1]![26]).toBe('Instagram');
  expect(post({ ...old, leadId: randomUUID(), contactConsent: '' }).error).toBe('invalid_payload');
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
