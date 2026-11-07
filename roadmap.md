# Roadmap — Mini-jeu « Défi Plus ou Moins » + Marché Éphémère

## Décisions validées
- Pièces Défi : gagnées uniquement via le mini-jeu
- Packs achetés : le joueur choisit — ouvrir tout de suite ou stocker dans un inventaire
- Cartes du mini-jeu : purement visuelles (pas ajoutées à la collection)
- Invités : accès complet comme les comptes normaux

## Tâches
- [x] Refaire la table du mini-jeu avec carte centrale 3D et référence précédente
- [x] Harmoniser les écrans de résultat, le marché et le switch Packs / Mini-jeu
- [x] Retirer le mini-jeu de la navigation principale et vérifier téléphone / ordinateur (partie connectée, encaissement +15, 12 articles)
- [x] Explorer le code existant (Packs.tsx, hooks booster/Halloween, edge functions, Admin.tsx)
- [x] Migration : table market_item_images (images admin des 100 articles)
- [x] Catalogue des 100 objets (src/lib/minigameShopCatalog.ts) + tirage cyclique 5 min (existait déjà)
- [x] FlipStreakGame.tsx : arène Plus ou Moins, Stop ou Encore, écran défaite (existait, erreurs TS corrigées)
- [x] MarketplaceView.tsx : 12 articles, compte à rebours, carré noir, badge Épuisé (existait)
- [x] Inventaire (useInventory) : packs et potions stockés, ouvrables plus tard (existait)
- [x] CardSelectorDialog.tsx : choix de carte pour les Jokers (existait, erreur TS corrigée)
- [x] Packs.tsx : switch pilule [Packs | Mini-Jeu] (?tab=jeu)
- [x] Admin.tsx : onglet « Catalogue Défi » (100 articles + upload image)
- [x] Store partagé useMinigame (solde/achats synchronisés entre composants)
- [x] Vérifier le build + test Playwright (jeu, cashout +15, achat -120, badge synchro, admin 100 lignes)

## Reste éventuel (non demandé)
- Pièces/achats en localStorage (invités OK, mais non synchronisés entre appareils et contournables) — passer par une edge function si un jour les pièces ont une valeur réelle
