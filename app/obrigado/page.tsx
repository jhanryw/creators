import type { Metadata } from 'next';
import Image from 'next/image';
import { connection } from 'next/server';
import { Conversion } from '@/components/Conversion';
import { Logo } from '@/components/Logo';
import { siteConfig } from '@/lib/config';

export const metadata: Metadata = { title: 'Cadastro recebido · Santtorini Creators Club', robots: { index: false } };

export default async function Obrigado() {
  await connection();
  const c = siteConfig();
  return (
    <main className="thanks">
      <a href="/" aria-label="Voltar ao início"><Logo width={190} /></a>
      <div className="polaroid">
        <Image src="/images/retrato-azul.webp" alt="Modelo em ensaio da Santtorini" width={900} height={675} sizes="220px" preload />
        <span>até já ✦</span>
      </div>
      <h1>Adoramos conhecer você!</h1>
      <p>Seu cadastro chegou por aqui! Nossa equipe vai conhecer melhor o seu perfil e entraremos em contato assim que possível para conversarmos sobre o projeto e as possibilidades de criarmos juntas.</p>
      <a className="button light" href={c.instagramUrl} rel="noopener" target="_blank">Seguir @santtorini.co</a>
      <Conversion pixelId={c.pixelId} />
    </main>
  );
}
