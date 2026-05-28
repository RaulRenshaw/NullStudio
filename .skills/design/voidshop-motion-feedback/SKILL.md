---
name: voidshop-motion-feedback
description: >
  Motion e feedback visual com intenção no VoidShop (lib motion + animações CSS): loading states,
  transições de tela, toasts, drawers e micro-interações sem exagero. Use sempre que o usuário
  pedir para adicionar, ajustar ou revisar animações, transições, estados de loading, toasts ou
  qualquer feedback visual que envolva movimento. Também use ao auditar animações existentes em
  busca de efeitos excessivos ou sem propósito.
license: MIT
metadata:
  author: VoidShop
---

# Skill: VoidShop Motion & Feedback

## Missão
Usar animação para reforçar hierarquia e feedback de ação — nunca para decorar. Evitar a sensação de "parque de diversões".

## Fontes de verdade
- Animações CSS existentes: `src/index.css`
- Biblioteca de motion: `motion` (dependência do projeto)

> Antes de criar uma animação nova, verifique se uma existente já atende.

## Princípios

| Princípio          | Descrição                                                           |
|--------------------|---------------------------------------------------------------------|
| Propósito          | Toda animação precisa de objetivo: transição de estado, entrada/saída de UI ou feedback de ação |
| Duração            | 0.18s–0.35s para UI; reserve durações mais longas para transições de página |
| Simplicidade       | Não empilhe fade + slide + scale sem motivo claro                  |
| Estabilidade       | Loading não pode causar layout shift; use skeleton/spinner com dimensões fixas |

## Padrões recomendados

| Contexto              | Padrão                                                                 |
|-----------------------|------------------------------------------------------------------------|
| Drawer / painel       | Slide + fade leve na entrada e saída                                  |
| Toast                 | Aparece rápido → fica estável → permite fechar → auto-dismiss só para infos curtas |
| Cards (hover)         | Sombra e borda sutil — aproveite `.deal-card` / `.card-gradient-border` existentes |
| Feedback de clique    | Escala leve (0.97) ou pulse rápido para confirmar ação               |
| Erro / shake          | Shake curto e controlado; ofereça `prefers-reduced-motion` alternativo |

## Acessibilidade
- Animações intensas (shake forte, parallax) devem respeitar `prefers-reduced-motion: reduce`.
- Nunca use animação como único indicador de estado (ex.: spinner sem texto alternativo).

## Saída esperada ao adicionar motion

1. **Objetivo:** descreva o que a animação comunica (ex.: "reforça que o carrinho foi aberto")
2. **Estado inicial → final:** declare os valores de início e fim
3. **Gatilho:** mount / unmount / hover / click / foco
4. **Token de duração/easing** utilizado ou proposto
5. **Fallback** para `prefers-reduced-motion` se a animação for intensa
