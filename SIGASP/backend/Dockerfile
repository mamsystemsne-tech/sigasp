FROM node:20-alpine

WORKDIR /app

COPY package*.json ./
RUN npm install --omit=dev --no-audit --no-fund

COPY db ./db
COPY public ./public
COPY scripts ./scripts
COPY src ./src
COPY knexfile.js ./

EXPOSE 3000

CMD ["sh", "-c", "node scripts/init-db.js && node src/server.js"]
