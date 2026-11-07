# Roadmap — Mini-jeu « Défi Plus ou Moins » + Marché Éphémère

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
- [ ] Troisième itération : intégration des images de toutes proportions, badges, suppression de Mystère, hiérarchie en-tête/Luck, progression/objectif/récompenses distincts, boutons équilibrés ; vérifier gameplay et mesures existantes sans nouvelle infrastructure.
- [x] Audit UX approfondi : décisions neutres et sélection immédiate, raretés lisibles, duel aux proportions identiques, progression après les décisions et étapes contextualisées ; retournement 560 ms (220 ms en réduction des animations), transition automatique 900 ms. Vérifié à 320/360/390/430/1280 px sans débordement ; double clic = un seul pari, victoire, nouvelle référence conforme à la carte serveur, encaissement, défaite, marché 12 articles et retour aux packs ; aucune erreur navigateur. Les 13 tests passent, dont égalité et récompense du palier 7 ; jackpot complet non rejoué dans le navigateur.
- [x] Refonte du document : duel de cartes lisible et proportions originales, décisions turquoise/rouge, progression sobre, flip 3D avec images décodées et fin synchronisée, pièce originale portable ; vérifié à 320/393/1280 px, victoire/avance automatique/encaissement (+15), défaite, marché 12 articles, sans débordement ni erreur navigateur ; 13 tests réussis.
- [ ] Vérification sur applications Android/iOS signées : nécessite un téléphone réel ; rendu GPU, son et fluidité non mesurables ici.
- Les anciennes potions locales issues des codes/winstreak restent un chantier distinct ; les nouvelles potions du défi sont persistées et appliquées côté serveur à tous les packs.
- Les anciens packs vides créés avant cette finalisation ne sont pas convertis en récompenses gratuites : leur provenance locale ne peut pas être validée.
