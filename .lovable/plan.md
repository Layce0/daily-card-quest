# Nouveau design du Défi Plus ou Moins + Marché + pièce personnalisée

## Table de jeu (écran du défi)
- **Plus de pourcentages** sur les boutons (ni « Plus rare », ni « Moins rare ou égale »).
- **Grande carte au centre**, qui prend la majorité de l'écran. Au choix du joueur, elle se retourne avec le même retournement que l'ouverture des boosters (dos de carte → face).
- **Carte précédente en petit, en bas à gauche**, sans titre ni texte en plus (juste la miniature avec sa bordure de rareté).
- **Colonne discrète à droite de la carte**, placée en bas :
  - Gain actuel (pièce + montant)
  - Prochain gain (pièce + montant, plus pâle)
  - Bouton flèche haut « Plus rare »
  - Bouton flèche bas « Moins rare / égale »
  - Petit lien « Sécuriser »
  - Style très sobre : petite taille, fonds transparents, icônes lisibles pour comprendre sans lire.
- Le gros en-tête et l'échelle des 7 paliers sont réduits à une fine ligne de 7 points (série) en haut, pour laisser la place à la carte.
- Après une victoire : la carte révélée reste au centre, un seul bouton « Continuer » apparaît à la place des flèches.
- Téléphone (393 px) : même disposition, la carte occupe environ 70 % de la largeur, la colonne de droite reste compacte.

## Marché
- Pièces affichées en haut avec ta pièce dorée et le compte à rebours, de façon plus visible.
- Cartes d'articles plus propres : image plus grande, lueur selon la rareté, titre sur une ligne, description courte cachée derrière un appui, prix avec ta pièce.
- Articles « Épuisé » grisés, articles trop chers légèrement atténués.

## Pièce personnalisée
- Ton image de pièce dorée « F » remplace l'icône de pièce partout dans le défi, le marché, les récompenses et le badge de solde.

## Détails techniques
- Image importée en asset CDN (`src/assets/challenge-coin.png.asset.json`), composant `ChallengeCoin` réutilisable.
- `FlipStreakGame.tsx` : nouvelle grille (carte centrale + miniature absolue bas-gauche + colonne droite), suppression de `run.odds` à l'affichage, échelle compacte.
- `CardTableScene.tsx` : retournement aligné sur l'animation des boosters (rotation Y 180°, même durée/easing), carte plus grande.
- `MarketplaceView.tsx`, `MinigameBadge.tsx`, `ChallengeRewardDialog.tsx` : utilisation de `ChallengeCoin`, refonte des cartes d'articles.
- `challenge.css` : nouveaux styles via tokens sémantiques existants.
- Vérification Playwright sur 393×852 et ordinateur : victoire, défaite, encaissement, achat.
