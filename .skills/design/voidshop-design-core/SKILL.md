---
name: voidshop-design-core
description: Diretrizes centrais de UI do VoidShop (tokens Tailwind v4, tipografia, hierarquia, componentes e consistência visual).
license: MIT
metadata:
  author: VoidShop
---

# Skill: VoidShop Design Core

## Missao
Quando eu pedir mudancas de UI/UX, voce deve produzir interfaces intencionais, premium e consistentes com o VoidShop, respeitando os tokens existentes e evitando solucoes "one-off".

## Fonte de verdade (obrigatorio)
- [`DESIGN.md`](/C:/Users/raulr/Documents/projetos/Site/VoidShop/DESIGN.md)
- [`ANTI_PATTERNS.md`](/C:/Users/raulr/Documents/projetos/Site/VoidShop/ANTI_PATTERNS.md)
- Tokens existentes em [`src/index.css`](/C:/Users/raulr/Documents/projetos/Site/VoidShop/src/index.css) (`@theme`)

## Regras de ouro
- Tokens primeiro: use classes que mapeiam para `@theme` (ex.: `bg-background`, `text-on-surface-variant`) e evite `[#hex]`.
- Consistencia > novidade: se ja existe um padrao (cards, bordas, glow, skeleton), reaproveite e generalize.
- Acessibilidade: `focus-visible` visivel em interativos, sem `div onClick`, labels claros em icones.
- Hierarquia: 1 acao primaria por bloco; microcopy curta e especifica.
- Responsivo: mobile-first, sem depender de hover como unica descoberta de acoes.

## Checkpoints antes de finalizar qualquer mudanca visual
- Onde este componente vive no sistema? (botao/card/toast/drawer)
- Quais estados existem? (default/hover/focus-visible/active/disabled/loading/error)
- Quais tokens foram usados? (sem cores arbitrarias)
- Quais anti-patterns foram evitados? (consultar `ANTI_PATTERNS.md`)

## Saida esperada quando voce estiver implementando UI
- Cite quais tokens/padroes do `DESIGN.md` foram aplicados.
- Se precisou sair do sistema, explique o motivo e proponha como transformar isso em padrao reutilizavel.

