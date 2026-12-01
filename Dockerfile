# Node kurmak istemeyenler için: üretim derlemesini konteyner içinde çalıştırır.
FROM node:26-alpine
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
RUN npm run build
EXPOSE 4173
# Konteyner içinde 0.0.0.0'a bağlanır; compose.yaml portu host'ta yalnızca 127.0.0.1'e açar.
CMD ["npx", "vite", "preview", "--host", "0.0.0.0", "--port", "4173", "--strictPort"]
