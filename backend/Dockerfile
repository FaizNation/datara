FROM node:22-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci --omit=dev
COPY --chown=node:node . .
ENV NODE_ENV=production PORT=7860
USER node
EXPOSE 7860
CMD ["node", "src/server.js"]
