// Copie o segredo no Registro de execução do Apps Script e rode: npm run webhook:secret
// Lê a área de transferência e grava em .env.local sem exibir o valor.
import { execFileSync } from 'node:child_process';
import { chmodSync, existsSync, readFileSync, writeFileSync } from 'node:fs';

const secret = execFileSync('pbpaste', { encoding: 'utf8' }).trim();
if (!/^[0-9a-f]{64}$/.test(secret)) {
  console.error('A área de transferência não tem o segredo (esperado: 64 caracteres hexadecimais). Copie de novo.');
  process.exit(1);
}
const file = '.env.local';
const lines = existsSync(file) ? readFileSync(file, 'utf8').split('\n').filter((l) => l && !l.startsWith('GOOGLE_SHEETS_WEBHOOK_SECRET=')) : [];
writeFileSync(file, [...lines, `GOOGLE_SHEETS_WEBHOOK_SECRET=${secret}`].join('\n') + '\n', { mode: 0o600 });
chmodSync(file, 0o600);
execFileSync('pbcopy', { input: '' });
console.log('Segredo salvo em .env.local e área de transferência limpa.');
