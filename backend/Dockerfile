FROM node:20-alpine

WORKDIR /app

COPY package*.json ./
RUN npm install

COPY . .

RUN rm -rf dist
RUN npm run build

RUN npx prisma generate

EXPOSE 3000

CMD npx prisma db push && node dist/src/main.js