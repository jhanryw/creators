const DDDS = new Set(
  '11 12 13 14 15 16 17 18 19 21 22 24 27 28 31 32 33 34 35 37 38 41 42 43 44 45 46 47 48 49 51 53 54 55 61 62 63 64 65 66 67 68 69 71 73 74 75 77 79 81 82 83 84 85 86 87 88 89 91 92 93 94 95 96 97 98 99'.split(' '),
);

const digits = (s: string) => s.replace(/\D/g, '');

function nationalNumber(input: string): string {
  let d = digits(input);
  if (d.startsWith('55') && d.length >= 12) d = d.slice(2);
  return d.replace(/^0+/, '');
}

/** Retorna +55DDXXXXXXXXX ou null. Aceita celular (9 dígitos) e o formato antigo de 8. */
export function normalizeWhatsapp(input: string): string | null {
  const d = nationalNumber(input);
  if (d.length !== 10 && d.length !== 11) return null;
  if (!DDDS.has(d.slice(0, 2))) return null;
  if (d.length === 11 && d[2] !== '9') return null;
  if (d.length === 10 && !/[6-9]/.test(d[2]!)) return null;
  if (/^(\d)\1+$/.test(d.slice(2))) return null;
  return `+55${d}`;
}

export function maskWhatsapp(input: string): string {
  let d = digits(input);
  if (d.startsWith('55') && d.length > 11) d = d.slice(2);
  d = d.slice(0, 11);
  if (d.length <= 2) return d ? `(${d}` : '';
  const rest = d.slice(2);
  const cut = rest.length > 8 ? 5 : 4;
  return rest.length <= cut ? `(${d.slice(0, 2)}) ${rest}` : `(${d.slice(0, 2)}) ${rest.slice(0, cut)}-${rest.slice(cut)}`;
}

/** Aceita "@user", "user" ou a URL do perfil. Retorna "@user" em minúsculas ou null. */
export function normalizeInstagram(input: string): string | null {
  const handle = input
    .trim()
    .replace(/^(https?:\/\/)?(www\.)?instagram\.com\//i, '')
    .replace(/[/?#].*$/, '')
    .replace(/^@+/, '')
    .toLowerCase();
  if (!/^[a-z0-9._]{1,30}$/.test(handle)) return null;
  if (handle.startsWith('.') || handle.endsWith('.') || handle.includes('..')) return null;
  return `@${handle}`;
}

/** Aceita "@user", "user" ou a URL do perfil. Retorna "@user" em minúsculas ou null. */
export function normalizeTiktok(input: string): string | null {
  const handle = input
    .trim()
    .replace(/^(https?:\/\/)?(www\.)?tiktok\.com\//i, '')
    .replace(/[/?#].*$/, '')
    .replace(/^@+/, '')
    .toLowerCase();
  if (!/^[a-z0-9._]{2,24}$/.test(handle) || handle.endsWith('.')) return null;
  return `@${handle}`;
}
