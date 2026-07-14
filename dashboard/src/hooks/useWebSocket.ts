// src/hooks/useWebSocket.ts
import { useEffect, useRef, useCallback, useState } from "react";
import type { WSMessage, FIMAlert, FIMStats } from "../types/fim";

type ConnectionStatus = "connecting" | "connected" | "disconnected";

interface UseWebSocketReturn {
  status: ConnectionStatus;
  stats: FIMStats | null;
  alerts: FIMAlert[];
  monitoredPaths: string[];
}

const WS_URL = "ws://localhost:8765";
const RECONNECT_MS = 3000;
const MAX_ALERTS = 200;

const DEFAULT_STATS: FIMStats = {
  files_monitored: 0,
  total_events: 0,
  uptime_seconds: 0,
  uptime_str: "00:00:00",
  counts: { INFO: 0, WARNING: 0, CRITICAL: 0 },
  connected_clients: 0,
  monitored_paths: 0,
};

export function useWebSocket(): UseWebSocketReturn {
  const [status, setStatus] = useState<ConnectionStatus>("connecting");
  const [stats, setStats] = useState<FIMStats | null>(null);
  const [alerts, setAlerts] = useState<FIMAlert[]>([]);
  const [monitoredPaths, setMonitoredPaths] = useState<string[]>([]);

  const wsRef = useRef<WebSocket | null>(null);
  const reconnectTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const mountedRef = useRef(true);

  const connect = useCallback(() => {
    if (!mountedRef.current) return;
    setStatus("connecting");

    try {
      const ws = new WebSocket(WS_URL);
      wsRef.current = ws;

      ws.onopen = () => {
        if (!mountedRef.current) return;
        setStatus("connected");
        if (reconnectTimer.current) clearTimeout(reconnectTimer.current);
      };

      ws.onmessage = (event: MessageEvent) => {
        if (!mountedRef.current) return;
        try {
          const msg: WSMessage = JSON.parse(event.data as string);
          handleMessage(msg);
        } catch {
          // ignore parse errors
        }
      };

      ws.onclose = () => {
        if (!mountedRef.current) return;
        setStatus("disconnected");
        reconnectTimer.current = setTimeout(connect, RECONNECT_MS);
      };

      ws.onerror = () => {
        if (!mountedRef.current) return;
        setStatus("disconnected");
        ws.close();
      };
    } catch {
      setStatus("disconnected");
      reconnectTimer.current = setTimeout(connect, RECONNECT_MS);
    }
  }, []);

  function handleMessage(msg: WSMessage) {
    switch (msg.type) {
      case "init":
        if (msg.stats) setStats(msg.stats);
        if (msg.monitored_paths) setMonitoredPaths(msg.monitored_paths);
        if (msg.recent_alerts) {
          setAlerts([...msg.recent_alerts].reverse().slice(0, MAX_ALERTS));
        }
        break;

      case "alert":
        if (msg.stats) setStats(msg.stats);
        setAlerts((prev) => {
          const next = [msg.data, ...prev];
          return next.slice(0, MAX_ALERTS);
        });
        break;

      case "stats_update":
        if (msg.data) setStats(msg.data);
        break;
    }
  }

  // Ping keep-alive
  useEffect(() => {
    const id = setInterval(() => {
      if (wsRef.current?.readyState === WebSocket.OPEN) {
        wsRef.current.send(JSON.stringify({ cmd: "ping" }));
      }
    }, 30_000);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    mountedRef.current = true;
    connect();
    return () => {
      mountedRef.current = false;
      if (reconnectTimer.current) clearTimeout(reconnectTimer.current);
      wsRef.current?.close();
    };
  }, [connect]);

  return { status, stats, alerts, monitoredPaths };
}
