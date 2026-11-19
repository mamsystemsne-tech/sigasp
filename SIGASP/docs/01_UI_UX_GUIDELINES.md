# UI/UX Guidelines — SIGASP Enterprise V1

Version: 1.0
Date: 2026-06-29
Statut: Référence officielle UX/UI

## 1. Philosophie

SIGASP est un ERP de production, pas un site vitrine. L'expérience utilisateur doit privilégier :

- vitesse d'exécution ;
- lisibilité immédiate ;
- réduction des erreurs ;
- efficacité opérationnelle ;
- confort visuel sur de longues sessions.

L'utilisateur principal peut être :

- un logisticien ;
- un pharmacien ;
- un comptable ;
- un chef de programme ;
- un directeur ;
- un bailleur.

## 2. Principes UX

1. Ne jamais cacher une information importante.
2. Une action critique doit être visible immédiatement.
3. Moins de clics : objectif de 3 clics maximum pour une action majeure.
4. Toujours afficher le contexte courant.
5. Ne jamais perdre les données utilisateur : autosave et brouillon.
6. Informer immédiatement : chargement, succès, erreur, sync, conflit, validation.
7. Responsive : desktop, laptop, tablette, mobile.
8. Navigation clavier complète.
9. Dark mode obligatoire.
10. Accessibilité WCAG 2.2 AA.
11. Performance : réponse perçue < 100 ms en cache, chargement progressif sinon.
12. Cohérence globale : une table, un formulaire et un workflow doivent toujours fonctionner de la même manière.

## 3. Design Tokens

Toutes les valeurs visuelles doivent provenir d'un système unique :

- couleurs ;
- typographie ;
- espacements ;
- rayons ;
- ombres ;
- icônes ;
- animations ;
- z-index ;
- tailles ;
- breakpoints.

Aucune valeur codée en dur dans les composants.

## 4. Typographie

Police principale : Roboto.
Fallback : Inter.

Hiérarchie recommandée :

- Display
- H1
- H2
- H3
- Title
- Subtitle
- Body
- Small
- Caption

## 5. Espacement

Utiliser uniquement une échelle basée sur 4 px :

- 4
- 8
- 12
- 16
- 24
- 32
- 48
- 64
- 96

Éviter toute valeur arbitraire non multiple de 4.

## 6. Couleurs métier

Palette de base :

- Primary
- Secondary
- Success
- Warning
- Error
- Info

Couleurs métier :

- Procurement : bleu
- Warehouse : vert
- Finance : bleu marine
- Accounting : violet
- Pharmacy : turquoise
- Sales : orange
- CRM : bleu clair
- Compliance : rouge
- Programs : indigo
- Analytics : jaune

## 7. Icônes

Utiliser une seule bibliothèque iconographique dans tout le système, idéalement Material Symbols ou Lucide.

## 8. Boutons

Quatre types de boutons seulement :

- Primary
- Secondary
- Outlined
- Text

## 9. Formulaires

Tous les formulaires utilisent un composant unique et cohérent :

- validation en temps réel ;
- autosave ;
- sections repliables ;
- aide contextuelle ;
- raccourcis clavier ;
- indicateur des champs obligatoires ;
- historique des modifications ;
- workflow et commentaires ;
- pièces jointes.

## 10. Tables

Les tables sont un cœur fonctionnel de SIGASP. Le composant central doit être un DataGrid enterprise avec :

- recherche ;
- tri ;
- filtres avancés ;
- colonnes configurables ;
- export ;
- import ;
- pagination ;
- virtualisation ;
- sélection multiple ;
- actions de masse ;
- mode compact ;
- états vides et de chargement.

## 11. Dashboards

Tous les dashboards doivent suivre la même structure :

1. Header
2. Filtres
3. KPIs
4. Graphiques
5. Alertes
6. Actions rapides
7. Tableaux / listes

## 12. États

Chaque écran doit gérer explicitement :

- Loading
- Empty
- Success
- Error
- Offline
- Syncing
- Conflict
- Draft
- Validation

## 13. Accessibilité

Objectif : conformité WCAG 2.2 AA.

Exigences minimales :

- contraste suffisant ;
- focus visible ;
- navigation clavier complète ;
- libellés explicites ;
- compatibilité lecteur d'écran ;
- pas d'information transmise uniquement par la couleur.

## 14. Performances

Pour des environnements à connectivité limitée :

- chargement progressif ;
- virtualisation des listes longues ;
- pagination côté serveur ;
- cache intelligent ;
- préchargement des écrans fréquents ;
- mode hors ligne avec indicateurs de sync.
