# VoidShop — Instruções para Agentes de IA

> Leia este arquivo **antes de qualquer tarefa**. Ele define o que você pode e não pode fazer.

---

## Estrutura do Projeto

```
VoidShop/
├── api/                    → Serverless functions (Stripe, MercadoPago, Email)
├── src/
│   ├── components/         → Componentes React (UI)
│   │   └── admin/          → Painéis administrativos
│   ├── context.tsx         → Estado global (AppContext)
│   ├── hooks/              → Hooks de dados (Supabase)
│   ├── lib/                → Utilitários (supabase.ts, routes.ts, image.ts)
│   ├── types.ts            → Tipos TypeScript globais
│   └── data.ts             → Dados estáticos
├── public/                 → Assets estáticos
└── .agents/                → Agentes especializados (leia antes de cada tarefa)
```

---

## Regra Principal

**Toda tarefa deve declarar explicitamente:**
1. Qual **modo** está sendo usado (veja abaixo)
2. Quais arquivos **serão** alterados
3. Quais arquivos **não serão** alterados

Se você não consegue listar isso antes de começar, **pare e pergunte**.

---

## Modos de Trabalho

Cada tarefa pertence a exatamente **um** modo. Leia o agente correspondente em `.agents/`.

| Modo | Arquivo do Agente | Altera |
|------|-------------------|--------|
| `UI` | `.agents/ui-guardian.md` | `src/components/`, `src/index.css` |
| `CHECKOUT` | `.agents/checkout-guardian.md` | `api/`, `src/hooks/` relacionados a pagamento |
| `DADOS` | `.agents/data-guardian.md` | `src/context.tsx`, `src/hooks/`, `src/lib/supabase.ts` |
| `ADMIN` | `.agents/admin-guardian.md` | `src/components/admin/`, `api/` admin |
| `REFACTOR` | `.agents/refactor-guardian.md` | Qualquer arquivo (sem mudar comportamento) |
| `BUG FIX` | `.agents/bugfix-guardian.md` | Apenas arquivos do bug reportado |
| `TIPOS` | `.agents/types-guardian.md` | `src/types.ts`, interfaces |

---

## Change Budget (Limite de Alteração)

Por padrão, **toda tarefa** tem este orçamento máximo:

```
Máximo de arquivos alterados: 5
Máximo por categoria:
  - 2 componentes React
  - 1 hook
  - 1 server function / api route
  - 1 arquivo de config/lib

Se precisar alterar mais que isso → pare e justifique antes de continuar.
```

---

## Checklist Obrigatório (execute antes de codar)

```
[ ] Identifiquei o MODO desta tarefa
[ ] Li o agente correspondente em .agents/
[ ] Listei os arquivos que SERÃO alterados
[ ] Listei os arquivos que NÃO serão alterados
[ ] Confirmei que estou dentro do Change Budget
[ ] Não estou cruzando áreas sem justificativa
```

---

## Stack do Projeto

- **Frontend:** React 18 + TypeScript + Vite + Tailwind CSS v4
- **Animações:** Motion (Framer Motion)
- **Estado Global:** Context API (`src/context.tsx`)
- **Banco de Dados:** Supabase (PostgreSQL + Storage)
- **Pagamentos:** Stripe + MercadoPago
- **Email:** Resend
- **Deploy:** Vercel (Serverless Functions em `api/`)

---

## Arquivos Protegidos (nunca altere sem modo explícito)

| Arquivo | Proteção |
|---------|----------|
| `src/types.ts` | Somente modo TIPOS |
| `src/context.tsx` | Somente modo DADOS |
| `src/lib/supabase.ts` | Somente modo DADOS |
| `api/stripe-webhook.ts` | Somente modo CHECKOUT |
| `api/mercadopago-webhook.ts` | Somente modo CHECKOUT |
| `vercel.json` | Somente modo INFRA |
| `vite.config.ts` | Somente modo INFRA |
| `supabase_migration*.sql` | Somente modo DADOS |

---

## Convenções de Código

- Componentes: PascalCase, um componente por arquivo
- Hooks: prefixo `use`, retornam objeto nomeado
- Funções utilitárias: camelCase em `src/lib/`
- Strings visíveis ao usuário: português (pt-BR)
- Comentários técnicos: pode ser inglês

---

*Agentes especializados: veja `.agents/` para restrições detalhadas de cada modo.*
