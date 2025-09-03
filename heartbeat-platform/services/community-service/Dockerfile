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
RUN npm ci

COPY . .
RUN npm run build

EXPOSE 3003

CMD ["npm", "start"]