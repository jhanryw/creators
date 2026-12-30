// Atualiza os municípios a partir da API de localidades do IBGE.
import { writeFile } from 'node:fs/promises';

const res = await fetch('https://servicodados.ibge.gov.br/api/v1/localidades/municipios');
if (!res.ok) throw new Error(`IBGE ${res.status}`);
const byState = {};
for (const m of await res.json()) {
  const uf = (m.microrregiao?.mesorregiao?.UF ?? m['regiao-imediata']?.['regiao-intermediaria']?.UF)?.sigla;
  if (uf) (byState[uf] ??= []).push(m.nome);
}
for (const [uf, list] of Object.entries(byState)) {
  list.sort((a, b) => a.localeCompare(b, 'pt-BR'));
  await writeFile(`public/data/cidades/${uf}.json`, JSON.stringify(list));
}
await writeFile('lib/data/cities.json', JSON.stringify(byState));
console.log(Object.keys(byState).length, 'UFs', Object.values(byState).flat().length, 'municípios');
