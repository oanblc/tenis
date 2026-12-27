FROM node:22-alpine
WORKDIR /uygulama
COPY package.json package-lock.json ./
RUN npm ci --omit=dev
COPY *.js ./
COPY panel ./panel
USER node
CMD ["node", "sunucu.js"]
