// src/components/StatusBadge.tsx
import type { FC } from "react";

type Status = "connecting" | "connected" | "disconnected";
interface Props { status: Status; uptime?: string; }

export const StatusBadge: FC<Props> = ({ status, uptime }) => {
  const map = {
    connected:    { label: "Live",       dot: "var(--ok)"       },
    disconnected: { label: "Offline",    dot: "var(--critical)"  },
    connecting:   { label: "Connecting", dot: "var(--warning)"   },
  };
  const { label, dot } = map[status];

  return (
    <div style={{ display: "flex", alignItems: "center", gap: "16px" }}>
      {uptime && (
        <span style={{
          fontFamily: "'JetBrains Mono', monospace",
          fontSize: "11px", color: "var(--gray-4)", letterSpacing: "0.04em",
        }}>
          {uptime}
        </span>
      )}
      <div style={{
        display: "flex", alignItems: "center", gap: "7px",
        fontSize: "11px", fontWeight: 500, color: "var(--gray-2)",
        padding: "5px 11px",
        border: "1px solid var(--border)",
        borderRadius: "4px",
        background: "var(--gray-6)",
      }}>
        <span style={{
          width: "6px", height: "6px", borderRadius: "50%",
          background: dot, flexShrink: 0,
          boxShadow: status === "connected" ? `0 0 0 2px rgba(26,122,74,0.2)` : "none",
        }} />
        {label}
      </div>
    </div>
  );
};
