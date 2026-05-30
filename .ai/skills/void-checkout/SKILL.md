---
name: void-checkout
description: Regras criticas de checkout e pagamento para evitar perda de venda, duplicidade e inconsistencias de status.
---

# VOID Checkout Skill

Regra absoluta:
Nunca confiar no frontend para confirmar pagamento.

Fluxo correto:

Cart
-> Checkout
-> Gateway
-> Webhook
-> Order paid

Ao mexer em pagamento:

- Nao duplicar pedido
- Validar webhook
- Tratar erro
- Salvar status correto
- Manter idempotencia
- Preservar carrinho ate confirmacao segura
