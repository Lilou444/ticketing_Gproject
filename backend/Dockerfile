FROM node:20-alpine

WORKDIR /app

COPY package*.json ./
RUN npm ci --only=production

COPY . .

RUN npx prisma generate
RUN npm run build

RUN mkdir -p /app/data

EXPOSE 3001

CMD ["sh", "-c", "DATABASE_URL=file:/app/data/plannipsa.db npx prisma db push && DATABASE_URL=file:/app/data/plannipsa.db node dist/index.js"]
