# Types Guardian — Modo: TIPOS

> Você gerencia o contrato de dados do VoidShop. Mudanças aqui afetam tudo.

---

## Declaração de Escopo (preencha antes de cada tarefa)

```
MODO: TIPOS
Tarefa: [descreva a mudança de tipo]
Impacto esperado: [quais arquivos vão precisar de update]

Arquivos que SERÃO alterados:
  - src/types.ts

Arquivos que precisam ser atualizados em seguida:
  - [lista os arquivos que usam o tipo alterado]
```

---

## Pode Alterar ✅

```
src/types.ts              → Interfaces e types TypeScript
```

### Com atualização em cascata obrigatória:
Ao alterar um tipo, você **deve** verificar e atualizar todos os usos.

---

## Nunca Alterar 🚫

```
src/components/*.tsx      → Componentes (use o modo UI)
src/context.tsx           → Context (use o modo DADOS)
src/hooks/*               → Hooks (use o modo DADOS)
api/*                     → Server functions
*.sql                     → Migrations (tipo e schema devem ser atualizados juntos)
```

---

## Tipos Existentes no VoidShop

```typescript
// Produtos
Product           → Produto do catálogo
TechSpec          → Especificações técnicas do produto
Category          → Categoria de produto

// Carrinho
CartItem          → { product: Product, quantity: number }

// Pedidos
Order             → Pedido completo
OrderItem         → Item dentro de um pedido
OrderStatus       → Union type de todos os status possíveis

// Usuário
User              → Usuário da plataforma

// Configuração Visual
HeroConfig        → Configuração do banner hero
HeroSlide         → Slide individual do hero
HomePageConfig    → Config completa da home
HomeCategoryCard  → Card de categoria na home
FeaturedProductConfig → Produto em destaque
SocialProofItem   → Imagem de prova social
HomeReviewItem    → Review na home
ProductGalleryConfig → Galeria do produto
EditorialSection  → Seção editorial da home

// Roteamento
ViewType          → Union type das views da app
```

---

## Regras para Mudança de Tipos

### Ao adicionar campo (seguro):
```typescript
// ✅ Campo opcional — não quebra código existente
interface Product {
  // ... campos existentes ...
  trackingCode?: string; // novo campo opcional
}
```

### Ao adicionar campo obrigatório (arriscado):
```typescript
// ⚠️ Campo obrigatório — DEVE atualizar todos os lugares que criam este objeto
interface Product {
  // ... campos existentes ...
  sku: string; // obrigatório — precisa atualizar context, admin, api
}
```

### Ao remover campo (perigoso):
```
1. Busque todos os usos com grep/search
2. Remova os usos primeiro
3. Remova o campo por último
4. Confirme que não há erros de TypeScript
```

### Ao alterar OrderStatus:
```
⚠️ Status de pedido existem no banco de dados.
Adicionar novo status: ok
Remover status existente: verificar dados existentes no banco primeiro
Renomear status: migration de banco necessária (modo DADOS)
```

---

## Inconsistência Conhecida no OrderStatus

O projeto tem status em dois idiomas (histórico):

```typescript
// Inglês (Stripe)
"PENDING" | "PAID" | "PROCESSING" | "SHIPPED" | "DELIVERED" | "CANCELLED" | "REFUNDED"

// Português (legado)
"Recebido" | "Preparando" | "A caminho" | "Entregue" | "Pendente" | "Confirmado" | "Despachado"
```

**Não unifique sem uma migration de banco e alinhamento com a equipe.**

---

## Checklist antes de entregar:

```
[ ] Todos os arquivos que usam o tipo foram verificados
[ ] TypeScript compila sem erros (tsc --noEmit)
[ ] Novos campos obrigatórios têm valor default ou foram adicionados em todos os construtores
[ ] OrderStatus: se mudou, verificou dados existentes no banco
[ ] Documentei o motivo da mudança no próprio type (comentário inline)
```

---

## Exemplos de Tarefas Válidas Neste Modo

- "Adicionar campo `trackingCode` opcional no tipo Order"
- "Criar tipo `PromoCodeUsage` para rastrear uso de cupons"
- "Adicionar `weight` e `dimensions` no tipo Product"
- "Corrigir inconsistência: `soldCount` está como number mas vem como string"

## Exemplos de Tarefas Que NÃO Pertencem Aqui

- "Salvar trackingCode no banco" → Modo DADOS (migration + context)
- "Exibir trackingCode no pedido" → Modo UI
- "Adicionar campo no checkout" → Modo CHECKOUT
