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

## Phase 1 — Finition production (en cours)
- [ ] Règles et catalogue partagés client/serveur (paliers, rareté, cycle de 5 min, 100 objets avec récompenses structurées)
- [ ] Catalogue : chaque objet livre exactement ce que dit sa description (bundles, doubles jokers, recharges, boucliers)
- [ ] Base : portefeuille Pièces Défi, parties, achats par cycle (RLS + fonctions atomiques)
- [ ] Fonction serveur du défi : état, nouvelle partie, pari, encaissement, achat (livraison cartes/packs/potions/jokers/recharges/boucliers)
- [ ] Bouclier de série consommé automatiquement quand la série casserait
- [ ] Scène 3D pro : table, pioche, carte précédente dans la scène, distribution / défausse, lueur de rareté, ombre
- [ ] Interface du défi : paliers avec récompenses, chances affichées, raccourcis clavier, écrans de résultat, chargement/erreurs
- [ ] Marché : carrés noirs élégants par type, rafraîchissement, Joker avec choix avant achat, choix ouvrir/garder pour les packs
- [ ] Inventaire : les packs du défi s'ouvrent réellement
- [ ] Tests (règles, cycle du marché, livraisons) + vérification navigateur téléphone/ordinateur

## Phase 2 — Ensuite
- [ ] Potions locales réellement appliquées aux tirages côté serveur (problème existant dans toute l'app : les potions stockées sur le téléphone ne sont pas lues par le serveur ; +10 %/+15 % tombent hors des tables de probabilité)
- [ ] Vérifier la carte de l'heure pour un compte non admin (l'ajout à la collection passe par le téléphone et peut être refusé par le serveur)
- [ ] Vérifier sur appareils Android/iOS signés
