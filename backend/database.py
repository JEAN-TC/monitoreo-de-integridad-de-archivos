"""
database.py - Persistencia SQLite para baseline y eventos FIM
"""

import sqlite3
import json
import time
from pathlib import Path
from typing import Optional


class FIMDatabase:
    """Gestiona la base de datos SQLite del monitor de integridad"""

    def __init__(self, db_path: str):
        self.db_path = str(Path(db_path).expanduser())
        self.conn = sqlite3.connect(self.db_path, check_same_thread=False)
        self.conn.row_factory = sqlite3.Row
        self._init_schema()

    def _init_schema(self):
        """Inicializa el esquema de la base de datos"""
        cursor = self.conn.cursor()

        # Tabla baseline: snapshot inicial de archivos
        cursor.execute("""
            CREATE TABLE IF NOT EXISTS baseline (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                path TEXT UNIQUE NOT NULL,
                sha256 TEXT,
                size INTEGER,
                mtime REAL,
                permissions TEXT,
                is_dir INTEGER DEFAULT 0,
                is_symlink INTEGER DEFAULT 0,
                created_at REAL NOT NULL,
                updated_at REAL NOT NULL
            )
        """)

        # Tabla eventos: historial de todos los cambios detectados
        cursor.execute("""
            CREATE TABLE IF NOT EXISTS events (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                event_type TEXT NOT NULL,
                severity TEXT NOT NULL,
                path TEXT NOT NULL,
                details TEXT,
                old_hash TEXT,
                new_hash TEXT,
                old_size INTEGER,
                new_size INTEGER,
                old_permissions TEXT,
                new_permissions TEXT,
                timestamp REAL NOT NULL
            )
        """)

        # Tabla estadísticas: resumen de eventos
        cursor.execute("""
            CREATE TABLE IF NOT EXISTS stats (
                key TEXT PRIMARY KEY,
                value TEXT NOT NULL,
                updated_at REAL NOT NULL
            )
        """)

        # Índices para búsqueda rápida
        cursor.execute("CREATE INDEX IF NOT EXISTS idx_events_timestamp ON events(timestamp)")
        cursor.execute("CREATE INDEX IF NOT EXISTS idx_events_severity ON events(severity)")
        cursor.execute("CREATE INDEX IF NOT EXISTS idx_baseline_path ON baseline(path)")

        self.conn.commit()

    # ---- Baseline ----

    def upsert_baseline(self, metadata: dict):
        """Inserta o actualiza un archivo en el baseline"""
        now = time.time()
        cursor = self.conn.cursor()
        cursor.execute("""
            INSERT INTO baseline (path, sha256, size, mtime, permissions, is_dir, is_symlink, created_at, updated_at)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
            ON CONFLICT(path) DO UPDATE SET
                sha256 = excluded.sha256,
                size = excluded.size,
                mtime = excluded.mtime,
                permissions = excluded.permissions,
                updated_at = excluded.updated_at
        """, (
            metadata["path"],
            metadata.get("sha256"),
            metadata.get("size"),
            metadata.get("mtime"),
            metadata.get("permissions"),
            int(metadata.get("is_dir", False)),
            int(metadata.get("is_symlink", False)),
            now,
            now,
        ))
        self.conn.commit()

    def get_baseline(self, path: str) -> Optional[dict]:
        """Obtiene el baseline de un archivo específico"""
        cursor = self.conn.cursor()
        row = cursor.execute(
            "SELECT * FROM baseline WHERE path = ?", (path,)
        ).fetchone()
        return dict(row) if row else None

    def remove_baseline(self, path: str):
        """Elimina un archivo del baseline"""
        cursor = self.conn.cursor()
        cursor.execute("DELETE FROM baseline WHERE path = ?", (path,))
        self.conn.commit()

    def get_all_baseline(self) -> list:
        """Retorna todos los archivos del baseline"""
        cursor = self.conn.cursor()
        rows = cursor.execute("SELECT * FROM baseline").fetchall()
        return [dict(row) for row in rows]

    def get_baseline_count(self) -> int:
        """Número de archivos en el baseline"""
        cursor = self.conn.cursor()
        result = cursor.execute("SELECT COUNT(*) FROM baseline").fetchone()
        return result[0]

    # ---- Eventos ----

    def insert_event(self, event: dict) -> int:
        """Registra un nuevo evento en el historial"""
        cursor = self.conn.cursor()
        cursor.execute("""
            INSERT INTO events (event_type, severity, path, details, old_hash, new_hash,
                                old_size, new_size, old_permissions, new_permissions, timestamp)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        """, (
            event.get("event_type"),
            event.get("severity", "INFO"),
            event.get("path"),
            json.dumps(event.get("details", {})),
            event.get("old_hash"),
            event.get("new_hash"),
            event.get("old_size"),
            event.get("new_size"),
            event.get("old_permissions"),
            event.get("new_permissions"),
            event.get("timestamp", time.time()),
        ))
        self.conn.commit()
        return cursor.lastrowid

    def get_recent_events(self, limit: int = 100, severity: str = None) -> list:
        """Obtiene los eventos más recientes"""
        cursor = self.conn.cursor()
        if severity:
            rows = cursor.execute(
                "SELECT * FROM events WHERE severity = ? ORDER BY timestamp DESC LIMIT ?",
                (severity, limit)
            ).fetchall()
        else:
            rows = cursor.execute(
                "SELECT * FROM events ORDER BY timestamp DESC LIMIT ?", (limit,)
            ).fetchall()
        return [dict(row) for row in rows]

    def get_event_counts(self) -> dict:
        """Retorna conteos de eventos por severidad"""
        cursor = self.conn.cursor()
        rows = cursor.execute(
            "SELECT severity, COUNT(*) as count FROM events GROUP BY severity"
        ).fetchall()
        return {row["severity"]: row["count"] for row in rows}

    def get_events_by_hour(self, hours: int = 24) -> list:
        """Eventos agrupados por hora para gráfica de actividad"""
        since = time.time() - (hours * 3600)
        cursor = self.conn.cursor()
        rows = cursor.execute("""
            SELECT
                CAST((timestamp - ?) / 3600 AS INTEGER) as hour_offset,
                severity,
                COUNT(*) as count
            FROM events
            WHERE timestamp >= ?
            GROUP BY hour_offset, severity
            ORDER BY hour_offset
        """, (since, since)).fetchall()
        return [dict(row) for row in rows]

    def close(self):
        """Cierra la conexión a la base de datos"""
        self.conn.close()
