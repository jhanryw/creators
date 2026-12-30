// Sobe o build standalone localmente, como no container (copia estáticos e public).
import { cpSync } from 'node:fs';

cpSync('public', '.next/standalone/public', { recursive: true });
cpSync('.next/static', '.next/standalone/.next/static', { recursive: true });
await import('../.next/standalone/server.js');
