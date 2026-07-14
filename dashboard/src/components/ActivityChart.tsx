// src/components/ActivityChart.tsx
import { useEffect, useRef, type FC } from "react";
import type { FIMAlert } from "../types/fim";

interface Props { alerts: FIMAlert[] }
interface Point { label: string; info: number; warning: number; critical: number }

function buildData(alerts: FIMAlert[]): Point[] {
  const buckets = new Map<string, Point>();
  const now = Date.now();
  for (let i = 11; i >= 0; i--) {
    const t = new Date(now - i * 5 * 60 * 1000);
    const lbl = t.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });
    if (!buckets.has(lbl)) buckets.set(lbl, { label: lbl, info: 0, warning: 0, critical: 0 });
  }
  for (const a of alerts) {
    const lbl = new Date(a.timestamp * 1000).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });
    const b = buckets.get(lbl) ?? { label: lbl, info: 0, warning: 0, critical: 0 };
    if (a.severity === "INFO")     b.info++;
    if (a.severity === "WARNING")  b.warning++;
    if (a.severity === "CRITICAL") b.critical++;
    buckets.set(lbl, b);
  }
  return Array.from(buckets.values()).slice(-12);
}

const SERIES = [
  { key: "critical" as const, color: "#c0392b", label: "Critical" },
  { key: "warning"  as const, color: "#b7860b", label: "Warning"  },
  { key: "info"     as const, color: "#c8c8c8", label: "Info"     },
];

export const ActivityChart: FC<Props> = ({ alerts }) => {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const W = canvas.offsetWidth;
    const H = canvas.offsetHeight;
    canvas.width  = W * devicePixelRatio;
    canvas.height = H * devicePixelRatio;
    ctx.scale(devicePixelRatio, devicePixelRatio);

    const pL = 44, pR = 20, pT = 20, pB = 36;
    const cW = W - pL - pR;
    const cH = H - pT - pB;
    const data = buildData(alerts);
    const n = data.length;
    const maxV = Math.max(1, ...data.flatMap((d) => [d.info, d.warning, d.critical]));
    const xStep = cW / Math.max(n - 1, 1);

    // White background
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, W, H);

    // Grid lines
    for (let i = 0; i <= 4; i++) {
      const y = pT + (cH / 4) * i;
      ctx.beginPath();
      ctx.strokeStyle = "#eeeeee";
      ctx.lineWidth = 1;
      ctx.moveTo(pL, y);
      ctx.lineTo(W - pR, y);
      ctx.stroke();
      const val = Math.round(maxV - (maxV / 4) * i);
      ctx.fillStyle = "#b0b0b0";
      ctx.font = "11px Inter, sans-serif";
      ctx.textAlign = "right";
      ctx.fillText(String(val), pL - 8, y + 4);
    }

    // Series
    for (const { key, color } of [...SERIES].reverse()) {
      const pts = data.map((d, i) => ({
        x: pL + i * xStep,
        y: pT + cH - (d[key] / maxV) * cH,
      }));

      // Fill
      const grad = ctx.createLinearGradient(0, pT, 0, pT + cH);
      grad.addColorStop(0, color + "18");
      grad.addColorStop(1, color + "00");
      ctx.beginPath();
      pts.forEach((p, i) => { i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y); });
      ctx.lineTo(pL + (n - 1) * xStep, pT + cH);
      ctx.lineTo(pL, pT + cH);
      ctx.closePath();
      ctx.fillStyle = grad;
      ctx.fill();

      // Line
      ctx.beginPath();
      pts.forEach((p, i) => { i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y); });
      ctx.strokeStyle = color;
      ctx.lineWidth = 2;
      ctx.lineJoin = "round";
      ctx.stroke();
    }

    // X labels
    ctx.fillStyle = "#b0b0b0";
    ctx.font = "11px Inter, sans-serif";
    ctx.textAlign = "center";
    data.forEach((d, i) => {
      if (i % 3 === 0) ctx.fillText(d.label, pL + i * xStep, H - 10);
    });
  }, [alerts]);

  return (
    <section style={{ background: "var(--white)", border: "1px solid var(--border)", borderRadius: "6px", overflow: "hidden" }}>
      <div style={{
        display: "flex", alignItems: "center", justifyBetween: "space-between",
        justifyContent: "space-between",
        padding: "18px 24px", borderBottom: "2px solid var(--black)",
      }}>
        <span style={{
          fontFamily: "'Playfair Display', serif",
          fontSize: "18px", fontWeight: 700, color: "var(--black)",
        }}>
          Activity Overview
        </span>
        <div style={{ display: "flex", gap: "20px" }}>
          {SERIES.map(({ label, color }) => (
            <span key={label} style={{ display: "flex", alignItems: "center", gap: "8px", fontSize: "11px", fontWeight: 600, color: "var(--gray-3)", textTransform: "uppercase", letterSpacing: "0.08em" }}>
              <span style={{ width: "24px", height: "2px", background: color, display: "inline-block" }} />
              {label}
            </span>
          ))}
        </div>
      </div>
      <div style={{ height: "260px" }}>
        <canvas ref={ref} style={{ width: "100%", height: "100%", display: "block" }} />
      </div>
    </section>
  );
};
