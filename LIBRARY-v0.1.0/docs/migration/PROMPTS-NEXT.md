# Prompts de reprise — migration Gull → LIBRARY

Date de préparation : 2026-10-31

Derniers lots au 2026-11-05 : MIG-086/087 couvrent la provenance layout1-4 (93, 93, 82, 93 sources); MIG-088 ajoute la direction RTL de /uikits/blank; MIG-089 actualise les preuves globales; MIG-090 complete quatre commandes de l'editeur riche; MIG-091 supprime dix marqueurs de test obsoletes; MIG-092 rend explicites les echecs de stockage local de `/todo`; MIG-093 ajoute les disclosures accessibles a `/tasks/board`; MIG-094 restaure les limites de taille et les retours de validation de `/uikits/upload`; MIG-095 separe les sept demos jsTree; MIG-096 respecte l'onglet desactive dans la vue Bootstrap et le clavier; MIG-097 isole les etats de `/uikits/lists`; MIG-098 suspend le carrousel pour le mouvement reduit et le focus. Matrice: 104 routes, 66 terminees, 38 pendantes; racine 100/102, seules index.html et landing.html restent hors des routes applicatives. Revue visuelle responsive, donnees/API et contrats metier restent selon les lots.

Utiliser un prompt à la fois. Lire `AGENTS.md`, `apps/web/AGENTS.md`, `docs/migration/REPORT.md`, `docs/migration/route-matrix.json` et les tâches concernées avant toute modification. `TEMPLATE/` est une référence en lecture seule.

## Prompt 1 — recalculer les écarts réellement ouverts

> Reprends `docs/migration/route-matrix.json` et les fiches de migration à partir des écarts `PARTIAL/BLOCKED` actuels. Le shell Gull large et compact est désormais représenté dans LIBRARY, la bascule est explicite et le navigateur authentifié a validé le clavier et six largeurs ; ne répète pas ces contrôles sans changement pertinent. Recalcule d’abord les écarts fonctionnels ouverts par source, API, données réelles et accessibilité. Choisis ensuite un seul lot autonome qui n’invente aucun contrat métier, vérifie les sources compactes/larges et historiques, implémente-le dans `apps/`, puis teste comportement, clavier/ARIA, responsive (360, 390, 768, 1024, 1440, 1920), lint et build si le serveur de développement peut être préservé. Actualise les tâches, la matrice et le rapport ; garde `PARTIAL/BLOCKED` pour les limites réelles.

## Prompt 2 — audit de couverture avant le prochain écran

> Recalcule la couverture Gull → LIBRARY à partir des sources réelles des éditions compactes et larges sous `TEMPLATE/gull/`, des alias historiques sous `TEMPLATE/apps/web/`, des manifests Gull et des pages dans `apps/web/app/`. Ne traite aucun manifeste daté comme preuve actuelle. Compare les routes, composants rendus, interactions, assets et API. Si une vue distincte manque, choisis un seul lot cohérent, utilise le prochain numéro de tâche réellement libre après inspection des fichiers existants, et migre cette vue dans `apps/` seulement après avoir documenté source→cible, états sans données réelles, interactions, validation et critères responsive/accessibilité. Si toutes les vues sont déjà représentées, ne crée pas une page générique ou un lot fictif : documente les écarts de parité ou de validation encore ouverts et poursuis leur fermeture.

## Prompt 3 — audit technique ciblé

> Audite les modifications du lot courant pour sécurité serveur, validation des entrées, accès Prisma, accessibilité, responsive et imports runtime depuis `TEMPLATE/`. Inspecte les fichiers touchés et les références Gull. Exécute lint et les tests ciblés disponibles si le travail nécessite une validation; n’annonce `PASS` que pour les commandes réellement exécutées. Corrige les défauts dans le périmètre du lot, puis actualise les documents de migration avec commandes, résultats, limites et liens vers les preuves.

## État de départ connu

- Derniers lots poursuivis : MIG-037 profil, MIG-034 loaders, MIG-033 cartes métriques/widgets, MIG-035 saisie, MIG-015/016 groupes de champs/dispositions, MIG-014/021 formulaires de base/validation, MIG-017/018 tags/assistant, MIG-038 catalogue Iconsmind distinct, MIG-028/024 boutons/chargement et MIG-029/030 alertes/modales.
- Dernier lot : MIG-039 ajoute dix écrans ApexCharts présents dans l’export HTML mais absents de la matrice précédente ; chacun a une route distincte et un état vide sans série fictive.
- MIG-040 poursuit les pages HTML chart avec Chart.js, ECharts et Toast UI ; chacun a une route distincte et un état vide.
- MIG-041 ajoute quatre écrans HTML distincts : catalogue, fiche produit, panier et checkout. Leur structure est migrée, mais aucun workflow commande/paiement n’est activé sans contrat métier.
- Couverture déclarée après MIG-041 : 73 routes, 0 en cours et 0 en attente dans la matrice ; cela ne clôt pas l’inventaire de toutes les pages HTML. Continuer le rapprochement avec les routes Angular, les écrans historiques et les autres HTML autonomes.
- MIG-041 validation : tests ciblés 8/8, suite web 140/140, lint et `git diff --check` PASS. Build production et revue visuelle/réponsive non réalisés pour les nouvelles pages ; leur statut de structure reste partiel tant que ces validations et les contrats métier manquent.
- Prochain audit : les 102 HTML Gull ont été comparés aux `source_reference` par nom exact ; 46 apparaissent directement et 56 restent à rapprocher. Ce n’est pas la preuve de 56 routes manquantes : examiner les recouvrements Angular/historiques, puis prioriser un lot seulement après classification de sections et interactions.
- MIG-042 ajoute quatre références de styles HTML (typographie, couleurs, display et flex), chacune avec une page dédiée. Tests ciblés 7/7, suite web 141/141, lint et diff-check PASS ; build et revue visuelle en attente. La matrice compte 77 routes dont 4 validation pending. Poursuivre le rapprochement des autres HTML sans créer des doublons de routes.
- MIG-043 ajoute `tabs.html` et `bootstrap-tab.html` comme deux routes séparées avec interactions locales clavier/ARIA ; tests ciblés 7/7, suite 142/142, lint et diff-check PASS. Build production et validations navigateur restent ouverts. La matrice compte 79 routes dont 6 validation pending.
- MIG-044 ajoute les références `lists.html` et `pagination.html` avec pages distinctes. Tests ciblés 7/7, suite 143/143, lint et diff-check PASS ; build et visuel pending. Poursuivre l’audit HTML/Gull ; matrice portée à 81 routes et 8 validation pending.
- MIG-045 ajoute le carrousel Gull et ses huit variantes (navigation, indicateurs, timer, pause, boucle, clavier) sans images catalogue fictives. Tests ciblés 7/7, suite 144/144, lint et diff-check PASS ; build et revue navigateur pending. Continuer le tri des HTML restants ; matrice 82 routes, 9 validation pending.
- MIG-046 ajoute deux pages toast locales (Bootstrap et Toastr), sans runtimes historiques ni livraison externe. Tests ciblés 7/7, suite 145/145, lint et diff-check PASS ; vérifier visuellement, responsive et reduced-motion ; matrice 84 routes, 11 validation pending.
- MIG-047 ajoute les variantes de menus déroulants Gull à `/uikits/dropdowns` avec divulgation native au clavier. Tests ciblés 7/7, suite courante 147/147, lint et diff-check PASS ; vérifier le responsive ; matrice 85 routes, 12 validation pending.
- MIG-048 ajoute les info-bulles Gull avec placements et triggers clavier/souris, contenu textuel sûr. Tests ciblés Tooltip/Dropdown 8/8, suite 147/147, lint et diff-check PASS ; audit navigateur restant. Matrice 86 routes, 13 validation pending.
- MIG-049 ajoute six variantes de sélection de fichiers locales, avec aperçu nettoyé et sans transfert. Tests ciblés 7/7, suite après MIG-050 149/149, lint et diff-check PASS ; API upload absente donc workflow serveur non activé. Matrice 87 routes, 14 validation pending.
- MIG-050 ajoute un parcours Gull de trois étapes en local sans runtime Hopscotch/jQuery. Tests ciblés Tour/Upload/FAQ/Pricing 8/8, suite 151/151, lint et diff-check PASS ; contrôles responsive en attente. Matrice 88 routes, 15 validation pending.
- MIG-051 ajoute l’écran FAQ avec recherche/disclosures. Les réponses restent des placeholders jusqu’à contenu approuvé. Tests FAQ/Tour/Pricing 8/8, suite 151/151, lint et diff-check PASS ; poursuivre le tri HTML. Matrice 89 routes, 16 validation pending.
- MIG-052 ajoute les cartes tarifaires Gull sans tarifs/avantages de démo et avec CTA inactifs. Tests Pricing/FAQ 8/8, suite 151/151, lint et diff-check PASS ; modèle commercial et validation responsive à définir. Matrice 90 routes, 17 validation pending.
- Validation MIG-039/040 : tests ciblés 7/7 par lot, suite web 138/138, lint et `git diff --check` PASS ; build Docker final des 69 routes sans avertissement OpenSSL et HEALTHCHECK `/api/health` PASS. Le build Next partagé a été interrompu pour préserver le `.next` du serveur de développement. Revue responsive authentifiée non effectuée.
- Contrôles exécutés lors de l’audit du 2026-10-27 : lint PASS; suite web PASS, 129/129. Après localisation des lots UI kit : tests ciblés PASS, 7/7; lint PASS.
- Après reprise MIG-015/016 : tests ciblés PASS, 4/4; lint PASS. La validation responsive antérieure est à rejouer puisque les textes visibles ont changé.
- Après reprise MIG-014/021 : tests ciblés PASS, 4/4; lint PASS. MIG-021 provient de l’export HTML et n’a pas de route Angular correspondante; responsive à rejouer après localisation.
- Après reprise MIG-017/018 : tests ciblés PASS, 4/4; lint PASS. Rejouer les contrôles visuels/clavier responsive après localisation.
- Après reprise MIG-038 : tests ciblés catalogues/alias PASS, 9/9; lint PASS. La police de glyphes n’est pas copiée sans licence identifiée ; liste Iconsmind partielle et validation visuelle à poursuivre.
- Après reprise MIG-028/024 : tests ciblés UI kit PASS, 11/11; lint PASS. Rejouer responsive après localisation.
- Contrôles globaux rejoués après MIG-028/024 : `npm.cmd test` PASS, 130/130 ; `npm.cmd run lint` PASS ; `npm.cmd run build` PASS.
- Après MIG-029/030 : tests ciblés PASS, 12/12; lint PASS. Ajouter/maintenir la validation responsive après localisation.
- MIG-031 reprend les libellés restés en anglais sur les cartes standard ; référence HTML ajoutée. Tests ciblés 3/3, suite 134/134, lint, build et `git diff --check` PASS ; revue responsive après localisation ouverte (pont CUA local indisponible).
- MIG-026/027 localisent les badges et la notation, avec virgule décimale `fr-FR` ; test ciblé 7/7, suite web 134/134, lint et build PASS. Validation responsive après localisation ouverte.
- MIG-025 localise les onglets et titres de l’accordéon ; tests ciblés 5/5, suite 134/134, lint et build PASS. Responsive visuel après modification ouvert.
- MIG-023 localise placements, contenus et commandes des panneaux contextuels ; test ciblé `ui-kit-remaining-pages.test.mjs` 10/10, suite 134/134, lint et build PASS. Validation responsive visuelle après localisation ouverte.
- Validation visuelle authentifiée : sessions locales employées pour les lots confirmés dans les tâches dédiées ; les `PARTIAL` restants concernent des contrats métier manquants ou des écarts de fonctionnalité explicitement documentés, pas l’absence de session.
- MIG-035 : l’aperçu du recadrage prend en charge le glissement au pointeur/toucher et partage sa transformation avec le PNG local 100 × 100 ; tests ciblés 7/7, suite web 131/131, lint et contrôles navigateur responsive PASS. Le cadre reste fixe et la validation métier des masques est hors scope.
- MIG-003 : les variantes large et compacte sont exposées par une bascule explicite (large par défaut) ; tests ciblés 4/4, shell authentifié validé au clavier et aux six largeurs. Les destinations Gull publiques/absentes, la parité pixel-perfect et l’audit WCAG complet restent partiels.
- MIG-006 : le déplacement d’événement est validé en navigateur via Pointer Events et PATCH HTTP 200 ; heure et durée conservées, données QA nettoyées, six largeurs sans débordement. Seul le redimensionnement reste hors périmètre.
- Changements préexistants dans l’index Git et plusieurs fichiers modifiés/non suivis : les préserver; ne pas réinitialiser, restaurer ou nettoyer l’arbre de travail.
- MIG-053 rapproche cinq références HTML de routes UI Kit déjà existantes (accordéons, badges, bordures, loaders, popover), avec un test de traçabilité. Ne pas compter cette opération comme validation visuelle. Suite complète et lint requis; poursuivre ensuite la classification des HTML restants par contenu, interactions et recouvrement avec Angular.
- MIG-054 ajoute la provenance HTML `card.metrics.html` à la route métriques déjà présente. MIG-055 couvre les variantes de `input-groups.html` sur la route existante, avec menus locaux et contrôles sans envoi ni téléversement.
- MIG-056 à MIG-062 poursuivent la provenance HTML et les variantes UI; MIG-063 migre `multi-column-forms.html`; MIG-064 ajoute des dispositions sûres de `default-form.html`; MIG-065 ajoute les dialogues natifs de `sweet.alerts.html`; MIG-066 migre les barres d’action; MIG-067 classe les HTML restants; MIG-068 restaure `/widgets/app`; MIG-069 relie `calendar-two.html` au calendrier persistant; MIG-070 ajoute `/tables/styles`; MIG-071 migre `/todo`; MIG-072 ajoute `/widgets/list`; MIG-073 crée les deux vues Task Manager en états vides; MIG-074 ajoute `/widgets/card`; MIG-075 ajoute la recherche dans les destinations; MIG-076 migre les six widgets météo; MIG-077 ajoute `/widgets/statistics`; MIG-078 migre `/editor`; MIG-079 rattache la source Font Awesome à `/icons` avec 17 équivalents Lucide partiels. Inventaire : 96/102. Matrice : 102 routes, 67 terminées, 35 en validation pendante. Suite logique : poursuivre la revue des six références racine encore non classifiées.
- Inventaire racine recalculé après MIG-079 : 96 des 102 fichiers HTML autonomes sont référencés dans la matrice; 6 restent à classifier au contenu. Les écrans dans les quatre sous-répertoires layout demeurent un inventaire distinct. Les vues Task Manager n’activent ni recherche ni opérations tant que le modèle tâche/assignation n’est pas décidé.
- MIG-080 rattache les sources blank.html et blank.sidebar.compact.html au contenu de /uikits/blank.
- MIG-081 classe index.html et landing.html comme pages marketing hors des routes applicatives LIBRARY.
- MIG-082 ajoute le shell horizontal partage dans AppShell et rattache blank.horizontal-bar.html a /uikits/blank. Validation: tests 168/168, lint, build 113 routes, diff-check PASS; visuel responsive a faire.
- MIG-083 rattache les 82/82 pages layout3 aux routes; 59 correspondances directes, 21 revues par contenu, puis /uikits/board et /uikits/tree ajoutes comme routes distinctes.
- MIG-084 cree /uikits/board avec les colonnes de source et sans cartes fictives; MIG-085 cree /uikits/tree avec disclosures locaux, sans runtime jQuery/jsTree ni requetes externes.
- Validation actuelle: tests 171/171, lint PASS, build 115 routes PASS, diff-check PASS. Statuts MIG-084/085 PARTIAL jusqu a la revue visuelle responsive. Matrice: 104 routes, 67 terminees, 37 en validation pendante; HTML racine 99/102, layout3 82/82.
Suite: auditer RTL global; effectuer la revue visuelle du shell horizontal et des nouveaux ecrans aux largeurs 360, 390, 768, 1024, 1440 et 1920.

MIG-099 (2026-11-05) ajoute l'exemple de contenu variable aux modales; revue visuelle authentifiée reste requise. Poursuivre avec le prochain écart vérifiable de migration Gull et actualiser les preuves de validation.

MIG-099: test ciblé 7/7, suite 174/174, lint et build 115 routes PASS; revue navigateur impossible sans outil installé. MIG-100 corrige les trois derniers ancrages physiques du menu shell en RTL. Poursuivre les correctifs RTL de l'interface et rechercher un environnement de revue navigateur disponible; ne déclarer aucune validation visuelle sans preuve.

MIG-101 convertit les ancrages du shell en bords logiques; les translations mobiles restent directionnelles. Valider le test ciblé, la suite, lint et build. La revue navigateur reste requise et aucun outil navigateur n'est installé ici.

MIG-102 étend les bords logiques au rail compact, aux commandes de recherche/compte et aux addons du sélecteur de fichier. Valider tests ciblés, suite, lint et build; garder la revue navigateur comme limite explicite.

MIG-103 convertit les contrôles de navigation de /forms/wizard à l’axe logique. Valider tests ciblés, suite, lint et build; continuer l’audit des widgets RTL et documenter les limites de revue navigateur.

MIG-103 validé : test 2/2, suite 174/174, lint et build 115 routes PASS; revue visuelle/clavier reste PARTIAL faute d’outil navigateur. Poursuivre l’audit des composants indépendants pour le prochain lot RTL ciblé.

MIG-104 adapte l’addon utilisateur de /forms/validation au début logique. Valider les contrôles et continuer la revue des contrôles formulaire RTL réutilisables.

MIG-104 validé : test 2/2, suite 174/174, lint et build 115 routes PASS; la revue visuelle/clavier du formulaire reste PARTIAL sans navigateur. Continuer l’audit RTL des composants et des références Gull.

MIG-105 isole l’état des sélections des démos jsTree HTML et inline data; l’événement Gull ne modifie que le premier arbre. Valider les contrôles et poursuivre le lot logique suivant des écrans distincts Gull.

MIG-106 ajoute les variantes Gull split-button et icon-only à /uikits/dropdowns. Valider le test, la suite, lint/build et continuer la comparaison des écrans à variantes distinctes.

MIG-106 validé : test ciblé 1/1, suite 174/174, lint et build 115 routes PASS. Le rendu navigateur reste PARTIAL; continuer la comparaison Gull→LIBRARY sur les variantes d’interaction UI Kit.

MIG-107 reprend les six couleurs des menus Gull. Valider le test ciblé, la suite, lint, build, puis poursuivre les variantes d’icônes de dropdown.html.

MIG-107 validé : test 1/1, suite 174/174, lint, build 115 routes, matrice JSON et diffcheck PASS. La revue navigateur reste PARTIAL; poursuivre avec les options iconifiées restantes de dropdown.html.

MIG-108 ajoute les trois options iconifiées de Gull avec équivalents Lucide et actions locales. Valider et continuer avec la prochaine variante source restante de dropdown.html.

MIG-108 validé : test 1/1, suite 174/174, lint, build 115 routes et diffcheck PASS. Le contrôle navigateur reste PARTIAL; poursuivre la comparaison des variantes dropdown Gull restantes.

MIG-109 ajoute les retraits immédiat et animé de toastr.html. Tests, lint et build PASS; revue navigateur PARTIAL. Continuer l'audit des variantes UI Kit Gull restant distinctes, en choisissant un comportement source non encore représenté.

MIG-110 rend effectif le délai de 1 000 ms de tooltip.html et annule l’ouverture en cas de sortie ou perte de focus. Contrôles automatisés PASS; revue navigateur PARTIAL. Continuer sur une interaction Gull distincte encore absente de sa cible.

MIG-111 connecte la liste Task Manager à une persistance privée par propriétaire. Migration locale, test ciblé 2/2, suite 176/176, lint, build 116 routes et diffcheck PASS; revue navigateur PARTIAL. MIG-112 migre maintenant la vue de cartes source; garder les affectations d’équipe en attente de leurs règles d’accès.

MIG-112 relie la vue de cartes Task Manager aux tâches du propriétaire; filtres status/priorité, recherche, pagination et mises à jour sont couverts. Test ciblé 3/3, suite 177/177, lint et build 116 routes PASS; navigateur PARTIAL. Continuer sur l’édition de description et vérifier les options de création Gull sans inventer d’affectations d’équipe.

MIG-113 ajoute l’édition persistée des descriptions aux vues liste et cartes Task Manager. Validation : ciblé 3/3, suite 177/177, lint, build 116 routes, matrice et diffcheck PASS; revue navigateur PARTIAL. Prochaine suite : inspecter les interactions réelles de création/suppression et les variantes layout de ces deux sources Gull; ne pas simuler d’équipe. Continuer ensuite par le premier écart vérifiable non couvert.

MIG-114 reprend le sélecteur Gull de lignes par page sur `/tasks/list` (15/25/50/75/100), alimenté par le `limit` serveur. Validation : ciblé 3/3, suite 177/177, lint, build 116 routes, matrice et diffcheck PASS; navigateur PARTIAL. Poursuivre l’audit des comportements Gull distincts; garder les comptes d’exemple et assignations fictifs hors runtime.

MIG-115 ajoute le total filtré propriétaire et la plage affichée au pied de liste, comptés dans une même transaction snapshot. Validation : ciblé 3/3, suite 177/177, lint, build 116 routes, matrice et diffcheck PASS; revue navigateur PARTIAL. Continuer l’audit des autres écrans pour trouver un écart d’interaction Gull vérifiable.

MIG-116 ajoute les périodes `Today`, `Yesterday`, `This week`, `This month` et `This year` aux cartes, appliquées à `updatedAt` en UTC et semaine ISO. Validation : ciblé 6/6, suite 179/179, lint, build 116 routes, matrice et diffcheck PASS; revue navigateur PARTIAL faute d’interface d’automatisation dans cette session. Poursuivre l’audit Gull sur le prochain écran distinct avec une interaction non couverte.

MIG-117 ajoute la suppression confirmée de chaque carte avec le DELETE propriétaire existant. Validation : ciblé 4/4, suite 179/179, lint, build 116 routes, matrice et diffcheck PASS; navigateur PARTIAL. Poursuivre sur les commandes Gull non couvertes qui ont un équivalent métier autorisé.

MIG-118 améliore le parcours Hopscotch local : focus sur l’étape courante, fermeture Échap et retour du focus au départ. Validation : ciblé 1/1, suite 179/179, lint, build 116 routes, matrice et diffcheck PASS; revue clavier/responsive PARTIAL. Continuer sur un autre écart UI sûr.

MIG-119 ajoute les annonces accessibles des changements manuels du carrousel; le timer reste silencieux. Tests ciblé 1/1, suite 179/179, lint et build 116 routes PASS. Revue lecteur d’écran/responsive PARTIAL. Continuer l’audit des interactions source restantes.
MIG-120 ajoute le parcours clavier des nœuds jsTree visibles. Test ciblé 1/1, suite 179/179, lint et build 116 routes PASS; revue navigateur clavier/responsive PARTIAL. Continuer l’audit des écarts d’interaction Gull vérifiables.
MIG-121 corrige la combinaison survol/focus des info-bulles; les contrôles ciblé 1/1, suite 179/179, lint et build 116 routes passent. Revue navigateur PARTIAL. Continuer l’audit des interactions source Gull.
MIG-122 ferme les menus déroulants sur clic extérieur/Échap avec retour du focus. Test ciblé 1/1, suite 179/179, lint et build 116 routes PASS; revue navigateur PARTIAL. Continuer l’audit Gull des interactions distinctes.
MIG-123 corrige la coexistence focus/survol dans le popover; contrôles automatisés PASS, revue navigateur PARTIAL (URL Chrome non déterminable). MIG-124 restaure le menu de la variante d’onglets Gull; ciblé 1/1, suite 179/179, lint et build 116 routes PASS; revue navigateur PARTIAL. Continuer l’audit des interactions Gull distinctes.
MIG-125 rétablit le menu d’actions des onglets Bootstrap et l’étiquette correcte du panneau sélectionné; ciblé 1/1, suite 179/179, lint, build 116, JSON et diffcheck PASS. Revue navigateur PARTIAL (URL Chrome non déterminable). Continuer l’audit des interactions source→cible.
MIG-126 rétablit l’icône `i-Home1` des tabs et pilules Gull via Lucide `Home` décoratif; ciblé 1/1, suite 179/179, lint, build 116, JSON et diffcheck PASS. Revue navigateur PARTIAL (URL Chrome non déterminable). Continuer l’audit des interactions source→cible.
MIG-127 ajoute les variantes Bootstrap Pills, Pill Icon Tabs et Adjusted Pills, avec la largeur répartie des groupes ajustés; ciblé 1/1, suite 179/179, lint, build 116, JSON et diffcheck PASS. Revue navigateur PARTIAL (URL Chrome non déterminable). Poursuivre l’audit des écrans Gull.
MIG-128 ajoute le focus initial et le parcours fléché/Home/End aux menus d’onglets Gull et Bootstrap; ciblé 1/1, suite 179/179, lint, build 116, JSON et diffcheck PASS. Revue navigateur PARTIAL (URL Chrome non déterminable). Poursuivre l’audit des migrations.
MIG-129 ajoute les glyphes Download/Gift aux deux déclencheurs de menus Bootstrap qui en ont dans Gull; ciblé 1/1, suite 179/179, lint, build 116, JSON et diffcheck PASS. Revue navigateur PARTIAL (URL Chrome non déterminable). Continuer l’audit des variantes source.
MIG-130 garde l’onglet sélectionné et son panneau ARIA lorsque le menu annonce une action séparée; ciblé 1/1, suite 179/179, lint, build 116, JSON et diffcheck PASS. Revue navigateur PARTIAL (URL Chrome non déterminable). Continuer l’audit des interactions Gull.
