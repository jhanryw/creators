// Acesso por colchetes é intencional: evita que o Next fixe NEXT_PUBLIC_* no build,
// para que as variáveis do EasyPanel valham em tempo de execução.
const env = (name: string) => process.env[name]?.trim() || '';

export function siteConfig() {
  return {
    siteUrl: env('NEXT_PUBLIC_SITE_URL') || 'https://creators.santtorini.com',
    instagramUrl: env('NEXT_PUBLIC_INSTAGRAM_URL') || 'https://www.instagram.com/santtorini.co/',
    storeUrl: env('NEXT_PUBLIC_STORE_URL') || 'https://santtorini.com',
    pixelId: /^\d{5,20}$/.test(env('NEXT_PUBLIC_META_PIXEL_ID')) ? env('NEXT_PUBLIC_META_PIXEL_ID') : '',
    privacyContact: env('PRIVACY_CONTACT'),
    companyLegalName: env('COMPANY_LEGAL_NAME'),
    companyCnpj: env('COMPANY_CNPJ'),
    storeAddress: env('STORE_ADDRESS'),
  };
}

export function serverConfig() {
  return {
    webhookUrl: env('GOOGLE_SHEETS_WEBHOOK_URL'),
    webhookSecret: env('GOOGLE_SHEETS_WEBHOOK_SECRET'),
    capiToken: env('META_CAPI_ACCESS_TOKEN'),
    graphVersion: env('META_GRAPH_API_VERSION') || 'v27.0',
    testEventCode: env('META_TEST_EVENT_CODE'),
  };
}

export const PRIVACY_POLICY_VERSION = '2026-12-30.3';
