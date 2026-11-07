# Roadmap — Mini-jeu « Défi Plus ou Moins » + Marché Éphémère

## Décisions validées
- Pièces Défi : gagnées uniquement via le mini-jeu
- Packs achetés : le joueur choisit — ouvrir tout de suite ou stocker dans un inventaire
- Cartes du mini-jeu : purement visuelles (pas ajoutées à la collection)
- Invités : accès complet comme les comptes normaux

## Tâches
- [ ] Explorer le code existant (Packs.tsx, hooks booster/Halloween, edge functions, Admin.tsx)
- [ ] Migration : tables portefeuille pièces, inventaire, achats marché par cycle, images articles (admin), sessions de jeu
- [ ] Catalogue des 100 objets (src/lib/minigameShopCatalog.ts) + tirage cyclique 5 min
- [ ] Edge function `minigame` : start/guess/cashout (7 paliers), buy (stock unique/cycle), use-item (jokers, potions, sablier, bouclier), open-pack inventaire
- [ ] FlipStreakGame.tsx : arène Plus ou Moins, Stop ou Encore, écran défaite (Rejouer / Quitter)
- [ ] MarketplaceView.tsx : 12 articles, compte à rebours, carré noir par défaut, badge Épuisé
- [ ] InventoryView.tsx : objets achetés, ouvrir packs, activer potions, utiliser jokers
- [ ] CardSelectorDialog.tsx : choix de carte pour les Jokers
- [ ] Packs.tsx : switch pilule [Packs | Mini-Jeu]
- [ ] Admin.tsx : onglet « Catalogue Défi » (100 articles + upload image)
- [ ] Vérifier le build + test Playwright (jeu, achat, inventaire)
