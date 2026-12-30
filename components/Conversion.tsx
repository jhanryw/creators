'use client';

import { useEffect } from 'react';
import { CONSENT_EVENT, CONVERSION_KEY, ensurePixel, store, track } from '@/lib/tracking/client';

/** Dispara Lead UMA vez, só se o servidor confirmou a gravação nesta sessão. */
export function Conversion({ pixelId }: { pixelId: string }) {
  useEffect(() => {
    const fire = () => {
      const eventId = store.get('sessionStorage', CONVERSION_KEY);
      ensurePixel(pixelId);
      if (eventId && track('Lead', { content_name: 'candidatura_creator' }, eventId)) store.set('sessionStorage', CONVERSION_KEY, null);
    };
    fire();
    window.addEventListener(CONSENT_EVENT, fire);
    return () => window.removeEventListener(CONSENT_EVENT, fire);
  }, [pixelId]);
  return null;
}
