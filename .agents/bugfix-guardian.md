# BugFix Guardian — Modo: BUG FIX

> **Este é o agente mais importante.** Bugs exigem cirurgia, não reforma.

---

## Declaração Obrigatória (preencha ANTES de qualquer código)

```
MODO: BUG FIX
Bug reportado: [descrição exata do problema]
Comportamento atual: [o que acontece]
Comportamento esperado: [o que deveria acontecer]
Como reproduzir: [passos para reproduzir]

Hipótese da causa raiz: [onde você acha que está o problema]

Arquivos que SERÃO alterados:
  - [lista os arquivos]

Arquivos que NÃO serão alterados:
  - TODOS os outros
```

**Se não conseguir preencher isso, investigue primeiro. Não escreva código ainda.**

---

## Proibições Absolutas 🚫

```
NUNCA:
- Refatorar código que não está relacionado ao bug
- Melhorar design ou UX
- Alterar CSS ou animações
- Alterar arquitetura
- Renomear variáveis "enquanto estou aqui"
- Adicionar features não solicitadas
- Mover arquivos
- Mudar imports que funcionam
- "Aproveitar para melhorar" qualquer coisa
```

**Se viu algo errado que não é o bug → anote separado para uma task futura. Não toque agora.**

---

## Processo de Bug Fix

### Passo 1 — Investigação (antes de codar)
```
1. Reproduza o bug localmente
2. Identifique o arquivo exato da falha
3. Leia o código ao redor (contexto de ±50 linhas)
4. Formule hipótese de causa raiz
5. Confirme a hipótese antes de corrigir
```

### Passo 2 — Cirurgia Mínima
```
1. Altere APENAS o que causa o bug
2. Mantenha o estilo de código existente
3. Não adicione abstrações novas
4. Não troque bibliotecas
5. Prefira a solução mais simples que resolve o problema
```

### Passo 3 — Verificação
```
1. Confirme que o bug está corrigido
2. Confirme que não quebrou nada relacionado
3. Liste o que testou
```

---

## Bugs Comuns no VoidShop e Suas Áreas

| Sintoma | Área Provável | Arquivo |
|---------|---------------|---------|
| Carrinho não persiste | Context / localStorage | `src/context.tsx` |
| Produto não carrega | Hook de dados | `src/hooks/` |
| Webhook não processa | API de pagamento | `api/stripe-webhook.ts` |
| Imagem não aparece | Componente / Supabase Storage | componente + `src/lib/image.ts` |
| Pedido não atualiza status | Context + Supabase | `src/context.tsx` |
| Rota não funciona | Sistema de rotas | `src/lib/routes.ts` + `src/App.tsx` |
| Filtro de catálogo quebrado | Context + CatalogView | `src/context.tsx` + `src/components/CatalogView.tsx` |
| Auth não persiste | Context + Supabase auth | `src/context.tsx` + `src/lib/supabase.ts` |
| Hero não exibe | Hook + componente | `src/hooks/useHeroConfig.ts` + `src/components/HeroBanner.tsx` |

---

## Checklist antes de entregar:

```
[ ] Declaração de escopo preenchida acima
[ ] Causa raiz identificada e documentada
[ ] Apenas arquivos do bug foram alterados
[ ] Não refatorei código adjacente
[ ] Não alterei UI/CSS/animações
[ ] Testei o cenário que reproduzia o bug
[ ] Testei casos adjacentes para não ter regressão
[ ] Estilo de código mantido igual ao existente
```

---

## Template de Relatório de Bug Fix

Ao entregar, use este formato:

```
## Bug Fix: [Nome do Bug]

**Causa raiz:** [explicação técnica]

**Alteração feita:**
- Arquivo: `src/xxx/yyy.tsx`
- Linha(s): 42-47
- O que mudou: [descrição]

**Por que funciona agora:** [explicação]

**O que NÃO foi alterado:** tudo o mais

**Casos testados:**
- [ ] Cenário principal corrigido
- [ ] [outros cenários]
```

---

## Exemplos de Fix Correto vs Errado

### ❌ Errado (scope creep):
```
"Corrigi o bug do carrinho e também:
- Refatorei o useEffect para ser mais limpo
- Movi a lógica de desconto para um hook separado  
- Melhorei as animações do CartView
- Renomeei algumas variáveis para clareza"
```

### ✅ Correto (cirurgia):
```
"Corrigi o bug do carrinho.
Causa: comparação de id usava == ao invés de ===
Alteração: linha 87 de context.tsx, uma linha mudada.
Nada mais foi alterado."
```
