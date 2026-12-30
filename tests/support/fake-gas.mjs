// Executa o Code.gs REAL em um contexto Node com uma planilha em memória, atrás de um
// servidor HTTP que imita o redirect 302 do Web App. Não substitui o teste no Google.
import { createHmac } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { createServer } from 'node:http';
import vm from 'node:vm';

export const SECRET = 'segredo-somente-de-teste';

function fakeSheet(header, maxRows = 50) {
  const rows = [header];
  let max = maxRows;
  const cell = (r, c) => rows[r - 1]?.[c - 1] ?? '';
  return {
    rows,
    // Como na planilha real com ARRAYFORMULA: getLastRow() devolve a última linha da grade.
    getLastRow: () => Math.max(max, rows.length),
    getMaxRows: () => Math.max(max, rows.length),
    insertRowAfter: () => { max += 1; },
    getRange(r, c, nr = 1, nc = 1) {
      return {
        getValue: () => cell(r, c),
        getValues: () => Array.from({ length: nr }, (_, i) => Array.from({ length: nc }, (_, j) => cell(r + i, c + j))),
        setValue(v) { (rows[r - 1] ??= [])[c - 1] = v; },
        setValues(values) {
          values.forEach((line, i) => line.forEach((v, j) => {
            for (let k = rows.length; k < r + i; k++) rows.push([]);
            rows[r + i - 1][c + j - 1] = v;
          }));
        },
      };
    },
  };
}

export function createFakeGas() {
  const sheets = {
    Candidaturas: fakeSheet(['Lead ID']),
    'Gestão de Creators': fakeSheet(['Lead ID']),
  };
  const state = { mode: 'ok', requests: 0 };
  const context = vm.createContext({
    console: { error() {}, log() {} },
    JSON, Math, Date, Number, String,
    PropertiesService: { getScriptProperties: () => ({ getProperty: (k) => ({ WEBHOOK_SECRET: SECRET, SPREADSHEET_ID: 'fake' })[k] }) },
    Utilities: {
      Charset: { UTF_8: 'utf8' },
      computeHmacSha256Signature: (msg, key) => [...createHmac('sha256', key).update(msg, 'utf8').digest()],
      base64Encode: (bytes) => Buffer.from(bytes).toString('base64'),
      formatDate: () => '2027-01-01 12:00:00',
    },
    LockService: { getScriptLock: () => ({ waitLock() {}, releaseLock() {} }) },
    SpreadsheetApp: { openById: () => ({ getSheetByName: (n) => sheets[n] ?? null }), flush() {} },
    ContentService: { MimeType: { JSON: 'json' }, createTextOutput: (t) => ({ text: t, setMimeType() { return this; } }) },
  });
  vm.runInContext(readFileSync(new URL('../../integrations/google-apps-script/Code.gs', import.meta.url), 'utf8'), context);
  const post = (contents) => context.doPost({ postData: { contents } }).text;

  const outputs = new Map();
  const server = createServer((req, res) => {
    const url = new URL(req.url, 'http://x');
    if (url.pathname === '/__rows') {
      res.end(JSON.stringify({ leads: sheets.Candidaturas.rows.slice(1), ops: sheets['Gestão de Creators'].rows.slice(1), requests: state.requests }));
      return;
    }
    if (url.pathname === '/__mode') { state.mode = url.searchParams.get('set'); res.end('ok'); return; }
    if (url.pathname === '/echo') { res.setHeader('content-type', 'application/json'); res.end(outputs.get(url.searchParams.get('id'))); return; }
    let body = '';
    req.on('data', (c) => (body += c));
    req.on('end', () => {
      state.requests++;
      if (state.mode === 'down') { res.statusCode = 500; res.end('erro'); return; }
      if (state.mode === 'html200') { res.end('<html>login</html>'); return; }
      const id = String(state.requests);
      outputs.set(id, post(body));
      res.writeHead(302, { location: `/echo?id=${id}` }).end();
    });
  });
  return { server, sheets, state, post };
}

if (process.argv[1]?.endsWith('fake-gas.mjs')) {
  createFakeGas().server.listen(Number(process.env.FAKE_GAS_PORT || 4599), () => console.log('fake-gas pronto'));
}
