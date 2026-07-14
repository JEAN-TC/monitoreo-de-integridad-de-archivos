// src/components/SidePanel.tsx
import type { FC } from "react";
import type { FIMAlert, FIMStats, Severity } from "../types/fim";
import { EVENT_LABELS } from "../types/fim";

interface Props {
  stats: FIMStats | null;
  alerts: FIMAlert[];
  monitoredPaths: string[];
}

const SEV_COLOR: Record<Severity, string> = {
  CRITICAL: "var(--critical)",
  WARNING:  "var(--warning)",
  INFO:     "var(--gray-4)",
};

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div style={{ background: "var(--white)", border: "1px solid var(--border)", borderRadius: "6px", overflow: "hidden" }}>
      <div style={{ padding: "10px 16px", borderBottom: "2px solid var(--black)" }}>
        <span style={{
          fontFamily: "'Playfair Display', serif",
          fontSize: "13px", fontWeight: 700, color: "var(--black)",
        }}>
          {title}
        </span>
      </div>
      {children}
    </div>
  );
}

export const SidePanel: FC<Props> = ({ stats, alerts, monitoredPaths }) => {
  const byType: Record<string, number> = {};
  for (const a of alerts) byType[a.event_type] = (byType[a.event_type] ?? 0) + 1;
  const totalEv = Object.values(byType).reduce((s, n) => s + n, 0);
  const sortedTypes = Object.entries(byType).sort((a, b) => b[1] - a[1]).slice(0, 6);

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>

      {/* Monitored paths */}
      <Section title="Paths">
        {monitoredPaths.length === 0 ? (
          <div style={{ padding: "16px", fontSize: "11px", color: "var(--gray-4)" }}>
            No paths configured
          </div>
        ) : (
          monitoredPaths.map((path, i) => (
            <div key={path} style={{
              display: "flex", alignItems: "center", gap: "8px",
              padding: "8px 16px",
              borderBottom: i < monitoredPaths.length - 1 ? "1px solid var(--gray-6)" : "none",
            }}>
              <span style={{ width: "4px", height: "4px", borderRadius: "50%", background: "var(--ok)", flexShrink: 0 }} />
              <span style={{
                fontFamily: "'JetBrains Mono', monospace",
                fontSize: "10px", color: "var(--gray-2)",
                overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap",
              }} title={path}>
                {path}
              </span>
            </div>
          ))
        )}
      </Section>

      {/* Event breakdown */}
      <Section title="Event Types">
        <div style={{ padding: "12px 16px", display: "flex", flexDirection: "column", gap: "11px" }}>
          {sortedTypes.length === 0 ? (
            <div style={{ fontSize: "11px", color: "var(--gray-4)" }}>No events yet</div>
          ) : (
            sortedTypes.map(([type, count]) => {
              const def = EVENT_LABELS[type as keyof typeof EVENT_LABELS];
              const pct = totalEv > 0 ? (count / totalEv) * 100 : 0;
              return (
                <div key={type}>
                  <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "5px" }}>
                    <span style={{ fontSize: "11px", color: "var(--gray-2)", fontWeight: 500 }}>
                      {def?.label ?? type}
                    </span>
                    <span style={{ fontSize: "11px", color: "var(--gray-4)", fontVariantNumeric: "tabular-nums" }}>
                      {count}
                    </span>
                  </div>
                  <div style={{ height: "2px", background: "var(--gray-6)", borderRadius: "1px" }}>
                    <div style={{
                      height: "2px", width: `${pct}%`,
                      background: "var(--black)", borderRadius: "1px",
                      transition: "width 0.4s ease",
                    }} />
                  </div>
                </div>
              );
            })
          )}
        </div>
      </Section>

      {/* Severity */}
      {stats && (
        <Section title="Severity">
          <div style={{ padding: "12px 16px", display: "flex", flexDirection: "column", gap: "11px" }}>
            {(["CRITICAL", "WARNING", "INFO"] as Severity[]).map((sev) => {
              const count = stats.counts[sev];
              const pct = stats.total_events > 0 ? (count / stats.total_events) * 100 : 0;
              return (
                <div key={sev}>
                  <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "5px" }}>
                    <span style={{ fontSize: "10px", fontWeight: 700, color: SEV_COLOR[sev], textTransform: "uppercase", letterSpacing: "0.06em" }}>
                      {sev}
                    </span>
                    <span style={{ fontSize: "11px", color: "var(--gray-4)", fontVariantNumeric: "tabular-nums" }}>
                      {count.toLocaleString()}
                    </span>
                  </div>
                  <div style={{ height: "2px", background: "var(--gray-6)", borderRadius: "1px" }}>
                    <div style={{
                      height: "2px", width: `${pct}%`,
                      background: SEV_COLOR[sev], borderRadius: "1px",
                      transition: "width 0.4s ease",
                    }} />
                  </div>
                </div>
              );
            })}
          </div>
        </Section>
      )}

    </div>
  );
};
