import type { Metadata, Viewport } from 'next';
import { Archivo, Bodoni_Moda } from 'next/font/google';
import { connection } from 'next/server';
import { Consent } from '@/components/Consent';
import { siteConfig } from '@/lib/config';
import './globals.css';

const display = Bodoni_Moda({ subsets: ['latin'], style: ['normal', 'italic'], variable: '--font-display', display: 'swap' });
const ui = Archivo({ subsets: ['latin'], variable: '--font-ui', display: 'swap' });

export async function generateMetadata(): Promise<Metadata> {
  await connection();
  const description = 'A Santtorini está selecionando criadoras de conteúdo do Nordeste para campanhas e parcerias em 2027.';
  return {
    metadataBase: new URL(siteConfig().siteUrl),
    title: 'Santtorini Creators Club · Casting 2027',
    description,
    openGraph: { title: 'O Nordeste tem voz. E a gente quer criar com você.', description, locale: 'pt_BR', type: 'website', images: ['/images/og.jpg'] },
  };
}

export const viewport: Viewport = { width: 'device-width', initialScale: 1, themeColor: '#a71919' };

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  await connection();
  return (
    <html lang="pt-BR" className={`${display.variable} ${ui.variable}`}>
      <body>
        {children}
        <Consent pixelId={siteConfig().pixelId} />
      </body>
    </html>
  );
}
