"""
alerter.py - Sistema de clasificación y gestión de alertas FIM
"""

import time
from typing import Optional


# Mapa de tipos de evento a severidad y descripción
EVENT_DEFINITIONS = {
    "file_created": {
        "severity": "INFO",
        "label": "Archivo Creado",
        "icon": "➕",
        "color": "#3b82f6",
    },
    "file_modified": {
        "severity": "WARNING",
        "label": "Archivo Modificado",
        "icon": "✏️",
        "color": "#f59e0b",
    },
    "file_deleted": {
        "severity": "CRITICAL",
        "label": "Archivo Eliminado",
        "icon": "🗑️",
        "color": "#ef4444",
    },
    "file_moved": {
        "severity": "WARNING",
        "label": "Archivo Movido",
        "icon": "📦",
        "color": "#f59e0b",
    },
    "permissions_changed": {
        "severity": "WARNING",
        "label": "Permisos Cambiados",
        "icon": "🔒",
        "color": "#f97316",
    },
    "hash_mismatch": {
        "severity": "CRITICAL",
        "label": "Hash Mismatch",
        "icon": "⚠️",
        "color": "#ef4444",
    },
    "size_changed": {
        "severity": "WARNING",
        "label": "Tamaño Cambiado",
        "icon": "📏",
        "color": "#f59e0b",
    },
    "symlink_changed": {
        "severity": "WARNING",
        "label": "Symlink Cambiado",
        "icon": "🔗",
        "color": "#a78bfa",
    },
}

SEVERITY_ORDER = {"INFO": 0, "WARNING": 1, "CRITICAL": 2}


class Alert:
    """Representa una alerta del sistema FIM"""

    def __init__(
        self,
        event_type: str,
        path: str,
        details: dict = None,
        old_hash: str = None,
        new_hash: str = None,
        old_size: int = None,
        new_size: int = None,
        old_permissions: str = None,
        new_permissions: str = None,
        timestamp: float = None,
    ):
        self.event_type = event_type
        self.path = path
        self.details = details or {}
        self.old_hash = old_hash
        self.new_hash = new_hash
        self.old_size = old_size
        self.new_size = new_size
        self.old_permissions = old_permissions
        self.new_permissions = new_permissions
        self.timestamp = timestamp or time.time()

        # Obtener definición del evento
        event_def = EVENT_DEFINITIONS.get(event_type, {
            "severity": "INFO",
            "label": event_type,
            "icon": "ℹ️",
            "color": "#6b7280",
        })

        self.severity = event_def["severity"]
        self.label = event_def["label"]
        self.icon = event_def["icon"]
        self.color = event_def["color"]

    def to_dict(self) -> dict:
        """Serializa la alerta para enviar por WebSocket"""
        return {
            "id": int(self.timestamp * 1000),
            "event_type": self.event_type,
            "severity": self.severity,
            "label": self.label,
            "icon": self.icon,
            "color": self.color,
            "path": self.path,
            "filename": self.path.split("/")[-1],
            "directory": "/".join(self.path.split("/")[:-1]),
            "details": self.details,
            "old_hash": self.old_hash,
            "new_hash": self.new_hash,
            "old_size": self.old_size,
            "new_size": self.new_size,
            "old_permissions": self.old_permissions,
            "new_permissions": self.new_permissions,
            "timestamp": self.timestamp,
            "timestamp_iso": time.strftime(
                "%Y-%m-%dT%H:%M:%S", time.localtime(self.timestamp)
            ),
        }

    def to_db_dict(self) -> dict:
        """Formato para insertar en base de datos"""
        return {
            "event_type": self.event_type,
            "severity": self.severity,
            "path": self.path,
            "details": self.details,
            "old_hash": self.old_hash,
            "new_hash": self.new_hash,
            "old_size": self.old_size,
            "new_size": self.new_size,
            "old_permissions": self.old_permissions,
            "new_permissions": self.new_permissions,
            "timestamp": self.timestamp,
        }


class AlertManager:
    """Gestiona el historial de alertas en memoria"""

    def __init__(self, max_history: int = 500):
        self.max_history = max_history
        self._alerts: list[Alert] = []
        self._callbacks: list = []

    def add_callback(self, callback):
        """Registra un callback para nuevas alertas"""
        self._callbacks.append(callback)

    def emit(self, alert: Alert):
        """Emite una nueva alerta"""
        self._alerts.append(alert)
        # Mantener solo las últimas N alertas
        if len(self._alerts) > self.max_history:
            self._alerts = self._alerts[-self.max_history:]

        # Notificar callbacks (para WebSocket)
        for callback in self._callbacks:
            callback(alert)

    def get_recent(self, limit: int = 50) -> list[Alert]:
        """Retorna las alertas más recientes"""
        return self._alerts[-limit:][::-1]

    def get_counts(self) -> dict:
        """Conteos por severidad"""
        counts = {"INFO": 0, "WARNING": 0, "CRITICAL": 0}
        for alert in self._alerts:
            counts[alert.severity] = counts.get(alert.severity, 0) + 1
        return counts

    def get_total(self) -> int:
        return len(self._alerts)
