FROM node:22-bookworm-slim AS build
WORKDIR /app
ENV MONGMS_DISABLE_POSTINSTALL=1
COPY package.json package-lock.json ./
COPY frontend/package.json frontend/package.json
COPY backend/package.json backend/package.json
RUN npm ci
COPY frontend frontend
COPY shared shared
RUN npm run build

FROM node:22-bookworm-slim AS runtime
WORKDIR /app
ENV NODE_ENV=production BIND_HOST=0.0.0.0 PORT=4000 SERVE_FRONTEND=true UPLOAD_DIR=/data/uploads
COPY package.json package-lock.json ./
COPY frontend/package.json frontend/package.json
COPY backend/package.json backend/package.json
RUN npm ci --omit=dev --workspace=backend && mkdir -p /data/uploads && chown node:node /data/uploads
COPY backend/src backend/src
COPY shared shared
COPY --from=build /app/frontend/dist frontend/dist
USER node
EXPOSE 4000
CMD ["node","backend/src/server.js"]
