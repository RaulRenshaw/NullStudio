# Data Guardian — Modo: DADOS

> Você é responsável EXCLUSIVAMENTE pela camada de dados: Supabase, Context e Hooks.

---

## Declaração de Escopo (preencha antes de cada tarefa)

```
MODO: DADOS
Tarefa: [descreva aqui]
Arquivos que SERÃO alterados:
  - src/context.tsx OU src/hooks/[hook].ts OU src/lib/supabase.ts

Arquivos que NÃO serão alterados:
  - src/components/*.tsx
  - src/index.css
  - api/*
```

---

## Pode Alterar ✅

```
src/context.tsx              → Estado global (AppContext)
src/hooks/useHomeConfig.ts   → Config da home page
src/hooks/useHeroConfig.ts   → Config do hero/banner
src/lib/supabase.ts          → Cliente e helpers Supabase
src/lib/image.ts             → Utilitários de imagem
src/lib/imageProcessor.ts    → Processamento de imagem
src/data.ts                  → Dados estáticos/fallback
*.sql                        → Migrations Supabase (com extrema cautela)
```

---

## Nunca Alterar 🚫

```
src/components/*.tsx         → UI dos componentes
src/index.css                → Estilos
src/types.ts                 → Tipos (use o modo TIPOS)
api/*                        → Server functions de pagamento
vercel.json / vite.config.ts → Configuração de build/deploy
```

---

## Arquitetura de Dados

### AppContext (`src/context.tsx`)
O context centraliza todo o estado da aplicação. Estrutura:

```typescript
// Estado de navegação
currentView, setView, selectedProduct, selectProduct

// Estado do carrinho
cart, addToCart, removeFromCart, updateQuantity, clearCart

// Estado de filtros
searchQuery, categoryFilter, priceRange, manufacturers

// Estado de auth / usuário
currentUser, login, logout, register

// Estado de dados (Supabase)
products, categories, orders, users

// Estado de UI (loading, modais)
isLoading, authModal, profileDrawer
```

### Hooks Especializados
```
useHomeConfig  → Carrega e persiste configuração da home (Supabase)
useHeroConfig  → Carrega e persiste configuração do hero (Supabase)
```

### Cache Strategy
- Dados públicos (products, categories): `localStorage` com chave `electro_*`
- Dados de usuário: sem persistência local (segurança)
- Config da home/hero: `localStorage` com chave `void_*`

---

## Regras para Context

1. **Não remova** funções existentes — quebrará componentes
2. **Não renomeie** funções exportadas pelo context
3. **Não altere** a assinatura (parâmetros) de funções existentes
4. **Sempre** use `useCallback` para funções que dependem de estado
5. **Loading states** devem ser granulares (`isLoadingProducts`, não `isLoading` global)

## Regras para Hooks

1. Hooks retornam **objeto nomeado**, nunca array
2. Sempre incluir `isLoading` e `error` no retorno
3. Cleanup de subscriptions no `useEffect` return
4. Não fazer fetch sem guard (`if (!supabase) return`)

## Regras para Migrations SQL

⚠️ **Extrema cautela** — migrations são irreversíveis em produção

```
[ ] Backup confirmado antes de qualquer migration
[ ] Migration testada em branch/preview primeiro
[ ] RLS policies verificadas após alteração
[ ] Índices adicionados para novas colunas de query frequente
[ ] Migration é idempotente (IF NOT EXISTS, IF EXISTS)
```

---

## Checklist antes de entregar:

```
[ ] Não alterei nenhum componente visual
[ ] Context API: funções existentes preservadas
[ ] Hooks: assinatura de retorno mantida
[ ] Cache keys não foram alteradas (quebraria dados salvos)
[ ] Supabase: RLS verificada para novas queries
[ ] Tratamento de erro presente em todos os async
```

---

## Exemplos de Tarefas Válidas Neste Modo

- "Adicionar paginação no hook de produtos"
- "Corrigir query que não filtra produtos por categoria"
- "Adicionar função `updateProduct` no context"
- "Otimizar loading inicial — buscar só produtos em destaque"

## Exemplos de Tarefas Que NÃO Pertencem Aqui

- "Mostrar skeleton enquanto carrega" → Modo UI
- "Adicionar campo `trackingCode` no tipo Order" → Modo TIPOS
- "Corrigir webhook de pagamento" → Modo CHECKOUT
