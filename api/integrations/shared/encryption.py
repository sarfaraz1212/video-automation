"""AES-256-GCM encryption for values stored at rest.

Stored format: ``v{key_version}:{b64url(nonce)}:{b64url(ciphertext)}``.
The AAD binds each ciphertext to one table, row and column.
"""

import base64
import binascii
import os
import re
from collections.abc import Mapping

from cryptography.exceptions import InvalidTag
from cryptography.hazmat.primitives.ciphers.aead import AESGCM
from pydantic import SecretStr

from integrations.errors import ConfigurationError, ErrorCode

KEY_BYTES = 32
NONCE_BYTES = 12
_STORED = re.compile(r"v([0-9]{1,9}):([A-Za-z0-9_-]+):([A-Za-z0-9_-]+)")


def _b64url_encode(data: bytes) -> str:
    return base64.urlsafe_b64encode(data).rstrip(b"=").decode("ascii")


def _b64_decode(text: str) -> bytes:
    """Accepts standard or URL-safe base64, with or without padding."""
    normalized = text.strip().rstrip("=").replace("-", "+").replace("_", "/")
    return base64.b64decode(normalized + "=" * (-len(normalized) % 4), validate=True)


def parse_keyring(spec: str) -> dict[int, bytes]:
    """Parse ``1:<base64>,2:<base64>``. Error messages never include key material."""
    keys: dict[int, bytes] = {}
    for position, entry in enumerate(filter(None, (e.strip() for e in spec.split(","))), 1):
        version_text, separator, encoded = entry.partition(":")
        if not separator or not re.fullmatch(r"[1-9][0-9]{0,8}", version_text):
            raise ValueError(f"key entry {position} must look like <version>:<base64 key>")
        version = int(version_text)
        if version in keys:
            raise ValueError(f"key version {version} is listed twice")
        try:
            key = _b64_decode(encoded)
        except (binascii.Error, ValueError):
            raise ValueError(f"key version {version} is not valid base64") from None
        if len(key) != KEY_BYTES:
            raise ValueError(f"key version {version} must be exactly {KEY_BYTES} bytes")
        keys[version] = key
    if not keys:
        raise ValueError("no encryption keys were provided")
    return keys


def _decryption_failed() -> ConfigurationError:
    return ConfigurationError(
        "A stored value could not be decrypted.", code=ErrorCode.DECRYPTION_FAILED
    )


def _aad(table: str, row_id: str, field: str) -> bytes:
    return f"{table}:{row_id}:{field}".encode()


class TokenCipher:
    def __init__(self, keys: Mapping[int, bytes], active_version: int) -> None:
        if active_version not in keys:
            raise ConfigurationError("The active encryption key version has no key.")
        if any(len(key) != KEY_BYTES for key in keys.values()):
            raise ConfigurationError(f"Encryption keys must be exactly {KEY_BYTES} bytes.")
        self._ciphers = {version: AESGCM(key) for version, key in keys.items()}
        self.active_version = active_version

    def encrypt(self, plaintext: SecretStr, *, table: str, row_id: str, field: str) -> str:
        nonce = os.urandom(NONCE_BYTES)
        ciphertext = self._ciphers[self.active_version].encrypt(
            nonce, plaintext.get_secret_value().encode(), _aad(table, row_id, field)
        )
        return f"v{self.active_version}:{_b64url_encode(nonce)}:{_b64url_encode(ciphertext)}"

    def decrypt(self, stored: str, *, table: str, row_id: str, field: str) -> SecretStr:
        match = _STORED.fullmatch(stored)
        if match is None or int(match[1]) not in self._ciphers:
            raise _decryption_failed()
        try:
            plaintext = self._ciphers[int(match[1])].decrypt(
                _b64_decode(match[2]), _b64_decode(match[3]), _aad(table, row_id, field)
            )
        except (InvalidTag, binascii.Error, ValueError):
            raise _decryption_failed() from None
        return SecretStr(plaintext.decode())

    def reencrypt(self, stored: str, *, table: str, row_id: str, field: str) -> str:
        plaintext = self.decrypt(stored, table=table, row_id=row_id, field=field)
        return self.encrypt(plaintext, table=table, row_id=row_id, field=field)
