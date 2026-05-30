# VoidShop Design System (v1)

Este documento define o "contrato" de UI do VoidShop: tokens, tipografia, layout, estados de interação, e padrões de componentes. A regra principal: **usar tokens primeiro** (classes do Tailwind que mapeiam para tokens) e evitar valores arbitrários.

Stack atual:
- React + Vite
- Tailwind CSS v4 (tokens em `@theme`)
- Ícones: `lucide-react`
- Motion: `motion`

## Direção Visual
- Atmosfera: premium, escuro, contraste alto, "metallic / glow" sutil, sem excesso de blur.
- Hierarquia: títulos curtos e fortes; textos de apoio menores e mais claros (variant).
- Densidade: confortável (não "super compacto"), com respiro em cards, drawer e checkout.

## Tokens (Fonte de Verdade)
Fonte: [`src/index.css`](/C:/Users/raulr/Documents/projetos/Site/VoidShop/src/index.css)

### Cores (principais)
- Fundo/superfícies: `background`, `surface-container-*`, `outline-variant`
- Texto: `on-surface`, `on-surface-variant`
- Acentos: `primary` (azul), `secondary` (laranja), `error`

Regras:
- Use `bg-background`, `bg-surface-container(-low|high...)` em vez de `bg-[#...]`.
- Use `text-on-surface` e `text-on-surface-variant` em vez de cinzas aleatórios.
- `outline` / `outline-variant` para bordas padrão; reserve `primary`/`secondary` para ênfase.

### Tipografia
Tokens atuais:
- `font-sans`: Inter
- `font-mono`: JetBrains Mono

Regras:
- Use `font-mono` para microcopy técnica (status, labels, metadados, códigos, "seals").
- Use `font-sans` para leitura (descrições, parágrafos, textos longos).
- Evite uppercase grande em textos longos; se usar uppercase, compense com `tracking-widest` e tamanhos pequenos.

## Layout
- Container: usar `max-w-7xl` + `px-6 md:px-8` como padrão para páginas.
- Espaçamento: prefira escalas consistentes (`gap-2/3/4/6/8/12`) em vez de números "criativos".
- Seções fora da viewport: quando fizer sentido, aplique `cv-auto` (já definido).

## Interação e Estados (obrigatório quando aplicável)
Todo componente interativo deve considerar:
- `hover`
- `focus-visible` (visível e com contraste)
- `active`
- `disabled` (sem trapacear: não pode parecer clicável)
- `loading` (skeleton/spinner, sem layout shift)
- `error` (mensagens claras e vinculadas ao campo)

Regras:
- `focus-visible` sempre presente em links/botões/inputs.
- Hover não pode ser a única indicação de interatividade (mobile/keyboard).

## Componentes (padrões)

### Botões
Variantes sugeridas:
- Primary: ação principal (1 por viewport, quando possível).
- Secondary: ações complementares.
- Ghost/Link: ações terciárias.
- Destructive: usar `error` (somente quando necessário).

Regras:
- Não usar mais de 2 estilos diferentes de botão no mesmo bloco de UI (ex.: checkout).
- Estados de `disabled` e `loading` devem ser explicitamente distintos.

### Cards (produto/deal)
Base:
- fundo `surface-container-lowest` ou `#121212` (se já existir no contexto), borda `outline-variant/30~55`.
- hover: elevação e borda levemente mais clara (já existe padrão em `.deal-card` e `.card-gradient-border`).

Regras:
- Card clicável: o card inteiro deve ser um link/botão acessível (não "div com onClick" sem keyboard).
- Imagem: usar placeholder (blur/skeleton) e preservar proporção.

### Toast / Notificações
Regras:
- Conteúdo curto, específico e acionável (o usuário entende o que aconteceu e o que fazer).
- Se autodesaparece, permitir fechar manualmente.
- Não usar para erros que exigem leitura longa; nesses casos preferir banner/inline.

## Acessibilidade (mínimo)
- WCAG 2.2 AA como meta.
- Navegação por teclado (Tab/Shift+Tab) percorre todos os controles.
- `aria-label`/texto visível em botões de ícone.
- Contraste: texto normal deve ser legível contra `background/surface` sem depender de glow.
- Sem "motion" obrigatório: respeitar preferências reduzidas quando possível.

## Qualidade (checklist de PR)
- Nenhuma cor raw quando existe token equivalente.
- `focus-visible` presente e visível em interativos.
- Sem layout shift em loading (skeleton/spinner com dimensões fixas).
- Textos longos não quebram layout (overflow, clamp, wrap).
- Componentes repetidos viraram um componente reutilizável.

