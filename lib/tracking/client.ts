'use client';

type Fbq = ((...args: unknown[]) => void) & { callMethod?: (...a: unknown[]) => void; queue: unknown[]; loaded: boolean; version: string; push: unknown };
declare global {
  interface Window { fbq?: Fbq; _fbq?: Fbq }
}

export const CONSENT_KEY = 'sc_consent';
export const CONSENT_EVENT = 'sc-consent';
export const CONVERSION_KEY = 'sc_conversion';
const ATTRIBUTION_KEY = 'sc_attribution';
const PARAMS = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term', 'campaign_id', 'adset_id', 'ad_id'] as const;

/** Armazenamento pode falhar (modo privado / navegador embutido): nunca quebrar a página. */
export const store = {
  get(area: 'localStorage' | 'sessionStorage', key: string) {
    try { return window[area].getItem(key); } catch { return null; }
  },
  set(area: 'localStorage' | 'sessionStorage', key: string, value: string | null) {
    try { value === null ? window[area].removeItem(key) : window[area].setItem(key, value); } catch { /* sem armazenamento */ }
  },
};

export const hasConsent = () => store.get('localStorage', CONSENT_KEY) === 'yes';

export function ensurePixel(pixelId: string) {
  if (!pixelId || !hasConsent() || window.fbq) return Boolean(window.fbq);
  const fbq = function (...args: unknown[]) {
    fbq.callMethod ? fbq.callMethod(...args) : fbq.queue.push(args);
  } as Fbq;
  fbq.queue = []; fbq.loaded = true; fbq.version = '2.0'; fbq.push = fbq;
  window.fbq = window._fbq = fbq;
  const script = document.createElement('script');
  script.async = true;
  script.src = 'https://connect.facebook.net/en_US/fbevents.js';
  document.head.appendChild(script);
  // Sem coleta automática de cliques/campos: só os eventos que declaramos.
  fbq('set', 'autoConfig', false, pixelId);
  fbq('init', pixelId);
  fbq('track', 'PageView');
  return true;
}

export function track(event: 'ViewContent' | 'Lead', data: Record<string, string> = {}, eventID?: string) {
  if (!window.fbq || !hasConsent()) return false;
  window.fbq('track', event, data, eventID ? { eventID } : undefined);
  return true;
}

export type Attribution = Record<(typeof PARAMS)[number] | 'cidade' | 'origem' | 'fbc', string>;

export function captureAttribution(citySlug: string) {
  const q = new URLSearchParams(window.location.search);
  const saved = readAttribution();
  const incoming = PARAMS.some((p) => q.has(p)) || q.has('fbclid');
  const next: Partial<Attribution> = incoming ? {} : { ...saved };
  if (incoming) for (const p of PARAMS) next[p] = (q.get(p) ?? '').slice(0, 200);
  next.cidade = citySlug || saved.cidade || '';
  next.origem = saved.origem || (document.referrer ? new URL(document.referrer).hostname : '');
  if (next.origem === window.location.hostname) next.origem = saved.origem || '';
  const fbclid = q.get('fbclid');
  if (fbclid) next.fbc = `fb.1.${Date.now()}.${fbclid}`.slice(0, 200);
  store.set('sessionStorage', ATTRIBUTION_KEY, JSON.stringify(next));
}

export function readAttribution(): Partial<Attribution> {
  try { return JSON.parse(store.get('sessionStorage', ATTRIBUTION_KEY) || '{}'); } catch { return {}; }
}

export const readCookie = (name: string) =>
  document.cookie.split('; ').find((c) => c.startsWith(`${name}=`))?.slice(name.length + 1).slice(0, 200) ?? '';
