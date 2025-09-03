FROM node:18-alpine

WORKDIR /app

# 安装sharp的系统依赖
RUN apk add --no-cache \
    build-base \
    g++ \
    cairo-dev \
    jpeg-dev \
    pango-dev \
    giflib-dev

COPY package*.json ./
COPY prisma ./prisma/

RUN npm ci

COPY . .

RUN npm run build
RUN npx prisma generate

EXPOSE 3004

CMD ["sh", "-c", "npx prisma migrate deploy && npm start"]