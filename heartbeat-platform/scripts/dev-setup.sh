#!/bin/bash

# HeartBeat Platform - 开发环境设置脚本

set -e

echo "🔧 设置 HeartBeat Platform 开发环境..."

# 切换到项目根目录
cd "$(dirname "$0")/.."

# 检查 Node.js
if ! command -v node &> /dev/null; then
    echo "❌ Node.js 未安装，请先安装 Node.js 18+"
    exit 1
fi

# 检查 Python
if ! command -v python3 &> /dev/null; then
    echo "❌ Python 未安装，请先安装 Python 3.9+"
    exit 1
fi

# 安装前端依赖
echo "📦 安装前端依赖..."
cd frontend
npm install
cd ..

# 安装各个服务的依赖
echo "📦 安装后端服务依赖..."

# API Gateway
echo "  - API Gateway..."
cd services/api-gateway
npm install
cd ../..

# Auth Service
echo "  - Auth Service..."
cd services/auth-service
npm install
npx prisma generate
cd ../..

# Community Service
echo "  - Community Service..."
cd services/community-service
npm install
cd ../..

# File Storage Service
echo "  - File Storage Service..."
cd services/file-storage
npm install
npx prisma generate
cd ../..

# Python 服务
echo "  - Analysis Service..."
cd services/heartbeat-analysis
python3 -m venv venv
source venv/bin/activate 2>/dev/null || venv\\Scripts\\activate
pip install -r requirements.txt
cd ../..

echo ""
echo "✅ 开发环境设置完成！"
echo ""
echo "🚀 启动开发服务器："
echo "   ./scripts/start-all.sh"
echo ""
echo "💻 或者单独启动各个服务进行开发："
echo "   cd services/[service-name] && npm run dev"
echo "   cd frontend && npm run dev"
echo ""