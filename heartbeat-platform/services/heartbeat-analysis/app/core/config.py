from pydantic_settings import BaseSettings
from typing import Optional

class Settings(BaseSettings):
    # 数据库配置
    database_url: str = "postgresql://heartbeat:heartbeat123@localhost:5432/heartbeat_db"
    
    # MinIO配置
    minio_endpoint: str = "localhost:9000"
    minio_access_key: str = "heartbeat"
    minio_secret_key: str = "heartbeat123"
    minio_secure: bool = False
    
    # JWT配置
    jwt_secret: str = "heartbeat_jwt_secret_2024"
    
    # 分析配置
    max_file_size_mb: int = 50
    supported_formats: list = ["wav", "mp3", "m4a", "flac", "ogg"]
    sample_rate: int = 44100
    
    class Config:
        env_file = ".env"

settings = Settings()