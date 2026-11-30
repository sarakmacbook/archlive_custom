"use client";

import { useEffect, useState } from "react";
import { clockSeconds } from "@/lib/format";

export function LiveStamp({
  className = "",
  date = false,
  onDark = true,
}: {
  className?: string;
  date?: boolean;
  onDark?: boolean;
}) {
  const [now, setNow] = useState<Date | null>(null);
  useEffect(() => {
    setNow(new Date());
    const t = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(t);
  }, []);
  if (!now) return <span className={`font-mono text-[10px] ${className}`}>--:--:--</span>;
  const d = now;
  return (
    <span
      className={`font-mono text-[10px] tabular-nums tracking-tight ${onDark ? "text-white/80" : "text-fg-muted"} ${className}`}
    >
      {date ? `${d.getFullYear()}/${String(d.getMonth() + 1).padStart(2, "0")}/${String(d.getDate()).padStart(2, "0")} ` : ""}
      {clockSeconds(d)}
    </span>
  );
}
