# Dossier technique de reprise — Fnac Pulse

## Objet et portée

Ce document facilite la lecture et la reprise du dépôt par un service informatique. Il décrit l’organisation existante ; il ne prescrit pas une nouvelle architecture et ne constitue ni un audit de sécurité, ni une certification, ni une autorisation de mise en production interne.

La passe de préparation associe une convention de formatage reproductible, une documentation de contribution et les tests existants. Les routes, identifiants persistants, règles métier et mécanismes d’autorisation ne sont pas refondus dans cette passe.

## Cartographie de l’existant

| Élément                    | Responsabilité                                        | Points d’entrée                                          |
| -------------------------- | ----------------------------------------------------- | -------------------------------------------------------- |
| Interface                  | Application React, écrans vendeur et administration   | `src/main.jsx`, `src/App.jsx`, `src/Admin.jsx`           |
| Accès cloud                | Authentification, appels API et synchronisation       | `src/cloud.js`, `src/api.js`                             |
| Règles et calculs partagés | Objectifs, calendriers, badges, éditions et podiums   | Modules dédiés dans `src/`                               |
| API cloud                  | Autorisation, validation et écritures serveur         | `worker/index.js`, `worker/firebase.js`                  |
| Traitements différés       | Notifications et travaux repris par file/cron         | Worker, `worker/podium.js`, `wrangler.toml`              |
| Notifications côté client  | Enregistrement de l’appareil et réception Firebase    | `src/cloud.js`, `src/sw-cloud.js`                        |
| Hébergement                | Compilation Vite et publication statique GitHub Pages | `scripts/build-pages.mjs`, `.github/workflows/pages.yml` |
| Mode serveur local         | Variante Express/SQLite conservée                     | `server/index.js`                                        |
| Qualité                    | Tests Node, composants React et compilation           | `tests/`, scripts npm                                    |

Le mode Express local et le mode cloud sont deux chemins existants. La validation de l’un n’établit pas à elle seule celle de l’autre.

## Principes à préserver

- Le navigateur ne fait pas autorité pour l’identité d’un vendeur ou l’autorisation d’une écriture cloud.
- Les opérations de vente conservent leurs identifiants de reprise ; une réponse incertaine ne doit pas provoquer une deuxième écriture.
- Les contrôles de concurrence et les marqueurs de génération protègent les corrections et suppressions. Ils ne sont pas du code de présentation supprimable.
- Les modèles de badges et leurs éditions ont des identifiants persistants. Les récompenses historiques restent conservées lorsque la règle évolue.
- Les remises différées et les podiums ne dépendent pas d’une application laissée ouverte.
- Le partage d’une médaille est préparé localement. Un rendu et un export allégés servent de secours ; aucune image personnelle n’est envoyée à un service de génération externe.
- L’ordre des hooks React et les effets de bord sont préservés lors d’une mise en forme.

## Configurations et secrets

`.env.example` documente des paramètres publics de compilation. La configuration Firebase Web est publique par conception ; elle ne remplace pas les contrôles d’accès.

Les clés privées, mots de passe, jetons d’administration et identifiants de comptes de service ne doivent pas être commis. Les secrets du Worker sont fournis dans son environnement de déploiement. Aucun secret ne doit être ajouté à une variable préfixée `VITE_`, car ces variables peuvent être intégrées au JavaScript livré au navigateur.

La propriété des comptes fournisseurs, les rôles d’exploitation, la rotation des secrets et la gestion des accès doivent être examinés avec la DSI avant un transfert. Le dépôt seul ne démontre pas que ces opérations ont été réalisées.

## Données et limites à examiner

- L’application manipule notamment l’identité professionnelle affichée, le rattachement au magasin/département, les ventes, objectifs, plannings et récompenses.
- Certaines opérations d’administration suppriment définitivement des données. L’application n’est pas une solution de sauvegarde ou de restauration ; définir un dispositif d’exploitation distinct avant un usage interne critique.
- La géolocalisation comporte des usages distincts : proposition locale d’un magasin et vérification volontaire de certaines présences côté serveur. Dans ce second cas, les coordonnées servent au contrôle ponctuel ; le registre applicatif conserve les jours validés, pas un historique des déplacements. Les parcours de consentement, la conservation et l’information des salariés sont à valider avec les responsables compétents.
- Le PIN vendeur à quatre chiffres et la première revendication d’un profil constituent des choix existants à évaluer selon la politique de l’entreprise. Ils ne sont pas remplacés par une authentification d’entreprise dans cette passe.
- Les quotas gratuits, les autorisations du navigateur et les services externes peuvent retarder ou empêcher une notification. Ils ne permettent pas de garantir sa réception.
- Les calendriers de ventes et les calendriers locaux des magasins n’utilisent pas nécessairement le même fuseau. Consulter `src/badge-calendar.js`, `src/podium.js` et les tests avant toute harmonisation.

## Validation technique

```sh
npm ci
npm run format:check
npm test
npm run build:pages
```

Les tests utilisent notamment des données fictives et des doubles de services. Certains contrôles d’intégration sont conditionnels ou ignorés sans leur environnement dédié. Leur nombre et leurs résultats doivent être relus à chaque exécution ; un test ignoré n’est pas un succès de recette.

Les vérifications WebKit permettent de détecter des régressions Safari, mais ne certifient pas le comportement du partage système, des notifications et de l’installation sur tous les appareils physiques.

## Liste de reprise proposée

- [ ] Examiner les choix d’authentification, d’autorisation et de rattachement des profils.
- [ ] Examiner les règles Firestore et les contrôles du Worker dans leur environnement réel.
- [ ] Revoir les dépendances et les conditions de support des versions utilisées.
- [ ] Définir propriétaires techniques, droits d’accès et procédure de gestion des secrets.
- [ ] Définir sauvegardes, restauration, supervision et procédure d’incident.
- [ ] Définir les règles de conservation et le cadre applicable aux données des salariés.
- [ ] Réaliser la recette sur les appareils, navigateurs et réseaux de l’entreprise.
- [ ] Valider les quotas, les conditions d’hébergement et les exigences de disponibilité.
- [ ] Prévoir une validation distincte pour toute migration, intégration SSO ou refonte.

## Documents complémentaires

- [Guide de contribution](../CONTRIBUTING.md)
- [Guide de déploiement](../GUIDE_DEPLOIEMENT.md)
- [README fonctionnel et historique](../README.md)
