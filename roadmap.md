# Roadmap — Mini-jeu « Défi Plus ou Moins » + Marché Éphémère

## Noël — Présentation
- [x] Icône sapin givrée, neige partagée et givre aux bords ; présentation légère du pack avec les illustrations et la récupération inchangées. Accès depuis l’accueil et trois étapes du cadeau vérifiés à 407×794 et 1280×1800 ; pages Collection/Packs/Boutique/Profil sans débordement ni erreur, compilation réussie. Aucun cadeau réclamé pendant ces vérifications visuelles.
- [x] Balayage des portions Noël incomplètes : styles saisonniers et hauteur du calendrier restaurés, texte parasite de navigation supprimé ; entrée depuis /, cadeau ouvert jusqu’à l’écran de récupération sans réclamation, pages Collection/Packs/Boutique/Profil ouvertes sans erreur. Calendrier inspecté à 406×747 et 1280×1800 ; compilation réussie. Anciennes variantes de cadeaux et claim-advent lus, inchangés ; /index n’est pas une route déclarée. Refonte de la fenêtre cadeau et téléphone physique restent non vérifiés.
- [x] Corriger le fichier incomplet de l’entrée Noël qui bloque l’aperçu : compilation réussie et page /noel ouverte sur téléphone sans erreur ; l’entrée depuis /index n’est pas vérifiée.
- [x] Calendrier conservé sur l’image originale sapin/cadeaux ; entrée et fenêtre cadeau finalisées et vérifiées aux dimensions téléphone/ordinateur. Récompenses inchangées ; téléphone physique et livraison réelle hors vérification visuelle.

## Décisions validées
- Pièces Défi : gagnées uniquement via le mini-jeu
- Packs achetés : le joueur choisit — ouvrir tout de suite ou stocker dans un inventaire
- Cartes du mini-jeu : purement visuelles (pas ajoutées à la collection)
- Invités : accès complet comme les comptes normaux
- Le défi reste dans Packs (switch Packs / Mini-Jeu), carte centrale 3D comparée à la précédente

## Décisions prises pendant la finition (autonomes)
- Partie, solde et achats tenus par le serveur (anti-triche, synchro entre appareils, récompenses carte/pack réellement livrées)
- Les cartes du défi viennent uniquement de la collection de base (pas de cartes exclusives de booster)
- Les packs gagnés/achetés sont tirés par le serveur puis « Ouvrir maintenant / Garder dans l'inventaire »
- Jokers : on choisit la carte avant de payer

## Phase 1 — Défi finalisé et vérifié
- [ ] Prix du marché modifiables dans Catalogue Défi : stockage protégé, affichage et achat au même prix, tests et vérification réelle.
- [x] Balayage des jokers effectué : éligibilité fournie par le serveur, annulation/renouvellement et clics répétés protégés, deuxième récompense locale supprimée en fin de partie ; trio acheté après annulation/reprise, trois exemplaires choisis lus dans la collection et débit exact de 20 500 vérifié. 9 tests réussis, compilation OK ; achats terminés inchangés. Audit détaillé dans docs/joker-flow-audit.md.
- [x] Validation des jokers corrigée et déployée : index fixe par choix, 9 tests ciblés réussis ; achat réel du Coffret des Maîtres avec deux choix accepté, débit exact vérifié, achat enregistré et marché toujours visible. Le test historique des sept paliers échoue déjà car les règles contiennent dix paliers ; laissé inchangé hors périmètre.
- [x] Règles partagées étendues à vingt paliers, maximum 20 et palier final 500 000 pièces ; challenge redéployée, 19 tests ciblés réussis. Paliers 11–19 ajoutés progressivement faute de montants fournis.
- [ ] Aligner la fin de partie et la contrainte de stockage sur vingt manches : la dernière migration contient encore une limite à dix ; modification de base hors de la demande ciblée rules.ts/déploiement.
- [x] Règles et catalogue partagés client/serveur (paliers, rareté, cycle de 5 min, 100 objets avec récompenses structurées)
- [x] Catalogue : chaque objet livre exactement ce que dit sa description (bundles, doubles jokers, recharges, boucliers)
- [x] Base : portefeuille Pièces Défi, parties, achats par cycle (RLS + fonctions atomiques)
- [x] Fonction serveur du défi : état, nouvelle partie, pari, encaissement, achat (livraison cartes/packs/potions/jokers/recharges/boucliers)
- [x] Bouclier de série consommé automatiquement quand la série casserait
- [x] Scène 3D pro : table, pioche, carte précédente dans la scène, distribution / défausse, lueur de rareté, ombre
- [x] Interface du défi : paliers avec récompenses, chances affichées, raccourcis clavier, écrans de résultat, chargement/erreurs
- [x] Marché : carrés noirs élégants par type, rafraîchissement, Joker avec choix avant achat, choix ouvrir/garder pour les packs
- [x] Inventaire : les packs du défi s'ouvrent réellement
- [x] Tests (règles, cycle du marché, livraisons) + vérification navigateur téléphone/ordinateur

## Vérifications effectuées
- 13 tests de règles/catalogue/chances réussis.
- Navigateur ordinateur + téléphone : scène visible, flip, victoire, encaissement, 12 articles, aucun débordement horizontal.
- Invité non admin : gain 250/600 pièces, répétition sans double paiement, potions activées, pack acheté gardé puis ouvert (5 cartes), cartes du marché enregistrées.
- Deux cartes horaires disponibles ; troisième refusée ; bouclier consommé et série conservée.
- Appels directs de crédit et achat hors cycle refusés.

## Limites restantes
- [x] Duel avec présentation de collection (titre, description, rareté), étapes et gains au-dessus de chaque carte, choix accentués puis Conserver ; 320/360/393/430/1280 px sans débordement, vrai pari gagné puis butin conservé, aucun problème navigateur, 13 tests réussis. Fluidité sur téléphone physique non mesurable ici.
- [x] Troisième itération : ChallengeArtwork commun (original entier + duplicata flouté), badges affinés sans Mystère, espace réservé aux boosts dans le mini-jeu seulement, progression/objectif/récompenses distincts, boutons neutres « OU IDENTIQUE ». Images réelles horizontale/carrée/verticale inspectées ; 320/360/390/430/1280 px sans débordement ; victoire, défaite, flip intermédiaire, double clic = 1 pari, nouvelle référence correcte, encaissement, marché et pages principales ouverts ; 13 tests réussis. Jackpot 7/7 et égalité couverts par tests de règles, pas rejoués intégralement dans le navigateur. Mesures existantes consultées : 75 parties enregistrées sur 7 jours (comprennent les essais), 1 jackpot, 61 défaites, 11 encaissements, 2 actives ; aucune mesure fiable de rétention J1/J7 ni conclusion d’amélioration.
- [x] Audit UX approfondi : décisions neutres et sélection immédiate, raretés lisibles, duel aux proportions identiques, progression après les décisions et étapes contextualisées ; retournement 560 ms (220 ms en réduction des animations), transition automatique 900 ms. Vérifié à 320/360/390/430/1280 px sans débordement ; double clic = un seul pari, victoire, nouvelle référence conforme à la carte serveur, encaissement, défaite, marché 12 articles et retour aux packs ; aucune erreur navigateur. Les 13 tests passent, dont égalité et récompense du palier 7 ; jackpot complet non rejoué dans le navigateur.
- [x] Refonte du document : duel de cartes lisible et proportions originales, décisions turquoise/rouge, progression sobre, flip 3D avec images décodées et fin synchronisée, pièce originale portable ; vérifié à 320/393/1280 px, victoire/avance automatique/encaissement (+15), défaite, marché 12 articles, sans débordement ni erreur navigateur ; 13 tests réussis.
- [ ] Vérification sur applications Android/iOS signées : nécessite un téléphone réel ; rendu GPU, son et fluidité non mesurables ici.
- Les anciennes potions locales issues des codes/winstreak restent un chantier distinct ; les nouvelles potions du défi sont persistées et appliquées côté serveur à tous les packs.
- Les anciens packs vides créés avant cette finalisation ne sont pas convertis en récompenses gratuites : leur provenance locale ne peut pas être validée.
