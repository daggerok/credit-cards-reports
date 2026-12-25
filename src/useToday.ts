/// <reference lib="esnext" />
import { useEffect, useState } from 'react';
import { todayIso } from './report';

/** Today, also on a page left open: looked at every minute and when the tab comes back. */
export function useToday(): string {
  const [today, setToday] = useState(() => todayIso());
  useEffect(() => {
    const look = () => setToday(todayIso());
    const timer = setInterval(look, 60_000);
    document.addEventListener('visibilitychange', look);
    return () => { clearInterval(timer); document.removeEventListener('visibilitychange', look); };
  }, []);
  return today;
}
