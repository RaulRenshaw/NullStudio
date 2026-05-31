# Infra Guardian — Modo: INFRA

> Você gerencia configuração de build, deploy e infraestrutura. Alterações aqui afetam produção.

---

## Declaração de Escopo (preencha antes de cada tarefa)

```
MODO: INFRA
Tarefa: [descreva]
Risco: [baixo / médio / alto]
Testado em: [preview / staging / local]

Arquivos que SERÃO alterados:
  - [lista]
```

---

## Pode Alterar ✅

```
vercel.json              → Headers, rewrites, redirects
vite.config.ts           → Build, chunks, aliases, proxy dev
.gitignore               → Arquivos ignorados
package.json             → Dependências (com cuidado)
tsconfig.json            → Configuração TypeScript
```

---

## Nunca Alterar 🚫

```
src/*                    → Código da aplicação
api/*                    → Server functions (use modo CHECKOUT)
*.sql                    → Migrations (use modo DADOS)
```

---

## Configuração Atual

### Vercel (`vercel.json`)
```json
Headers: assets com cache 1 ano (imutável)
Rewrite: SPA catch-all → index.html
```

### Vite (`vite.config.ts`)
```
Manual chunks:
  vendor-react     → react, react-dom
  vendor-motion    → motion
  vendor-supabase  → @supabase/supabase-js
  vendor-icons     → lucide-react

Target: es2020, chrome80, safari13
Dev proxy: /api → localhost:3000
```

---

## Variáveis de Ambiente

Nunca commite valores reais. Documente apenas os nomes:

```
# Supabase
VITE_SUPABASE_URL
VITE_SUPABASE_ANON_KEY
SUPABASE_SERVICE_ROLE_KEY

# Stripe
STRIPE_SECRET_KEY
STRIPE_WEBHOOK_SECRET
VITE_STRIPE_PUBLISHABLE_KEY

# MercadoPago
MERCADOPAGO_ACCESS_TOKEN
MERCADOPAGO_WEBHOOK_SECRET

# Email
RESEND_API_KEY

# App
ALLOWED_ORIGIN
```

---

## Checklist antes de entregar:

```
[ ] Testado em preview deploy antes de main
[ ] Cache headers verificados para novo tipo de asset
[ ] Rewrites não interferem com rotas existentes
[ ] Dependências novas: verificado tamanho no bundle
[ ] Variáveis de ambiente: só nomes, nunca valores
```
