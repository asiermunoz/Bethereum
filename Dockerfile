FROM node:24-bookworm-slim AS dependencies
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci

FROM dependencies AS deployer
COPY hardhat.config.js ./
COPY contracts/ ./contracts/
RUN npm run compile && npm prune --omit=dev
COPY scripts/ ./scripts/
CMD ["node", "scripts/deploy.js"]

FROM dependencies AS frontend-build
COPY frontend/ ./frontend/
RUN npm run build:frontend

FROM nginx:1.28-alpine AS frontend
COPY --from=frontend-build /app/frontend/dist/ /usr/share/nginx/html/
