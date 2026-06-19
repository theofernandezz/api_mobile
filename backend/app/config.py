from pydantic_settings import BaseSettings


class Settings(BaseSettings):
    db_server: str
    db_name: str
    db_user: str
    db_password: str
    jwt_secret: str
    jwt_algorithm: str = "HS256"
    jwt_expire_minutes: int = 60
    resend_api_key: str
    email_from: str = "Subastas <noreply@devora.lat>"
    frontend_url: str = "http://localhost:8081"

    class Config:
        env_file = ".env"


settings = Settings()
