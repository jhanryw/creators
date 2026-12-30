import { z } from 'zod';
import { STATES } from '../cities';
import { FOLLOWER_RANGES, PLATFORMS, type Platform } from './options';
import { normalizeInstagram, normalizeTiktok, normalizeWhatsapp } from './normalize';

export { FOLLOWER_RANGES, PLATFORMS };

const UFS = STATES.map(([uf]) => uf) as [string, ...string[]];
const text = (max: number) => z.string().trim().max(max);
const tracking = text(200).optional().default('');

const handle = (normalize: (s: string) => string | null, message: string) =>
  z.string({ error: message }).trim().max(120).transform((s, ctx) => {
    const n = normalize(s);
    if (n) return n;
    ctx.addIssue({ code: 'custom', message });
    return z.NEVER;
  });
const range = z.enum(FOLLOWER_RANGES, { error: 'Escolhe uma faixa.' });

const instagramFields = {
  instagram: handle(normalizeInstagram, 'Confere o @ do Instagram. Ex.: @seuperfil'),
  instagramFollowers: range,
};
const tiktokFields = {
  tiktok: handle(normalizeTiktok, 'Confere o @ do TikTok. Ex.: @seuperfil'),
  tiktokFollowers: range,
};

const common = {
  submissionId: z.uuid(),
  name: text(100)
    .transform((s) => s.replace(/\s+/g, ' '))
    .refine((s) => /^[\p{L}][\p{L}\p{M}'’. -]+$/u.test(s) && s.includes(' '), 'Escreve seu nome e sobrenome.'),
  whatsapp: text(30).transform((s, ctx) => {
    const n = normalizeWhatsapp(s);
    if (n) return n;
    ctx.addIssue({ code: 'custom', message: 'Confere o número com DDD: (84) 99999-9999.' });
    return z.NEVER;
  }),
  state: z.enum(UFS, { error: 'Escolhe seu estado.' }),
  city: text(80).min(1, 'Escolhe sua cidade.'),
  affiliate: z.enum(['Sim', 'Não'], { error: 'Marca sim ou não.' }),
  adult: z.literal(true, { error: 'O programa é só para maiores de 18 anos.' }),
  // honeypot: humanos não veem este campo
  empresa: z.string().max(200).optional().default(''),
  elapsedMs: z.number().int().nonnegative().optional().default(0),
  marketingConsent: z.boolean().optional().default(false),
  attribution: z
    .object({
      utm_source: tracking, utm_medium: tracking, utm_campaign: tracking, utm_content: tracking, utm_term: tracking,
      campaign_id: tracking, adset_id: tracking, ad_id: tracking, cidade: tracking, origem: tracking, fbp: tracking, fbc: tracking,
    })
    .prefault({}),
};


// Um schema por rede: campos da rede não escolhida são descartados, nunca exigidos.
const schemas = {
  Instagram: z.object({ ...common, platform: z.literal('Instagram'), ...instagramFields }),
  TikTok: z.object({ ...common, platform: z.literal('TikTok'), ...tiktokFields }),
  'Instagram e TikTok': z.object({ ...common, platform: z.literal('Instagram e TikTok'), ...instagramFields, ...tiktokFields }),
};
const noPlatform = z.object({ ...common, platform: z.enum(PLATFORMS, { error: 'Escolhe onde você cria.' }) });

export type Application = {
  platform: Platform; instagram?: string; instagramFollowers?: string; tiktok?: string; tiktokFollowers?: string;
} & z.output<typeof noPlatform>;

export function parseApplication(input: unknown) {
  const platform = (input as { platform?: unknown } | null)?.platform;
  const known = PLATFORMS.find((p) => p === platform);
  return (known ? schemas[known] : noPlatform).safeParse(input) as z.ZodSafeParseResult<Application>;
}
