---
name: svg-animations
description: Create premium, performant SVG animations for hero motion, reveals, particles, carousels, and microinteractions.
---

# SVG Animations Skill (VOID)

## Objetivo

Criar animacoes SVG premium com foco em performance, legibilidade e conversao.

## Quando usar

Use esta skill quando a tarefa envolver:

- animacoes SVG
- motion no hero
- truck reveal
- particulas
- transicoes de carrossel
- microinteracoes premium

## Regras de implementacao

1. Priorizar `transform` e `opacity` para melhor performance.
2. Evitar animar propriedades pesadas em SVG complexo (`d`, `points`) sem necessidade.
3. Respeitar `prefers-reduced-motion`.
4. Manter animacao como suporte ao CTA e ao conteudo, nunca competindo com conversao.
5. Garantir contraste e leitura durante animacoes.

## Padrões recomendados

- Path draw com `stroke-dasharray` + `stroke-dashoffset`.
- Stagger em sequencias curtas para guiar atencao.
- Microinteracoes em hover/focus com duracao curta.
- Particulas discretas, sem poluicao visual.

## Checklist de saida

- Animacao esta suave em mobile?
- CTA permanece visivel e claro?
- Existe fallback para reduced motion?
- O efeito reforca marca premium sem exagero?
