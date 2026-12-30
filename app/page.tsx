import Image from 'next/image';
import { ApplicationForm } from '@/components/ApplicationForm';
import { Footer } from '@/components/Footer';
import { LandingEffects } from '@/components/LandingEffects';
import { Logo } from '@/components/Logo';
import { DEFAULT_HEADLINE, findMarket } from '@/lib/cities';
import { siteConfig } from '@/lib/config';

const CITIES = ['Natal', 'Recife', 'Fortaleza', 'Salvador', 'João Pessoa', 'Maceió', 'São Luís', 'Teresina', 'Aracaju'];

const MODES = [
  ['Recebidos', 'Peças da Santtorini chegando até você para conhecer, usar e contar o que achou.'],
  ['Campanhas publicitárias', 'Participação em fotos e vídeos das campanhas da marca.'],
  ['UGC', 'Conteúdo criado por você, do seu jeito, para os canais da Santtorini. Pode ser mesmo sem muitos seguidores.'],
  ['Parcerias remuneradas', 'Publicações e pacotes com valor combinado antes de começar.'],
  ['Cupons e comissões', 'Um cupom com o seu nome e comissão sobre o que ele vender.'],
  ['Colaborações recorrentes', 'Uma relação que continua: várias campanhas ao longo do ano.'],
];

const INTERESTS = ['moda', 'beleza', 'lifestyle', 'maternidade', 'rotina', 'autocuidado', 'academia', 'humor', 'achadinhos'];

const FAQ = [
  ['Preciso ter muitos seguidores?', 'Não. A gente olha criatividade, verdade, qualidade do conteúdo e a conexão com quem te acompanha.'],
  ['Preciso ter experiência como influenciadora?', 'Não precisa. Conta pra gente quem você é; o que vale é o seu jeito de criar.'],
  ['Preciso já ter sido afiliada?', 'Não. A pergunta no formulário é só para conhecer a sua trajetória.'],
  ['Como funcionam as parcerias?', 'Cada uma é conversada individualmente: formato, entrega, prazo e, quando houver, valor, cupom ou comissão. Tudo combinado antes.'],
  ['Todas as inscritas serão selecionadas?', 'Não. A seleção depende do perfil e do que cada campanha precisa. Se não for agora, seu cadastro pode ficar no nosso banco de talentos.'],
  ['Quando vocês entram em contato?', 'Assim que possível, pelo WhatsApp ou Instagram que você informar. Não temos um prazo fixo.'],
  ['Preciso morar em Natal?', 'Não. Queremos conhecer criadoras de todo o Nordeste.'],
];

export default async function Home({ searchParams }: { searchParams: Promise<{ cidade?: string | string[] }> }) {
  const found = findMarket((await searchParams).cidade);
  const headline = found?.market.headline ?? DEFAULT_HEADLINE;
  const ticker = [found?.market.name, ...CITIES.filter((c) => c !== found?.market.name)].filter(Boolean) as string[];
  const { pixelId } = siteConfig();

  return (
    <>
      <a className="skip" href="#candidatura">Ir para o formulário</a>
      <header className="topbar">
        <Logo width={132} />
        <span>Creators Club · 2027</span>
      </header>

      <main>
        <section className="hero" id="topo" aria-labelledby="titulo">
          <div className="hero-photo">
            <Image src="/images/janela-natal.webp" alt="Modelo com peça Santtorini na janela, no fim de tarde" fill preload fetchPriority="high" sizes="(min-width: 900px) 46vw, 100vw" />
            <p className="masthead" aria-hidden="true">Casting<em>2027</em></p>
            <p className="star" aria-hidden="true"><span>inscrições</span><span>abertas</span></p>
          </div>
          <div className="hero-copy">
            <h1 id="titulo" data-long={headline.length > 56}>{headline}</h1>
            <p>A Santtorini, moda íntima de Natal, está selecionando criadoras do Nordeste para parcerias em 2027.</p>
            <a className="button" href="#candidatura">Quero me candidatar</a>
            <p className="hero-note">Não precisa ter muitos seguidores · leva menos de 1 min</p>
          </div>
          <div className="hero-cutout" aria-hidden="true">
            <Image src="/images/recorte-vermelho.webp" alt="" width={528} height={1269} sizes="(min-width: 900px) 240px, 1px" />
          </div>
        </section>

        <div className="ticker" aria-hidden="true">
          <div>
            {[0, 1].map((n) => <p key={n}>{ticker.map((c) => <span key={c}>{c}</span>)}</p>)}
          </div>
        </div>

        <section className="brand" aria-labelledby="marca">
          <h2 id="marca">Feita em Natal.<em>Usada do seu jeito.</em></h2>
          <p className="lead">A Santtorini é uma marca de moda íntima feminina: calcinhas, conjuntos, lingerie e pijamas, na loja física e no digital. Conforto, beleza e autoestima com preço que cabe na vida real.</p>
          <div className="collage">
            <figure className="c1">
              <Image src="/images/ensaio-azul.webp" alt="Ensaio com conjunto de renda azul-marinho Santtorini" width={900} height={1350} sizes="(min-width: 900px) 30vw, 58vw" />
              <figcaption>na pele</figcaption>
            </figure>
            <figure className="c2">
              <Image src="/images/renda-pingente.webp" alt="Detalhe de renda com pingente" width={800} height={1066} sizes="(min-width: 900px) 22vw, 42vw" />
              <figcaption>no detalhe</figcaption>
            </figure>
            <figure className="c3">
              <Image src="/images/ensaio-top.webp" alt="Top de renda vermelha Santtorini" width={1200} height={784} sizes="(min-width: 900px) 38vw, 92vw" />
              <figcaption>na renda</figcaption>
            </figure>
            <figure className="c4">
              <Image src="/images/ensaio-vermelho.webp" alt="Ensaio com conjunto vermelho Santtorini" width={800} height={1065} sizes="(min-width: 900px) 24vw, 50vw" />
              <figcaption>campanha</figcaption>
            </figure>
            <figure className="c5">
              <Image src="/images/top-comfort.webp" alt="Top comfort Santtorini" width={900} height={676} sizes="(min-width: 900px) 26vw, 50vw" />
              <figcaption>conforto</figcaption>
            </figure>
          </div>
        </section>

        <section className="modes" aria-labelledby="juntas">
          <h2 id="juntas">Como podemos<em>criar juntas</em></h2>
          <ol>
            {MODES.map(([title, text]) => (
              <li key={title}><h3>{title}</h3><p>{text}</p></li>
            ))}
          </ol>
          <p className="note">Cada parceria é combinada de acordo com o seu perfil e a necessidade de cada campanha. A candidatura não garante seleção, produtos ou pagamento.</p>
        </section>

        <section className="who" aria-labelledby="quem">
          <h2 id="quem">Quem a gente<em>quer conhecer</em></h2>
          <p className="lead">Mulheres a partir de 18 anos que criam conteúdo no Nordeste. Se você fala de</p>
          <ul>{INTERESTS.map((i) => <li key={i}>{i}</li>)}</ul>
          <p className="manifesto">Não estamos procurando perfis perfeitos. Estamos procurando mulheres que tenham algo para contar.</p>
          <p>Não precisa ser uma grande influenciadora. Criatividade, verdade, qualidade do conteúdo e conexão com a sua audiência pesam mais do que o número no topo do perfil.</p>
          <div className="who-cutout">
            <Image src="/images/recorte-bege.webp" alt="Modelo com conjunto bege Santtorini" width={540} height={1313} sizes="(min-width: 900px) 260px, 150px" />
          </div>
        </section>

        <section className="apply" id="candidatura" aria-labelledby="ficha">
          <div className="card">
            <p className="stamp" aria-hidden="true">menos de 1 min</p>
            <h2 id="ficha">Sua ficha<em>de casting</em></h2>
            <p>A próxima creator da Santtorini pode ser você.</p>
            <ApplicationForm />
            <noscript><p>Para enviar a candidatura, ative o JavaScript do navegador.</p></noscript>
          </div>
        </section>

        <section className="faq" aria-labelledby="duvidas">
          <h2 id="duvidas">Antes de<em>você perguntar</em></h2>
          {FAQ.map(([q, a]) => (
            <details key={q}><summary>{q}</summary><p>{a}</p></details>
          ))}
        </section>
      </main>

      <Footer />
      <LandingEffects citySlug={found?.slug ?? ''} pixelId={pixelId} />
    </>
  );
}
