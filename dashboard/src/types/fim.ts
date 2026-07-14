// src/types/fim.ts
// Tipos TypeScript para el Monitor de Integridad de Archivos

export type Severity = "INFO" | "WARNING" | "CRITICAL";

export type EventType =
  | "file_created"
  | "file_modified"
  | "file_deleted"
  | "file_moved"
  | "permissions_changed"
  | "hash_mismatch"
  | "size_changed"
  | "symlink_changed";

export interface FIMAlert {
  id: number;
  event_type: EventType;
  severity: Severity;
  label: string;
  icon: string;
  color: string;
  path: string;
  filename: string;
  directory: string;
  details: Record<string, unknown>;
  old_hash: string | null;
  new_hash: string | null;
  old_size: number | null;
  new_size: number | null;
  old_permissions: string | null;
  new_permissions: string | null;
  timestamp: number;
  timestamp_iso: string;
}

export interface FIMStats {
  files_monitored: number;
  total_events: number;
  uptime_seconds: number;
  uptime_str: string;
  counts: {
    INFO: number;
    WARNING: number;
    CRITICAL: number;
  };
  connected_clients: number;
  monitored_paths: number;
}

export interface WSMessageInit {
  type: "init";
  stats: FIMStats;
  recent_alerts: FIMAlert[];
  monitored_paths: string[];
  config: {
    paths: string[];
    exclude_patterns: string[];
  };
}

export interface WSMessageAlert {
  type: "alert";
  data: FIMAlert;
  stats: FIMStats;
}

export interface WSMessageStatsUpdate {
  type: "stats_update";
  data: FIMStats;
}

export type WSMessage = WSMessageInit | WSMessageAlert | WSMessageStatsUpdate | { type: "pong" };

export interface ChartPoint {
  label: string;
  info: number;
  warning: number;
  critical: number;
}

export const EVENT_LABELS: Record<EventType, { icon: string; label: string; color: string }> = {
  file_created:        { icon: "➕", label: "Archivo Creado",     color: "#3b82f6" },
  file_modified:       { icon: "✏️", label: "Archivo Modificado", color: "#f59e0b" },
  file_deleted:        { icon: "🗑️", label: "Archivo Eliminado",  color: "#ef4444" },
  file_moved:          { icon: "📦", label: "Archivo Movido",      color: "#f59e0b" },
  permissions_changed: { icon: "🔒", label: "Permisos Cambiados",  color: "#f97316" },
  hash_mismatch:       { icon: "⚠️", label: "Hash Mismatch",       color: "#ef4444" },
  size_changed:        { icon: "📏", label: "Tamaño Cambiado",     color: "#f59e0b" },
  symlink_changed:     { icon: "🔗", label: "Symlink Cambiado",    color: "#a78bfa" },
};

export const SEVERITY_COLOR: Record<Severity, string> = {
  INFO:     "#3b82f6",
  WARNING:  "#f59e0b",
  CRITICAL: "#ef4444",
};
