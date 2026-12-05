from pydantic import BaseSettings, validator
from typing import List, Optional, Union

class Settings(BaseSettings):
    PROJECT_NAME: str = "ImageShare API"
    VERSION: str = "1.0.0"
    API_V1_STR: str = "/api/v1"
    ENVIRONMENT: str = "development" # "development" or "production"
    FRONTEND_URL: str = "http://localhost:3000"
    
    BACKEND_CORS_ORIGINS: Union[List[str], str] = [
        "http://localhost:3000",
        "http://127.0.0.1:3000",
        "http://localhost:8000",
        "http://127.0.0.1:8000",
    ]

    @validator("BACKEND_CORS_ORIGINS", pre=True)
    def assemble_cors_origins(cls, v):
        if isinstance(v, str) and not v.startswith("["):
            return [i.strip() for i in v.split(",") if i.strip()]
        return v
    
    # Security
    SECRET_KEY: str = "DEVELOPMENT_SECRET_KEY_CHANGE_IN_PRODUCTION"
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 60 * 24 * 7 # 7 days
    
    # Database (SQLite locally, PostgreSQL/Supabase in production)
    DATABASE_URL: str = "sqlite:///./imageshare.db"

    # Cloudflare R2 Storage
    R2_ACCOUNT_ID: str = "your_cloudflare_account_id"
    R2_ACCESS_KEY_ID: str = "your_r2_access_key"
    R2_SECRET_ACCESS_KEY: str = "your_r2_secret_key"
    R2_BUCKET_NAME: str = "imageshare-production"
    R2_PUBLIC_URL_PREFIX: str = "https://i.imageshare.com"

    # Optional Supabase Storage Fallback (if using Supabase Storage instead of R2)
    SUPABASE_URL: Optional[str] = None
    SUPABASE_SERVICE_ROLE_KEY: Optional[str] = None
    SUPABASE_STORAGE_BUCKET: str = "images"
    
    # Upload & Storage Limits
    MAX_UPLOAD_SIZE_ANONYMOUS: int = 10 * 1024 * 1024 # 10MB
    MAX_UPLOAD_SIZE_FREE: int = 10 * 1024 * 1024 # 10MB per image (Free)
    MAX_UPLOAD_SIZE_PRO: int = 25 * 1024 * 1024 # 25MB per image (Pro - Rs 499 / $9)
    MAX_UPLOAD_SIZE_BUSINESS: int = 50 * 1024 * 1024 # 50MB per image (Business - Rs 999 / $19)
    FREE_STORAGE_LIMIT_BYTES: int = 100 * 1024 * 1024 # 100MB total
    PRO_STORAGE_LIMIT_BYTES: int = 1 * 1024 * 1024 * 1024 # 1GB total
    BUSINESS_STORAGE_LIMIT_BYTES: int = 5 * 1024 * 1024 * 1024 # 5GB total
    
    # OpenAI Settings
    OPENAI_API_KEY: str = "sk-placeholder"
    
    # Email & Owner Alert Settings (Brevo HTTPS API works on Render Free Tier; SMTP fallback for paid/local)
    BREVO_API_KEY: Optional[str] = None
    SMTP_HOST: str = "smtp.gmail.com"
    SMTP_PORT: int = 587
    SMTP_USER: Optional[str] = None
    SMTP_PASSWORD: Optional[str] = None
    SMTP_FROM: str = "supportgetimageshare@gmail.com"
    SMTP_FROM_NAME: str = "ImageShare"
    ADMIN_NOTIFY_EMAIL: str = "supportgetimageshare@gmail.com"

    # Direct Google OAuth 2.0 (shows ImageShare / getimageshare.com instead of supabase.co)
    GOOGLE_CLIENT_ID: Optional[str] = None
    GOOGLE_CLIENT_SECRET: Optional[str] = None

    # Dodo Payments (Global Merchant of Record — India UPI + 150+ Countries)
    DODO_PAYMENTS_API_KEY: Optional[str] = None
    DODO_PAYMENTS_WEBHOOK_KEY: Optional[str] = None
    DODO_PAYMENTS_ENV: str = "test_mode"  # "test_mode" or "live_mode"
    DODO_PRODUCT_PRO_MONTHLY: Optional[str] = None
    DODO_PRODUCT_PRO_YEARLY: Optional[str] = None
    DODO_PRODUCT_BUSINESS_MONTHLY: Optional[str] = None
    DODO_PRODUCT_BUSINESS_YEARLY: Optional[str] = None
    DODO_PRODUCT_ADDON_1GB: Optional[str] = None
    DODO_PRODUCT_ADDON_5GB: Optional[str] = None
    
    class Config:
        env_file = ".env"
        env_file_encoding = "utf-8"

settings = Settings()
