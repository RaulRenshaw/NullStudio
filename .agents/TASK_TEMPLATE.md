# Template de Tarefa — VoidShop

> Copie e preencha este template **antes de iniciar qualquer tarefa com IA**.
> Isso evita que o agente altere coisas fora do escopo.

---

## Como Usar

1. Copie o bloco abaixo
2. Preencha todos os campos
3. Cole no início da conversa com o agente
4. O agente deve confirmar o escopo antes de codar

---

```
## Tarefa VoidShop

**MODO:** [UI / CHECKOUT / DADOS / ADMIN / REFACTOR / BUG FIX / TIPOS / INFRA]

**Descrição:**
[O que precisa ser feito em 1-3 frases]

**Contexto:**
[Informações relevantes: o que está acontecendo, por que é necessário]

**Arquivos que PODEM ser alterados:**
- src/components/[NomeDoArquivo].tsx
- [outros arquivos]

**Arquivos que NÃO devem ser alterados:**
- src/context.tsx
- api/*
- [outros que você quer proteger]

**Critério de sucesso:**
[Como você vai saber que a tarefa foi concluída corretamente]

**Change Budget:**
- Máximo de arquivos: [número]
- Se precisar alterar mais: pare e pergunte antes
```

---

## Exemplos Preenchidos

### Exemplo 1: Bug Fix

```
## Tarefa VoidShop

MODO: BUG FIX

Descrição:
O carrinho está perdendo os itens ao navegar para outra página e voltar.

Contexto:
O usuário adiciona produtos ao carrinho, navega para o catálogo,
e ao voltar para o carrinho está vazio. Acontece no mobile e desktop.

Arquivos que PODEM ser alterados:
- src/context.tsx (apenas a parte do carrinho)

Arquivos que NÃO devem ser alterados:
- src/components/CartView.tsx
- src/components/Header.tsx
- api/*

Critério de sucesso:
Carrinho persiste ao navegar entre páginas. Não quebrou nenhum outro fluxo.

Change Budget:
- Máximo de arquivos: 1
- Se precisar alterar mais: pare e pergunte antes
```

---

### Exemplo 2: UI

```
## Tarefa VoidShop

MODO: UI

Descrição:
Melhorar o layout do CatalogView no mobile. Hoje os filtros empurham
o grid de produtos para baixo, ficando ruim em telas pequenas.

Contexto:
No mobile (375px), os filtros ficam na parte superior ocupando metade
da tela. Queremos filtros colapsáveis com um botão "Filtrar".

Arquivos que PODEM ser alterados:
- src/components/CatalogView.tsx

Arquivos que NÃO devem ser alterados:
- src/context.tsx
- src/hooks/*
- api/*

Critério de sucesso:
No mobile, filtros ficam colapsados por padrão com botão para abrir.
Lógica de filtragem 100% inalterada.

Change Budget:
- Máximo de arquivos: 1
- Se precisar alterar mais: pare e pergunte antes
```

---

### Exemplo 3: Feature Nova (múltiplos modos)

Quando uma feature toca múltiplas camadas, divida em tarefas separadas:

```
Feature: Rastreio de Pedido

Tarefa 1 — TIPOS:
  Adicionar campo trackingCode em Order

Tarefa 2 — DADOS:
  Salvar trackingCode no Supabase ao atualizar pedido

Tarefa 3 — UI:
  Exibir trackingCode na tela de pedidos do usuário

Tarefa 4 — ADMIN:
  Adicionar campo para admin inserir trackingCode
```

Cada tarefa é uma conversa separada com o agente correto.
