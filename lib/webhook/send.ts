import { createHmac } from 'node:crypto';

export type Lead = Record<string, string>;
export type StoreResult = { status: 'created' | 'replay' | 'duplicate'; leadId: string };

export class StorageError extends Error {}

const sign = (secret: string, message: string) => createHmac('sha256', secret).update(message, 'utf8').digest('base64');

/**
 * Grava o lead no Apps Script. Só retorna se a RESPOSTA FUNCIONAL confirmar a gravação;
 * HTTP 200 sozinho não vale. Retries reutilizam o mesmo leadId (idempotente no script).
 */
export async function storeLead(
  lead: Lead,
  cfg: { webhookUrl: string; webhookSecret: string },
  { attempts = 3, timeoutMs = 12_000, backoffMs = 600 } = {},
): Promise<StoreResult> {
  if (!cfg.webhookUrl || !cfg.webhookSecret) throw new StorageError('webhook_not_configured');
  let last = 'unknown';
  for (let i = 0; i < attempts; i++) {
    if (i) await new Promise((r) => setTimeout(r, backoffMs * i));
    const data = JSON.stringify(lead);
    const timestamp = String(Date.now());
    try {
      const res = await fetch(cfg.webhookUrl, {
        method: 'POST',
        // O Apps Script responde com 302 para googleusercontent; o fetch segue com GET.
        redirect: 'follow',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify({ timestamp, data, signature: sign(cfg.webhookSecret, `${timestamp}.${data}`) }),
        signal: AbortSignal.timeout(timeoutMs),
        cache: 'no-store',
      });
      const body = (await res.json().catch(() => null)) as null | { ok?: boolean; status?: string; leadId?: string; error?: string };
      if (res.ok && body?.ok && body.leadId && (body.status === 'created' || body.status === 'replay' || body.status === 'duplicate')) {
        return { status: body.status, leadId: body.leadId };
      }
      last = body?.error || `http_${res.status}`;
      if (['unauthorized', 'invalid_payload', 'sheet_mismatch'].includes(last)) break; // repetir não resolve
    } catch (e) {
      last = e instanceof Error ? e.name : 'network';
    }
  }
  throw new StorageError(last);
}
