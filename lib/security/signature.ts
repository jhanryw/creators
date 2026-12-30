import { createHmac, timingSafeEqual } from 'node:crypto';

/** Mesmo esquema do webhook: HMAC-SHA256 de "timestamp.data", válido por 5 minutos. */
export function verifySignature(secret: string, body: { timestamp?: unknown; data?: unknown; signature?: unknown }, now = Date.now()) {
  const { timestamp, data, signature } = body;
  if (!secret || typeof timestamp !== 'string' || typeof data !== 'string' || typeof signature !== 'string') return false;
  if (!(Math.abs(now - Number(timestamp)) <= 5 * 60_000)) return false;
  const expected = Buffer.from(createHmac('sha256', secret).update(`${timestamp}.${data}`, 'utf8').digest('base64'));
  const given = Buffer.from(signature);
  return expected.length === given.length && timingSafeEqual(expected, given);
}
