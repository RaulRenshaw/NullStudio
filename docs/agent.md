# AGENT.md - Operacao do Projeto VOID

Este documento e a fonte de verdade para qualquer agente atuando neste repositorio.
Objetivo: manter consistencia de marca, foco em conversao e qualidade tecnica.

## 1. Visao do Negocio

VOID e um ecommerce de tecnologia premium.
Prioridade absoluta: vender com confianca e sem friccao.

Principios:
- Checkout sempre funcional
- Credibilidade visual e tecnica
- Performance real em mobile
- Operacao segura de pagamentos e dados

## 2. Objetivos da Marca

Sensacao desejada:
- Limpa
- Moderna
- Tecnologica
- Confiavel

Referencias:
- Apple: simplicidade
- Nothing: personalidade com controle
- Logitech G: produto em destaque

Evitar:
- Neon exagerado
- Cyberpunk caricato
- Visual gamer infantil
- Excesso de blur

Regra de ouro: o resultado deve parecer uma empresa madura, com padrao high-end.

## 3. Diretrizes de Design

Tema principal: Dark Mode

### 3.1 Tokens base (obrigatorio)

- Background: `#0A0F14`
- Card: `#111827`
- Border: `rgba(255,255,255,0.08)`
- Texto principal: `#FFFFFF`
- Texto secundario: `#9CA3AF`
- Primary: `#22C55E`
- Hover Primary: `#16A34A`

Aplicacao:
- Nao usar cor arbitraria se houver token equivalente.
- Preferir tokens em `src/index.css` e classes utilitarias padronizadas.
- Contraste sempre legivel sem depender de glow.

### 3.2 Comportamento visual

- CTA principal visivel e claro em cada tela critica.
- Cards com hierarquia limpa e sem excesso de efeitos.
- Tipografia objetiva, sem excesso de uppercase longo.
- Icones com funcao clara (usar `lucide-react` quando aplicavel).

## 4. Regras de UX

Toda pagina de produto deve:
- Mostrar CTA acima da dobra
- Mostrar frete antes da descricao
- Mostrar parcelamento proximo do preco
- Ter prova social visivel
- Ter garantia visivel

Regra critica:
- Nunca esconder o botao Comprar.

## 5. Sistema de Conversao

Ordem de prioridade:
1. Checkout funcionando
2. Performance mobile
3. CTA
4. Imagens
5. Animacoes

Regra de conflito:
- Se houver conflito entre estetica e conversao, escolher conversao.

## 6. Arquitetura

Estrutura alvo:

```txt
src/
  components/
    ui/
    product/
    cart/
    checkout/
  pages/
  hooks/
  lib/
  types/
  context/
```

Estado atual:
- Projeto ja possui `src/components`, `src/hooks`, `src/lib`, `src/types` e `src/context.tsx`.
- Evoluir gradualmente para estrutura por dominio sem quebrar fluxo atual.

Regras de implementacao:
- Nao criar componente acima de 300 linhas.
- Extrair hooks quando houver:
  - logica repetida
  - chamadas de API
  - estado complexo
- Preferir mudancas pequenas e incrementais.

## 7. Supabase

Regras obrigatorias:
- Sempre usar RLS
- Nunca usar `service_role` no frontend
- Policies obrigatorias para tabelas novas
- Storage privado por padrao

Boas praticas operacionais:
- Mudanca de schema sempre por nova migracao SQL (nao reescrever migracao antiga).
- Validar impacto em auth, admin e checkout apos alteracoes de banco.

## 8. Pagamentos

Gateways atuais no projeto:
- Stripe
- Mercado Pago
- AbacatePay

Fluxo oficial:

Produto
-> Carrinho
-> Checkout
-> Gateway
-> Webhook
-> Order Paid

Regras criticas:
- Nunca confiar no frontend para confirmar pagamento.
- Toda confirmacao de pagamento vem do webhook.
- Validar assinatura e idempotencia dos webhooks.
- Tratar timeout/falha sem perder rastreabilidade da ordem.

## 9. Performance

Metas:
- LCP < 2.5s
- CLS < 0.1

Obrigatorio:
- Imagens em WebP quando possivel
- Lazy loading
- Compressao de upload/processamento de imagem
- Code splitting
- Memoizacao em listas grandes

Diretriz de entrega:
- Nao aprovar melhoria visual que degrade mobile sem ganho de conversao.

## 10. SEO

Minimo obrigatorio por pagina publica:
- `<title>` unico e descritivo
- `meta description` objetiva
- Hierarquia de heading correta (`h1` unico, subtitulos coerentes)
- Open Graph/Twitter cards para compartilhamento
- URL limpa e sem parametros desnecessarios indexaveis

No ecommerce:
- Priorizar indexacao de paginas de categoria/produto
- Evitar conteudo duplicado entre variações de produto

## 11. Checklist Obrigatorio por Alteracao

Antes de finalizar qualquer task:
- [ ] Build funciona
- [ ] Lint funciona
- [ ] Mobile funciona
- [ ] Desktop funciona
- [ ] Nao quebra checkout
- [ ] Nao quebra auth
- [ ] Nao quebra admin

Comandos minimos:
- `npm run lint`
- `npm run build`

## 12. Anti Patterns

Nao fazer:
- Alterar confirmacao de pagamento para depender do frontend
- Introduzir `service_role` em codigo cliente
- Esconder CTA primario abaixo da dobra em pagina de produto
- Usar cores fora do sistema sem justificativa real
- Criar componente monolitico > 300 linhas sem necessidade
- Introduzir animacao pesada que prejudique performance mobile

Referencias internas:
- `DESIGN.md`
- `ANTI_PATTERNS.md`

## 13. Fluxos Criticos

Fluxos que nao podem regredir:
1. Navegacao Home -> Catalogo -> Produto -> Carrinho -> Checkout
2. Checkout por gateway ate confirmacao via webhook
3. Login/Auth e acesso de perfil
4. Painel admin e edicao de configuracoes principais

Para qualquer mudanca nesses fluxos:
- testar manualmente ponta a ponta
- validar estados de erro e retry

## 14. Roadmap Tecnico (Evolucao)

Curto prazo:
1. Consolidar estrutura `components/{ui,product,cart,checkout}`
2. Padronizar tokens de cor no frontend inteiro
3. Auditar webhooks para idempotencia e logging

Medio prazo:
1. Cobertura de testes para fluxos criticos de checkout/auth
2. Observabilidade de pagamentos e funil de conversao
3. Hardening de policies e storage no Supabase

Longo prazo:
1. Otimizacao continua de Core Web Vitals em mobile
2. Refino de SEO tecnico para catalogo e produto
3. Evolucao do design system com governanca de componentes

## 15. Forma de Trabalho do Agente

Ordem recomendada por tarefa:
1. Entender impacto em conversao, checkout e seguranca
2. Implementar menor mudanca possivel
3. Validar checklist obrigatorio
4. Reportar o que mudou, risco residual e proximos passos

Regra final:
- Decisao tecnica deve proteger receita, confianca e estabilidade operacional.

## Skills obrigatorias

Antes de executar qualquer tarefa, leia:

- `docs/agent.md` (este arquivo)
- `docs/ANTI_PATTERNS.md`
- `.ai/skills/voidshop-master/SKILL.md`
- `.ai/skills/void-brand/SKILL.md`
- `.ai/skills/void-conversion/SKILL.md`
- `.ai/skills/void-product-page/SKILL.md`
- `.ai/skills/void-checkout/SKILL.md`
- `.ai/skills/void-performance/SKILL.md`

Use essas skills como regra de decisao.

Selecao de skills:
- A selecao deve ser automatica conforme a necessidade da tarefa.
- Sempre iniciar por `voidshop-master`, `void-brand` e `void-conversion`.
- Adicionar skills especificas por contexto (checkout, produto, SEO, ads, animacao, a11y, tokens, performance).

## Skills disponiveis

Use `.ai/skills/svg-animations/SKILL.md` quando a tarefa envolver:

- animacoes SVG
- motion no hero
- truck reveal
- particulas
- transicoes de carrossel
- microinteracoes premium

Use `.ai/skills/optional/glassmorphism/SKILL.md` apenas quando pedido explicitamente.
Nao aplicar glassmorphism como padrao visual da VOID.
