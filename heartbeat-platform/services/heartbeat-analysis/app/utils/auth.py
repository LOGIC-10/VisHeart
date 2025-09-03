from fastapi import Header, HTTPException
from typing import Optional
from jose import jwt, JWTError

from app.core.config import settings

async def get_current_user(
    x_user_id: Optional[str] = Header(None),
    x_user_email: Optional[str] = Header(None),
    authorization: Optional[str] = Header(None)
) -> str:
    """从请求头获取当前用户信息"""
    # 优先使用API网关传递的用户信息
    if x_user_id:
        return x_user_id
    
    # 如果没有，尝试解析JWT token
    if authorization:
        try:
            token = authorization.replace("Bearer ", "")
            payload = jwt.decode(token, settings.jwt_secret, algorithms=["HS256"])
            return payload.get("userId")
        except JWTError:
            pass
    
    raise HTTPException(
        status_code=401,
        detail="Authentication required"
    )