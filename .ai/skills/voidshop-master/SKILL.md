---
name: voidshop-master
description: Skill orquestradora da VoidShop. Define prioridade e seleciona quais skills aplicar por tipo de tarefa.
---

# VoidShop Master Skill

## Protocolo obrigatorio (sempre)

Antes de executar qualquer tarefa:

1. Ler `docs/agent.md`
2. Ler `docs/ANTI_PATTERNS.md`
3. Selecionar skills automaticamente conforme o tipo da tarefa

Regra: nao prosseguir sem aplicar este protocolo.

Sempre comece por:

1. `void-brand`
2. `void-conversion`

Depois escolha:

- UI geral -> `design/voidshop-design-core`
- Pagina de produto -> `void-product-page`
- Animacao -> `svg-animations` + `design/voidshop-motion-feedback`
- SEO -> `void-seo`
- Ads -> `void-ads`
- Acessibilidade -> `design/voidshop-a11y-ui`
- Tokens -> `design/voidshop-tailwind-tokens`
- Checkout/pagamentos -> `void-checkout`
- Performance -> `void-performance`
- Padrao visual opcional (apenas se pedido explicito) -> `optional/glassmorphism`

Prioridade absoluta:

Checkout funcionando > Conversao > Mobile > Design > Animacoes
