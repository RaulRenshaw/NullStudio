---
name: voidshop-tailwind-tokens
description: >
  Disciplina de tokens no Tailwind v4 do VoidShop: cores, tipografia e regras para eliminar valores
  arbitrários do CSS. Use sempre que o usuário pedir para corrigir ou revisar uso de cores hardcoded,
  adicionar tokens novos ao @theme, garantir consistência de bordas/textos/backgrounds, ou auditar
  um componente em busca de valores fora do sistema de design.
license: MIT
metadata:
  author: VoidShop
---

# Skill: VoidShop Tailwind Tokens

## Missão
Manter o CSS previsível e auditável. Os tokens declarados em `@theme` são o contrato visual do sistema — mudanças visuais devem partir de tokens, nunca de hex solto.

## Fonte de verdade
`src/index.css` → seção `@theme`

## Regras não negociáveis

### Cores
- ❌ Proibido: `bg-[#...]`, `text-[#...]`, `border-[#...]` quando existe token equivalente.
- ✅ Correto: `bg-background`, `text-on-surface`, `border-outline`, etc.
- Se uma cor recorrente não tiver token: adicione em `@theme`, depois use via classe.

### Texto
| Uso               | Token preferencial                              |
|-------------------|-------------------------------------------------|
| Texto principal   | `text-on-surface`                               |
| Texto de suporte  | `text-on-surface-variant` ou `text-outline`     |
| Texto desabilitado| token de opacidade sobre `on-surface`           |

### Bordas
- Padrão: `outline` / `outline-variant` (com opacidade via modificador Tailwind)
- Proibido: `border-gray-*` ou hex avulso para bordas estruturais

### Opacidade
- Aceitável para estados (hover, disabled) e overlays
- Não use opacidade para criar paleta paralela que altere a percepção de contraste do texto

## Quando criar um token novo

Crie token apenas se o valor for reutilizável em **≥ 2 lugares distintos**. Para uso único, questione se o componente deveria usar um token existente com modificador.

## Saída esperada ao mexer em UI

1. Liste os tokens usados no trecho modificado
2. Aponte qualquer valor arbitrário encontrado e seu token substituto
3. Se propuser token novo, justifique com os casos de uso que o motivam
