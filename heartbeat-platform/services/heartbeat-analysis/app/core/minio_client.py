from minio import Minio
from minio.error import S3Error
import logging

from app.core.config import settings

logger = logging.getLogger(__name__)

class MinIOClient:
    def __init__(self):
        self.client = Minio(
            settings.minio_endpoint,
            access_key=settings.minio_access_key,
            secret_key=settings.minio_secret_key,
            secure=settings.minio_secure
        )
    
    def ensure_bucket(self, bucket_name: str):
        try:
            if not self.client.bucket_exists(bucket_name):
                self.client.make_bucket(bucket_name)
                logger.info(f"Created bucket: {bucket_name}")
            else:
                logger.info(f"Bucket already exists: {bucket_name}")
        except S3Error as e:
            logger.error(f"Error creating bucket {bucket_name}: {e}")
    
    def upload_file(self, bucket_name: str, object_name: str, file_data, length: int):
        try:
            self.client.put_object(
                bucket_name,
                object_name,
                file_data,
                length
            )
            return True
        except S3Error as e:
            logger.error(f"Error uploading file: {e}")
            return False
    
    def get_file_url(self, bucket_name: str, object_name: str, expires: int = 3600):
        try:
            url = self.client.presigned_get_object(bucket_name, object_name, expires=expires)
            return url
        except S3Error as e:
            logger.error(f"Error getting file URL: {e}")
            return None

minio_client = MinIOClient()