# cloudguard-frontend

Interface web du projet **CloudGuard** : Next.js (React, TypeScript, App Router, Tailwind),
dans Docker.

> L'API est dans le dépôt [`cloudguard-backend`](../cloudguard-backend).
> Lancez-la d'abord : le frontend l'appelle sur http://localhost:4000/api.

| Service  | URL locale            |
|----------|-----------------------|
| Frontend | http://localhost:3000 |

## Prérequis

**Docker Desktop** et **git**. Pas besoin d'installer Node.

## Démarrer (développement)

```bash
git clone <url-du-depot>
cd cloudguard-frontend
cp .env.example .env
docker compose up --build
```

Le code est monté dans le conteneur : toute modification dans `src/` est rechargée
automatiquement.

## Commandes utiles

```bash
docker compose up -d                  # lancer en arrière-plan
docker compose logs -f frontend       # logs
docker compose down                   # arrêter
docker compose exec frontend npm run lint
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
