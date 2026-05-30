---
name: frontend-design
description: Create distinctive, production-grade frontend interfaces with high design quality. Use when building or refining web components, pages, or apps (HTML/CSS/JS/React) with bold aesthetics, purposeful layouts, motion, and accessibility. Avoid generic AI-looking output.
---

# Frontend Design

## Overview

Build memorable, functional interfaces with a clear aesthetic direction (no generic templates). Focus on strong typography, cohesive palettes, purposeful motion, semantic structure, and accessibility.

## Quick Start

- Collect intent: purpose, audience, platform constraints, framework, and delivery format.
- Decide output mode before coding:
  - `React`: stateful UI, reusable components, product features, app pages.
  - `HTML/CSS/JS`: static pages, quick prototypes, framework-agnostic output.
  - `SVG`: targeted illustration/animation only, not full app structure.
- Choose one aesthetic direction and one signature move. See `references/aesthetic-playbook.md`.
- Define tokens: fonts, palette, shadows, radii, spacing scale.
- Bind style to system variables first (avoid hardcoded theme colors):
  - `--color-bg-primary`
  - `--color-surface-primary`
  - `--color-text-primary`
  - `--color-text-secondary`
  - `--color-border-subtle`
  - `--color-accent-primary`
- Plan layout, then build semantic markup and run accessibility/responsive checks.

## Workflow

### 1) Define intent and aesthetic

- Ask for: target users, tone, content types, performance constraints.
- Pick a single memorable gesture and stick to it.
- If user input is vague, propose 2-3 directions from `references/aesthetic-playbook.md`.

### 2) Plan structure and tokens

- Establish CSS variables for palette, shadows, radii, spacing, and motion curve.
- Map variables to existing project tokens before creating new ones.
- Keep accent count to 1-2.
- For React, split into composable sections (Hero, FeatureList, Timeline, CTA Rail).
- Reference `references/implementation-patterns.md` for patterns.

### 3) Build and animate

- Use semantic headings, explicit labels, and descriptive alt text.
- Prefer Grid for macro layout and Flexbox for clusters.
- Keep motion intentional and guard with `prefers-reduced-motion`.
- Keep data-driven blocks in arrays to simplify reuse and restyling.

### 4) Polish and QA

- Responsive: preserve spacing and CTA prominence on mobile.
- Accessibility: one `h1`, heading order, focus styles, AA contrast, labeled inputs.
- Performance: avoid heavy effects on mobile, compress assets, prefer CSS-driven motion.

## Accessibility Requirements (Do Not Skip)

- WCAG AA contrast minimum (normal text >= 4.5:1).
- Every icon-only control must include `aria-label`.
- Full keyboard navigation for interactive controls.
- Reduced-motion fallback for non-essential animations.
- Form errors must be tied to their inputs.

## Reference Snippets

```css
:root {
  --bg: var(--color-bg-primary);
  --surface: var(--color-surface-primary);
  --text: var(--color-text-primary);
  --text-muted: var(--color-text-secondary);
  --border: var(--color-border-subtle);
  --accent: var(--color-accent-primary);
}

.card {
  background: var(--surface);
  color: var(--text);
  border: 1px solid var(--border);
}
```

```tsx
type CtaProps = { label: string; onClick: () => void };

export function PrimaryCta({ label, onClick }: CtaProps) {
  return (
    <button type="button" onClick={onClick} aria-label={label}>
      {label}
    </button>
  );
}
```

## References

- `references/aesthetic-playbook.md`
- `references/implementation-patterns.md`

## Assets

- `assets/vanilla-starter/`: starter HTML/CSS/JS concept for retheming via variables, fonts, and content.
