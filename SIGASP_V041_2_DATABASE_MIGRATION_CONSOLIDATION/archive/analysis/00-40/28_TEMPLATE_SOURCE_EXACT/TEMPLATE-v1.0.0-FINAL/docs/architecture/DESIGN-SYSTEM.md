# TEMPLATE Design System — Foundation

## Source

Les tokens et proportions de base sont dérivés du layout Gull sidebar-large audité.

## Layout

- Primary rail desktop: **120px**
- Secondary navigation desktop: **220px**
- Combined shell desktop: **340px**
- Primary rail mobile: **90px**
- Secondary navigation mobile: **190px**
- Topbar: **64px**

## Color

```text
primary       #663399
primary-dark  #4f2677
primary-soft  #f2eafa
background    #f8f9fb
surface       #ffffff
border        #e5e7eb
text          #1f2937
muted         #6b7280
```

## UI responsibilities

- **Tailwind:** layout, spacing, responsive composition, utility styling.
- **MUI:** accessible interactive controls, icons, theme, complex widgets.
- **CSS variables:** stable project tokens and legacy-to-template visual mapping.

## Accessibility baseline

- semantic navigation;
- `aria-current` for active routes;
- `aria-expanded` where disclosure controls exist;
- visible `:focus-visible`;
- skip link;
- keyboard-operable buttons/links;
- mobile overlay is explicitly dismissible.
