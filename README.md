# Ma table ballistique — Backend

NestJS · TypeORM · PostgreSQL · Keycloak

API de gestion des catalogues, des stocks de munitions, des configurations et des séances de tir. Chaque configuration possède son compteur de coups. Le [frontend](https://github.com/Nikotiine/f_mtb) fournit l'interface utilisateur.

---

## Français

### Versionnement automatique

Lorsqu'une pull request vers `main` est fusionnée depuis une branche `feat/`, la version mineure est incrémentée et le correctif remis à zéro (`0.1.2` → `0.2.0`). Depuis une branche `fix/`, seule la version du correctif est incrémentée (`0.1.2` → `0.1.3`). Les autres branches ne modifient pas la version. Le workflow met à jour `package.json` et `package-lock.json` dans un commit sur `main` ; relancer le workflow pour une même pull request ne crée pas de deuxième incrément.

Dans les paramètres GitHub du dépôt, les workflows doivent être autorisés à écrire dans le contenu du dépôt et les règles de protection de `main` doivent autoriser ce commit. Sinon, le workflow échouera et devra être relancé après correction des permissions.

Le workflow doit déjà être présent sur la branche par défaut avant la fermeture de la pull request ; sa propre pull request d'installation ne sera donc pas nécessairement versionnée automatiquement. Si plusieurs pull requests sont fusionnées presque simultanément, les incréments sont tous appliqués, mais leur ordre peut différer de l'ordre des fusions.

### Avant de commencer

Installer [Node.js](https://nodejs.org/) (`^22.18.0` ou `>=24.12.0` pour être également compatible avec le frontend), npm, [Docker Desktop](https://www.docker.com/products/docker-desktop/) et Git. Démarrer Docker Desktop.

Ouvrir un terminal **dans le dossier du backend**, celui qui contient `package.json` et `docker-compose.yml`. Toutes les commandes ci-dessous s'exécutent depuis ce dossier. Si le projet est déjà installé, passer à [Démarrage quotidien](#démarrage-quotidien).

### Première installation

1. Si nécessaire, récupérer le projet et entrer dans son dossier :

   ```sh
   git clone https://github.com/Nikotiine/b_mtb.git
   cd b_mtb
   npm install
   ```

   Si le dossier existe déjà, ouvrir un terminal dans ce dossier et exécuter seulement `npm install`.

2. Créer un fichier `.env` à la racine du backend. Exemple **local uniquement** : remplacer les valeurs `A_REMPLACER` par ses propres mots de passe, sans espaces.

   ```dotenv
   DB_HOST=localhost
   DB_PORT=5432
   APP_DB_NAME=mtb
   APP_DB_USER=mtb_user
   APP_DB_PASSWORD=A_REMPLACER
   KC_DB_NAME=keycloak
   KC_DB_USER=keycloak_user
   KC_DB_PASSWORD=A_REMPLACER
   KC_ADMIN_USER=admin
   KC_ADMIN_PASSWORD=A_REMPLACER
   PORT=3000
   ```

   Ne pas partager ni publier ce fichier. Docker conserve les bases dans des volumes : modifier les identifiants dans `.env` après leur création ne change pas automatiquement ceux déjà enregistrés.

3. Démarrer PostgreSQL et Keycloak, puis vérifier leur état :

   ```sh
   docker compose up -d
   docker compose ps
   ```

   Attendre que les deux services PostgreSQL soient prêts. Au premier démarrage, Docker crée automatiquement la base applicative indiquée par `APP_DB_NAME`.

4. Créer les tables et charger les données initiales :

   ```sh
   npm run migration:run
   npm run seed:run
   ```

   Les **migrations** créent ou modifient les tables. Les **seeds** ajoutent des données de catalogue initiales. Lancer `seed:run` une seule fois sur une base vide : les seeds ne sont pas suivis et un second lancement peut échouer sur des doublons.

5. Configurer Keycloak sur [http://localhost:8080](http://localhost:8080) avec les identifiants `KC_ADMIN_USER` et `KC_ADMIN_PASSWORD` du `.env` :
   - créer le realm `ma-table-balistique` ;
   - créer le client `ma_table_balistique_public`, avec l'authentification client désactivée et le flux standard activé ;
   - autoriser `http://localhost:5173/*` comme URI de redirection et `http://localhost:5173` comme origine web ;
   - créer un utilisateur et lui définir un mot de passe.

   Le realm et le client ne sont pas créés automatiquement. Si Vite utilise un autre port, adapter les URL autorisées. Le backend attend l'émetteur `http://localhost:8080/realms/ma-table-balistique`.

6. Démarrer l'API :

   ```sh
   npm run dev
   ```

   Laisser ce terminal ouvert. L'API et Swagger sont disponibles sur [http://localhost:3000/api](http://localhost:3000/api). Pour arrêter l'API, appuyer sur `Ctrl+C`. Installer et lancer ensuite le [frontend](https://github.com/Nikotiine/f_mtb).

### Démarrage quotidien

Dans le dossier backend, après avoir ouvert Docker Desktop :

```sh
docker compose up -d
npm run migration:run
npm run dev
```

Le deuxième ordre applique les migrations en attente. Il n'est pas nécessaire de rejouer les seeds à chaque démarrage.

### Commandes de développement

Les scripts `npm` suivants sont définis dans `package.json`. `npm run format` modifie les fichiers pour les formater.

| Commande | Effet |
|---|---|
| `npm run dev` | Démarre l'API et la recharge après modification du code. |
| `npm run start:dev` | Alias de `dev`. |
| `npm start` | Démarre l'API sans rechargement automatique. |
| `npm run start:debug` | Démarre en mode débogage avec rechargement. |
| `npm run build` | Compile le code dans `dist/`. |
| `npm run start:prod` | Démarre le code compilé ; lancer `npm run build` avant. |
| `npm run lint` | Vérifie la qualité du code. |
| `npm run format` | Formate les fichiers source et de test. |
| `npm test` | Exécute les tests unitaires une fois. |
| `npm run test:watch` | Relance les tests lors des modifications. |
| `npm run test:cov` | Exécute les tests avec couverture. |
| `npm run test:debug` | Lance les tests avec débogueur. |
| `npm run test:e2e` | Exécute les tests de bout en bout. |
| `npm run deploy` | Lance le déploiement NestJS ; nécessite une configuration de déploiement adaptée. |

Pour un fichier de test précis :

```sh
npx vitest run src/ammunition/ammunition.service.spec.ts
```

### Base de données, migrations et seeds

**Avant toute commande ci-dessous**, vérifier que `.env` pointe vers la bonne base locale et que Docker est démarré. Les commandes de base compilent d'abord le projet. La configuration TypeORM peut appliquer les migrations en attente lors de son initialisation.

| Commande | Effet |
|---|---|
| `npm run migration:run` | Applique les migrations en attente ; `npm run mi:run` est un alias. |
| `npm run migration:generate` | Génère une migration depuis les différences entre entités et base ; `npm run mi:gen` est un alias. Relire le fichier généré avant de l'appliquer. |
| `npm run migration:create` | Crée une migration vide à remplir manuellement. |
| `npm run migration:revert` | Annule la dernière migration ; peut modifier ou supprimer des données. Certaines migrations refusent l'annulation pour éviter une perte. |
| `npm run seed:run` | Ajoute les données initiales, à lancer sur une base vide. |
| `npm run db:create` | Crée la base applicative si elle n'existe pas ; Docker la crée déjà au premier démarrage. |
| `npm run typeorm -- <commande>` | Exécute une commande TypeORM après compilation. |
| `npm run typeorm:path-config -- <commande>` | Exécute TypeORM avec le fichier de configuration du projet après compilation. |

**Attention : les commandes suivantes effacent les données de la base applicative ciblée**, y compris les configurations, séances et stocks. Ne jamais les utiliser sur une base contenant des données à conserver ou sur une base de production.

| Commande | Effet destructif |
|---|---|
| `npm run seed:truncate` | Vide les tables applicatives et réinitialise leurs identifiants ; ne recharge aucune donnée. |
| `npm run seed:refresh` | Vide les tables puis rejoue les seeds. |
| `npm run seed:re` | Alias de `seed:refresh`. |
| `npm run db:drop` | Supprime toute la base applicative. |

Pour **vider les données de test et remettre les catalogues**, sans supprimer les tables, arrêter l'API (`Ctrl+C`), puis :

```sh
npm run seed:re
```

Pour **supprimer puis recréer entièrement la base applicative locale**, arrêter d'abord l'API et vérifier à nouveau `.env`. Cette procédure est irréversible :

```sh
npm run db:drop
npm run db:create
npm run migration:run
npm run seed:run
```

Ces commandes ciblent la base applicative, pas la base Keycloak, si `APP_DB_NAME` et `KC_DB_NAME` sont distincts. `seed:truncate` utilise des privilèges PostgreSQL élevés ; l'utilisateur créé par le conteneur PostgreSQL local convient.

### Docker

```sh
docker compose ps          # État des services
docker compose logs -f     # Journaux ; Ctrl+C pour quitter
docker compose down        # Arrête les conteneurs, conserve les volumes et données
```

Ne pas ajouter `-v` à `docker compose down` si les données doivent être conservées : cette option supprime les volumes des deux bases, y compris Keycloak.

---

## English

The backend provides the API for catalogues, ammunition stocks, weapon/optic setups, shot counts and shooting sessions. The [frontend](https://github.com/Nikotiine/f_mtb) provides the UI.

### Setup

Install Node.js `^22.18.0` or `>=24.12.0`, npm, Docker Desktop and Git. Run commands from the backend directory.

1. Install dependencies with `npm install`. Create `.env` using the example in the French section, replacing the passwords. Do not share or commit it.
2. Run `docker compose up -d`, wait for PostgreSQL, then run `npm run migration:run` and `npm run seed:run`. Run seeds only once on an empty database.
3. Configure Keycloak at `http://localhost:8080`: create realm `ma-table-balistique`, public client `ma_table_balistique_public` with the standard flow enabled, and a user. Allow redirect URI `http://localhost:5173/*` and web origin `http://localhost:5173`. The realm is not created automatically.
4. Run `npm run dev`. Open Swagger at `http://localhost:3000/api`. Press `Ctrl+C` to stop the API.

### Commands and data safety

The tables above list all development, test, database and migration scripts. Start services with `docker compose up -d` and stop them without deleting data using `docker compose down`.

**Destructive:** `seed:truncate` deletes application table data; `seed:refresh` and `seed:re` delete it and reload seeds; `db:drop` deletes the application database. `migration:revert` may also remove data. Check `.env`, stop the API and back up anything needed first. Never run these against production.

To reset test data, run `npm run seed:re`. To recreate the local application database, follow the `db:drop`, `db:create`, `migration:run`, `seed:run` sequence above. These commands do not reset Keycloak if `APP_DB_NAME` and `KC_DB_NAME` are distinct. Do not use `docker compose down -v` unless you intend to delete **both** database volumes.
