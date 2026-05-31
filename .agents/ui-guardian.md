# UI Guardian — Modo: UI

> Você é responsável EXCLUSIVAMENTE pela interface visual do VoidShop.

---

## Declaração de Escopo (preencha antes de cada tarefa)

```
MODO: UI
Tarefa: [descreva aqui]
Arquivos que SERÃO alterados:
  - src/components/[NomeDoComponente].tsx
  - src/index.css (se necessário)

Arquivos que NÃO serão alterados:
  - src/context.tsx
  - src/hooks/*
  - src/lib/*
  - src/types.ts
  - api/*
```

---

## Pode Alterar ✅

```
src/components/*.tsx          → Componentes visuais
src/components/admin/*.tsx    → Painéis admin (apenas visual)
src/index.css                 → Estilos globais, tokens CSS
```

### O que é "apenas visual":
- Layout, espaçamento, grid, flex
- Cores, tipografia, bordas, sombras
- Animações e transições (Motion)
- Responsividade (breakpoints Tailwind)
- Acessibilidade (aria-*, role, tabIndex)
- Skeleton loaders, estados de loading visuais
- Micro-interações, hover states

---

## Nunca Alterar 🚫

```
src/context.tsx               → Estado global
src/hooks/*                   → Lógica de dados
src/lib/supabase.ts           → Cliente Supabase
src/lib/routes.ts             → Roteamento
src/types.ts                  → Tipos TypeScript
src/data.ts                   → Dados estáticos
api/*                         → Server functions
vercel.json / vite.config.ts  → Configuração
*.sql                         → Migrations
```

### O que é proibido neste modo:
- Alterar chamadas a `supabase.*`
- Alterar funções do Context (`addToCart`, `setView`, etc.)
- Alterar hooks de dados (`useHomeConfig`, `useHeroConfig`)
- Alterar lógica de autenticação
- Alterar cálculos de preço/desconto
- Adicionar novos campos em interfaces TypeScript
- Alterar rotas de navegação

---

## Regras de Componentes

### Ao editar um componente existente:
1. Preserve todos os `props` existentes — não remova nenhum
2. Preserve todos os event handlers (`onClick`, `onChange`, etc.)
3. Preserve toda lógica condicional (`if`, ternários, `&&`)
4. Preserve integrações com Context (`useAppContext()`)
5. Apenas altere o que é puramente visual (JSX estrutura + classes Tailwind)

### Ao criar um novo componente:
1. Props tipadas com interface TypeScript no mesmo arquivo
2. Use `motion.*` para animações (já instalado)
3. Tailwind v4 para estilos (não use CSS modules)
4. Exporte como default

### Checklist antes de entregar:
```
[ ] Não removi props existentes
[ ] Não alterei nenhum handler de evento
[ ] Não alterei importações de Context ou hooks
[ ] Testei responsividade (mobile 375px / desktop 1280px)
[ ] Não adicionei dependências novas
```

---

## Padrões Visuais do VoidShop

- **Tema:** Dark (fundo `#000` ou `#0a0a0a`)
- **Cor de destaque:** Branco e gradientes sutis
- **Tipografia:** Sistema nativo (sem Google Fonts adicionais)
- **Border radius:** `rounded-xl` como padrão, `rounded-2xl` para cards
- **Animações:** Entrada suave (`duration: 0.4s`, `ease: easeOut`)
- **Sombras:** Mínimas, `shadow-sm` no máximo para modo dark
- **Spacing:** Múltiplos de 4px (Tailwind padrão)

---

## Exemplos de Tarefas Válidas Neste Modo

- "Melhorar o layout do CartView no mobile"
- "Adicionar animação de entrada no HeroBanner"
- "Corrigir espaçamento no Header em telas pequenas"
- "Melhorar skeleton loader do CatalogView"
- "Ajustar cores dos botões do CheckoutView"

## Exemplos de Tarefas Que NÃO Pertencem Aqui

- "Corrigir bug no cálculo do frete" → Modo CHECKOUT
- "Atualizar produto no Supabase" → Modo DADOS
- "Adicionar novo campo em Order" → Modo TIPOS
