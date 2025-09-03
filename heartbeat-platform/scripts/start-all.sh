#!/bin/bash

# HeartBeat Platform - 一键启动脚本

set -e

echo "🚀 启动 HeartBeat Platform..."

# 检查 Docker 是否运行
if ! docker info > /dev/null 2>&1; then
    echo "❌ Docker 未运行，请先启动 Docker Desktop"
    exit 1
fi

# 切换到项目根目录
cd "$(dirname "$0")/.."

# 创建必要的目录
echo "📁 创建必要的目录..."
mkdir -p docker/volumes/{postgres,mongodb,minio,redis}
mkdir -p services/community-service/uploads
mkdir -p logs

# 复制环境变量文件
if [ ! -f .env ]; then
    echo "📝 创建环境变量文件..."
    cp .env.example .env
fi

# 清理旧容器（如果存在）
echo "🧹 清理旧容器..."
docker-compose down --remove-orphans 2>/dev/null || true

# 构建并启动所有服务
echo "🏗️  构建服务镜像..."
docker-compose build --parallel

echo "🚀 启动所有服务..."
docker-compose up -d

# 等待服务启动
echo "⏳ 等待服务启动..."
sleep 10

# 检查服务健康状态
echo "🏥 检查服务健康状态..."

check_service() {
    local service_name=$1
    local url=$2
    local max_attempts=30
    local attempt=0
    
    echo -n "检查 $service_name..."
    
    while [ $attempt -lt $max_attempts ]; do
        if curl -s -f "$url" > /dev/null 2>&1; then
            echo " ✅"
            return 0
        fi
        
        attempt=$((attempt + 1))
        sleep 2
        echo -n "."
    done
    
    echo " ❌"
    return 1
}

# 检查各个服务
check_service "API Gateway" "http://localhost:8080/health"
check_service "Frontend" "http://localhost:3000"
check_service "Auth Service" "http://localhost:3001/health"
check_service "Analysis Service" "http://localhost:8001/docs"
check_service "Community Service" "http://localhost:3003/health"
check_service "File Storage" "http://localhost:3004/health"

echo ""
echo "✅ HeartBeat Platform 启动成功！"
echo ""
echo "📍 访问地址："
echo "   前端应用: http://localhost:3000"
echo "   API 网关: http://localhost:8080"
echo "   API 文档: http://localhost:8001/docs"
echo ""
echo "🔧 MinIO 控制台: http://localhost:9001"
echo "   用户名: heartbeat"
echo "   密码: heartbeat123"
echo ""
echo "📊 查看日志："
echo "   docker-compose logs -f [service-name]"
echo ""
echo "🛑 停止服务："
echo "   ./scripts/stop-all.sh"
echo ""