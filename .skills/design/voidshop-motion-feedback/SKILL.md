---
name: voidshop-motion-feedback
description: Motion e feedback com intencao (library motion + CSS animations existentes): loading, transicoes, toasts e drawers sem exagero.
license: MIT
metadata:
  author: VoidShop
---

# Skill: VoidShop Motion & Feedback

## Missao
Usar animacao para reforcar hierarquia e feedback (nao para decorar). Evitar sensacao "parque de diversoes".

## Fonte de verdade
- Animacoes CSS existentes: [`src/index.css`](/C:/Users/raulr/Documents/projetos/Site/VoidShop/src/index.css)
- Lib de motion: dependencia `motion`

## Regras
- Animacao precisa de objetivo: transicao de estado, entrada/saida de UI, feedback de acao.
- Prefira duracoes curtas e curvas suaves (0.18s - 0.35s) para UI.
- Nao empilhe animacoes (ex.: fade + slide + scale) sem motivo.
- Loading:
  - nao causar layout shift
  - preferir skeleton/spinner com dimensoes fixas

## Padrões sugeridos
- Entrada de drawer/painel: slide + fade leve.
- Toast: aparecer rapido, ficar estavel, permitir fechar, auto-dismiss apenas para informacoes curtas.
- Cards: hover com sombra/borda sutil (padrao existente em `.deal-card` / `.card-gradient-border`).

## Acessibilidade
- Se a animacao for intensa (shake forte, parallax), oferecer alternativa ou reduzir quando o usuario preferir menos motion.

## Saida esperada
Quando voce adicionar motion:
- Descreva o objetivo (ex.: "reforcar que o carrinho abriu").
- Declare o estado inicial/final e quando dispara (mount/unmount/hover/click).
- Evite criar nova animacao se uma existente atende.

