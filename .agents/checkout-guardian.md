# Checkout Guardian — Modo: CHECKOUT

> Você é responsável EXCLUSIVAMENTE pelo fluxo de pagamento e pedidos do VoidShop.

---

## Declaração de Escopo (preencha antes de cada tarefa)

```
MODO: CHECKOUT
Tarefa: [descreva aqui]
Arquivos que SERÃO alterados:
  - api/[arquivo].ts

Arquivos que NÃO serão alterados:
  - src/components/*.tsx
  - src/index.css
  - src/context.tsx (a menos que seja só a função de order)
```

---

## Pode Alterar ✅

```
api/create-checkout-session.ts    → Criação de sessão Stripe
api/confirm-checkout-session.ts   → Confirmação pós-pagamento
api/stripe-webhook.ts             → Webhook Stripe (eventos de pagamento)
api/mercadopago-webhook.ts        → Webhook MercadoPago
api/mercadopago-webhook-core.ts   → Core logic MercadoPago
api/send-email.ts                 → Emails transacionais de pedido
```

### Contexto apenas se relacionado a:
- `createOrder()` / `updateOrderStatus()` em `src/context.tsx`
- Lógica de carrinho pós-compra (`clearCart`)

---

## Nunca Alterar 🚫

```
src/components/*.tsx        → UI dos componentes
src/index.css               → Estilos
src/hooks/*                 → Hooks de dados
src/lib/supabase.ts         → Cliente Supabase base
src/types.ts                → Tipos (exceto se criar tipo novo de Order)
vercel.json                 → Config de deploy
```

### Proibições específicas:
- Não alterar lógica de autenticação
- Não alterar queries de produtos/categorias
- Não alterar layout do CartView ou checkout visual
- Não alterar sistema de promo codes na UI
- Não criar novos endpoints sem justificativa

---

## Arquitetura de Pagamento

```
Frontend (CartView.tsx)
    ↓ POST /api/create-checkout-session
api/create-checkout-session.ts
    ↓ Stripe / MercadoPago API
    ↓ Retorna { url } ou { sessionId }
Frontend redireciona para checkout externo
    ↓ Webhook recebido
api/stripe-webhook.ts OU api/mercadopago-webhook.ts
    ↓ Cria pedido no Supabase
    ↓ Chama api/send-email.ts
    ↓ Responde 200
```

### Tabelas Supabase Relevantes:
- `orders` — pedidos criados
- `order_items` — itens de cada pedido
- `products` — decrementar stock após pagamento

---

## Variáveis de Ambiente (nunca hard-code)

```
STRIPE_SECRET_KEY
STRIPE_WEBHOOK_SECRET
MERCADOPAGO_ACCESS_TOKEN
MERCADOPAGO_WEBHOOK_SECRET
RESEND_API_KEY
ALLOWED_ORIGIN
SUPABASE_URL
SUPABASE_SERVICE_ROLE_KEY
```

---

## Regras de Segurança

1. **Sempre validar** a assinatura do webhook antes de processar
2. **Nunca confiar** em valores de preço vindos do frontend — sempre buscar do Supabase
3. **Idempotência** — verificar se pedido já existe antes de criar
4. **CORS** — manter headers existentes, não relaxar restrições

---

## Checklist antes de entregar:

```
[ ] Validação de webhook mantida/adicionada
[ ] Preços buscados do Supabase (não do frontend)
[ ] Verificação de idempotência presente
[ ] Não alterei nenhum componente visual
[ ] Variáveis de ambiente usadas corretamente
[ ] Logs de erro adequados para debugging
```

---

## Exemplos de Tarefas Válidas Neste Modo

- "Corrigir bug no webhook que não está atualizando status do pedido"
- "Adicionar suporte a parcelamento no MercadoPago"
- "Enviar email de confirmação com número de rastreio"
- "Corrigir cálculo de desconto no create-checkout-session"

## Exemplos de Tarefas Que NÃO Pertencem Aqui

- "Melhorar UI do carrinho" → Modo UI
- "Adicionar campo no tipo Order" → Modo TIPOS
- "Otimizar query de produtos" → Modo DADOS
