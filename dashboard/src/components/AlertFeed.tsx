// src/components/AlertFeed.tsx
import { useState, type FC } from "react";
import type { FIMAlert, Severity } from "../types/fim";
import { EVENT_LABELS } from "../types/fim";

interface Props { alerts: FIMAlert[] }
type Filter = Severity | "ALL";

const FILTERS: { key: Filter; label: string }[] = [
  { key: "ALL",      label: "All"      },
  { key: "CRITICAL", label: "Critical" },
  { key: "WARNING",  label: "Warning"  },
  { key: "INFO",     label: "Info"     },
];

const SEV_COLOR: Record<Severity, string> = {
  CRITICAL: "var(--critical)",
  WARNING:  "var(--warning)",
  INFO:     "var(--gray-4)",
};

function timeStr(ts: number) {
  return new Date(ts * 1000).toLocaleTimeString("en-GB", {
    hour: "2-digit", minute: "2-digit", second: "2-digit",
  });
}

function truncate(path: string, max = 56): string {
  if (path.length <= max) return path;
  const name = path.split("/").pop() ?? "";
  const s = `…/${name}`;
  return s.length > max ? `…${name.slice(-max)}` : s;
}

export const AlertFeed: FC<Props> = ({ alerts }) => {
  const [filter, setFilter] = useState<Filter>("ALL");
  const rows = filter === "ALL" ? alerts : alerts.filter((a) => a.severity === filter);

  return (
    <section style={{ background: "var(--white)", border: "1px solid var(--border)", borderRadius: "6px", overflow: "hidden" }}>

      {/* Header */}
      <div style={{
        display: "flex", alignItems: "center", justifyBetween: "space-between",
        justifyContent: "space-between",
        padding: "13px 20px", borderBottom: "2px solid var(--black)",
      }}>
        <span style={{
          fontFamily: "'Playfair Display', serif",
          fontSize: "15px", fontWeight: 700, color: "var(--black)",
        }}>
          Event Log
        </span>
        <div style={{ display: "flex", gap: "2px" }}>
          {FILTERS.map(({ key, label }) => {
            const active = filter === key;
            return (
              <button key={key} onClick={() => setFilter(key)} style={{
                padding: "4px 11px",
                border: "1px solid " + (active ? "var(--black)" : "var(--border)"),
                borderRadius: "3px",
                background: active ? "var(--black)" : "transparent",
                color: active ? "var(--white)" : "var(--gray-3)",
                fontSize: "10px", fontWeight: 600,
                textTransform: "uppercase", letterSpacing: "0.06em",
                cursor: "pointer", transition: "all 0.15s",
              }}>
                {label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Column headers */}
      <div style={{
        display: "grid",
        gridTemplateColumns: "8px 130px 1fr 120px 85px",
        gap: "0 16px",
        padding: "8px 20px",
        borderBottom: "1px solid var(--border)",
        background: "var(--gray-6)",
      }}>
        {["", "Event", "Path", "SHA-256", "Time"].map((h) => (
          <span key={h} style={{
            fontSize: "9px", fontWeight: 700, color: "var(--gray-3)",
            textTransform: "uppercase", letterSpacing: "0.1em",
            textAlign: h === "Time" ? "right" : "left",
          }}>
            {h}
          </span>
        ))}
      </div>

      {/* Rows */}
      <div style={{ maxHeight: "400px", overflowY: "auto" }}>
        {rows.length === 0 ? (
          <div style={{ padding: "52px 20px", textAlign: "center", color: "var(--gray-4)", fontSize: "13px" }}>
            No events recorded yet
          </div>
        ) : (
          rows.map((alert) => {
            const def = EVENT_LABELS[alert.event_type];
            return (
              <div
                key={alert.id}
                style={{
                  display: "grid",
                  gridTemplateColumns: "8px 130px 1fr 120px 85px",
                  gap: "0 16px",
                  padding: "10px 20px",
                  borderBottom: "1px solid var(--gray-6)",
                  alignItems: "center",
                  transition: "background 0.1s",
                  animation: "fadeRow 0.2s ease",
                }}
                onMouseEnter={(e) => (e.currentTarget.style.background = "var(--gray-6)")}
                onMouseLeave={(e) => (e.currentTarget.style.background = "transparent")}
              >
                {/* Severity marker */}
                <span style={{
                  display: "inline-block", width: "3px", height: "32px",
                  background: SEV_COLOR[alert.severity],
                  borderRadius: "2px",
                }} />

                {/* Event */}
                <span style={{ fontSize: "12px", fontWeight: 600, color: "var(--black)" }}>
                  {def?.label ?? alert.event_type}
                </span>

                {/* Path */}
                <span title={alert.path} style={{
                  fontFamily: "'JetBrains Mono', monospace",
                  fontSize: "11px", color: "var(--gray-2)",
                  overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap",
                }}>
                  {truncate(alert.path)}
                </span>

                {/* Hash */}
                <span style={{
                  fontFamily: "'JetBrains Mono', monospace",
                  fontSize: "10px", color: "var(--gray-4)",
                }}>
                  {alert.new_hash ? alert.new_hash.slice(0, 12) + "…" : "—"}
                </span>

                {/* Time (slightly enlarged font size and adjusted color for readability) */}
                <span style={{
                  fontFamily: "'JetBrains Mono', monospace",
                  fontSize: "12px", color: "var(--gray-2)", textAlign: "right",
                  fontWeight: 500
                }}>
                  {timeStr(alert.timestamp)}
                </span>
              </div>
            );
          })
        )}
      </div>

      {/* Row count */}
      <div style={{
        padding: "8px 20px", borderTop: "1px solid var(--border)",
        background: "var(--gray-6)", fontSize: "10px", color: "var(--gray-4)",
      }}>
        {rows.length} event{rows.length !== 1 ? "s" : ""} displayed
      </div>
    </section>
  );
};
