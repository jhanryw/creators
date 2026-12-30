import { siteConfig } from '@/lib/config';
import { Logo } from './Logo';

export function Footer() {
  const c = siteConfig();
  return (
    <footer className="footer">
      <Logo width={220} />
      <p>Moda íntima feminina · Natal/RN</p>
      <nav aria-label="Links">
        <a href={c.instagramUrl} rel="noopener" target="_blank">Instagram</a>
        <a href={c.storeUrl} rel="noopener" target="_blank">Loja</a>
        <a href="/privacidade">Privacidade</a>
        {c.privacyContact && <span>{c.privacyContact}</span>}
      </nav>
      <p className="fine">© 2027 {c.companyLegalName || 'Santtorini'}. Todos os direitos reservados.</p>
    </footer>
  );
}
