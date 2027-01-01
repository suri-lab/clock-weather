import TickWorker from './tick.worker.js?worker&inline';

/** 0.2초마다 callback을 부른다. 멈추는 함수를 돌려준다. */
export function createTicker(callback) {
  let intervalId;
  let worker;
  const useInterval = () => {
    intervalId ??= setInterval(callback, 200);
  };

  try {
    worker = new TickWorker();
    worker.onmessage = callback;
    worker.onerror = useInterval;
  } catch {
    useInterval();
  }

  return () => {
    worker?.terminate();
    clearInterval(intervalId);
  };
}
