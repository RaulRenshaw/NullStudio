# ROADMAP_EXECUTION

Plano de execucao orientado a impacto em receita e risco operacional.

## Prioridade 1 - Critico

### 1) Corrigir checkout

Objetivo:
- Garantir fluxo de compra sem bloqueios do carrinho ate a criacao da ordem.

Responsavel sugerido:
- Frontend + Backend

Milestones:
1. Mapear pontos de falha no fluxo Carrinho -> Checkout -> Gateway
2. Padronizar validacoes de dados obrigatorios no checkout
3. Garantir fallback de erro com mensagem clara e possibilidade de retry
4. Validar fluxo completo em mobile e desktop

Criterios de pronto:
- Usuario consegue finalizar tentativa de pagamento sem erro bloqueante
- Mensagens de erro sao acionaveis (nao genericas)
- Nao ha regressao nos cenarios principais de compra

---

### 2) Corrigir webhooks

Objetivo:
- Tornar confirmacao de pagamento confiavel e idempotente.

Responsavel sugerido:
- Backend

Milestones:
1. Revisar validacao de assinatura para Stripe, Mercado Pago e AbacatePay
2. Implementar/confirmar idempotencia por `event_id`/`payment_id`
3. Garantir transicao de status para `Order Paid` apenas via webhook valido
4. Criar logs minimos de auditoria (evento, status, motivo de falha)

Criterios de pronto:
- Eventos duplicados nao geram duplicidade de ordem
- Eventos invalidos sao rejeitados com rastreabilidade
- Ordem muda para paga somente por evento confirmado

---

### 3) Corrigir auth

Objetivo:
- Estabilizar autenticacao e sessao sem quebrar checkout ou admin.

Responsavel sugerido:
- Frontend + Supabase

Milestones:
1. Revisar fluxo login/logout/refresh de sessao
2. Revisar guards de rotas de perfil e admin
3. Revisar policies RLS relacionadas ao usuario autenticado
4. Validar estados de sessao expirada e reautenticacao

Criterios de pronto:
- Login e logout funcionam de forma previsivel
- Usuario sem permissao nao acessa area admin
- Checkout de usuario autenticado permanece estavel

## Prioridade 2 - Importante

### 4) Melhorar home

Objetivo:
- Aumentar clareza de proposta e CTR para catalogo/produto.

Responsavel sugerido:
- Frontend + Design

Milestones:
1. Ajustar hero para responder: o que e, por que e melhor, como comprar
2. Destacar categorias/produtos com CTA claro acima da dobra
3. Inserir prova social e sinais de confianca
4. Otimizar performance da primeira dobra

Criterios de pronto:
- CTA principal visivel sem scroll
- Navegacao para catalogo/produto sem friccao
- Melhor legibilidade e foco em conversao

---

### 5) Melhorar produto

Objetivo:
- Aumentar conversao na PDP (Product Detail Page).

Responsavel sugerido:
- Frontend

Milestones:
1. Garantir preco + parcelamento + CTA na area principal
2. Mostrar frete antes da descricao
3. Exibir prova social e garantia sem competir com CTA
4. Revisar layout mobile para compra com 1 mao

Criterios de pronto:
- Botao Comprar sempre visivel
- Informacoes comerciais principais sao encontradas em segundos
- Layout mobile nao empurra CTA para baixo sem necessidade

## Prioridade 3 - Futuro

### 6) Programa de fidelidade

Objetivo:
- Aumentar recorrencia de compra e LTV.

Responsavel sugerido:
- Produto + Backend

Dependencias:
- Checkout e webhooks estaveis
- Modelo de pontos/cashback definido

Criterios de pronto:
- Regra de acumulacao e resgate implementada
- Extrato do cliente transparente

---

### 7) Recomendacoes IA

Objetivo:
- Aumentar ticket medio por recomendacao contextual.

Responsavel sugerido:
- Produto + Frontend + Dados

Dependencias:
- Catalogo estruturado
- Eventos minimos de navegacao/compra

Criterios de pronto:
- Recomendacoes relevantes em home/produto/carrinho
- Medicao de impacto em CTR e add-to-cart

## Ordem de Execucao Recomendada

1. Checkout
2. Webhooks
3. Auth
4. Home
5. Produto
6. Fidelidade
7. Recomendacoes IA

## Gate de Liberacao por Etapa

Antes de fechar cada item:
- `npm run lint`
- `npm run build`
- Validacao manual mobile e desktop
- Confirmar: nao quebrou checkout, auth e admin
