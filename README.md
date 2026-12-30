# Santtorini Creators

Landing page de cadastro de criadoras de conteúdo da Santtorini. Next.js (standalone), formulário com validação, gravação em planilha por webhook assinado (Google Apps Script) e medição opcional com Meta Pixel e Conversions API.

## Rodar

```bash
npm ci
```

```bash
npm run dev
```

Conferências (as mesmas do CI): `npm run lint`, `npm run typecheck`, `npm run build`, `npm test`. Os testes usam um webhook simulado.

## Variáveis de ambiente
Veja `.env.example`. Segredos ficam só no ambiente do servidor, nunca no repositório nem em `NEXT_PUBLIC_*`. São lidas em tempo de execução.

## Webhook (Google Apps Script)
1. Na planilha (privada): Extensões → Apps Script. Cole `integrations/google-apps-script/Code.gs` e o manifesto `appsscript.json`.
2. Execute `configurar` e autorize. O Registro de execução mostra o segredo: copie e rode `npm run webhook:secret` (grava em `.env.local`).
3. Implantar → Nova implantação → App da Web → executar como você, acesso "qualquer pessoa". Sem assinatura válida nada é gravado.
4. A URL `/exec` vai em `GOOGLE_SHEETS_WEBHOOK_URL`.
5. `npm run build && npm run webhook:test` grava um registro "TESTE". Apague depois.

O script grava nas abas "Candidaturas" e "Gestão de Creators".

## Deploy (EasyPanel)
1. Criar um projeto e um app novos, sem alterar outros serviços.
2. Origem GitHub: este repositório, branch `main`, build por **Dockerfile**.
3. Ambiente: variáveis de `.env.example`, com `NEXT_PUBLIC_SITE_URL` igual ao domínio público.
4. Porta 3000. Health check `/api/health` (`storageConfigured: true` quando o webhook está configurado).
5. Uma réplica. Adicionar o domínio e ativar HTTPS.
6. Conferir `/`, `/?cidade=recife`, `/obrigado`, `/privacidade` e um cadastro de teste.

Rollback: reimplantar o commit anterior.

## Imagens
As imagens em `public/` são de uso exclusivo da Santtorini.
