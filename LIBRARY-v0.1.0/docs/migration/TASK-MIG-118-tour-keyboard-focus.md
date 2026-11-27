# MIG-118 - clavier et focus du parcours Gull

## Correspondance

- Source : `TEMPLATE/gull/html/src/tour.html`, démonstration Hopscotch « Take a tour » et définition de steps avec cibles.
- Cible : `/uikits/tour`, `apps/web/components/uikit/TourShowcase.jsx`.
- Route protégée : `apps/web/app/(protected)/uikits/tour/page.js`.

## Changement

- Au démarrage et à chaque étape, le focus clavier rejoint la carte active du parcours.
- Échap ferme le parcours et le focus revient au bouton de démarrage.
- Les raccourcis clavier sont nettoyés au changement d’étape et au démontage; le parcours reste local, sans runtime Hopscotch ni donnée métier.

## Validation

- Test ciblé : 1/1 PASS.
- Suite complète : 179/179 PASS; ESLint : PASS.
- Build Next.js : PASS, 116 routes. Matrice JSON et `git diff --check` : PASS (avertissements LF/CRLF uniquement).
- Vérification clavier et responsive dans le navigateur : en attente.

## Limites

- Cette amélioration rend le parcours local pilotable au clavier; le surlignage/positionnement flottant pixel-perfect de Hopscotch n’est pas revendiqué.
