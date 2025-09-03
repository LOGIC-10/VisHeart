from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from contextlib import asynccontextmanager
import logging

from app.api import analysis, health
from app.core.config import settings
from app.core.database import engine, Base
from app.core.minio_client import minio_client

# 配置日志
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

@asynccontextmanager
async def lifespan(app: FastAPI):
    # 启动时
    logger.info("Starting HeartBeat Analysis Service")
    # 创建数据库表
    Base.metadata.create_all(bind=engine)
    # 初始化MinIO buckets
    minio_client.ensure_bucket("heartbeat-audio")
    minio_client.ensure_bucket("heartbeat-analysis")
    yield
    # 关闭时
    logger.info("Shutting down HeartBeat Analysis Service")

app = FastAPI(
    title="HeartBeat Analysis Service",
    description="心音分析微服务",
    version="1.0.0",
    lifespan=lifespan
)

# CORS配置
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# 注册路由
app.include_router(health.router, tags=["Health"])
app.include_router(analysis.router, prefix="/analysis", tags=["Analysis"])