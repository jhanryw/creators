'use client';

import { useEffect, useState } from 'react';
import { CONSENT_EVENT, CONSENT_KEY, ensurePixel, store } from '@/lib/tracking/client';

export function Consent({ pixelId }: { pixelId: string }) {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!pixelId) return;
    if (store.get('localStorage', CONSENT_KEY) === null) setOpen(true);
    else ensurePixel(pixelId);
  }, [pixelId]);

  useEffect(() => {
    document.documentElement.toggleAttribute('data-consent-open', open);
  }, [open]);

  if (!open) return null;

  const choose = (value: 'yes' | 'no') => {
    store.set('localStorage', CONSENT_KEY, value);
    setOpen(false);
    ensurePixel(pixelId);
    window.dispatchEvent(new Event(CONSENT_EVENT));
  };

  return (
    <aside className="consent" aria-label="Cookies">
      <p>Usamos cookies da Meta para medir nossos anúncios. Você escolhe. <a href="/privacidade">Saiba mais</a></p>
      <div>
        <button type="button" onClick={() => choose('no')}>Recusar</button>
        <button type="button" onClick={() => choose('yes')}>Aceitar</button>
      </div>
    </aside>
  );
}
