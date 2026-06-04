# 1. Image de base stable
FROM node:20-alpine

# 2. Répertoire de travail
WORKDIR /app

# 3. Copie et installation des dépendances
COPY package*.json ./
RUN npm install

# 4. Copie du reste du code source
COPY . .

# 5. Nettoyage et compilation du code TypeScript en JavaScript
RUN rm -rf dist
RUN npm run build

# 6. Génération du client Prisma
RUN npx prisma generate

# 7. Exposition du port réseau
EXPOSE 3000

# 8. Commande de démarrage robuste (S'adapte à la structure générée par Nest)
# Au lieu de juste lancer node, on pousse d'abord le schéma puis on démarre l'application
CMD npx prisma db push && node dist/src/main.js