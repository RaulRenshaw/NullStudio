# Refactor Guardian — Modo: REFACTOR

> Refatoração muda a estrutura do código, **nunca** o comportamento.

---

## Declaração de Escopo (preencha antes de cada tarefa)

```
MODO: REFACTOR
Tarefa: [descreva a refatoração]
Motivação: [por que isso precisa ser feito]

Arquivos que SERÃO alterados:
  - [lista completa]

Comportamentos que NÃO mudarão:
  - [lista o que vai continuar igual]

Testes para confirmar que nada quebrou:
  - [como você vai verificar]
```

---

## Pode Fazer ✅

```
Organização
  ├── Mover componentes para subpastas
  ├── Renomear arquivos para consistência
  └── Criar barrel exports (index.ts)

Limpeza de Código
  ├── Extrair função grande em funções menores
  ├── Remover código morto/comentado
  ├── Eliminar duplicação (DRY)
  └── Melhorar nomes de variáveis/funções internas

TypeScript
  ├── Adicionar tipos explícitos onde está implícito
  ├── Extrair interface repetida para types.ts
  └── Corrigir `any` com tipo correto

Organização de Imports
  ├── Ordenar imports
  ├── Remover imports não usados
  └── Usar alias `@/` de forma consistente
```

---

## Nunca Fazer 🚫

```
- Mudar comportamento de qualquer função
- Mudar UI ou estilos
- Mudar UX (interações, fluxos)
- Alterar lógica de negócio
- Trocar bibliotecas
- Alterar queries do Supabase
- Alterar endpoints da API
- Adicionar features "simples" enquanto está refatorando
```

**Regra de ouro:** se você mudou algo e os testes/comportamento mudou, você excedeu o escopo de refatoração.

---

## Estrutura Atual do VoidShop

```
src/components/          → Componentes React
  admin/                 → Componentes admin
src/context.tsx          → Estado global (arquivo grande — candidato à divisão)
src/hooks/               → Hooks de dados
src/lib/                 → Utilitários
src/types.ts             → Tipos (arquivo grande — candidato à divisão)
api/                     → Serverless functions
```

### Candidatos a Refatoração (quando justificado):

| Arquivo | Problema | Refatoração Sugerida |
|---------|----------|---------------------|
| `src/context.tsx` | Arquivo muito grande | Dividir em `cartContext`, `authContext`, `dataContext` |
| `src/types.ts` | Tipos misturados | Dividir em `product.types.ts`, `order.types.ts`, etc. |
| `src/components/AdminView.tsx` | Muito grande | Extrair seções para `src/components/admin/` |
| `api/stripe-webhook.ts` | Lógica misturada | Extrair helpers para `api/lib/` |

---

## Regra do Change Budget para Refactor

Refatorações têm budget ampliado, mas com mais rastreabilidade:

```
Por sessão de refatoração:
- Máximo 10 arquivos alterados
- Máximo 1 "área" do sistema por vez (não misture UI + dados na mesma refatoração)
- Cada arquivo alterado deve ter motivo documentado
```

---

## Checklist antes de entregar:

```
[ ] Comportamento externo idêntico ao antes
[ ] APIs públicas (props, funções exportadas) inalteradas
[ ] UI e estilos inalterados
[ ] Lógica de negócio inalterada
[ ] Queries/API calls inalteradas
[ ] Imports atualizados em todos os arquivos afetados
[ ] Sem código novo além do necessário para a reorganização
```

---

## Exemplos de Tarefas Válidas Neste Modo

- "Extrair lógica de carrinho do context.tsx para useCartStore"
- "Mover componentes de admin para src/components/admin/"
- "Renomear ProductCard para ProductCardItem para consistência"
- "Criar barrel export em src/components/index.ts"
- "Remover console.logs de produção"

## Exemplos de Tarefas Que NÃO São Refatoração

- "Melhorar performance das queries" → Modo DADOS
- "Deixar o código mais bonito visualmente" → Modo UI
- "Adicionar validação que estava faltando" → Modo BUG FIX ou feature nova
