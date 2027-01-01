import { useEffect, useState } from 'react';

/** 현재 시각(밀리초)을 매초 정각에 맞춰 돌려준다. */
export function useNow() {
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    let id;
    const update = () => {
      clearTimeout(id);
      const current = Date.now();
      setNow(current);
      id = setTimeout(update, 1000 - (current % 1000));
    };
    const handleVisibility = () => {
      if (document.visibilityState === 'visible') update();
    };
    update();
    document.addEventListener('visibilitychange', handleVisibility);
    return () => {
      clearTimeout(id);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, []);

  return now;
}
