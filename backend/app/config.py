from pydantic_settings import BaseSettings


class Settings(BaseSettings):
    app_env: str = "dev"
    database_url: str = "postgresql+psycopg://coral:coral@localhost:5432/coral"
    redis_url: str = "redis://localhost:6379/0"
    storage_path: str = "./storage"

    s3_endpoint: str | None = None
    s3_access_key: str | None = None
    s3_secret_key: str | None = None
    s3_bucket: str | None = None
    s3_secure: bool = False

    embedding_model: str = "BAAI/bge-m3"
    embedding_dim: int = 1024
    llm_provider: str = "openai"
    llm_model: str = "gpt-4o"

    jwt_secret: str = "change_me"
    jwt_alg: str = "HS256"

    # API keys (optional; most SDKs also read directly from env)
    openai_api_key: str | None = None
    cohere_api_key: str | None = None
    hf_token: str | None = None

    class Config:
        env_file = ".env"
        env_prefix = ""


settings = Settings()
