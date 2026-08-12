from functools import lru_cache

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    app_name: str = "Tipit API"
    api_prefix: str = "/api/v1"
    secret_key: str = "tipit-dev-secret-change-me"
    access_token_expire_minutes: int = 60 * 24 * 7
    algorithm: str = "HS256"
    database_url: str = "mysql+pymysql://tipit:tipit_secret@localhost:3306/tipit"
    cors_origins: str = "*"
    seed_data: bool = True


@lru_cache
def get_settings() -> Settings:
    return Settings()
