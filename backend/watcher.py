"""
watcher.py - Vigilante de eventos del filesystem usando watchdog
"""

import os
import fnmatch
import time
from pathlib import Path
from watchdog.observers import Observer
from watchdog.events import FileSystemEventHandler

from backend.hasher import get_file_metadata, compare_metadata
from backend.alerter import Alert, AlertManager
from backend.database import FIMDatabase


class FIMEventHandler(FileSystemEventHandler):
    """Manejador de eventos del filesystem para el FIM"""

    def __init__(
        self,
        db: FIMDatabase,
        alert_manager: AlertManager,
        exclude_patterns: list = None,
        max_hash_size_mb: int = 100,
    ):
        super().__init__()
        self.db = db
        self.alert_manager = alert_manager
        self.exclude_patterns = exclude_patterns or []
        self.max_hash_size_bytes = max_hash_size_mb * 1024 * 1024

    def _is_excluded(self, path: str) -> bool:
        """Verifica si el path debe ser excluido según los patrones"""
        basename = os.path.basename(path)
        for pattern in self.exclude_patterns:
            if fnmatch.fnmatch(basename, pattern):
                return True
            if fnmatch.fnmatch(path, f"*{pattern}*"):
                return True
        return False

    def on_created(self, event):
        """Evento: archivo o directorio creado"""
        if self._is_excluded(event.src_path):
            return

        metadata = get_file_metadata(event.src_path)
        if metadata:
            self.db.upsert_baseline(metadata)

        alert = Alert(
            event_type="file_created",
            path=event.src_path,
            details={"is_directory": event.is_directory},
            new_hash=metadata.get("sha256") if metadata else None,
            new_size=metadata.get("size") if metadata else None,
        )
        self.alert_manager.emit(alert)

    def on_modified(self, event):
        """Evento: archivo modificado"""
        if event.is_directory or self._is_excluded(event.src_path):
            return

        old_baseline = self.db.get_baseline(event.src_path)
        new_metadata = get_file_metadata(event.src_path)

        if not new_metadata:
            return

        if old_baseline:
            # Comparar con baseline para detectar qué cambió
            old_snapshot = {
                "sha256": old_baseline.get("sha256"),
                "size": old_baseline.get("size"),
                "permissions": old_baseline.get("permissions"),
            }
            new_snapshot = {
                "sha256": new_metadata.get("sha256"),
                "size": new_metadata.get("size"),
                "permissions": new_metadata.get("permissions"),
            }
            changes = compare_metadata(old_snapshot, new_snapshot)

            if not changes:
                return  # Sin cambios relevantes

            # Determinar el tipo de alerta más grave
            event_type = "file_modified"
            if any(c["type"] == "permissions_changed" for c in changes):
                event_type = "permissions_changed"
            if any(c["type"] == "hash_changed" for c in changes):
                event_type = "hash_mismatch"

            alert = Alert(
                event_type=event_type,
                path=event.src_path,
                details={"changes": changes},
                old_hash=old_baseline.get("sha256"),
                new_hash=new_metadata.get("sha256"),
                old_size=old_baseline.get("size"),
                new_size=new_metadata.get("size"),
                old_permissions=old_baseline.get("permissions"),
                new_permissions=new_metadata.get("permissions"),
            )
            self.alert_manager.emit(alert)
        else:
            # No hay baseline, tratar como modificación simple
            alert = Alert(
                event_type="file_modified",
                path=event.src_path,
                new_hash=new_metadata.get("sha256"),
                new_size=new_metadata.get("size"),
            )
            self.alert_manager.emit(alert)

        # Actualizar baseline
        self.db.upsert_baseline(new_metadata)

    def on_deleted(self, event):
        """Evento: archivo o directorio eliminado"""
        if self._is_excluded(event.src_path):
            return

        old_baseline = self.db.get_baseline(event.src_path)
        self.db.remove_baseline(event.src_path)

        alert = Alert(
            event_type="file_deleted",
            path=event.src_path,
            details={"is_directory": event.is_directory},
            old_hash=old_baseline.get("sha256") if old_baseline else None,
            old_size=old_baseline.get("size") if old_baseline else None,
        )
        self.alert_manager.emit(alert)

    def on_moved(self, event):
        """Evento: archivo o directorio movido/renombrado"""
        if self._is_excluded(event.src_path):
            return

        old_baseline = self.db.get_baseline(event.src_path)
        self.db.remove_baseline(event.src_path)

        new_metadata = get_file_metadata(event.dest_path)
        if new_metadata:
            self.db.upsert_baseline(new_metadata)

        alert = Alert(
            event_type="file_moved",
            path=event.src_path,
            details={
                "dest_path": event.dest_path,
                "is_directory": event.is_directory,
            },
            old_hash=old_baseline.get("sha256") if old_baseline else None,
        )
        self.alert_manager.emit(alert)


class FileWatcher:
    """Gestiona el observer de watchdog para múltiples directorios"""

    def __init__(
        self,
        paths: list,
        db: FIMDatabase,
        alert_manager: AlertManager,
        exclude_patterns: list = None,
        max_hash_size_mb: int = 100,
    ):
        self.paths = paths
        self.observer = Observer()
        self.handler = FIMEventHandler(
            db=db,
            alert_manager=alert_manager,
            exclude_patterns=exclude_patterns,
            max_hash_size_mb=max_hash_size_mb,
        )
        self._monitored_paths = []

    def start(self):
        """Inicia el monitoreo de todos los directorios configurados"""
        for path in self.paths:
            p = Path(path)
            if not p.exists():
                print(f"[WARN] Directorio no encontrado, creando: {path}")
                p.mkdir(parents=True, exist_ok=True)

            self.observer.schedule(self.handler, str(p), recursive=True)
            self._monitored_paths.append(str(p))
            print(f"[FIM] Monitoreando: {path}")

        self.observer.start()
        print(f"[FIM] Watcher activo en {len(self._monitored_paths)} ruta(s)")

    def stop(self):
        """Detiene el monitoreo"""
        self.observer.stop()
        self.observer.join()
        print("[FIM] Watcher detenido")

    def get_monitored_paths(self) -> list:
        return self._monitored_paths


def build_baseline(paths: list, db: FIMDatabase, exclude_patterns: list = None) -> int:
    """
    Escanea todos los archivos en las rutas configuradas y construye el baseline inicial.
    Retorna el número de archivos procesados.
    """
    from backend.hasher import get_file_metadata
    exclude_patterns = exclude_patterns or []
    count = 0

    for base_path in paths:
        p = Path(base_path)
        if not p.exists():
            continue

        print(f"[BASELINE] Escaneando {base_path}...")

        for file_path in p.rglob("*"):
            # Omitir directorios y excluidos
            if file_path.is_dir():
                continue

            # Verificar exclusiones
            excluded = False
            for pattern in exclude_patterns:
                if fnmatch.fnmatch(file_path.name, pattern):
                    excluded = True
                    break
            if excluded:
                continue

            metadata = get_file_metadata(str(file_path))
            if metadata:
                db.upsert_baseline(metadata)
                count += 1

    print(f"[BASELINE] Completado: {count} archivos indexados")
    return count
