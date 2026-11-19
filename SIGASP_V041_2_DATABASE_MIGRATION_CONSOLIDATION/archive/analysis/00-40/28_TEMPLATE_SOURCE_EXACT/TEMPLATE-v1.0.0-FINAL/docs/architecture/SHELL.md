# TEMPLATE App Shell

```text
┌──────────────┬──────────────────────┬───────────────────────────────┐
│              │                      │                               │
│ primary rail │ secondary navigation │ Topbar                        │
│    120px     │       220px          ├───────────────────────────────┤
│              │                      │ Main content                  │
│ Gull icons   │ contextual children  │                               │
│              │                      │                               │
└──────────────┴──────────────────────┴───────────────────────────────┘
```

Desktop content offset: `340px`.

Mobile keeps the Gull large-sidebar proportion at `90px + 190px` inside a controlled drawer.

Main components:

- `AppShell`
- `Sidebar`
- `Topbar`
- `AppProviders`
- `navigation.js`
- `design-tokens.js`

## SSR et hydratation

`AppProviders` conserve le `ThemeProvider` MUI, tandis que le reset global est
defini dans `apps/web/app/globals.css`. `CssBaseline` n'est pas monte dans le
provider : son injection de styles cote client creait un markup different du
HTML SSR et provoquait un avertissement d'hydratation.
