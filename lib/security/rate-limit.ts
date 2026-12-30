// Janela deslizante em memória. Suficiente para UMA instância do container (cenário do
// EasyPanel). Não é fila nem armazenamento de leads. Com réplicas, mover para o proxy.
const hits = new Map<string, number[]>();

export function rateLimit(key: string, limit = 8, windowMs = 10 * 60_000, now = Date.now()) {
  const recent = (hits.get(key) ?? []).filter((t) => now - t < windowMs);
  if (recent.length >= limit) {
    hits.set(key, recent);
    return { ok: false as const, retryAfter: Math.ceil((windowMs - (now - recent[0]!)) / 1000) };
  }
  recent.push(now);
  hits.set(key, recent);
  if (hits.size > 5000) for (const [k, v] of hits) if (v.every((t) => now - t >= windowMs)) hits.delete(k);
  return { ok: true as const, retryAfter: 0 };
}

/** O Traefik do EasyPanel acrescenta o IP real ao FINAL de x-forwarded-for. */
export function clientIp(headers: Headers): string {
  return headers.get('x-forwarded-for')?.split(',').pop()?.trim() || headers.get('x-real-ip') || 'local';
}
