# Connexion FLIPZ sur Android et iOS

Google et Apple s’ouvrent dans le navigateur sécurisé du téléphone. Une fois connecté, appuyer sur **Revenir dans FLIPZ**. Le lien ne contient pas les identifiants de session : un code à usage unique et une preuve conservée dans l’app permettent de récupérer la session. Le code expire après cinq minutes.

Le mode Invité conserve sa session dans l’installation du téléphone et la reprend au lancement suivant. La progression reste enregistrée sur le serveur, comme le fonctionnement actuel du jeu ; ce n’est pas un mode entièrement local ou hors ligne. La sauvegarde Android est désactivée pour ne pas restaurer cette session après réinstallation. La suppression de l’app rend la partie inaccessible localement mais ne supprime pas les données du serveur.

## Installer la nouvelle version

1. Publier la version web pour rendre `/auth/native` accessible sur le site publié.
2. Mettre à jour le projet local depuis le dépôt connecté.
3. Exécuter `npm install`, puis `npm run build`, puis `npx cap sync`.
4. Recompiler et installer avec Android Studio ou Xcode.

Aucune adresse `localhost` supplémentaire n’est nécessaire pour ce parcours : Google et Apple reviennent d’abord sur le site publié, déjà autorisé.

## Vérification sur un vrai téléphone

- Google : se connecter, revenir dans FLIPZ, ouvrir la collection, fermer complètement l’app et vérifier la session au redémarrage.
- Apple : même parcours, y compris l’adresse e-mail masquée.
- Invité : ouvrir une carte, fermer complètement l’app, vérifier que la collection reste identique au redémarrage.
- Annuler le navigateur et réessayer ; un code réutilisé, expiré ou reçu par une autre installation ne doit pas connecter un joueur.

Les comptes Google/Apple et les navigateurs natifs doivent être vérifiés sur une version signée : une simulation dans le navigateur ne constitue pas cette vérification.

Guide Capacitor : https://lovable.dev/blog/capacitor