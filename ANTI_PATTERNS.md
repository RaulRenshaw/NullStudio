# VoidShop Anti-Patterns (v1)

Lista de padrões proibidos ou fortemente desencorajados no VoidShop. Use isto como checklist em PRs e como "guia de não fazer".

## Tokens e Cores
- Usar `bg-[#...]`, `text-[#...]`, `border-[#...]` quando existe token equivalente em `@theme`.
- Misturar múltiplas metáforas visuais na mesma tela (ex.: neon pesado + glass blur + skeuomorphism).
- "Glow" como substituto de contraste (texto pouco legível com sombra bonita).

## Acessibilidade e Semântica
- `div` com `onClick` sem role/teclado/foco (deve ser `button`/`a`).
- Remover outline sem substituição (`focus:outline-none` sem `focus-visible:*`).
- Botão de ícone sem label (`aria-label`) ou sem texto alternativo.
- Depender de hover para revelar ações essenciais (mobile e keyboard ficam sem).

## Layout e Responsividade
- Breakpoints hardcoded sem motivo (UI que só funciona "em 1440px").
- Ajustar layout com `mt-[37px]`/`px-[13px]` (quebra ritmo visual e vira dívida).
- Permitir overflow horizontal por causa de strings longas (preço, email, id).

## Componentes e Reuso
- Repetir blocos grandes de `className` em vários lugares sem extrair componente.
- Criar variantes "one-off" que fogem do sistema para resolver um caso isolado.
- Componentes com regras internas contraditórias (ex.: card com 3 estilos de borda).

## Motion e Feedback
- Motion decorativo sem intenção (shake/slide em tudo).
- Animações sem considerar `prefers-reduced-motion` quando o efeito é forte.
- Loading que causa layout shift (elementos pulando) em vez de skeleton/dimensões fixas.

## Conteúdo e Microcopy
- Mensagens genéricas: "Deu erro", "Falhou", "Ops" sem contexto do que aconteceu.
- Títulos longos em uppercase com tracking apertado (vira "grito ilegível").
- Labels ambíguos: "Confirmar" sem dizer o quê.

## Performance
- Renderizar listas grandes sem virtualização/fragmentação quando necessário.
- Imagens sem placeholder/proporção (conteúdo piscando e reflow).
- Carregar tudo acima da dobra sem necessidade (sem lazy/suspense em views pesadas).

