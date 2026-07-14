#!/usr/bin/env bash
# Script para ejecutar FIM globalmente desde cualquier directorio

PROJECT_DIR="/home/jeantc/Proyectos/monitor-de-integridad-de-archivos"

show_help() {
    echo "FIM (File Integrity Monitor) - CLI"
    echo "Uso: fim [comando]"
    echo ""
    echo "Comandos:"
    echo "  start      Inicia el backend de monitoreo y el Dashboard"
    echo "  stop       Detiene todos los servicios en ejecución"
    echo "  test       Simula eventos en el directorio de pruebas (crear, modificar, borrar)"
    echo "  status     Muestra el estado de los procesos"
    echo "  help       Muestra esta pantalla de ayuda"
}

case "$1" in
    start)
        echo "Iniciando FIM..."
        cd "$PROJECT_DIR"
        ./start.sh
        ;;
    stop)
        echo "Deteniendo procesos de FIM..."
        pkill -f "fim_monitor.py" || true
        pkill -f "vite --port 5173" || true
        pkill -f "vite" || true
        echo "Servicios detenidos."
        ;;
    status)
        echo "--- Estado de Procesos FIM ---"
        if pgrep -f "fim_monitor.py" > /dev/null; then
            echo "Backend: corriendo [ACTIVO]"
        else
            echo "Backend: no detectado [APAGADO]"
        fi

        if pgrep -f "vite" > /dev/null; then
            echo "Dashboard (Vite): corriendo [ACTIVO]"
        else
            echo "Dashboard (Vite): no detectado [APAGADO]"
        fi
        ;;
    test)
        echo "Simulando eventos en el directorio de pruebas..."
        TEST_DIR="$PROJECT_DIR/test_dir"
        mkdir -p "$TEST_DIR"
        
        echo "1. Creando archivo 'test_fim.txt'..."
        echo "Registro inicial" > "$TEST_DIR/test_fim.txt"
        sleep 2
        
        echo "2. Modificando 'test_fim.txt'..."
        echo "Modificacion de prueba" >> "$TEST_DIR/test_fim.txt"
        sleep 2
        
        echo "3. Cambiando permisos a 777..."
        chmod 777 "$TEST_DIR/test_fim.txt"
        sleep 2
        
        echo "4. Eliminando 'test_fim.txt'..."
        rm "$TEST_DIR/test_fim.txt"
        echo "Simulación terminada. Revisa el dashboard en http://localhost:5174"
        ;;
    *)
        show_help
        ;;
esac
