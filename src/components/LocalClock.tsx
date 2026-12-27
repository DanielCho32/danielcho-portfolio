"use client";

import { useEffect, useState } from "react";

export function LocalClock() {
  const [time, setTime] = useState<string>("");

  useEffect(() => {
    const update = () => {
      const formatted = new Intl.DateTimeFormat("en-CA", {
        timeZone: "America/Toronto",
        hour: "numeric",
        minute: "2-digit",
        hour12: true,
      }).format(new Date());
      setTime(formatted);
    };

    update();
    const id = setInterval(update, 15000);
    return () => clearInterval(id);
  }, []);

  if (!time) return null;

  return (
    <span className="font-mono-note inline-flex items-center gap-1.5 text-xs text-[var(--ink-faint)]">
      <span className="h-1.5 w-1.5 rounded-full bg-[var(--accent)] opacity-80" />
      Toronto · {time}
    </span>
  );
}
