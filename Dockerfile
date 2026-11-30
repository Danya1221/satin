FROM node:22-alpine
WORKDIR /app
COPY unslop-preview/index.html unslop-preview/preview.css unslop-preview/preview.js /app/public/
COPY unslop-preview/server.mjs /app/server.mjs
COPY public/images/quantumm/studio /app/public/images/quantumm/studio
COPY public/logo-light.png /app/public/logo-light.png
USER node
ENV NODE_ENV=production
CMD ["node","/app/server.mjs"]
