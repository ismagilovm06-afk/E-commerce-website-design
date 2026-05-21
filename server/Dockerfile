# syntax=docker/dockerfile:1

FROM node:22-alpine
WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci

COPY prisma ./prisma
COPY src ./src
COPY tsconfig.json ./
RUN npx prisma generate && npm run build

ENV NODE_ENV=production
ENV DATABASE_URL=file:/app/data/prod.db
EXPOSE 4000
VOLUME ["/app/data"]

CMD ["sh", "-c", "npx prisma db push && npx prisma db seed && node dist/index.js"]
