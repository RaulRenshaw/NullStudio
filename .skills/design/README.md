# Design Skills — VoidShop

Skills de comportamento para garantir consistência de UI no VoidShop.

## Mapa das skills

| Skill                      | Quando usar                                              |
|----------------------------|----------------------------------------------------------|
| `voidshop-design-core`     | Ponto de entrada para qualquer mudança de UI/UX          |
| `voidshop-tailwind-tokens` | Corrigir cores hardcoded / auditar uso de tokens         |
| `voidshop-a11y-ui`         | Revisar foco, teclado, semântica e acessibilidade        |
| `voidshop-motion-feedback` | Adicionar ou ajustar animações, loading e toasts         |
| `glassmorphism`            | Criar componentes com efeito de vidro fosco              |

## Exemplos de uso

```
Use a skill voidshop-design-core e refatore o Header para ficar consistente com os tokens.
Use a skill voidshop-tailwind-tokens: elimine cores hardcoded desse componente.
Use a skill voidshop-a11y-ui: corrija foco e navegação por teclado nesse drawer.
Use a skill voidshop-motion-feedback: deixe as animações do toast mais discretas.
```

## Fontes de verdade do sistema

- `DESIGN.md` — tokens, paleta, tipografia, componentes canônicos
- `ANTI_PATTERNS.md` — o que nunca fazer
- `src/index.css` (`@theme`) — tokens Tailwind v4 ativos
