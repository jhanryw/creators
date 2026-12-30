import { NextResponse } from 'next/server';
import { serverConfig } from '@/lib/config';

export const dynamic = 'force-dynamic';

export function GET() {
  const c = serverConfig();
  // Só indica se há configuração; nunca valores.
  return NextResponse.json(
    { status: 'ok', storageConfigured: Boolean(c.webhookUrl && c.webhookSecret) },
    { headers: { 'Cache-Control': 'no-store' } },
  );
}
