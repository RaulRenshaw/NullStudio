---
name: voidshop-design-core
description: >
  Diretrizes centrais de UI/UX do VoidShop: tokens Tailwind v4, tipografia, hierarquia visual,
  anatomia de componentes e consistência de sistema. Use sempre que o usuário pedir mudanças de
  interface, novos componentes, refatoração de UI, ou quiser garantir que o código está alinhado
  com o design system do VoidShop. É a skill de entrada — as demais (tokens, a11y, motion) se
  especializam em aspectos específicos.
license: MIT
metadata:
  author: VoidShop
---

# Skill: VoidShop Design Core

## Missão
Produzir interfaces intencionais, premium e consistentes com o VoidShop. Toda mudança de UI começa aqui — use os tokens existentes, evite soluções one-off e respeite o sistema.

## Fontes de verdade (leia antes de implementar)
- `DESIGN.md` — tokens, paleta, tipografia, componentes canônicos
- `ANTI_PATTERNS.md` — o que nunca fazer
- `src/index.css` (seção `@theme`) — tokens Tailwind v4 ativos

> Se esses arquivos estiverem disponíveis no contexto ou no repositório, consulte-os antes de propor qualquer mudança visual.

## Regras de ouro

| Princípio       | Regra                                                                                      |
|-----------------|--------------------------------------------------------------------------------------------|
| Tokens primeiro | Use classes mapeadas para `@theme` (ex.: `bg-background`, `text-on-surface-variant`). Proibido `[#hex]` avulso. |
| Consistência    | Se já existe um padrão (card, borda, glow, skeleton), reaproveite e generalize.           |
| Acessibilidade  | `focus-visible` visível, sem `div onClick`, labels claros em ícones.                      |
| Hierarquia      | 1 ação primária por bloco; microcopy curta e específica.                                  |
| Responsividade  | Mobile-first. Ações não podem depender exclusivamente de hover para serem descobertas.    |

## Checkpoints antes de finalizar qualquer mudança visual

1. **Onde vive?** Identifique o componente no sistema (botão / card / toast / drawer / outro).
2. **Quais estados existem?** default · hover · focus-visible · active · disabled · loading · error
3. **Quais tokens foram usados?** Nenhuma cor ou espaçamento arbitrário.
4. **Anti-patterns evitados?** Consulte `ANTI_PATTERNS.md`.

## Saída esperada ao implementar UI

- Cite os tokens e padrões do `DESIGN.md` que foram aplicados.
- Se precisou sair do sistema, explique o motivo e proponha como transformar em padrão reutilizável.
- Forneça os estados relevantes (não apenas o estado default).

## Skills complementares

| Especialidade          | Skill                      |
|------------------------|----------------------------|
| Tokens e Tailwind v4   | `voidshop-tailwind-tokens` |
| Acessibilidade         | `voidshop-a11y-ui`         |
| Animações e feedback   | `voidshop-motion-feedback` |
