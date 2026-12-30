import type { Metadata } from 'next';
import Image from 'next/image';
import { connection } from 'next/server';
import { Conversion } from '@/components/Conversion';
import { Logo } from '@/components/Logo';
import { siteConfig } from '@/lib/config';

export const metadata: Metadata = { title: 'Candidatura recebida · Santtorini Creators Club', robots: { index: false } };

export default async function Obrigado() {
  await connection();
  const c = siteConfig();
  return (
    <main className="thanks">
      <header className="thanks-top">
        <a href="/" aria-label="Voltar ao início"><Logo tone="vermelho" width={150} /></a>
        <p className="received"><span aria-hidden="true">✓</span> Candidatura recebida</p>
      </header>

      <div className="thanks-hero">
        <p className="kicker">Santtorini Creators Club 2027</p>
        <h1>O começo de <em>algo lindo.</em></h1>
        <p className="sub">Adoramos conhecer você!</p>
      </div>

      <div className="thanks-collage" aria-hidden="true">
        <span className="spark s1">✦</span>
        <span className="spark s2">✦</span>
        <figure className="p1">
          <Image src="/images/ensaio-vermelho.webp" alt="" width={800} height={1065} sizes="(min-width: 900px) 280px, 52vw" preload />
          <figcaption>club 2027</figcaption>
        </figure>
        <figure className="p2">
          <Image src="/images/renda-pingente.webp" alt="" width={800} height={1066} sizes="(min-width: 900px) 220px, 40vw" />
          <figcaption>de perto ♡</figcaption>
        </figure>
        <p className="sticker">até<br />já!</p>
      </div>

      <div className="thanks-letter">
        <p>Sua candidatura chegou por aqui. Nossa equipe vai conhecer melhor o seu perfil e, assim que possível, entraremos em contato para conversar sobre o que podemos criar juntas.</p>
        <p className="aside">Enquanto isso, vem conhecer um pouco mais do nosso universo.</p>
        <a className="button submit" href={c.instagramUrl} rel="noopener" target="_blank">Conheça nosso Instagram</a>
        <a className="thanks-second" href={c.storeUrl} rel="noopener" target="_blank">Conheça a Santtorini</a>
        <p className="signature">Com carinho, Santtorini.</p>
      </div>
      <Conversion pixelId={c.pixelId} />
    </main>
  );
}
