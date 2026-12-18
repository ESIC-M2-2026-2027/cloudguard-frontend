# cloudguard-frontend

Interface web du projet **CloudGuard** : Next.js (React, TypeScript, App Router, Tailwind),
dans Docker.

> L'API est dans le dépôt [`cloudguard-backend`](https://github.com/ESIC-M2-2026-2027/cloudguard-backend).
> Lancez-la d'abord : le frontend l'appelle sur http://localhost:4000/api.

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
le backend n'est pas lancé, ou que `CORS_ORIGIN` côté backend ne correspond pas à l'URL du frontend.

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

Pas encore de tests automatisés côté frontend. Avant chaque Pull Request, lancer le lint et la
vérification des types :

```bash
docker compose exec frontend sh -c "npm run lint && npx tsc --noEmit"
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
| `NEXT_PUBLIC_API_URL` | URL de l'API pour le navigateur (**publique**, figée au build) |
| `API_URL_INTERNAL`    | URL de l'API pour le serveur Next (Server Components)       |

Ne mettez jamais de secret dans une variable `NEXT_PUBLIC_*` : elle est envoyée au navigateur.

## Production

```bash
docker compose -f docker-compose.yml -f docker-compose.prod.yml up --build -d
```

Image multi-étapes, utilisateur non-root, Next en mode `standalone`.

## Contribuer

Voir [CONTRIBUTING.md](CONTRIBUTING.md) : branches `feature/*`, Pull Request obligatoire
vers `main`, convention de commits (`feat:`, `fix:`, `docs:`...).
