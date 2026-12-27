# Manifestes Kubernetes du frontend

Cluster K3s, namespace `cloudguard`. Le Pod tourne sur le nœud `role=frontend` (VM FRONT) et relaie
`/api` vers le backend, à l'intérieur du cluster.

| Fichier | Contenu |
|---------|---------|
| `service.yml` | accès public `http://34.155.120.69:5173` (ServiceLB de K3s) |
| `deployment.yml` | Pod du serveur Next.js |

## Prérequis dans le cluster

- Namespace `cloudguard`. Sur le nœud FRONT : labels `role=frontend` et
  `svccontroller.k3s.cattle.io/enablelb=true` (ServiceLB limité à ce nœud).
- Secret `registry-frontend` (type `docker-registry`, `ghcr.io`), créé par la CI.
- Service `cloudguard-backend`, port 8080 (dépôt backend).
- Pare-feu : port 5173 ouvert sur FRONT. Garder fermés les ports 30000 à 32767 : un Service
  `LoadBalancer` ouvre aussi un de ces ports (NodePort).

## Déployer

`IMAGE_FRONTEND` est remplacé par la CI. À la main :

```bash
kubectl apply -f k8s/service.yml
sed "s#IMAGE_FRONTEND#ghcr.io/esic-m2-2026-2027/cloudguard-frontend:<sha>#" k8s/deployment.yml | kubectl apply -f -
kubectl -n cloudguard rollout status deployment/cloudguard-frontend
```

En cas de problème :

```bash
kubectl -n cloudguard get pods,svc
kubectl -n cloudguard logs deployment/cloudguard-frontend
```

## Variables

| Variable | Valeur | Lue |
|----------|--------|-----|
| `PORT` | `5173` (3000 par défaut dans l'image) | au démarrage |
| `HOSTNAME` | `0.0.0.0` | au démarrage |
| `API_PROXY_TARGET` | `http://cloudguard-backend:8080` (port 4000 par défaut dans l'image) | à chaque requête |

**Pourquoi pas `NEXT_PUBLIC_API_URL` (ou `VITE_API_URL`, dans l'énoncé) ?** Next.js écrit les variables
`NEXT_PUBLIC_*` dans le JavaScript au moment du **build** : la définir ici n'aurait aucun effet. Elle vaut
`/api` dans l'image. Le navigateur appelle donc toujours la même adresse que la page, et c'est
`API_PROXY_TARGET` qui choisit le backend.

## Sondes

Readiness et liveness interrogent `/login`, qui ne dépend pas de l'API. Si le backend est en panne, le
frontend reste en service et `/api` répond **502**.

## Choix de sécurité et de disponibilité

- `runAsUser: 1000` : l'image déclare l'utilisateur `node` par son nom. Avec `runAsNonRoot`, Kubernetes
  exige un identifiant numérique, sinon le conteneur ne démarre pas.
- `readOnlyRootFilesystem: true` : seuls trois dossiers sont accessibles en écriture (`emptyDir`, vidés
  avec le Pod). `/app/.next/cache` et `/app/.next/server/route-cache` reçoivent les caches de Next.js ;
  `/tmp` est prévu pour les fichiers temporaires.
- `preStop` (5 s) : Next.js s'arrête dès le signal d'arrêt. Cette attente évite de perdre des requêtes
  pendant une mise à jour.
- `externalTrafficPolicy: Local` : le Pod doit être sur le nœud qui reçoit le trafic, d'où le
  `nodeSelector`. L'adresse IP du client est conservée (`X-Forwarded-For`).
