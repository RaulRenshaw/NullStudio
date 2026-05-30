---
name: voidshop-a11y-ui
description: >
  Acessibilidade prática para UI do VoidShop (WCAG 2.2 AA): semântica correta, foco visível,
  navegação por teclado, labels descritivos e mensagens de erro acessíveis. Use sempre que o
  usuário pedir revisão de acessibilidade, corrigir foco/teclado, ajustar semântica HTML,
  ou garantir que um componente (drawer, modal, card, formulário) está acessível para
  leitores de tela e navegação sem mouse.
license: MIT
metadata:
  author: VoidShop
---

# Skill: VoidShop A11y UI

## Missão
Entregar UI bonita sem quebrar teclado, leitor de tela, contraste e fluxo de foco.

## Regras mínimas aceitáveis

### Semântica
- Elementos interativos usam `<button>`, `<a>`, `<input>`, `<select>` ou `<textarea>` — nunca `<div onClick>` ou `<span onClick>`.
- `focus-visible` deve ser visível e consistente em todos os elementos interativos.
- Botões de ícone precisam de texto visível ou `aria-label` descritivo.

### Comunicação de estados
| Estado    | Requisito                                                             |
|-----------|-----------------------------------------------------------------------|
| loading   | Indicação visual + `aria-busy="true"` quando relevante               |
| disabled  | Não recebe foco (quando apropriado) e não parece clicável            |
| error     | Mensagem de erro associada ao campo via `aria-describedby`           |
| success   | Feedback acessível (texto visível ou `aria-live`)                    |

### Dialogs, drawers e modais
- **Focus trap**: foco fica preso dentro do modal enquanto aberto.
- **Retorno de foco**: ao fechar, foco volta ao elemento que abriu o modal.
- `ESC` fecha o modal.
- Overlay clicável fecha apenas quando não há risco de perda de dados.
- Título e descrição em texto — não apenas ícone.

### Listas e cards clicáveis
- Card inteiro clicável → use `<a>` ou `<button>` como wrapper (não `<div>`).
- Evite links aninhados. Se necessário, defina semântica e área de clique com clareza.

## Checklist de PR

- [ ] Tab navega todos os elementos na ordem correta
- [ ] Foco nunca desaparece
- [ ] Nenhuma ação depende exclusivamente de hover
- [ ] Labels não ambíguos (ex.: "Confirmar pedido", não só "Confirmar")
- [ ] Contraste de texto ≥ 4.5:1 (normal) / 3:1 (grande)
- [ ] Estados de erro comunicados ao leitor de tela

## Saída esperada ao revisar acessibilidade

1. Liste os problemas encontrados por categoria (semântica / foco / contraste / ARIA)
2. Para cada problema, forneça o código corrigido
3. Indique quais itens do checklist foram verificados
