# ---------- Base ----------
FROM node:26-alpine AS base
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1

# ---------- Dépendances ----------
FROM base AS deps
COPY package.json package-lock.json ./
# --ignore-scripts : un paquet compromis ne peut pas exécuter de code pendant l'installation. Aucune
# dépendance n'en a besoin ici ; si une future l'exige, ajouter seulement « npm rebuild <paquet> ».
RUN npm ci --ignore-scripts

# ---------- Dev (hot reload, utilisé par docker-compose) ----------
FROM deps AS dev
COPY . .
EXPOSE 3000
CMD ["npm", "run", "dev", "--", "--hostname", "0.0.0.0"]

# ---------- Build ----------
FROM deps AS build
# Les variables NEXT_PUBLIC_* sont figées dans le JS au moment du build
ARG NEXT_PUBLIC_API_URL=/api
ENV NEXT_PUBLIC_API_URL=$NEXT_PUBLIC_API_URL
COPY . .
RUN npm run build

# ---------- Prod ----------
FROM base AS prod
ENV NODE_ENV=production
ENV HOSTNAME=0.0.0.0
ENV PORT=3000
# npm ne sert pas à l'exécution et embarque des paquets vulnérables (tar) : il est retiré de l'image.
RUN rm -rf /usr/local/lib/node_modules/npm /usr/local/lib/node_modules/corepack \
  /usr/local/bin/npm /usr/local/bin/npx /usr/local/bin/corepack
# Backend vers lequel src/proxy.ts relaie /api : conteneur cloudguard-backend, sur le même réseau
# Docker. Simple valeur par défaut (pas un secret), lue à l'exécution : surchargeable avec `-e`.
ENV API_PROXY_TARGET=http://cloudguard-backend:4000
COPY --from=build --chown=node:node /app/public ./public
COPY --from=build --chown=node:node /app/.next/standalone ./
COPY --from=build --chown=node:node /app/.next/static ./.next/static
USER node
EXPOSE 3000
CMD ["node", "server.js"]
