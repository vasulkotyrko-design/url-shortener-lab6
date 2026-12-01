# Офіційний образ Node.js 24 на базі Alpine Linux (малий розмір)
FROM node:24-alpine

# Робоча тека застосунку всередині контейнера
WORKDIR /app

# Спочатку копіюємо лише файли залежностей: поки вони не змінюються,
# Docker бере шар із node_modules з кешу і не встановлює пакети заново
COPY package.json package-lock.json ./
RUN npm ci --omit=dev

# Потім — код застосунку
COPY src ./src

# Запускаємо від непривілейованого користувача node, а не від root
ENV NODE_ENV=production
USER node

# Документуємо порт, який слухає сервер
EXPOSE 8080

CMD ["node", "src/server.js"]
