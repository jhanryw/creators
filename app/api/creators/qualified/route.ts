// Estrutura para o futuro evento QualifiedLead (candidata aprovada na planilha).
// Só aceita pedidos assinados com o segredo do webhook. Ainda não há gatilho ligado a ela.
import { NextResponse } from 'next/server';
import { z } from 'zod';
import { serverConfig, siteConfig } from '@/lib/config';
import { verifySignature } from '@/lib/security/signature';
import { sendCapi } from '@/lib/tracking/capi';

export const dynamic = 'force-dynamic';

const schema = z.object({ leadId: z.uuid(), whatsapp: z.string().regex(/^\+55\d{10,11}$/), city: z.string().max(80), state: z.string().length(2), consent: z.literal('Sim') });
const reply = (status: number, ok: boolean, reason?: string) => NextResponse.json({ ok, reason }, { status });

export async function POST(req: Request) {
  const cfg = serverConfig();
  const body = await req.json().catch(() => null);
  if (!body || !verifySignature(cfg.webhookSecret, body)) return reply(401, false, 'unauthorized');
  let json: unknown;
  try { json = JSON.parse(body.data); } catch { return reply(400, false, 'invalid'); }
  const parsed = schema.safeParse(json);
  if (!parsed.success) return reply(422, false, 'invalid_or_no_consent');
  const d = parsed.data;
  const site = siteConfig();
  const sent = await sendCapi(
    { eventName: 'QualifiedLead', eventId: `q-${d.leadId}`, sourceUrl: site.siteUrl, phone: d.whatsapp, city: d.city, state: d.state },
    { pixelId: site.pixelId, token: cfg.capiToken, version: cfg.graphVersion, testEventCode: cfg.testEventCode },
  );
  return sent ? reply(200, true) : reply(502, false, 'capi_not_sent');
}
