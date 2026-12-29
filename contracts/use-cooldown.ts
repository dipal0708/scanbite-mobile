import { useEffect, useState } from 'react';

export function useCooldown() {
  const [seconds, setSeconds] = useState(0);
  const [until, setUntil] = useState(0);
  useEffect(() => {
    if (!until) return;
    const timer = setInterval(() => {
      const remaining = Math.max(0, Math.ceil((until - Date.now()) / 1000));
      setSeconds(remaining);
      if (!remaining) clearInterval(timer);
    }, 1000);
    return () => clearInterval(timer);
  }, [until]);
  function start(duration = 60) {
    setSeconds(duration);
    setUntil(Date.now() + duration * 1000);
  }
  return { seconds, start };
}
