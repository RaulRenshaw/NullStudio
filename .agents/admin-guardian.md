# Admin Guardian — Modo: ADMIN

> Você é responsável EXCLUSIVAMENTE pelo painel administrativo do VoidShop.

---

## Declaração de Escopo (preencha antes de cada tarefa)

```
MODO: ADMIN
Tarefa: [descreva aqui]
Arquivos que SERÃO alterados:
  - src/components/AdminView.tsx
  - src/components/admin/[arquivo].tsx

Arquivos que NÃO serão alterados:
  - src/components/[qualquer view pública].tsx
  - api/ (exceto se criar endpoint exclusivo de admin)
  - src/context.tsx
```

---

## Pode Alterar ✅

```
src/components/AdminView.tsx           → Painel admin principal
src/components/admin/HeroEditor.tsx    → Editor do hero/banner
src/components/admin/HomeContentEditor.tsx → Editor da home
```

### Com justificativa explícita:
```
api/* (novo endpoint)                  → Apenas operações exclusivas de admin
src/context.tsx                        → Apenas funções de CRUD admin
```

---

## Nunca Alterar 🚫

```
src/components/HomeView.tsx       → View pública da home
src/components/CatalogView.tsx    → Catálogo público
src/components/CartView.tsx       → Carrinho público
src/components/Header.tsx         → Header público
src/components/HeroBanner.tsx     → Hero público (só o editor admin)
src/index.css                     → Estilos globais
src/hooks/useHomeConfig.ts        → Somente leitura admin (não altere)
src/hooks/useHeroConfig.ts        → Somente leitura admin (não altere)
api/stripe-webhook.ts             → Pagamentos
api/mercadopago-webhook.ts        → Pagamentos
```

---

## Escopo do Admin no VoidShop

O painel admin gerencia:

```
Produtos
  ├── Listar produtos (com busca e filtro)
  ├── Criar produto
  ├── Editar produto (incluindo galeria de imagens)
  └── Remover produto (soft delete ou estoque = 0)

Pedidos
  ├── Listar pedidos (com filtro por status)
  ├── Ver detalhe do pedido
  └── Atualizar status do pedido

Usuários
  ├── Listar usuários
  └── Atualizar role/status

Configuração Visual
  ├── HeroEditor → edita slides do hero/banner
  └── HomeContentEditor → edita seções da home
```

---

## Regras de Segurança Admin

1. **Verificar role** antes de qualquer operação: `currentUser?.role === "Administrador"`
2. **Nunca expor** dados sensíveis de usuários (senhas, tokens)
3. Uploads de imagem: sempre via Supabase Storage (não base64 em banco)
4. Operações destrutivas (delete): confirmação obrigatória do usuário

---

## Padrões de UI do Admin

- Tabelas com zebra striping para legibilidade
- Badges coloridos para status de pedido:
  - `PAID` / `Confirmado` → verde
  - `PENDING` / `Pendente` → amarelo
  - `CANCELLED` / `REFUNDED` → vermelho
  - `SHIPPED` / `Despachado` → azul
  - `DELIVERED` / `Entregue` → cinza
- Modais de confirmação antes de ações destrutivas
- Toast/feedback visual após cada operação

---

## Checklist antes de entregar:

```
[ ] Verificação de role presente em todas as operações
[ ] Não alterei nenhuma view pública
[ ] Não alterei hooks compartilhados (useHomeConfig, useHeroConfig)
[ ] Feedback visual (loading, sucesso, erro) em todas as ações
[ ] Confirmação antes de delete/ações irreversíveis
```

---

## Exemplos de Tarefas Válidas Neste Modo

- "Adicionar filtro por status no painel de pedidos"
- "Permitir editar estoque de produto direto na tabela"
- "Adicionar upload de imagem no HeroEditor"
- "Melhorar layout do AdminView em tablet"

## Exemplos de Tarefas Que NÃO Pertencem Aqui

- "Melhorar UI do CatalogView" → Modo UI
- "Corrigir webhook de pagamento" → Modo CHECKOUT
- "Adicionar campo no tipo Product" → Modo TIPOS
