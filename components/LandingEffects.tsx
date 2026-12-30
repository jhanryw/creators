'use client';

import { useEffect, useState } from 'react';
import { captureAttribution, ensurePixel, track } from '@/lib/tracking/client';

/** Captura de atribuição, ViewContent ao chegar no formulário e CTA fixo no mobile. */
export function LandingEffects({ citySlug, pixelId }: { citySlug: string; pixelId: string }) {
  const [sticky, setSticky] = useState(false);

  useEffect(() => {
    captureAttribution(citySlug);
    const hero = document.getElementById('topo');
    const form = document.getElementById('candidatura');
    if (!hero || !form) return;
    let heroVisible = true;
    let formVisible = false;
    let viewed = false;
    const io = new IntersectionObserver((entries) => {
      for (const e of entries) {
        if (e.target === hero) heroVisible = e.isIntersecting;
        else {
          formVisible = e.isIntersecting;
          if (formVisible && !viewed) {
            ensurePixel(pixelId);
            viewed = track('ViewContent', { content_name: 'formulario_candidatura' });
          }
        }
      }
      setSticky(!heroVisible && !formVisible);
    });
    io.observe(hero);
    io.observe(form);
    return () => io.disconnect();
  }, [citySlug, pixelId]);

  return (
    <a className="sticky-cta" data-show={sticky} href="#candidatura" tabIndex={sticky ? 0 : -1} aria-hidden={!sticky}>
      Quero criar com a Santtorini
    </a>
  );
}
