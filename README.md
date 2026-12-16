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

Ouvrir http://localhost:3000 : la carte **État de l'API** appelle `GET /api/health` du backend
depuis le navigateur et affiche « En ligne » avec la version de l'API. « Injoignable » signifie
que le backend n'est pas lancé, ou que `CORS_ORIGIN` côté backend ne correspond pas à l'URL du frontend.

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
