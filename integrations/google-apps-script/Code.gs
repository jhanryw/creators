/**
 * Santtorini Creators — webhook de candidaturas (Google Apps Script, Web App).
 * Primeira vez: execute configurar() no editor (autoriza e gera o segredo).
 * Implantar: Implantar > Nova implantação > App da Web > Executar como: eu; Acesso: qualquer pessoa.
 * O acesso é protegido por assinatura HMAC; o segredo nunca trafega.
 */
var LEADS_SHEET = 'Candidaturas';
var OPS_SHEET = 'Gestão de Creators';
var FIELDS = ['leadId', 'createdAt', 'name', 'whatsapp', 'instagram', 'portfolio', 'state', 'city', 'followers', 'affiliate',
  'adult', 'contactConsent', 'policyVersion', 'origin', 'utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term',
  'campaign_id', 'adset_id', 'ad_id', 'adCity', 'status', 'notes'];
// Colunas acrescentadas depois; "consentimento de medição" é a 26ª (Z).
var SOCIAL_FIELDS = ['platform', 'instagramFollowers', 'tiktok', 'tiktokFollowers'];
var SOCIAL_COL = 27; // AA
var PLATFORMS = ['Instagram', 'TikTok', 'Instagram e TikTok'];
var MAX_SKEW_MS = 5 * 60 * 1000;

/** Execute uma vez no editor. Grava o ID da planilha e gera o segredo (não sai do Google). */
function configurar() {
  var props = PropertiesService.getScriptProperties();
  props.setProperty('SPREADSHEET_ID', SpreadsheetApp.getActiveSpreadsheet().getId());
  if (!props.getProperty('WEBHOOK_SECRET')) {
    props.setProperty('WEBHOOK_SECRET', (Utilities.getUuid() + Utilities.getUuid()).replace(/-/g, ''));
  }
  Logger.log('SEGREDO DO WEBHOOK (copie só a linha de baixo):');
  Logger.log(props.getProperty('WEBHOOK_SECRET'));
}

function doPost(e) {
  try {
    var props = PropertiesService.getScriptProperties();
    var secret = props.getProperty('WEBHOOK_SECRET');
    if (!secret || !e || !e.postData) return reply_({ ok: false, error: 'unauthorized' });
    var body = JSON.parse(e.postData.contents);
    if (!verify_(body, secret)) return reply_({ ok: false, error: 'unauthorized' });

    var lead = upgrade_(JSON.parse(body.data));
    if (!valid_(lead)) return reply_({ ok: false, error: 'invalid_payload' });

    var lock = LockService.getScriptLock();
    lock.waitLock(10000);
    try {
      return reply_(store_(SpreadsheetApp.openById(props.getProperty('SPREADSHEET_ID')), lead));
    } finally {
      lock.releaseLock();
    }
  } catch (err) {
    console.error('webhook_error ' + (err && err.name)); // sem dados pessoais no log
    return reply_({ ok: false, error: 'internal' });
  }
}

function verify_(body, secret) {
  if (!body || typeof body.data !== 'string' || typeof body.signature !== 'string') return false;
  if (!(Math.abs(Date.now() - Number(body.timestamp)) <= MAX_SKEW_MS)) return false;
  var expected = Utilities.base64Encode(
    Utilities.computeHmacSha256Signature(body.timestamp + '.' + body.data, secret, Utilities.Charset.UTF_8));
  if (expected.length !== body.signature.length) return false;
  var diff = 0;
  for (var i = 0; i < expected.length; i++) diff |= expected.charCodeAt(i) ^ body.signature.charCodeAt(i);
  return diff === 0;
}

/** Aceita o formato anterior do site (só Instagram, com autorização marcada) durante a troca de versão. */
function upgrade_(l) {
  if (l && !l.platform) {
    if (l.contactConsent !== 'Sim') return null;
    l.platform = 'Instagram';
    l.instagramFollowers = l.followers;
    l.tiktok = '';
    l.tiktokFollowers = '';
  }
  return l;
}

function valid_(l) {
  if (!l || !/^[0-9a-f-]{36}$/i.test(l.leadId) || typeof l.name !== 'string' || l.name.length <= 2) return false;
  if (!/^'?\+55\d{10,11}$/.test(l.whatsapp) || l.adult !== 'Sim' || PLATFORMS.indexOf(l.platform) < 0) return false;
  return handleOk_(l.instagram, l.platform !== 'TikTok', 30) && handleOk_(l.tiktok, l.platform !== 'Instagram', 24);
}

/** Obrigatório quando a rede foi escolhida; vazio quando não foi. */
function handleOk_(value, wanted, max) {
  var s = String(value || '').replace(/^'/, '');
  if (!wanted) return s === '';
  return new RegExp('^@[a-z0-9._]{1,' + max + '}$').test(s);
}

function handleKey_(v) {
  return String(v || '').replace(/^'/, '').toLowerCase();
}

function safe_(v) {
  var s = String(v === undefined || v === null ? '' : v).slice(0, 500);
  return /^[=+\-@\t\r]/.test(s) ? "'" + s : s;
}

function phoneKey_(v) {
  var d = String(v).replace(/\D/g, '').replace(/^55/, '');
  return d.slice(0, 2) + d.slice(-8);
}

function store_(ss, lead) {
  var sheet = ss.getSheetByName(LEADS_SHEET);
  if (!sheet || sheet.getRange(1, 1).getValue() !== 'Lead ID') return { ok: false, error: 'sheet_mismatch' };

  // getLastRow() conta a fórmula de Status (até a última linha): medimos pela coluna A.
  var last = lastIdRow_(sheet);
  if (last > 1) {
    var rows = sheet.getRange(2, 1, last - 1, 5).getValues(); // ID, data, nome, whatsapp, instagram
    var tiktoks = sheet.getRange(2, SOCIAL_COL + SOCIAL_FIELDS.indexOf('tiktok'), last - 1, 1).getValues();
    var phone = phoneKey_(lead.whatsapp);
    var insta = handleKey_(lead.instagram);
    var tiktok = handleKey_(lead.tiktok);
    for (var i = 0; i < rows.length; i++) {
      if (rows[i][0] === lead.leadId) {
        ensureOps_(ss, lead.leadId); // completa uma gravação interrompida
        return { ok: true, status: 'replay', leadId: lead.leadId };
      }
    }
    for (var j = 0; j < rows.length; j++) {
      // Perfil vazio nunca conta como igual.
      if (phoneKey_(rows[j][3]) === phone || (insta && handleKey_(rows[j][4]) === insta) || (tiktok && handleKey_(tiktoks[j][0]) === tiktok)) {
        sheet.getRange(j + 2, FIELDS.indexOf('notes') + 1)
          .setValue('Nova tentativa de cadastro em ' + now_());
        ensureOps_(ss, rows[j][0]);
        return { ok: true, status: 'duplicate', leadId: rows[j][0] };
      }
    }
  }

  // Grava só até adCity: "Status" é fórmula (espelha a Gestão) e "Observações" é manual.
  var row = FIELDS.slice(0, FIELDS.indexOf('status')).map(function (f) {
    return f === 'createdAt' ? now_() : safe_(lead[f]);
  });
  if (last + 1 > sheet.getMaxRows()) sheet.insertRowAfter(sheet.getMaxRows());
  sheet.getRange(last + 1, 1, 1, row.length).setValues([row]);
  sheet.getRange(last + 1, 26).setValue(lead.marketingConsent === 'Sim' ? 'Sim' : 'Não');
  sheet.getRange(last + 1, SOCIAL_COL, 1, SOCIAL_FIELDS.length)
    .setValues([SOCIAL_FIELDS.map(function (f) { return safe_(lead[f]); })]);
  SpreadsheetApp.flush();
  // Confirma a persistência relendo o ID gravado.
  if (sheet.getRange(last + 1, 1).getValue() !== lead.leadId) return { ok: false, error: 'not_persisted' };
  ensureOps_(ss, lead.leadId);
  return { ok: true, status: 'created', leadId: lead.leadId };
}

function lastIdRow_(sheet) {
  var ids = sheet.getRange(1, 1, sheet.getMaxRows(), 1).getValues();
  for (var i = ids.length - 1; i >= 0; i--) if (ids[i][0] !== '') return i + 1;
  return 0;
}

/** Acrescenta a linha operacional sem tocar em linhas existentes (preserva o preenchimento manual). */
function ensureOps_(ss, leadId) {
  var ops = ss.getSheetByName(OPS_SHEET);
  if (!ops) return;
  var ids = ops.getRange(1, 1, Math.max(ops.getMaxRows(), 1), 1).getValues();
  var empty = 0;
  for (var i = 1; i < ids.length; i++) {
    if (ids[i][0] === leadId) return;
    if (!empty && ids[i][0] === '') empty = i + 1;
  }
  if (!empty) {
    ops.insertRowAfter(ops.getMaxRows());
    empty = ops.getMaxRows();
  }
  ops.getRange(empty, 1).setValue(leadId);
  ops.getRange(empty, 13).setValue('Nova candidatura'); // coluna M = Status
}

function now_() {
  return Utilities.formatDate(new Date(), 'America/Fortaleza', 'yyyy-MM-dd HH:mm:ss');
}

function reply_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}
