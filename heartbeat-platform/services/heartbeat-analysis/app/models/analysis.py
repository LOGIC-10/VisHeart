from sqlalchemy import Column, String, Float, JSON, DateTime, ForeignKey, Text
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import relationship
from datetime import datetime
import uuid

from app.core.database import Base

class AudioFile(Base):
    __tablename__ = "audio_files"
    
    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    user_id = Column(String, nullable=False, index=True)
    filename = Column(String, nullable=False)
    original_filename = Column(String, nullable=False)
    file_size = Column(Float)
    duration = Column(Float)
    sample_rate = Column(Float)
    format = Column(String)
    s3_key = Column(String, unique=True)
    uploaded_at = Column(DateTime, default=datetime.utcnow)
    
    # 关系
    analyses = relationship("Analysis", back_populates="audio_file", cascade="all, delete-orphan")

class Analysis(Base):
    __tablename__ = "analyses"
    
    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    audio_file_id = Column(UUID(as_uuid=True), ForeignKey("audio_files.id"), nullable=False)
    user_id = Column(String, nullable=False, index=True)
    
    # 分析结果
    heart_rate = Column(Float)
    heart_rate_variability = Column(Float)
    dominant_frequency = Column(Float)
    spectral_features = Column(JSON)
    waveform_data = Column(JSON)  # 存储下采样的波形数据
    spectrogram_url = Column(String)
    
    # 其他特征
    peaks_data = Column(JSON)
    rhythm_regularity = Column(Float)
    signal_quality = Column(Float)
    
    # 诊断建议（可选）
    notes = Column(Text)
    
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    
    # 关系
    audio_file = relationship("AudioFile", back_populates="analyses")