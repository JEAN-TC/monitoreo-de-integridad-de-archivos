# 🛡️ Monitor de Integridad de Archivos (FIM)

Sistema de **File Integrity Monitoring** que detecta cambios no autorizados en archivos del sistema y los presenta en un dashboard web en tiempo real.

## 🚀 Inicio Rápido

```bash
# Clonar / navegar al proyecto
cd monitor-de-integridad-de-archivos

# Instalar dependencias
pip install -r requirements.txt

# Opción 1: Iniciar todo (monitor + dashboard)
chmod +x start.sh
./start.sh

# Opción 2: Solo el monitor backend
./start.sh --monitor-only
python3 backend/fim_monitor.py

# Opción 3: Solo el dashboard (requiere BD existente)
./start.sh --dashboard-only
streamlit run dashboard/streamlit_app.py
```

## 🌐 Dashboard

Abre **http://localhost:8501** en tu navegador.

## 🏗️ Arquitectura

```
monitor-de-integridad-de-archivos/
├── backend/
│   ├── fim_monitor.py   # Orquestador principal + WebSocket
│   ├── hasher.py        # Motor SHA-256
│   ├── watcher.py       # Vigilante de filesystem (watchdog)
│   ├── database.py      # Persistencia SQLite
│   ├── alerter.py       # Sistema de alertas por severidad
│   └── config.py        # Carga de configuración
├── dashboard/
│   └── streamlit_app.py # Dashboard web (Python + Plotly + Tailwind)
├── config.yaml          # Configuración de rutas y exclusiones
├── requirements.txt
├── start.sh
└── test_dir/            # Directorio de prueba
```

## ⚙️ Configuración

Edita `config.yaml` para personalizar:

```yaml
monitor:
  paths:
    - "/ruta/a/monitorear"
    - "/otra/ruta"
  exclude_patterns:
    - "*.pyc"
    - ".git"
```

## 🚨 Tipos de Alertas

| Tipo | Severidad | Descripción |
|------|-----------|-------------|
| `file_created` | 🔵 INFO | Nuevo archivo detectado |
| `file_modified` | 🟡 WARNING | Archivo modificado |
| `file_deleted` | 🔴 CRITICAL | Archivo eliminado |
| `file_moved` | 🟡 WARNING | Archivo movido/renombrado |
| `permissions_changed` | 🟡 WARNING | Permisos modificados |
| `hash_mismatch` | 🔴 CRITICAL | Hash SHA-256 no coincide |

## 🧪 Probar el sistema

```bash
cd test_dir

# Crear archivo → INFO
echo "hola" > prueba.txt

# Modificar → WARNING + CRITICAL (hash mismatch)
echo "modificado" >> prueba.txt

# Cambiar permisos → WARNING
chmod 777 prueba.txt

# Eliminar → CRITICAL
rm prueba.txt
```

## 🛠️ Stack Tecnológico

| Capa | Tecnología |
|------|-----------|
| Monitor | Python 3.10+ · `watchdog` |
| Hashing | `hashlib` SHA-256 |
| Persistencia | SQLite |
| Dashboard | Streamlit + Plotly |
| Estilos | Tailwind CSS (CDN) |
