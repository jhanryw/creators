// Lista fechada de cidades com headline personalizada (?cidade=slug).
// Para expandir: acrescente uma linha. O parâmetro da URL nunca é renderizado.
export type Market = { name: string; uf: string; tier: 1 | 2; headline: string };

const fallback = (city: string) => `${city}, tem coisa boa chegando. E a gente quer criar com você.`;
const market = (name: string, uf: string, tier: 1 | 2, headline = fallback(name)): Market => ({ name, uf, tier, headline });

export const DEFAULT_HEADLINE = 'O Nordeste tem voz. E a gente quer criar com você.';

export const MARKETS: Record<string, Market> = {
  recife: market('Recife', 'PE', 1, 'Recife, queremos criar com você.'),
  fortaleza: market('Fortaleza', 'CE', 1, 'Fortaleza, estamos procurando nossas próximas creators.'),
  salvador: market('Salvador', 'BA', 1, 'Salvador, a próxima história da Santtorini pode ser a sua.'),
  'joao-pessoa': market('João Pessoa', 'PB', 1, 'João Pessoa, a gente quer te conhecer.'),
  natal: market('Natal', 'RN', 1, 'Natal, a Santtorini é daqui. Vem criar com a gente.'),
  maceio: market('Maceió', 'AL', 2),
  'sao-luis': market('São Luís', 'MA', 2),
  'campina-grande': market('Campina Grande', 'PB', 2),
  'feira-de-santana': market('Feira de Santana', 'BA', 2),
  teresina: market('Teresina', 'PI', 2),
  aracaju: market('Aracaju', 'SE', 2),
  caruaru: market('Caruaru', 'PE', 2),
  'juazeiro-do-norte': market('Juazeiro do Norte', 'CE', 2),
  mossoro: market('Mossoró', 'RN', 2),
  'vitoria-da-conquista': market('Vitória da Conquista', 'BA', 2),
  petrolina: market('Petrolina', 'PE', 2),
  sobral: market('Sobral', 'CE', 2),
  imperatriz: market('Imperatriz', 'MA', 2),
  arapiraca: market('Arapiraca', 'AL', 2),
};

export function findMarket(slug: unknown): { slug: string; market: Market } | null {
  if (typeof slug !== 'string') return null;
  const key = slug.toLowerCase();
  return Object.hasOwn(MARKETS, key) ? { slug: key, market: MARKETS[key]! } : null;
}

export const STATES: ReadonlyArray<readonly [string, string]> = [
  ['RN', 'Rio Grande do Norte'], ['PE', 'Pernambuco'], ['CE', 'Ceará'], ['BA', 'Bahia'], ['PB', 'Paraíba'],
  ['AL', 'Alagoas'], ['SE', 'Sergipe'], ['PI', 'Piauí'], ['MA', 'Maranhão'],
  ['AC', 'Acre'], ['AP', 'Amapá'], ['AM', 'Amazonas'], ['DF', 'Distrito Federal'], ['ES', 'Espírito Santo'],
  ['GO', 'Goiás'], ['MT', 'Mato Grosso'], ['MS', 'Mato Grosso do Sul'], ['MG', 'Minas Gerais'], ['PA', 'Pará'],
  ['PR', 'Paraná'], ['RJ', 'Rio de Janeiro'], ['RS', 'Rio Grande do Sul'], ['RO', 'Rondônia'], ['RR', 'Roraima'],
  ['SC', 'Santa Catarina'], ['SP', 'São Paulo'], ['TO', 'Tocantins'],
];
