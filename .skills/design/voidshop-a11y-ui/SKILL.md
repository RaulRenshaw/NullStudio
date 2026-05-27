---
name: voidshop-a11y-ui
description: Acessibilidade pratica para UI do VoidShop (WCAG 2.2 AA): semantica, foco, teclado, labels e erros.
license: MIT
metadata:
  author: VoidShop
---

# Skill: VoidShop A11y UI

## Missao
Entregar UI bonita sem quebrar teclado, leitor de tela, contraste e fluxo de foco.

## Regras (minimo aceitavel)
- Interativos sao `button`/`a`/`input`/`select`/`textarea` (nao `div onClick`).
- `focus-visible` deve ser visivel e consistente em links, botoes e campos.
- Icon button precisa de texto visivel ou `aria-label`.
- Estados devem ser comunicados:
  - loading: indicar visualmente e, se relevante, via `aria-busy`
  - disabled: nao pode receber foco (quando apropriado) e nao pode parecer clicavel
  - error: mensagem associada ao campo (idealmente `aria-describedby`)

## Dialogs / drawers / modals
- Trava de foco (focus trap) e retorno de foco ao disparador quando fechar.
- ESC fecha, overlay clicavel fecha apenas quando nao houver risco de perda de dados.
- Titulo e descricao claros (texto, nao so icone).

## Listas e cards clicaveis
- Se o card inteiro for clicavel: use `a`/`button` como wrapper.
- Evite links aninhados; se precisar, defina area clicavel e semantica clara.

## Checklist rapido (PR)
- Tab navega tudo, na ordem correta.
- Foco nunca some.
- Nenhuma acao depende apenas de hover.
- Labels nao ambiguos (ex.: "Confirmar pedido", nao so "Confirmar").

