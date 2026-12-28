import { useEffect, useState } from "react";

export function useCountdown(target: Date) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);
  let diff = Math.max(0, target.getTime() - now);
  const days = Math.floor(diff / 864e5); diff -= days * 864e5;
  const hours = Math.floor(diff / 36e5); diff -= hours * 36e5;
  const minutes = Math.floor(diff / 6e4);
  const seconds = Math.floor((diff - minutes * 6e4) / 1000);
  return { days, hours, minutes, seconds, done: target.getTime() <= now };
}
