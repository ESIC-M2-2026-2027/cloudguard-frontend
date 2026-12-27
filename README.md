# cloudguard-frontend

Interface web du projet **CloudGuard** : Next.js (React, TypeScript, App Router, Tailwind),
dans Docker.

> L'API est dans le dépôt [`cloudguard-backend`](https://github.com/ESIC-M2-2026-2027/cloudguard-backend).
> Lancez-la d'abord : le frontend redirige `/api` vers elle (`API_PROXY_TARGET`).

| Service  | URL locale            |
|----------|-----------------------|
| Frontend | http://localhost:3000 |

## Prérequis

- **Docker Desktop** (lancé) et **git**. Pas besoin d'installer Node.
- **Accès au dépôt** : le dépôt est privé. Il faut avoir accepté l'invitation à
  l'organisation [ESIC-M2-2026-2027](https://github.com/ESIC-M2-2026-2027)
  (mail de GitHub ou https://github.com/orgs/ESIC-M2-2026-2027/invitation).
- **Clé SSH** ajoutée à votre compte GitHub
  ([guide GitHub](https://docs.github.com/fr/authentication/connecting-to-github-with-ssh/adding-a-new-ssh-key-to-your-github-account)).
  Test : `ssh -T git@github.com` doit répondre `Hi <votre-pseudo>!`.

## Démarrer (développement)

Cloner les deux dépôts côte à côte :

```bash
mkdir CloudGuard && cd CloudGuard
git clone git@github.com:ESIC-M2-2026-2027/cloudguard-backend.git
git clone git@github.com:ESIC-M2-2026-2027/cloudguard-frontend.git
```

1. Lancer **d'abord le backend** en suivant son
   [README](https://github.com/ESIC-M2-2026-2027/cloudguard-backend#readme)
   (vérifier http://localhost:4000/api/health).
2. Puis, dans un autre terminal, lancer le frontend :

```bash
cd cloudguard-frontend
cp .env.example .env
docker compose up --build
```

Ouvrir http://localhost:3000 : sans session, l'application redirige vers **/login**. Se connecter
avec un compte de test du backend (`admin@cloudguard.test`, `technicien@cloudguard.test`,
`technicien2@cloudguard.test` ou `superviseur@cloudguard.test`, mot de passe = `SEED_PASSWORD`
du backend, voir son README).

| Page | Rôle |
|------|------|
| `/login` | connexion (`POST /api/auth/login`) |
| `/incidents` | liste des incidents (`GET /api/incidents`), filtres statut / priorité / service gardés dans l'URL |
| `/incidents/nouveau` | formulaire de déclaration (`GET /api/services` pour la liste des services, `POST /api/incidents`). Réservé à ADMIN et TECHNICIAN : le lien est masqué pour le SUPERVISOR (matrice des droits du backend) |
| `/incidents/[id]` | fiche incident (`GET /api/incidents/:id`) : détails, historique, et boutons selon le rôle (`PATCH /api/incidents/:id`, `GET /api/techniciens` pour l'affectation). Les boutons affichés viennent du champ `actions` calculé par l'API, qui refuse de toute façon (403) ce que le rôle ne permet pas |

L'en-tête des pages connectées affiche la navigation, l'utilisateur et son rôle (`GET /api/auth/me`),
le bouton « Se déconnecter », et une pastille **« API en ligne · v… »** (`GET /api/health`,
rafraîchie toutes les 30 s ; le détail est dans l'infobulle). « API injoignable » signifie que
le backend n'est pas lancé, ou que `API_PROXY_TARGET` ne pointe pas vers lui.

Toutes les données viennent de l'API : aucune réponse n'est simulée. Si la session expire,
l'application renvoie vers `/login`.

La session est un cookie `HttpOnly` posé par l'API : le code du frontend ne le lit et ne le
stocke jamais (ni `localStorage`, ni `sessionStorage`). Les appels à l'API passent
`credentials: "include"` pour que le navigateur l'envoie (voir `src/lib/api.ts`).

Pas de clé SSH ? Cloner en HTTPS :
`git clone https://github.com/ESIC-M2-2026-2027/cloudguard-frontend.git`
(GitHub demande alors un *personal access token* comme mot de passe, pas votre mot de passe de compte).

Le code est monté dans le conteneur : toute modification dans `src/` est rechargée
automatiquement.

## Commandes utiles

```bash
docker compose up -d                  # lancer en arrière-plan
docker compose logs -f frontend       # logs
docker compose down                   # arrêter
```

## Vérifications

Avant chaque Pull Request, lancer le lint, la vérification des types et les tests unitaires
(Vitest, sans réseau ni backend ; ils couvrent le relais `/api` de `src/proxy.ts`) :

```bash
docker compose exec frontend sh -c "npm run lint && npx tsc --noEmit && npm test"
```

Vérifier aussi que le build de production passe (dans un conteneur à part, pour ne pas
perturber le serveur de dev) :

```bash
docker compose run --rm --no-deps -e NODE_ENV=production frontend npm run build
```

Ajouter une dépendance :

```bash
docker compose exec frontend npm install <paquet>
docker compose up --build -d frontend
```

Toujours committer le `package-lock.json`.

## Variables d'environnement

Elles sont dans `.env` (**non versionné**), copié depuis `.env.example`.

| Variable              | Rôle                                                        |
|-----------------------|-------------------------------------------------------------|
| `FRONTEND_PORT`       | port du frontend sur la machine                             |
| `NEXT_PUBLIC_API_URL` | URL de l'API pour le navigateur (**publique**, figée au build) : `/api` |
| `API_PROXY_TARGET`    | backend vers lequel le serveur Next redirige `/api`, lue au démarrage |

Ne mettez jamais de secret dans une variable `NEXT_PUBLIC_*` : elle est envoyée au navigateur.

## Production

```bash
docker compose -f docker-compose.yml -f docker-compose.prod.yml up --build -d
```

Image multi-étapes, utilisateur non-root, Next en mode `standalone`.

**Ports** : le frontend écoute sur **3000** ; l'énoncé du TP3 cite 5173, le port de Vite (référence
de l'enseignant). De même, le backend écoute sur 4000 et non 8080 (Spring Boot).

Construire et lancer l'image seule :

```bash
docker build --platform linux/amd64 -t cloudguard-frontend .
docker run --rm -p 3000:3000 --network cloudguard-local_network cloudguard-frontend
```

Le navigateur appelle `/api` sur le frontend, et `src/proxy.ts` relaie vers `API_PROXY_TARGET`
(**502** si le backend est injoignable).

**Où est la valeur par défaut ?** Dans le `Dockerfile` (`ENV API_PROXY_TARGET`, étape `prod`) :
`http://cloudguard-backend:4000`, c'est-à-dire le conteneur nommé `cloudguard-backend` sur le
réseau Docker `cloudguard-local_network` (à créer une fois s'il n'existe pas :
`docker network create cloudguard-local_network`). Ce n'est pas un secret, et aucun fichier `.env`
n'entre dans l'image.

**Comment la surcharger ?** Avec `-e` au lancement, sans reconstruire l'image, car la variable est
lue à l'exécution. Par exemple, pour un backend lancé sur la machine hôte :

```bash
docker run --rm -p 3000:3000 --add-host host.docker.internal:host-gateway \
  -e API_PROXY_TARGET=http://host.docker.internal:4000 cloudguard-frontend
```

Avec Docker Compose, la valeur vient de `.env`, sinon de `docker-compose.yml`
(`http://host.docker.internal:4000`) : elle remplace celle de l'image.

## Contribuer

**Branches** : créées depuis `develop`, une par sujet.

| Préfixe | Usage |
|---------|-------|
| `feature/<sujet>` | nouvelle fonctionnalité |
| `fix/<sujet>` | correction de bug |
| `chore/<sujet>` | outillage, dépendances, configuration, documentation |

**Commits et titres de PR** : [Conventional Commits](https://www.conventionalcommits.org/fr/v1.0.0/),
avec `feat:`, `fix:`, `chore:`, `docs:`, `test:` ou `ci:`. Exemple : `fix(api): corriger le tri`.

**Flux** :

1. `feature/<sujet>` → PR vers `develop`.
2. `develop` → PR vers `main`. **La fusion dans `main` déclenche le déploiement** sur le
   cluster K3s (`.github/workflows/cicd.yml`, manifestes dans [k8s/](k8s/README.md)).

**Relecture** : au moins une personne autre que l'auteur relit chaque PR, idéalement d'une autre
spécialité (backend, frontend, infrastructure).

Détails et règles de sécurité : [CONTRIBUTING.md](CONTRIBUTING.md).

### Limites GitHub Free

Sur un dépôt privé, l'offre Free n'applique ni la protection de branche, ni les checks obligatoires,
ni les demandes de relecture automatiques de `CODEOWNERS`. GitHub n'empêche donc pas un push direct
sur `main`, ni la fusion d'une PR sans relecture. Ce qui compense :

- **Garde-fou du workflow** : après un push sur `main`, le déploiement n'a lieu que si le commit vient
  d'une PR fusionnée dans `main`. Il bloque le déploiement, pas le push, et ne vérifie pas que la PR a
  été relue. Un lancement manuel du workflow depuis `main` reste possible.
- **Relecture demandée à la main** : choisir un relecteur dans chaque PR et cocher la case du modèle.
  `.github/CODEOWNERS` indique qui solliciter ; il deviendra automatique si le dépôt passe en public ou
  à une offre payante.
