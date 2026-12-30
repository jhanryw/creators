import { expect, test } from '@playwright/test';
import { findMarket } from '../lib/cities';
import { sheetSafe } from '../lib/security/sanitize';
import { rateLimit } from '../lib/security/rate-limit';
import { buildEvent } from '../lib/tracking/capi';
import { maskWhatsapp, normalizeInstagram, normalizeWhatsapp } from '../lib/validation/normalize';

test('WhatsApp: normaliza para +55 e rejeita inválidos', () => {
  expect(normalizeWhatsapp('(84) 99999-1234')).toBe('+5584999991234');
  expect(normalizeWhatsapp('+55 84 99999-1234')).toBe('+5584999991234');
  expect(normalizeWhatsapp('(55) 99999-1234')).toBe('+5555999991234'); // DDD 55 não é DDI
  for (const bad of ['123', '(20) 99999-1234', '(84) 11111-1111', '(84) 89999-1234']) expect(normalizeWhatsapp(bad)).toBeNull();
  expect(maskWhatsapp('84999991234')).toBe('(84) 99999-1234');
  expect(maskWhatsapp('+5584999991234')).toBe('(84) 99999-1234');
});

test('Instagram: aceita @, usuário e URL', () => {
  expect(normalizeInstagram('@Maria.Teste')).toBe('@maria.teste');
  expect(normalizeInstagram('https://www.instagram.com/maria_t/?hl=pt')).toBe('@maria_t');
  for (const bad of ['', 'maria silva', '.maria', 'a..b', 'x'.repeat(31)]) expect(normalizeInstagram(bad)).toBeNull();
});

test('fórmulas são neutralizadas', () => {
  for (const v of ['=1+1', '+55', '-2', '@x']) expect(sheetSafe(v)).toBe(`'${v}`);
  expect(sheetSafe('Ana\u0000\nLima')).toBe('Ana  Lima');
});

test('cidade: só lista fechada', () => {
  expect(findMarket('RECIFE')?.market.name).toBe('Recife');
  for (const bad of ['<script>', 'constructor', '__proto__', ['recife'], undefined]) expect(findMarket(bad)).toBeNull();
});

test('rate limit bloqueia e libera após a janela', () => {
  for (let i = 0; i < 3; i++) expect(rateLimit('k', 3, 1000, 0).ok).toBe(true);
  expect(rateLimit('k', 3, 1000, 10).ok).toBe(false);
  expect(rateLimit('k', 3, 1000, 2000).ok).toBe(true);
});

test('CAPI envia só hashes dos dados pessoais', () => {
  const e = buildEvent({ eventName: 'Lead', eventId: 'abc', sourceUrl: 'https://x', phone: '+5584999991234', city: 'João Pessoa', state: 'PB' });
  expect(JSON.stringify(e)).not.toContain('84999991234');
  expect(e.event_id).toBe('abc');
  expect(e.user_data.ph[0]).toMatch(/^[0-9a-f]{64}$/);
});
