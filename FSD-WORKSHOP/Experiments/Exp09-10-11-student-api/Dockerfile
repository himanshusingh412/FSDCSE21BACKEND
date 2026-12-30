FROM node:22-alpine
WORKDIR /app

# Copy package files first so Docker can cache the install step
COPY package*.json ./
RUN npm ci --omit=dev

COPY src ./src

ENV PORT=5001
EXPOSE 5001
USER node
CMD ["node", "src/server.js"]
