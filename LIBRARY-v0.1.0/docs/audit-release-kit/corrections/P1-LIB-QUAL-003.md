# Correction — LIB-QUAL-003 / Playwright et E2E

- Date : 2026-11-19
- Statut initial : `open`
- Statut courant : `FIXED_PENDING_VERIFICATION`
- Environnement : build de production local, Chromium desktop et émulation mobile

## Vérifications

- `npm --workspace @library/web run test:e2e` a construit l'application Next.js 16.4.6 et généré 117 routes/pages.
- `npx playwright test --config=playwright.config.js --workers=1` : 16 tests passés, 0 échec, sur les projets `chromium` et `chromium-mobile`.
- La suite contrôle les interactions d'authentification, les écrans métier ciblés et les six largeurs 360, 390, 768, 1024, 1440 et 1920 px.
- Le contrôle de migration responsive couvre 29 routes statiques et ne détecte aucun débordement horizontal aux six largeurs.

## Corrections pendant la validation

- Le curseur de lecture au survol compensait désormais le demi-pouce du contrôle natif, afin que les extrémités affichent exactement 0 et 100.
- Le test vérifie les deux extrémités et dispose d'un délai adapté à ses captures Gull.
- Les captures de la source animée désactivent les animations pendant la capture pour éviter l'attente de stabilité non déterministe.

Un premier lancement parallèle a provoqué plusieurs timeouts; le lancement complet séquentiel a passé. Le scénario mobile du curseur a également passé seul après la stabilisation.

## Limites et clôture

La validation locale ne remplace pas l'exécution CI. Les captures source/cible sélectionnées sont conservées dans les artefacts locaux de la session; elles ne sont pas ajoutées au dépôt. Statut `FIXED_PENDING_VERIFICATION` jusqu'à confirmation CI et revue humaine des écarts visuels.
