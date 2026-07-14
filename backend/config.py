"""
config.py - Carga y gestión de configuración del FIM
"""

import os
import yaml
from pathlib import Path


BASE_DIR = Path(__file__).parent.parent


def load_config(config_path: str = None) -> dict:
    """Carga la configuración desde config.yaml"""
    if config_path is None:
        config_path = BASE_DIR / "config.yaml"

    with open(config_path, "r") as f:
        config = yaml.safe_load(f)

    # Expandir rutas de usuario (~)
    paths = config.get("monitor", {}).get("paths", [])
    config["monitor"]["paths"] = [
        str(Path(p).expanduser()) for p in paths
    ]

    return config


# Configuración global
CONFIG = load_config()
