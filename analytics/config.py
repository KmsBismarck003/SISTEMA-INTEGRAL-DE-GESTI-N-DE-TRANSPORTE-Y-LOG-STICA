import os
from dotenv import load_dotenv

# Load environment variables from .env file if it exists
load_dotenv()

MONGO_URI = os.getenv("MONGO_URI", "mongodb://localhost:27017/")
DB_NAME = os.getenv("DB_NAME", "sig_log")
DW_DB_NAME = os.getenv("DW_DB_NAME", "sig_log_dw")
PORT = int(os.getenv("ANALYTICS_PORT", "8000"))
HOST = os.getenv("ANALYTICS_HOST", "0.0.0.0")

# Shared JWT secret with the Spring backend (must match JWT_SECRET used by SIG-LOG).
# Default matches the local-development fallback in backend application.yml.
JWT_SECRET = os.getenv(
    "JWT_SECRET",
    "dGhpcy1pcy1hLXNlY3VyZS1hbmQtc3VmaWNpZW50bHktbG9uZy1zZWNyZXQta2V5LWZvci1zaWdsb2ctand0LXNpZ25pbmc=",
)

# Frontend origin allowed to call the analytics service.
CORS_ORIGIN = os.getenv("CORS_ORIGIN", "http://localhost:5173")

# Whether the analytics API requires a valid JWT (recommended: true).
REQUIRE_AUTH = os.getenv("REQUIRE_AUTH", "true").lower() in ("1", "true", "yes")