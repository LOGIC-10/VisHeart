#!/bin/bash

# HeartBeat Platform - 一键停止脚本

set -e

echo "🛑 停止 HeartBeat Platform..."

# 切换到项目根目录
cd "$(dirname "$0")/.."

# 停止所有容器
echo "📦 停止所有容器..."
docker-compose down

# 询问是否删除数据卷
echo ""
read -p "是否删除所有数据？这将永久删除数据库和文件！(y/N): " -n 1 -r
echo ""

if [[ $REPLY =~ ^[Yy]$ ]]; then
    echo "🗑️  删除数据卷..."
    docker-compose down -v
    rm -rf docker/volumes/*
    echo "✅ 数据已删除"
else
    echo "✅ 数据已保留"
fi

echo ""
echo "✅ HeartBeat Platform 已停止"
echo ""