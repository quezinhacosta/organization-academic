import { useEffect, useState } from "react";
import { useSpring } from "framer-motion";

interface NumberTickerProps {
  value: number;
  decimals?: number;
  className?: string;
  suffix?: string;
  prefix?: string;
}

export function NumberTicker({
  value,
  decimals = 2,
  className = "",
  suffix = "",
  prefix = "",
}: NumberTickerProps) {
  const spring = useSpring(value, {
    stiffness: 110,
    damping: 22,
    mass: 0.7,
  });
  const [display, setDisplay] = useState(value);

  useEffect(() => {
    spring.set(value);
  }, [spring, value]);

  useEffect(() => {
    const unsubscribe = spring.on("change", (latest) => {
      setDisplay(latest);
    });
    return () => unsubscribe();
  }, [spring]);

  return (
    <span className={`tabular-nums-mono ${className}`}>
      {prefix}
      {display.toFixed(decimals)}
      {suffix}
    </span>
  );
}
