// src/components/StatCard.tsx
import { useEffect, useRef, useState, type FC } from "react";

interface Props {
  label: string;
  value: number;
  accent?: string;
  noBorderRight?: boolean;
}

function useAnimatedCount(target: number): number {
  const [display, setDisplay] = useState(target);
  const prev = useRef(target);
  useEffect(() => {
    const start = prev.current;
    const diff = target - start;
    if (diff === 0) return;
    const steps = 16;
    let step = 0;
    const id = setInterval(() => {
      step++;
      setDisplay(Math.round(start + (diff * step) / steps));
      if (step >= steps) { clearInterval(id); prev.current = target; }
    }, 280 / steps);
    return () => clearInterval(id);
  }, [target]);
  return display;
}

export const StatCard: FC<Props> = ({ label, value, accent, noBorderRight }) => {
  const displayed = useAnimatedCount(value);

  return (
    <div style={{
      background: "var(--white)",
      padding: "20px 24px",
      borderRight: noBorderRight ? "none" : "1px solid var(--border)",
      display: "flex",
      flexDirection: "column",
      gap: "6px",
    }}>
      <div style={{
        fontSize: "11px", fontWeight: 600, color: "var(--gray-3)",
        textTransform: "uppercase", letterSpacing: "0.1em",
      }}>
        {label}
      </div>
      <div style={{
        fontSize: "36px", fontWeight: 700, lineHeight: 1.1,
        color: accent ?? "var(--black)",
        fontVariantNumeric: "tabular-nums",
        letterSpacing: "-0.03em",
      }}>
        {displayed.toLocaleString()}
      </div>
    </div>
  );
};
