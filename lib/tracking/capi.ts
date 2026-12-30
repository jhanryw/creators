import { createHash } from 'node:crypto';

const hash = (v: string) => createHash('sha256').update(v.trim().toLowerCase()).digest('hex');
const plain = (v: string) => v.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z]/g, '');

export type CapiInput = {
  eventName: 'Lead' | 'QualifiedLead';
  eventId: string;
  sourceUrl: string;
  phone: string;
  city: string;
  state: string;
  ip?: string;
  userAgent?: string;
  fbp?: string;
  fbc?: string;
};

export function buildEvent(i: CapiInput, now = Date.now()) {
  return {
    event_name: i.eventName,
    event_time: Math.floor(now / 1000),
    event_id: i.eventId,
    action_source: 'website',
    event_source_url: i.sourceUrl,
    user_data: {
      ph: [hash(i.phone.replace(/\D/g, ''))],
      ct: [hash(plain(i.city))],
      st: [hash(i.state)],
      country: [hash('br')],
      external_id: [hash(i.eventId)],
      ...(i.ip && i.ip !== 'local' ? { client_ip_address: i.ip } : {}),
      ...(i.userAgent ? { client_user_agent: i.userAgent } : {}),
      ...(i.fbp ? { fbp: i.fbp } : {}),
      ...(i.fbc ? { fbc: i.fbc } : {}),
    },
  };
}

/** Falha na CAPI nunca derruba o cadastro: o lead já está salvo. Sem dados pessoais no log. */
export async function sendCapi(i: CapiInput, cfg: { pixelId: string; token: string; version: string; testEventCode?: string }) {
  if (!cfg.pixelId || !cfg.token) return false;
  try {
    const res = await fetch(`https://graph.facebook.com/${cfg.version}/${cfg.pixelId}/events`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${cfg.token}` },
      body: JSON.stringify({ data: [buildEvent(i)], ...(cfg.testEventCode ? { test_event_code: cfg.testEventCode } : {}) }),
      signal: AbortSignal.timeout(5000),
    });
    if (!res.ok) console.warn('capi_failed', res.status);
    return res.ok;
  } catch {
    console.warn('capi_failed network');
    return false;
  }
}
