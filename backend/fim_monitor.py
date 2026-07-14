"""
fim_monitor.py - Orquestador principal del Monitor de Integridad de Archivos
Inicia el WebSocket server y el filesystem watcher.
"""

import asyncio
import json
import time
import threading
import signal
import sys
from pathlib import Path

import websockets
from rich.console import Console
from rich.panel import Panel
from rich.table import Table
from rich import box

# Agregar el directorio raíz al path
sys.path.insert(0, str(Path(__file__).parent.parent))

from backend.config import CONFIG
from backend.database import FIMDatabase
from backend.alerter import AlertManager, Alert
from backend.watcher import FileWatcher, build_baseline

console = Console()

# ── Estado global ──────────────────────────────────────────────────────────
connected_clients: set = set()
alert_manager = AlertManager(
    max_history=CONFIG["alerts"]["max_history"]
)
db: FIMDatabase = None
watcher: FileWatcher = None
stats = {
    "start_time": time.time(),
    "files_monitored": 0,
    "total_events": 0,
}


# ── WebSocket ───────────────────────────────────────────────────────────────

async def broadcast(message: dict):
    """Envía un mensaje a todos los clientes WebSocket conectados"""
    if not connected_clients:
        return
    payload = json.dumps(message)
    disconnected = set()
    for ws in connected_clients.copy():
        try:
            await ws.send(payload)
        except websockets.exceptions.ConnectionClosed:
            disconnected.add(ws)
    connected_clients.difference_update(disconnected)


def on_new_alert(alert: Alert):
    """Callback llamado cuando hay una nueva alerta"""
    global stats
    stats["total_events"] += 1

    # Persistir en base de datos
    db.insert_event(alert.to_db_dict())

    # Preparar mensaje WebSocket
    message = {
        "type": "alert",
        "data": alert.to_dict(),
        "stats": get_stats(),
    }

    # Enviar de forma asíncrona desde el hilo del watcher
    try:
        loop = asyncio.get_event_loop()
        if loop.is_running():
            asyncio.run_coroutine_threadsafe(broadcast(message), loop)
    except RuntimeError:
        pass

    # Log en consola
    severity_colors = {
        "INFO": "cyan",
        "WARNING": "yellow",
        "CRITICAL": "bold red",
    }
    color = severity_colors.get(alert.severity, "white")
    console.print(
        f"[{color}][{alert.severity}][/{color}] {alert.icon} "
        f"[white]{alert.label}[/white] → [dim]{alert.path}[/dim]"
    )


async def websocket_handler(websocket):
    """Maneja una nueva conexión WebSocket"""
    client_addr = websocket.remote_address
    connected_clients.add(websocket)
    console.print(f"[green][WS][/green] Cliente conectado: {client_addr}")

    try:
        # Enviar estado inicial al cliente
        initial_state = {
            "type": "init",
            "stats": get_stats(),
            "recent_alerts": [a.to_dict() for a in alert_manager.get_recent(50)],
            "monitored_paths": watcher.get_monitored_paths() if watcher else [],
            "config": {
                "paths": CONFIG["monitor"]["paths"],
                "exclude_patterns": CONFIG["monitor"]["exclude_patterns"],
            },
        }
        await websocket.send(json.dumps(initial_state))

        # Escuchar mensajes del cliente (comandos)
        async for raw_msg in websocket:
            try:
                msg = json.loads(raw_msg)
                await handle_client_command(websocket, msg)
            except json.JSONDecodeError:
                pass

    except websockets.exceptions.ConnectionClosed:
        pass
    finally:
        connected_clients.discard(websocket)
        console.print(f"[yellow][WS][/yellow] Cliente desconectado: {client_addr}")


async def handle_client_command(websocket, msg: dict):
    """Procesa comandos enviados desde el dashboard"""
    cmd = msg.get("cmd")

    if cmd == "get_stats":
        await websocket.send(json.dumps({
            "type": "stats",
            "data": get_stats(),
        }))

    elif cmd == "get_events":
        limit = msg.get("limit", 100)
        severity = msg.get("severity")
        events = db.get_recent_events(limit=limit, severity=severity)
        await websocket.send(json.dumps({
            "type": "events",
            "data": events,
        }))

    elif cmd == "get_baseline":
        baseline = db.get_all_baseline()
        await websocket.send(json.dumps({
            "type": "baseline",
            "data": baseline[:200],  # Limitar para no saturar
            "total": len(baseline),
        }))

    elif cmd == "ping":
        await websocket.send(json.dumps({"type": "pong"}))


def get_stats() -> dict:
    """Retorna estadísticas actuales del sistema"""
    uptime = int(time.time() - stats["start_time"])
    counts = alert_manager.get_counts()
    return {
        "files_monitored": db.get_baseline_count() if db else 0,
        "total_events": stats["total_events"],
        "uptime_seconds": uptime,
        "uptime_str": format_uptime(uptime),
        "counts": counts,
        "connected_clients": len(connected_clients),
        "monitored_paths": len(CONFIG["monitor"]["paths"]),
    }


def format_uptime(seconds: int) -> str:
    """Formatea los segundos de uptime en formato legible"""
    h = seconds // 3600
    m = (seconds % 3600) // 60
    s = seconds % 60
    return f"{h:02d}:{m:02d}:{s:02d}"


# ── Hilo de estadísticas periódicas ────────────────────────────────────────

async def stats_broadcaster():
    """Envía estadísticas actualizadas cada 5 segundos"""
    while True:
        await asyncio.sleep(5)
        if connected_clients:
            await broadcast({
                "type": "stats_update",
                "data": get_stats(),
            })


# ── Inicio del sistema ──────────────────────────────────────────────────────

async def main():
    global db, watcher

    print_banner()

    # Inicializar base de datos
    db_path = CONFIG["database"]["path"]
    db = FIMDatabase(db_path)
    console.print(f"[green]✓[/green] Base de datos: [dim]{db_path}[/dim]")

    # Registrar callback de alertas
    alert_manager.add_callback(on_new_alert)

    # Construir baseline inicial
    monitor_cfg = CONFIG["monitor"]
    console.print("\n[bold cyan]Construyendo baseline inicial...[/bold cyan]")
    baseline_count = build_baseline(
        paths=monitor_cfg["paths"],
        db=db,
        exclude_patterns=monitor_cfg.get("exclude_patterns", []),
    )
    stats["files_monitored"] = baseline_count

    # Iniciar watcher
    watcher = FileWatcher(
        paths=monitor_cfg["paths"],
        db=db,
        alert_manager=alert_manager,
        exclude_patterns=monitor_cfg.get("exclude_patterns", []),
        max_hash_size_mb=monitor_cfg.get("max_hash_size_mb", 100),
    )
    watcher.start()

    # Iniciar servidor WebSocket
    host = CONFIG["server"]["host"]
    port = CONFIG["server"]["port"]

    console.print(f"\n[bold green]✓ WebSocket server:[/bold green] ws://{host}:{port}")
    console.print(f"[bold green]✓ Dashboard:[/bold green] Abre [link]dashboard/index.html[/link] en tu navegador")
    console.print("\n[dim]Presiona Ctrl+C para detener[/dim]\n")

    # Ejecutar WebSocket server + broadcaster de estadísticas
    async with websockets.serve(websocket_handler, host, port):
        await asyncio.gather(
            stats_broadcaster(),
            asyncio.Future(),  # Mantener corriendo indefinidamente
        )


def print_banner():
    """Imprime el banner de inicio"""
    banner = """
███████╗██╗███╗   ███╗
██╔════╝██║████╗ ████║
█████╗  ██║██╔████╔██║
██╔══╝  ██║██║╚██╔╝██║
██║     ██║██║ ╚═╝ ██║
╚═╝     ╚═╝╚═╝     ╚═╝
File Integrity Monitor
    """
    console.print(Panel(
        f"[bold cyan]{banner}[/bold cyan]",
        title="[bold white]Monitor de Integridad de Archivos[/bold white]",
        border_style="cyan",
        box=box.DOUBLE_EDGE,
    ))

    # Tabla de configuración
    table = Table(box=box.SIMPLE, show_header=False)
    table.add_column("Key", style="dim")
    table.add_column("Value", style="bold")
    table.add_row("Rutas monitoreadas", str(len(CONFIG["monitor"]["paths"])))
    table.add_row("WebSocket port", str(CONFIG["server"]["port"]))
    table.add_row("Base de datos", CONFIG["database"]["path"])
    console.print(table)


def signal_handler(sig, frame):
    """Maneja la señal de interrupción (Ctrl+C)"""
    console.print("\n[yellow]Deteniendo FIM Monitor...[/yellow]")
    if watcher:
        watcher.stop()
    if db:
        db.close()
    console.print("[green]✓ Monitor detenido correctamente[/green]")
    sys.exit(0)


if __name__ == "__main__":
    signal.signal(signal.SIGINT, signal_handler)
    signal.signal(signal.SIGTERM, signal_handler)
    asyncio.run(main())
