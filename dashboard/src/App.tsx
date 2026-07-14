// src/App.tsx
import type { FC } from "react";
import { useWebSocket } from "./hooks/useWebSocket";
import { StatusBadge }   from "./components/StatusBadge";
import { StatCard }      from "./components/StatCard";
import { AlertFeed }     from "./components/AlertFeed";
import { ActivityChart } from "./components/ActivityChart";
import { SidePanel }     from "./components/SidePanel";
import { Tutorial }      from "./components/Tutorial";

const App: FC = () => {
  const { status, stats, alerts, monitoredPaths } = useWebSocket();

  return (
    <div style={{ minHeight: "100vh", background: "var(--bg)", display: "flex", flexDirection: "column" }}>

      {/* ── Header ──────────────────────────────────────────── */}
      <header style={{
        position: "sticky", top: 0, zIndex: 50,
        background: "var(--white)",
        borderBottom: "1px solid var(--border)",
      }}>
        {/* Top bar */}
        <div style={{
          display: "flex", alignItems: "center",
          justifyContent: "space-between",
          padding: "0 40px", height: "70px",
        }}>
          <div style={{ display: "flex", alignItems: "baseline", gap: "20px" }}>
            <span style={{
              fontFamily: "'Playfair Display', serif",
              fontSize: "28px", fontWeight: 700,
              color: "var(--black)", letterSpacing: "-0.02em",
            }}>
              FIM Monitor
            </span>
            <span style={{
              fontSize: "12px", fontWeight: 500, color: "var(--gray-3)",
              textTransform: "uppercase", letterSpacing: "0.12em",
            }}>
              File Integrity Monitoring System
            </span>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: "20px" }}>
            <Tutorial />
            <StatusBadge status={status} uptime={stats?.uptime_str} />
          </div>
        </div>

        {/* Divider rule */}
        <div style={{ height: "3px", background: "var(--black)", margin: "0 40px" }} />

        {/* Stats strip */}
        <div id="tour-stats" style={{
          display: "grid",
          gridTemplateColumns: "repeat(6, 1fr)",
          borderTop: "1px solid var(--border)",
        }}>
          {[
            { label: "Files Monitored", value: stats?.files_monitored ?? 0, accent: undefined },
            { label: "Total Events",    value: stats?.total_events    ?? 0, accent: undefined },
            { label: "Info Alerts",     value: stats?.counts.INFO     ?? 0, accent: "var(--info)"     },
            { label: "Warning Alerts",  value: stats?.counts.WARNING  ?? 0, accent: "var(--warning)"  },
            { label: "Critical Alerts", value: stats?.counts.CRITICAL ?? 0, accent: "var(--critical)" },
            { label: "Monitored Paths", value: stats?.monitored_paths ?? 0, accent: undefined },
          ].map(({ label, value, accent }, i, arr) => (
            <StatCard key={label} label={label} value={value} accent={accent}
              noBorderRight={i === arr.length - 1} />
          ))}
        </div>
      </header>

      {/* ── Main ────────────────────────────────────────────── */}
      <main style={{
        flex: 1, maxWidth: "1600px", width: "100%",
        margin: "0 auto", padding: "40px",
        display: "flex", flexDirection: "column", gap: "28px",
      }}>

        {/* Chart + Sidebar */}
        <div style={{ display: "grid", gridTemplateColumns: "1fr 340px", gap: "24px" }}>
          <div id="tour-chart" style={{ display: "flex", flexDirection: "column" }}><ActivityChart alerts={alerts} /></div>
          <div id="tour-sidepanel" style={{ display: "flex", flexDirection: "column" }}><SidePanel stats={stats} alerts={alerts} monitoredPaths={monitoredPaths} /></div>
        </div>

        {/* Event log */}
        <div id="tour-feed">
          <AlertFeed alerts={alerts} />
        </div>

      </main>

      {/* ── Footer ──────────────────────────────────────────── */}
      <footer style={{
        borderTop: "1px solid var(--border)",
        background: "var(--white)",
        padding: "20px 40px",
        display: "flex", justifyContent: "space-between", alignItems: "center",
      }}>
        <span style={{ fontSize: "12px", color: "var(--gray-3)" }}>
          FIM Monitor — File Integrity Monitoring System
        </span>
        <span style={{ fontSize: "12px", color: "var(--gray-3)", fontFamily: "'JetBrains Mono', monospace" }}>
          TypeScript · React · Python · SQLite
        </span>
      </footer>
    </div>
  );
};

export default App;
