---
name: glassmorphism
description: >
  Sistema de design Glassmorphism com efeito de vidro fosco, camadas translúcidas, blur sutil e bordas luminosas.
  Use sempre que o usuário pedir interfaces com glassmorphism, frosted glass, liquid glass, efeito de vidro, ou
  quiser criar UIs modernas e premium com profundidade visual. Também use ao gerar componentes de cards, modais,
  painéis ou dashboards com esse estilo.
license: MIT
metadata:
  author: typeui.sh
---

# Skill: Glassmorphism Design System

## Missão
Criar guias de design e componentes prontos para implementação usando o estilo Glassmorphism — limpo, com alto contraste, enterprise e com efeito liquid glass.

## Fundamentos Visuais

| Atributo         | Valor                                                         |
|------------------|---------------------------------------------------------------|
| Estilo           | Clean, high-contrast, bold, enterprise, liquid glass         |
| Fontes           | Principal: Plus Jakarta Sans · Mono: JetBrains Mono          |
| Pesos            | 100–900                                                       |
| Escala           | Mobile-first compacta                                         |
| Densidade        | Comfortable                                                   |

## Tokens de Cor

| Token      | Valor     |
|------------|-----------|
| primary    | `#1856FF` |
| secondary  | `#3A344E` |
| success    | `#07CA6B` |
| warning    | `#E89558` |
| danger     | `#EA2143` |
| surface    | `#FFFFFF` |
| text       | `#141414` |

## Espaçamento e Bordas
- `--rounded-sm`: 4px · `--rounded-md`: 8px
- `--spacing-sm`: 8px · `--spacing-md`: 16px

## Regras Essenciais

**Faça:**
- Use tokens semânticos em vez de valores brutos
- Mantenha hierarquia visual clara
- Defina estados de interação explicitamente (hover, focus, active, disabled, error)

**Não faça:**
- Texto com contraste baixo sobre superfícies com blur
- Espaçamento inconsistente
- Animações decorativas sem propósito
- Labels ambíguos
- Misturar metáforas visuais (ex.: glassmorphism + neumorphism)

## Acessibilidade
WCAG 2.2 AA. Navegação por teclado prioritária, estados `focus-visible` visíveis. Atenção ao contraste em superfícies translúcidas — o blur pode enganar: teste com ferramenta de contraste sobre a cor efetiva de fundo.

## Fluxo de Criação de Guia

1. Restabeleça o objetivo de design em uma frase
2. Defina tokens e fundamentos antes de regras de componente
3. Especifique anatomia, estados, variantes e comportamento de interação
4. Inclua critérios de acessibilidade testáveis
5. Adicione anti-patterns e notas de migração
6. Encerre com checklist de QA para code review

## Estrutura de Saída (guias de design)

- Contexto e objetivos
- Tokens e fundamentos
- Regras de componente (anatomia · variantes · estados · responsividade)
- Requisitos de acessibilidade com critérios testáveis
- Padrões de conteúdo e tom, com exemplos
- Anti-patterns e implementações proibidas
- Checklist de QA

## Linguagem de Regras
- **must** = regra não negociável
- **should** = recomendação
- Cada regra de "faça" deve ter ao menos um contra-exemplo concreto de "não faça"
- Novos padrões devem incluir guia de migração para componentes existentes
