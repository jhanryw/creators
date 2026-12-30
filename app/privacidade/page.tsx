import type { Metadata } from 'next';
import { connection } from 'next/server';
import { Footer } from '@/components/Footer';
import { Logo } from '@/components/Logo';
import { PRIVACY_POLICY_VERSION, siteConfig } from '@/lib/config';

export const metadata: Metadata = { title: 'Política de privacidade · Santtorini Creators Club' };

export default async function Privacidade() {
  await connection();
  const c = siteConfig();
  const controller = [c.companyLegalName || 'Santtorini', c.companyCnpj && `CNPJ ${c.companyCnpj}`, c.storeAddress].filter(Boolean).join(' · ');
  const contact = c.privacyContact || 'mensagem direta no Instagram oficial @santtorini.co';
  return (
    <>
      <header className="topbar"><a href="/" aria-label="Voltar ao início"><Logo width={132} /></a><span>Privacidade</span></header>
      <main className="legal">
        <h1>Política de privacidade</h1>
        <p>Versão {PRIVACY_POLICY_VERSION}. Vale para o site do Santtorini Creators Club, conforme a Lei Geral de Proteção de Dados (Lei 13.709/2018).</p>
        <h2>Quem cuida dos seus dados</h2>
        <p>{controller}. Contato: {contact}.</p>
        <h2>O que coletamos</h2>
        <ul>
          <li>O que você preenche: nome, WhatsApp, redes em que você cria, seu @ no Instagram e/ou no TikTok e a faixa de seguidores de cada um, estado, cidade, experiência como afiliada e confirmação de maioridade.</li>
          <li>De onde você veio: parâmetros de campanha do link do anúncio.</li>
          <li>Se você aceitar os cookies: identificadores da Meta para medir os anúncios.</li>
        </ul>
        <p>Não pedimos CPF, documentos, endereço nem dados bancários.</p>
        <h2>Para que usamos e com que base legal</h2>
        <ul>
          <li>Avaliar sua candidatura e conversar sobre parcerias: procedimentos preliminares a um contrato, feitos a seu pedido ao enviar a ficha (art. 7º, V, da LGPD).</li>
          <li>Evitar cadastros falsos ou repetidos, proteger o site e saber por qual divulgação você chegou: interesse legítimo (art. 7º, IX).</li>
          <li>Medir nossos anúncios com cookies e eventos da Meta: seu consentimento (art. 7º, I), pedido à parte no aviso de cookies. Recusar não muda nada na sua candidatura.</li>
        </ul>
        <h2>Com quem compartilhamos</h2>
        <p>Os cadastros ficam em planilha de acesso restrito no Google Workspace. Se você aceitar os cookies, a Meta recebe eventos de navegação e conversão; o telefone, a cidade e o estado são enviados em formato criptografado (hash). Com os cookies aceitos, o Pixel da Meta também pode ler e criptografar dados que você digita no formulário, como telefone e nome, para associar o acesso à sua conta. Se você recusar, nada disso é enviado. Esses fornecedores podem processar dados fora do Brasil. Não vendemos seus dados.</p>
        <h2>Por quanto tempo</h2>
        <p>Enquanto o cadastro for útil ao programa de creators, ou até você pedir a exclusão.</p>
        <h2>Seus direitos</h2>
        <p>Você pode pedir confirmação, acesso, correção, portabilidade ou exclusão dos seus dados e se opor a tratamentos baseados em interesse legítimo e retirar o consentimento de cookies a qualquer momento (limpando os dados do site no navegador), por: {contact}.</p>
        <h2>Maiores de idade</h2>
        <p>O programa é exclusivo para pessoas com 18 anos ou mais.</p>
      </main>
      <Footer />
    </>
  );
}
