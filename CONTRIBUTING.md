# Guide de contribution

## Prérequis

- Node.js 20 ou supérieur ; utiliser la même version majeure que l’intégration continue pour comparer les résultats.
- npm et le fichier `package-lock.json` du dépôt.
- Aucune clé privée n’est nécessaire pour lancer les tests unitaires ordinaires.

```sh
npm ci
npm run format:check
npm test
npm run build:pages
```

Le formatage est assuré par une version fixée de Prettier, exclusivement utilisée en développement. `.editorconfig` définit l’encodage, les fins de ligne et l’indentation. `npm run format` applique les conventions ; `npm run format:check` les vérifie sans réécrire les fichiers.

## Principes de modification

1. Décrire le problème et le résultat attendu avant toute modification.
2. Examiner les appels, les tests et les données concernés. Un export non référencé localement n’est pas automatiquement supprimable.
3. Séparer les changements fonctionnels, les corrections et les changements de présentation du code dans des commits distincts.
4. Ne pas changer un identifiant persistant, une route, une clé de stockage ou une édition de badge pour des raisons de style.
5. Ne pas déplacer une opération autorisée côté serveur vers le navigateur.
6. Conserver les mécanismes d’idempotence, les contrôles de concurrence et les reprises après réponse réseau incertaine.
7. Ajouter ou adapter les tests de comportement. Les assertions structurelles doivent tolérer les différences d’indentation sans perdre la condition vérifiée.
8. Ne jamais copier des comptes réels, PIN, jetons, liens d’activation ou secrets dans les tests, captures ou journaux du dépôt.

## Vérifications avant revue

- `npm run format:check`, `npm test` et `npm run build:pages` réussissent.
- Les tests ignorés sont signalés : ils ne constituent pas une validation réussie des services externes.
- Les écrans concernés sont contrôlés en clair et en sombre, sur une largeur mobile.
- Une modification du partage est essayée avec WebKit et un fichier PNG réellement généré. Un navigateur simulé ne remplace pas une recette sur appareil physique.
- Les scénarios affectés sont vérifiés : changement de profil, annulation, double appui, retour au premier plan, reconnexion et réponse réseau incertaine selon le périmètre.
- Aucune donnée de production n’a été modifiée pour réaliser la recette.

## Publication

Le workflow Pages construit et publie l’interface. Le Worker possède une procédure de déploiement distincte : publier le site ne publie pas automatiquement le serveur Cloudflare. Voir [le guide existant](GUIDE_DEPLOIEMENT.md).

Une modification des ressources de l’application nécessite une nouvelle version du cache dans `public/sw.js` et `src/sw-cloud.js`, avec adaptation de `tests/pages.test.js`. Ne pas supprimer des stockages métier ou révoquer des sessions pour forcer une mise à jour visuelle.

## Hors du périmètre d’un simple nettoyage

Les refontes d’architecture, migrations de données, changements de règles métier, modifications des dépendances d’exécution et évolutions d’authentification demandent une proposition et une validation distinctes.
