---
name: voidshop-tailwind-tokens
description: Disciplina de tokens no Tailwind v4 (@theme): cores, tipografia e regras para evitar valores arbitrarios.
license: MIT
metadata:
  author: VoidShop
---

# Skill: VoidShop Tailwind Tokens

## Missao
Manter o CSS previsivel: tokens em `@theme` sao o contrato. Mudancas visuais devem partir de tokens, nao de hex solto.

## Fonte de verdade
- Tokens: [`src/index.css`](/C:/Users/raulr/Documents/projetos/Site/VoidShop/src/index.css) (`@theme`)

## Regras (nao negociaveis)
- Proibido introduzir `bg-[#...]` / `text-[#...]` / `border-[#...]` se existir token equivalente.
- Se precisar de uma nova cor/nuance recorrente: adicione token em `@theme` e use via classes.
- Bordas padrao: `outline` / `outline-variant` (com opacidade), nao cinza aleatorio.
- Texto:
  - principal: `text-on-surface`
  - suporte: `text-on-surface-variant` ou `text-outline` conforme contexto

## Quando usar opacidade
- Opacidade pode ser usada para estados (hover/disabled) e overlays.
- Evite inventar paleta paralela via opacidades que mudam a percepcao de contraste do texto.

## Saida esperada
Quando mexer em UI, voce deve:
- Apontar quais tokens foram usados.
- Propor token novo apenas se o valor for reaproveitavel (>= 2 lugares).

