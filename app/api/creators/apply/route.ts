import { after, NextResponse } from 'next/server';
import cities from '@/lib/data/cities.json';
import { findMarket } from '@/lib/cities';
import { PRIVACY_POLICY_VERSION, serverConfig, siteConfig } from '@/lib/config';
import { clientIp, rateLimit } from '@/lib/security/rate-limit';
import { sheetSafe } from '@/lib/security/sanitize';
import { sendCapi } from '@/lib/tracking/capi';
import { parseApplication } from '@/lib/validation/application';
import { FOLLOWER_RANGES } from '@/lib/validation/options';
import { storeLead, StorageError } from '@/lib/webhook/send';

export const dynamic = 'force-dynamic';
const MAX_BODY = 8_000;

const fail = (status: number, message: string, extra: object = {}) =>
  NextResponse.json({ ok: false, message, ...extra }, { status });

const largest = (...values: (string | undefined)[]) =>
  FOLLOWER_RANGES[Math.max(...values.map((v) => FOLLOWER_RANGES.findIndex((r) => r === v)))] ?? '';

export async function POST(req: Request) {
  const site = siteConfig();

  const origin = req.headers.get('origin');
  if (origin) {
    const host = req.headers.get('x-forwarded-host') || req.headers.get('host');
    let originHost = '';
    try { originHost = new URL(origin).host; } catch { /* origem inválida */ }
    if (originHost !== host && origin !== new URL(site.siteUrl).origin) return fail(403, 'Envio não permitido por aqui.');
  }
  if (!req.headers.get('content-type')?.startsWith('application/json')) return fail(415, 'Formato inválido.');

  const ip = clientIp(req.headers);
  const limit = rateLimit(ip);
  if (!limit.ok) {
    const res = fail(429, 'Muitas tentativas seguidas. Espera um pouquinho e tenta de novo.');
    res.headers.set('Retry-After', String(limit.retryAfter));
    return res;
  }

  const raw = await req.text();
  if (raw.length > MAX_BODY) return fail(413, 'Formulário grande demais.');
  let json: unknown;
  try { json = JSON.parse(raw); } catch { return fail(400, 'Não entendemos o envio.'); }

  const parsed = parseApplication(json);
  if (!parsed.success) {
    const fields: Record<string, string> = {};
    for (const issue of parsed.error.issues) fields[String(issue.path[0])] ??= issue.message;
    return fail(422, 'Confere os campos marcados.', { fields });
  }
  const a = parsed.data;

  // Bots: preenchem o campo escondido ou enviam rápido demais. Não confirmamos nada.
  if (a.empresa || (a.elapsedMs > 0 && a.elapsedMs < 2500)) return fail(400, 'Não conseguimos validar o envio. Recarrega a página e tenta de novo.');

  const stateCities = (cities as Record<string, string[]>)[a.state] ?? [];
  if (!stateCities.includes(a.city)) return fail(422, 'Confere os campos marcados.', { fields: { city: 'Escolhe uma cidade da lista.' } });

  const at = a.attribution;
  const market = findMarket(at.cidade);
  const lead = {
    leadId: a.submissionId,
    name: sheetSafe(a.name),
    whatsapp: sheetSafe(a.whatsapp),
    platform: a.platform,
    instagram: sheetSafe(a.instagram ?? ''),
    instagramFollowers: a.instagramFollowers ?? '',
    tiktok: sheetSafe(a.tiktok ?? ''),
    tiktokFollowers: a.tiktokFollowers ?? '',
    portfolio: '',
    state: a.state,
    city: sheetSafe(a.city),
    // Maior faixa entre as redes: quem cria só no TikTok não fica sem número.
    followers: largest(a.instagramFollowers, a.tiktokFollowers),
    affiliate: a.affiliate,
    adult: 'Sim',
    // Não há consentimento para o contato: a base é o art. 7º, V, da LGPD (ver /privacidade).
    contactConsent: 'Não solicitado',
    policyVersion: PRIVACY_POLICY_VERSION,
    origin: sheetSafe(at.origem) || (at.utm_source ? 'anúncio' : 'direto'),
    utm_source: sheetSafe(at.utm_source),
    utm_medium: sheetSafe(at.utm_medium),
    utm_campaign: sheetSafe(at.utm_campaign),
    utm_content: sheetSafe(at.utm_content),
    utm_term: sheetSafe(at.utm_term),
    campaign_id: sheetSafe(at.campaign_id),
    adset_id: sheetSafe(at.adset_id),
    ad_id: sheetSafe(at.ad_id),
    adCity: market ? market.market.name : '',
    marketingConsent: a.marketingConsent ? 'Sim' : 'Não',
  };

  const cfg = serverConfig();
  let result;
  try {
    result = await storeLead(lead, cfg);
  } catch (e) {
    console.error('lead_storage_failed', { leadId: a.submissionId, reason: e instanceof StorageError ? e.message : 'unexpected' });
    return fail(502, 'Seu cadastro ainda não foi salvo. Seus dados continuam aqui: toca em enviar de novo.');
  }

  // Duplicado não conta como conversão nova.
  const isNew = result.status !== 'duplicate';
  if (isNew && a.marketingConsent && site.pixelId && cfg.capiToken) {
    const userAgent = req.headers.get('user-agent') ?? undefined;
    after(() =>
      sendCapi(
        { eventName: 'Lead', eventId: result.leadId, sourceUrl: site.siteUrl, phone: a.whatsapp, city: a.city, state: a.state, ip, userAgent, fbp: at.fbp, fbc: at.fbc },
        { pixelId: site.pixelId, token: cfg.capiToken, version: cfg.graphVersion, testEventCode: cfg.testEventCode },
      ),
    );
  }

  return NextResponse.json({ ok: true, conversion: isNew ? { eventId: result.leadId } : null });
}
