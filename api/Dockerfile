FROM node:22-alpine
WORKDIR /uygulama
COPY package.json package-lock.json ./
RUN npm ci --omit=dev
COPY *.js ./
USER node
CMD ["node", "sunucu.js"]
