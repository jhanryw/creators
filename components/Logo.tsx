import Image from 'next/image';
import branco from '@/public/brand/logo-branco.png';
import vermelho from '@/public/brand/logo-vermelho.png';

export function Logo({ tone = 'branco', width = 140 }: { tone?: 'branco' | 'vermelho'; width?: number }) {
  const src = tone === 'branco' ? branco : vermelho;
  return <Image src={src} alt="Santtorini" width={width} height={Math.round((width * src.height) / src.width)} sizes={`${width}px`} />;
}
