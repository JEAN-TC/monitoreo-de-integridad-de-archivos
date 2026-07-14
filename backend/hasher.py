"""
hasher.py - Motor de cálculo de hashes criptográficos SHA-256
"""

import hashlib
import os
import stat
from pathlib import Path
from typing import Optional


CHUNK_SIZE = 65536  # 64 KB chunks para archivos grandes


def compute_sha256(filepath: str) -> Optional[str]:
    """
    Calcula el hash SHA-256 de un archivo.
    Retorna None si el archivo no es accesible.
    """
    try:
        sha256 = hashlib.sha256()
        with open(filepath, "rb") as f:
            while chunk := f.read(CHUNK_SIZE):
                sha256.update(chunk)
        return sha256.hexdigest()
    except (PermissionError, FileNotFoundError, OSError):
        return None


def compute_md5(filepath: str) -> Optional[str]:
    """Calcula el hash MD5 (más rápido, para verificación rápida)"""
    try:
        md5 = hashlib.md5()
        with open(filepath, "rb") as f:
            while chunk := f.read(CHUNK_SIZE):
                md5.update(chunk)
        return md5.hexdigest()
    except (PermissionError, FileNotFoundError, OSError):
        return None


def get_file_metadata(filepath: str) -> Optional[dict]:
    """
    Obtiene metadata completa de un archivo.
    Retorna dict con: size, mtime, permissions, owner, hash
    """
    try:
        path = Path(filepath)
        stat_info = path.stat()

        # Permisos en formato octal (ej: 644)
        permissions = oct(stat.S_IMODE(stat_info.st_mode))

        # Tamaño del archivo en bytes
        size = stat_info.st_size

        # Tiempo de modificación
        mtime = stat_info.st_mtime

        # Hash SHA-256
        sha256 = compute_sha256(filepath)

        return {
            "path": str(filepath),
            "size": size,
            "mtime": mtime,
            "permissions": permissions,
            "sha256": sha256,
            "is_dir": path.is_dir(),
            "is_symlink": path.is_symlink(),
        }
    except (PermissionError, FileNotFoundError, OSError):
        return None


def compare_metadata(old: dict, new: dict) -> list:
    """
    Compara dos snapshots de metadata y retorna lista de cambios.
    """
    changes = []

    if old["sha256"] != new["sha256"]:
        changes.append({
            "type": "hash_changed",
            "field": "sha256",
            "old": old["sha256"],
            "new": new["sha256"],
            "severity": "CRITICAL",
        })

    if old["size"] != new["size"]:
        changes.append({
            "type": "size_changed",
            "field": "size",
            "old": old["size"],
            "new": new["size"],
            "severity": "WARNING",
        })

    if old["permissions"] != new["permissions"]:
        changes.append({
            "type": "permissions_changed",
            "field": "permissions",
            "old": old["permissions"],
            "new": new["permissions"],
            "severity": "WARNING",
        })

    return changes
