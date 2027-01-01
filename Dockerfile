FROM node:22-slim
WORKDIR /app
ENV NODE_ENV=production DB_PATH=/data/business-on-board.db
COPY package*.json ./
RUN npm ci --omit=dev
COPY . .
VOLUME /data
EXPOSE 3000
CMD ["node", "--disable-warning=ExperimentalWarning", "server.js"]
