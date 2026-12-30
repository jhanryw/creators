import { z } from 'zod';
import { STATES } from '../cities';
import { normalizeInstagram, normalizeWhatsapp } from './normalize';

export const FOLLOWER_RANGES = [
  'Até 1.000', '1.001 a 5.000', '5.001 a 10.000', '10.001 a 30.000', '30.001 a 50.000', '50.001 a 100.000', 'Acima de 100.000',
] as const;

const UFS = STATES.map(([uf]) => uf) as [string, ...string[]];
const text = (max: number) => z.string().trim().max(max);
const tracking = text(200).optional().default('');
const required = 'Falta preencher aqui.';

export const applicationSchema = z.object({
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
  instagram: text(120).transform((s, ctx) => {
    const n = normalizeInstagram(s);
    if (n) return n;
    ctx.addIssue({ code: 'custom', message: 'Esse @ não parece válido. Ex.: @seuperfil' });
    return z.NEVER;
  }),
  portfolio: text(200).optional().default(''),
  state: z.enum(UFS, { error: 'Escolhe seu estado.' }),
  city: text(80).min(1, 'Escolhe sua cidade.'),
  followers: z.enum(FOLLOWER_RANGES, { error: 'Escolhe uma faixa.' }),
  affiliate: z.enum(['Sim', 'Não'], { error: 'Marca sim ou não.' }),
  adult: z.literal(true, { error: 'O programa é só para maiores de 18 anos.' }),
  contactConsent: z.literal(true, { error: 'Precisamos da sua autorização para entrar em contato.' }),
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
});

export type Application = z.output<typeof applicationSchema>;
export const fieldMessage = required;
