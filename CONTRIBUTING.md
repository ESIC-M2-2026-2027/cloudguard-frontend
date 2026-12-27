# Contribuer à CloudGuard

## Branches

- Personne ne pousse directement sur `main` ni sur `develop`. C'est une règle d'équipe : GitHub Free ne
  l'impose pas sur un dépôt privé (voir le [README](README.md#limites-github-free)).
- On travaille toujours sur une branche créée depuis `develop` :

| Préfixe      | Usage                                  | Exemple                    |
|--------------|----------------------------------------|----------------------------|
| `feature/*`  | nouvelle fonctionnalité                | `feature/login-page`       |
| `fix/*`      | correction de bug                      | `fix/cors-origin`          |
| `chore/*`    | outillage, dépendances, config, documentation         | `chore/update-deps`        |

```bash
git switch develop && git pull
git switch -c feature/ma-fonctionnalite
# ... commits ...
git push -u origin feature/ma-fonctionnalite
```

Puis ouvrir une **Pull Request** vers `develop`. Il faut **au moins 1 relecture approuvée**
avant de fusionner. Une PR `develop` → `main` déclenche ensuite le déploiement.

## Convention de commits

Nous suivons [Conventional Commits](https://www.conventionalcommits.org/fr/v1.0.0/) :

```
<type>(<portée optionnelle>): <description courte à l'impératif>
```

| Type       | Quand l'utiliser                                         |
|------------|----------------------------------------------------------|
| `feat`     | nouvelle fonctionnalité                                  |
| `fix`      | correction de bug                                        |
| `docs`     | documentation uniquement                                 |
| `style`    | mise en forme, sans changement de comportement           |
| `refactor` | réécriture du code, sans nouvelle fonctionnalité ni fix  |
| `test`     | ajout ou modification de tests                           |
| `chore`    | maintenance : dépendances, config, outillage             |
| `ci`       | pipelines CI/CD                                          |
| `perf`     | amélioration des performances                            |
| `security` | correctif ou durcissement de sécurité                    |

Exemples :

```
feat(auth): ajouter la connexion par email
fix(api): corriger l'origine CORS en production
docs: expliquer l'installation avec Docker
chore(deps): mettre à jour NestJS
```

Changement incompatible : ajouter `!` après le type (`feat!: ...`) et expliquer dans le
corps du commit avec `BREAKING CHANGE: ...`.

## Sécurité

- **Aucun secret dans git** : mots de passe, clés d'API, tokens vont dans `.env`
  (ignoré par git). Seul `.env.example` est versionné, avec des valeurs vides ou factices.
- Nouvelle variable d'environnement ? L'ajouter aussi dans `.env.example` (sans valeur sensible).
- Un secret a été poussé par erreur ? Le **révoquer / changer immédiatement**, puis prévenir
  l'équipe : le supprimer dans un nouveau commit ne suffit pas, il reste dans l'historique.
