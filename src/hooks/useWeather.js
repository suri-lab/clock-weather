import { useEffect, useRef, useState } from 'react';
import { fetchWeather } from '../lib/openMeteo.js';

export const REFRESH_MS = 15 * 60 * 1000;

const EMPTY = { region: null, weather: null, updatedAt: null, loading: false, error: null };

/**
 * 접속, 지역 변경, 15분 경과, 화면 복귀, 인터넷 재연결 때 날씨를 조회한다.
 * error는 null, 'offline'(인터넷 끊김), 'failed'(조회 실패) 중 하나다.
 */
export function useWeather(region) {
  const [state, setState] = useState(EMPTY);
  const loadRef = useRef(() => {});

  useEffect(() => {
    if (!region) return undefined;

    let request = null;
    let timerId;
    let lastAttempt = 0;
    // 다른 지역의 이전 값은 이어받지 않는다.
    const update = (patch) =>
      setState((prev) => ({ ...(prev.region === region ? prev : { ...EMPTY, region }), ...patch }));

    const cancel = () => {
      request?.abort();
      request = null;
    };

    const load = async () => {
      if (request) return;
      lastAttempt = Date.now();
      clearTimeout(timerId);
      timerId = setTimeout(load, REFRESH_MS);
      if (!navigator.onLine) {
        update({ loading: false, error: 'offline' });
        return;
      }

      const current = new AbortController();
      request = current;
      update({ loading: true });
      let patch;
      try {
        const weather = await fetchWeather(region, current.signal);
        patch = { weather, updatedAt: Date.now(), error: null };
      } catch {
        patch = { error: 'failed' };
      }
      // 취소되었거나 더 새로운 요청이 있으면 늦게 온 결과를 버린다.
      if (request !== current) return;
      request = null;
      update({ ...patch, loading: false });
    };

    const handleOffline = () => {
      cancel();
      update({ loading: false, error: 'offline' });
    };
    const handleOnline = () => {
      cancel();
      load();
    };
    const handleReturn = () => {
      const elapsed = Date.now() - lastAttempt;
      if (document.visibilityState === 'visible' && (elapsed >= REFRESH_MS || elapsed < 0)) load();
    };

    loadRef.current = load;
    load();
    window.addEventListener('offline', handleOffline);
    window.addEventListener('online', handleOnline);
    window.addEventListener('pageshow', handleReturn);
    document.addEventListener('visibilitychange', handleReturn);
    return () => {
      cancel();
      clearTimeout(timerId);
      loadRef.current = () => {};
      window.removeEventListener('offline', handleOffline);
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('pageshow', handleReturn);
      document.removeEventListener('visibilitychange', handleReturn);
    };
  }, [region]);

  const visible = state.region === region ? state : { ...EMPTY, loading: region !== null };
  return { ...visible, retry: () => loadRef.current() };
}
