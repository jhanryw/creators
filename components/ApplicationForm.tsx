'use client';

import { useEffect, useRef, useState, type FormEvent } from 'react';
import { flushSync } from 'react-dom';
import { STATES } from '@/lib/cities';
import { CONVERSION_KEY, hasConsent, readAttribution, readCookie, store } from '@/lib/tracking/client';
import { FOLLOWER_RANGES, PLATFORMS, usesInstagram, usesTiktok } from '@/lib/validation/options';
import { maskWhatsapp, normalizeInstagram, normalizeTiktok } from '@/lib/validation/normalize';

const DRAFT = 'sc_draft';
const ID = 'sc_submission';
const EMPTY = {
  name: '', whatsapp: '', platform: '', instagram: '', instagramFollowers: '', tiktok: '', tiktokFollowers: '', state: '', city: '', affiliate: '', adult: false, empresa: '',
};
type Values = typeof EMPTY;
type Errors = Partial<Record<keyof Values, string>>;

function uuid() {
  if (crypto.randomUUID) return crypto.randomUUID();
  const b = crypto.getRandomValues(new Uint8Array(16));
  b[6] = (b[6]! & 0x0f) | 0x40;
  b[8] = (b[8]! & 0x3f) | 0x80;
  const h = [...b].map((x) => x.toString(16).padStart(2, '0')).join('');
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`;
}

export function ApplicationForm() {
  const [v, setV] = useState<Values>(EMPTY);
  const [errors, setErrors] = useState<Errors>({});
  const [failure, setFailure] = useState('');
  const [sending, setSending] = useState(false);
  const [cities, setCities] = useState<string[]>([]);
  const [cityError, setCityError] = useState(false);
  const [retry, setRetry] = useState(0);
  const [ready, setReady] = useState(false);
  const inFlight = useRef(false);
  const startedAt = useRef(0);

  useEffect(() => {
    try {
      const draft = store.get('sessionStorage', DRAFT);
      if (draft) setV({ ...EMPTY, ...JSON.parse(draft) });
    } catch { /* rascunho inválido */ }
    setReady(true);
  }, []);

  useEffect(() => {
    if (ready) store.set('sessionStorage', DRAFT, JSON.stringify(v));
  }, [v, ready]);

  useEffect(() => {
    if (!v.state) return setCities([]);
    let alive = true;
    setCityError(false);
    fetch(`/data/cidades/${v.state}.json`)
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((list: string[]) => alive && setCities(list))
      .catch(() => alive && setCityError(true));
    return () => { alive = false; };
  }, [v.state, retry]);

  function set<K extends keyof Values>(key: K, value: Values[K]) {
    startedAt.current ||= Date.now();
    setV((old) => ({ ...old, [key]: value, ...(key === 'state' ? { city: '' } : {}) }));
    setErrors((old) => ({ ...old, [key]: undefined }));
  }

  function showErrors(next: Errors) {
    flushSync(() => setErrors(next)); // aplica antes de focar, inclusive após o await
    document.querySelector<HTMLElement>('[data-invalid="true"] input, [data-invalid="true"] select')?.focus();
  }

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (inFlight.current) return; // trava duplo clique antes do re-render
    setFailure('');

    const submissionId = store.get('sessionStorage', ID) || uuid();
    store.set('sessionStorage', ID, submissionId);
    // Só vão os campos das redes escolhidas: nada que tenha ficado de uma seleção anterior.
    const { instagram, instagramFollowers, tiktok, tiktokFollowers, ...rest } = v;
    const payload = {
      ...rest,
      ...(usesInstagram(v.platform) ? { instagram, instagramFollowers } : {}),
      ...(usesTiktok(v.platform) ? { tiktok, tiktokFollowers } : {}),
      submissionId,
      elapsedMs: startedAt.current ? Date.now() - startedAt.current : 0,
      marketingConsent: hasConsent(),
      attribution: { ...readAttribution(), ...(hasConsent() ? { fbp: readCookie('_fbp'), ...(readCookie('_fbc') ? { fbc: readCookie('_fbc') } : {}) } : {}) },
    };
    inFlight.current = true;
    // Zod só é baixado aqui; se falhar (rede), o servidor valida do mesmo jeito.
    const check = await import('@/lib/validation/application').then((m) => m.parseApplication(payload), () => null);
    if (check && !check.success) {
      inFlight.current = false;
      const next: Errors = {};
      for (const i of check.error.issues) next[i.path[0] as keyof Values] ??= i.message;
      return showErrors(next);
    }

    setSending(true);
    try {
      const res = await fetch('/api/creators/apply', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
        signal: AbortSignal.timeout(45_000),
      });
      const body = await res.json().catch(() => null);
      if (res.ok && body?.ok) {
        if (body.conversion) store.set('sessionStorage', CONVERSION_KEY, body.conversion.eventId);
        store.set('sessionStorage', ID, null);
        setReady(false);
        store.set('sessionStorage', DRAFT, null);
        window.location.assign('/obrigado');
        return; // mantém o botão travado até sair da página
      }
      if (body?.fields) showErrors(body.fields);
      setFailure(body?.message ?? 'Seu cadastro não foi enviado. Seus dados continuam aqui: tenta de novo.');
    } catch {
      setFailure('Sem conexão por aqui. Seus dados continuam preenchidos: tenta enviar de novo.');
    }
    inFlight.current = false;
    setSending(false);
  }

  const field = (key: keyof Values) => ({ 'data-invalid': Boolean(errors[key]) });
  const a11y = (key: keyof Values) => ({ 'aria-invalid': Boolean(errors[key]), 'aria-describedby': errors[key] ? `erro-${key}` : undefined });
  const error = (key: keyof Values) => errors[key] && <p className="field-error" id={`erro-${key}`}>{errors[key]}</p>;

  const network = (at: 'instagram' | 'tiktok', ranges: 'instagramFollowers' | 'tiktokFollowers', label: string, normalize: (s: string) => string | null) => (
    <>
      <div className="field" {...field(at)}>
        <label htmlFor={at}>Seu {label} (@)</label>
        <input id={at} name={at} autoCapitalize="none" autoCorrect="off" spellCheck={false} placeholder="@seuperfil" maxLength={120}
          value={v[at]} onChange={(e) => set(at, e.target.value)}
          onBlur={() => { const n = normalize(v[at]); if (n) set(at, n); }} {...a11y(at)} />
        {error(at)}
      </div>
      <fieldset className="field" {...field(ranges)}>
        <legend>Quantos seguidores você tem no {label}?</legend>
        <div className="chips">
          {FOLLOWER_RANGES.map((r) => (
            <label key={r}><input type="radio" name={ranges} checked={v[ranges] === r} onChange={() => set(ranges, r)} {...a11y(ranges)} /><span>{r}</span></label>
          ))}
        </div>
        {error(ranges)}
      </fieldset>
    </>
  );

  return (
    <form className="form" onSubmit={submit} noValidate>
      <div className="field" {...field('name')}>
        <label htmlFor="name">Nome completo</label>
        <input id="name" name="name" autoComplete="name" value={v.name} maxLength={100} onChange={(e) => set('name', e.target.value)} {...a11y('name')} />
        {error('name')}
      </div>
      <div className="field" {...field('whatsapp')}>
        <label htmlFor="whatsapp">WhatsApp com DDD</label>
        <input id="whatsapp" name="whatsapp" type="tel" inputMode="numeric" autoComplete="tel-national" placeholder="(84) 99999-9999"
          value={v.whatsapp} onChange={(e) => set('whatsapp', maskWhatsapp(e.target.value))} {...a11y('whatsapp')} />
        {error('whatsapp')}
      </div>
      <div className="row">
        <div className="field" {...field('state')}>
          <label htmlFor="state">Estado</label>
          <select id="state" name="state" value={v.state} onChange={(e) => set('state', e.target.value)} {...a11y('state')}>
            <option value="">UF</option>
            {STATES.map(([uf, name]) => <option key={uf} value={uf}>{uf} · {name}</option>)}
          </select>
          {error('state')}
        </div>
        <div className="field" {...field('city')}>
          <label htmlFor="city">Cidade</label>
          <select id="city" name="city" value={v.city} disabled={!cities.length} onChange={(e) => set('city', e.target.value)} {...a11y('city')}>
            <option value="">{!v.state ? 'Escolha a UF' : cities.length ? 'Sua cidade' : 'Carregando…'}</option>
            {cities.map((c) => <option key={c}>{c}</option>)}
          </select>
          {error('city')}
          {cityError && <p className="field-error">Não carregou. <button type="button" onClick={() => setRetry((n) => n + 1)}>Tentar de novo</button></p>}
        </div>
      </div>
      <fieldset className="field" {...field('platform')}>
        <legend>Em quais redes sociais você cria conteúdo?</legend>
        <div className="chips">
          {PLATFORMS.map((p) => (
            <label key={p}><input type="radio" name="platform" checked={v.platform === p} onChange={() => set('platform', p)} {...a11y('platform')} /><span>{p}</span></label>
          ))}
        </div>
        {error('platform')}
      </fieldset>
      {usesInstagram(v.platform) && network('instagram', 'instagramFollowers', 'Instagram', normalizeInstagram)}
      {usesTiktok(v.platform) && network('tiktok', 'tiktokFollowers', 'TikTok', normalizeTiktok)}
      <fieldset className="field" {...field('affiliate')}>
        <legend>Já trabalhou como afiliada?</legend>
        <div className="chips">
          {['Sim', 'Não'].map((r) => (
            <label key={r}><input type="radio" name="affiliate" checked={v.affiliate === r} onChange={() => set('affiliate', r)} /><span>{r}</span></label>
          ))}
        </div>
        {error('affiliate')}
      </fieldset>
      <div className="trap" aria-hidden="true">
        <label htmlFor="empresa">Empresa</label>
        <input id="empresa" name="empresa" tabIndex={-1} autoComplete="off" value={v.empresa} onChange={(e) => set('empresa', e.target.value)} />
      </div>
      <div className="field check" {...field('adult')}>
        <label><input type="checkbox" checked={v.adult} onChange={(e) => set('adult', e.target.checked)} {...a11y('adult')} /><span>Tenho 18 anos ou mais.</span></label>
        {error('adult')}
      </div>
      <p className="form-failure" role="alert">{failure}</p>
      <button className="button submit" type="submit" disabled={sending || !ready}>{sending ? 'Enviando…' : 'Enviar minha candidatura'}</button>
      <p className="fine privacy-note">Ao enviar, você declara estar ciente da <a href="/privacidade" target="_blank">Política de Privacidade</a>.</p>
    </form>
  );
}
