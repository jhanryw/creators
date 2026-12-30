// Separado do schema para o formulário não carregar o Zod antes do envio.
export const FOLLOWER_RANGES = [
  'Até 1 mil', '1 a 5 mil', '5 a 10 mil', '10 a 30 mil', '30 a 50 mil', '50 a 100 mil', 'Mais de 100 mil',
] as const;

export const PLATFORMS = ['Instagram', 'TikTok', 'Instagram e TikTok'] as const;
export type Platform = (typeof PLATFORMS)[number];

export const usesInstagram = (platform: string) => platform === 'Instagram' || platform === 'Instagram e TikTok';
export const usesTiktok = (platform: string) => platform === 'TikTok' || platform === 'Instagram e TikTok';
