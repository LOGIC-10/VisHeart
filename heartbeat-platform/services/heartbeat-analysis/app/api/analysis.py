from fastapi import APIRouter, Depends, UploadFile, File, HTTPException, Header
from sqlalchemy.orm import Session
from typing import Optional, List
import tempfile
import os
from uuid import uuid4
from datetime import datetime
import logging

from app.core.database import get_db
from app.core.config import settings
from app.core.minio_client import minio_client
from app.models.analysis import AudioFile, Analysis
from app.services.audio_processor import AudioProcessor
from app.utils.auth import get_current_user

router = APIRouter()
logger = logging.getLogger(__name__)
audio_processor = AudioProcessor()

@router.post("/upload")
async def upload_audio(
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
    user_id: str = Depends(get_current_user)
):
    """上传音频文件"""
    # 验证文件格式
    file_extension = file.filename.split('.')[-1].lower()
    if file_extension not in settings.supported_formats:
        raise HTTPException(
            status_code=400,
            detail=f"Unsupported file format. Supported formats: {', '.join(settings.supported_formats)}"
        )
    
    # 验证文件大小
    file_size = 0
    contents = await file.read()
    file_size = len(contents)
    
    if file_size > settings.max_file_size_mb * 1024 * 1024:
        raise HTTPException(
            status_code=400,
            detail=f"File size exceeds maximum allowed size of {settings.max_file_size_mb}MB"
        )
    
    # 生成唯一文件名
    unique_filename = f"{user_id}/{uuid4()}.{file_extension}"
    
    try:
        # 上传到MinIO
        success = minio_client.upload_file(
            "heartbeat-audio",
            unique_filename,
            io.BytesIO(contents),
            file_size
        )
        
        if not success:
            raise HTTPException(status_code=500, detail="Failed to upload file")
        
        # 保存文件信息到数据库
        audio_file = AudioFile(
            user_id=user_id,
            filename=unique_filename,
            original_filename=file.filename,
            file_size=file_size / (1024 * 1024),  # 转换为MB
            format=file_extension,
            s3_key=unique_filename
        )
        
        db.add(audio_file)
        db.commit()
        db.refresh(audio_file)
        
        return {
            "id": str(audio_file.id),
            "filename": audio_file.original_filename,
            "size_mb": audio_file.file_size,
            "uploaded_at": audio_file.uploaded_at.isoformat()
        }
        
    except Exception as e:
        logger.error(f"Error uploading file: {e}")
        raise HTTPException(status_code=500, detail="Failed to upload file")

@router.post("/analyze/{audio_id}")
async def analyze_audio(
    audio_id: str,
    db: Session = Depends(get_db),
    user_id: str = Depends(get_current_user)
):
    """分析音频文件"""
    # 获取音频文件信息
    audio_file = db.query(AudioFile).filter(
        AudioFile.id == audio_id,
        AudioFile.user_id == user_id
    ).first()
    
    if not audio_file:
        raise HTTPException(status_code=404, detail="Audio file not found")
    
    # 检查是否已有分析结果
    existing_analysis = db.query(Analysis).filter(
        Analysis.audio_file_id == audio_file.id
    ).first()
    
    if existing_analysis:
        return _format_analysis_response(existing_analysis)
    
    try:
        # 创建临时文件
        with tempfile.NamedTemporaryFile(suffix=f".{audio_file.format}", delete=False) as tmp_file:
            # 从MinIO下载文件
            minio_client.client.fget_object(
                "heartbeat-audio",
                audio_file.s3_key,
                tmp_file.name
            )
            
            # 加载音频
            audio_data, sr = audio_processor.load_audio(tmp_file.name)
            
            # 提取特征
            features = audio_processor.extract_heart_sound_features(audio_data, sr)
            
            # 生成频谱图
            spectrogram_base64 = audio_processor.generate_spectrogram(audio_data, sr)
            
            # 保存频谱图到MinIO
            spectrogram_key = f"{user_id}/spectrograms/{audio_file.id}.png"
            # 这里简化处理，实际应该将base64解码后上传
            
            # 创建分析记录
            analysis = Analysis(
                audio_file_id=audio_file.id,
                user_id=user_id,
                heart_rate=features['heart_rate'],
                heart_rate_variability=features['heart_rate_variability'],
                dominant_frequency=features['dominant_frequency'],
                spectral_features=features['spectral_features'],
                waveform_data=features['waveform_data'],
                peaks_data=features['peaks_data'],
                rhythm_regularity=features['rhythm_regularity'],
                signal_quality=features['signal_quality'],
                spectrogram_url=spectrogram_base64
            )
            
            # 更新音频文件信息
            audio_file.duration = len(audio_data) / sr
            audio_file.sample_rate = sr
            
            db.add(analysis)
            db.commit()
            db.refresh(analysis)
            
            # 清理临时文件
            os.unlink(tmp_file.name)
            
            return _format_analysis_response(analysis)
            
    except Exception as e:
        logger.error(f"Error analyzing audio: {e}")
        raise HTTPException(status_code=500, detail="Failed to analyze audio")

@router.get("/analyses")
async def get_user_analyses(
    skip: int = 0,
    limit: int = 20,
    db: Session = Depends(get_db),
    user_id: str = Depends(get_current_user)
):
    """获取用户的分析记录"""
    analyses = db.query(Analysis).filter(
        Analysis.user_id == user_id
    ).offset(skip).limit(limit).all()
    
    total = db.query(Analysis).filter(Analysis.user_id == user_id).count()
    
    return {
        "total": total,
        "analyses": [_format_analysis_response(a) for a in analyses]
    }

@router.get("/analysis/{analysis_id}")
async def get_analysis(
    analysis_id: str,
    db: Session = Depends(get_db),
    user_id: str = Depends(get_current_user)
):
    """获取单个分析结果"""
    analysis = db.query(Analysis).filter(
        Analysis.id == analysis_id,
        Analysis.user_id == user_id
    ).first()
    
    if not analysis:
        raise HTTPException(status_code=404, detail="Analysis not found")
    
    return _format_analysis_response(analysis)

@router.delete("/audio/{audio_id}")
async def delete_audio(
    audio_id: str,
    db: Session = Depends(get_db),
    user_id: str = Depends(get_current_user)
):
    """删除音频文件及其分析结果"""
    audio_file = db.query(AudioFile).filter(
        AudioFile.id == audio_id,
        AudioFile.user_id == user_id
    ).first()
    
    if not audio_file:
        raise HTTPException(status_code=404, detail="Audio file not found")
    
    try:
        # 从MinIO删除文件
        minio_client.client.remove_object("heartbeat-audio", audio_file.s3_key)
        
        # 从数据库删除（级联删除分析结果）
        db.delete(audio_file)
        db.commit()
        
        return {"message": "Audio file and analysis deleted successfully"}
        
    except Exception as e:
        logger.error(f"Error deleting audio: {e}")
        raise HTTPException(status_code=500, detail="Failed to delete audio")

def _format_analysis_response(analysis: Analysis) -> dict:
    """格式化分析结果响应"""
    return {
        "id": str(analysis.id),
        "audio_file": {
            "id": str(analysis.audio_file.id),
            "filename": analysis.audio_file.original_filename,
            "duration": analysis.audio_file.duration,
            "uploaded_at": analysis.audio_file.uploaded_at.isoformat()
        },
        "heart_rate": analysis.heart_rate,
        "heart_rate_variability": analysis.heart_rate_variability,
        "dominant_frequency": analysis.dominant_frequency,
        "rhythm_regularity": analysis.rhythm_regularity,
        "signal_quality": analysis.signal_quality,
        "spectral_features": analysis.spectral_features,
        "waveform_data": analysis.waveform_data,
        "peaks_data": analysis.peaks_data,
        "spectrogram_url": analysis.spectrogram_url,
        "created_at": analysis.created_at.isoformat()
    }