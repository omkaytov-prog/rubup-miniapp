"use client";

import { fmt } from "./format";
import { useEffect, useState } from "react";


/** "Сейчас онлайн" counter: starts at a fixed value and drifts a little, like the source */
export function useOnline(start = 1885) {
  const [n, setN] = useState(start);
  useEffect(() => {
    const t = window.setInterval(() => {
      setN((v) => Math.max(1500, Math.min(2300, v + Math.round((Math.random() - 0.48) * 24))));
    }, 4000);
    return () => window.clearInterval(t);
  }, []);
  return fmt(n);
}
