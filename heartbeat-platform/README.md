# HeartBeat Platform - 心音分析可视化社交平台

## 项目概述
HeartBeat Platform 是一个面向全球用户的心音分析可视化社交平台。用户可以上传心音音频文件，获取专业的波形图和频谱图分析，同时可以在社区中分享交流心音健康相关的内容。

## 技术架构
- **架构模式**: 微服务架构
- **前端框架**: React + TypeScript
- **API网关**: Node.js + Express
- **认证服务**: Node.js + JWT
- **心音分析服务**: Python + FastAPI
- **社区服务**: Node.js + Express
- **文件存储服务**: Node.js + MinIO
- **数据库**: PostgreSQL, MongoDB, Redis
- **容器化**: Docker + Docker Compose

## 功能模块
1. **用户系统**: 注册、登录、个人信息管理
2. **心音分析**: 音频上传、波形图生成、频谱分析
3. **社区论坛**: 发帖、评论、点赞、收藏
4. **文件管理**: 安全的文件上传和存储
5. **首页展示**: Apple风格设计，心脏科普内容

## 快速开始

### 前置要求
- Docker Desktop for Mac
- Node.js 18+
- Python 3.9+

### 启动所有服务
```bash
./scripts/start-all.sh
```

### 停止所有服务
```bash
./scripts/stop-all.sh
```

### 访问地址
- 前端应用: http://localhost:3000
- API网关: http://localhost:8080
- 心音分析服务文档: http://localhost:8001/docs

## 开发指南
详见各服务目录下的README文件。