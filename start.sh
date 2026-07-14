#!/usr/bin/env bash
# start.sh - Inicia el Monitor de Integridad de Archivos
# Uso: ./start.sh [--monitor-only | --dashboard-only]

set -e

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$SCRIPT_DIR"

RED='\033[0;31m'; GREEN='\033[0;32m'; YELLOW='\033[1;33m'
CYAN='\033[0;36m'; BOLD='\033[1m'; NC='\033[0m'

echo -e "${CYAN}${BOLD}"
echo "  ███████╗██╗███╗   ███╗"
echo "  ██╔════╝██║████╗ ████║"
echo "  █████╗  ██║██╔████╔██║"
echo "  ██╔══╝  ██║██║╚██╔╝██║"
echo "  ██║     ██║██║ ╚═╝ ██║"
echo "  ╚═╝     ╚═╝╚═╝     ╚═╝"
echo "  File Integrity Monitor"
echo -e "${NC}"

# ── Verificar Python ─────────────────────────────────────────────────────
if ! command -v python3 &>/dev/null; then
    echo -e "${RED}✗ Python3 no encontrado. Instala Python 3.10+${NC}"
    exit 1
fi

# ── Crear y activar entorno virtual ─────────────────────────────────────
if [ ! -d ".venv" ]; then
    echo -e "${YELLOW}→ Creando entorno virtual...${NC}"
    uv venv .venv
fi
source .venv/bin/activate

# ── Instalar dependencias ─────────────────────────────────────────────────
echo -e "${YELLOW}→ Instalando dependencias...${NC}"
uv pip install -q -r requirements.txt
echo -e "${GREEN}✓ Dependencias instaladas${NC}"

# ── Crear directorio de prueba ───────────────────────────────────────────
TEST_DIR="test_dir"
if [ ! -d "$TEST_DIR" ]; then
    mkdir -p "$TEST_DIR"
    echo "# Directorio de prueba FIM" > "$TEST_DIR/README.md"
    echo -e "${GREEN}✓ Directorio de prueba creado: ${TEST_DIR}/${NC}"
fi

MODE="${1:-all}"

# ── Función para limpiar procesos al salir ───────────────────────────────
cleanup() {
    echo -e "\n${YELLOW}Deteniendo servicios...${NC}"
    kill $MONITOR_PID 2>/dev/null || true
    kill $DASHBOARD_PID 2>/dev/null || true
    echo -e "${GREEN}✓ Servicios detenidos${NC}"
    exit 0
}
trap cleanup SIGINT SIGTERM

# ── Iniciar monitor ──────────────────────────────────────────────────────
if [ "$MODE" != "--dashboard-only" ]; then
    echo -e "\n${CYAN}→ Iniciando backend FIM...${NC}"
    python3 backend/fim_monitor.py &
    MONITOR_PID=$!
    sleep 2
    echo -e "${GREEN}✓ Monitor corriendo (PID: $MONITOR_PID)${NC}"
fi

# ── Iniciar dashboard Streamlit ──────────────────────────────────────────
if [ "$MODE" != "--monitor-only" ]; then
    echo -e "\n${CYAN}→ Iniciando dashboard Streamlit...${NC}"
    streamlit run dashboard/streamlit_app.py \
        --server.port 8501 \
        --server.headless false \
        --theme.base dark \
        --theme.primaryColor "#3b82f6" \
        --theme.backgroundColor "#050b18" \
        --theme.secondaryBackgroundColor "#0a1628" \
        --theme.textColor "#f0f6ff" &
    DASHBOARD_PID=$!
    sleep 3
    echo -e "${GREEN}✓ Dashboard en: ${BOLD}http://localhost:8501${NC}"
fi

echo -e "\n${GREEN}${BOLD}═══════════════════════════════════════${NC}"
echo -e "${GREEN}  FIM Monitor iniciado correctamente${NC}"
echo -e "${GREEN}  Dashboard: http://localhost:8501${NC}"
echo -e "${GREEN}${BOLD}═══════════════════════════════════════${NC}"
echo -e "${YELLOW}  Ctrl+C para detener${NC}\n"

# Esperar indefinidamente
wait
