"""JWT authentication for the SIG-LOG Analytics service.

The analytics service validates the same HS256 JWT issued by the Spring backend
using a shared secret. This prevents unauthenticated access to the ML/ETL endpoints.
"""
import base64
import json
import time
from typing import Optional

from fastapi import Depends, HTTPException, Request
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer

from config import JWT_SECRET, REQUIRE_AUTH

_ALGORITHM = "HS256"
_bearer = HTTPBearer(auto_error=False)


def _decode_secret() -> bytes:
    try:
        return base64.b64decode(JWT_SECRET)
    except Exception:
        return JWT_SECRET.encode("utf-8")


def _decode_payload(token: str) -> dict:
    try:
        header_b64, payload_b64, _signature = token.split(".")
        # Add padding back for base64url decoding
        padding = "=" * (-len(payload_b64) % 4)
        payload_json = base64.urlsafe_b64decode(payload_b64 + padding)
        return json.loads(payload_json)
    except Exception as exc:
        raise HTTPException(status_code=401, detail="Token JWT inválido") from exc


def _verify_signature(token: str, secret: bytes) -> bool:
    """Verify the HMAC-SHA256 signature of an unencoded JWT using the stdlib."""
    import hashlib
    import hmac

    try:
        signing_input, _signature_b64 = token.rsplit(".", 1)
        expected = hmac.new(secret, signing_input.encode("utf-8"), hashlib.sha256).digest()
        padding = "=" * (-len(_signature_b64) % 4)
        provided = base64.urlsafe_b64decode(_signature_b64 + padding)
        return hmac.compare_digest(expected, provided)
    except Exception:
        return False


def _validate_token(token: str) -> dict:
    payload = _decode_payload(token)
    if not _verify_signature(token, _decode_secret()):
        raise HTTPException(status_code=401, detail="Firma JWT inválida")
    exp = payload.get("exp")
    if exp is not None and time.time() > float(exp):
        raise HTTPException(status_code=401, detail="Token JWT expirado")
    return payload


def get_current_user_claims(
    credentials: Optional[HTTPAuthorizationCredentials] = Depends(_bearer),
) -> dict:
    if not REQUIRE_AUTH:
        return {"username": "anonymous", "role": "ANALYST"}
    if credentials is None or not credentials.credentials:
        raise HTTPException(status_code=401, detail="Autenticación requerida")
    return _validate_token(credentials.credentials)


def verify_token_from_request(request: Request) -> dict:
    """Validation hook usable from plain endpoints that need a token."""
    auth = request.headers.get("Authorization", "")
    if not REQUIRE_AUTH:
        return {"username": "anonymous", "role": "ANALYST"}
    if not auth.startswith("Bearer "):
        raise HTTPException(status_code=401, detail="Autenticación requerida")
    return _validate_token(auth[7:])