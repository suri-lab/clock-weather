import { useEffect, useEffectEvent, useReducer } from 'react';
import { createTicker } from '../lib/ticker.js';

const INITIAL = { status: 'idle', endAt: 0, remainingMs: 0 };

// 1초씩 빼지 않고 종료 시각과 현재 시각의 차이로 계산해 신호가 늦어도 정확하다.
function advance(state, now) {
  const remainingMs = state.endAt - now;
  return remainingMs <= 0
    ? { ...state, status: 'done', remainingMs: 0 }
    : { ...state, remainingMs };
}

export function timerReducer(state, action) {
  const { status } = state;
  switch (action.type) {
    case 'start':
      if (status !== 'idle') return state;
      return {
        status: 'running',
        endAt: action.now + action.totalMs,
        remainingMs: action.totalMs,
      };
    case 'tick':
      return status === 'running' ? advance(state, action.now) : state;
    case 'pause': {
      if (status !== 'running') return state;
      const next = advance(state, action.now);
      return next.status === 'done' ? next : { ...next, status: 'paused' };
    }
    case 'resume':
      if (status !== 'paused') return state;
      return { ...state, status: 'running', endAt: action.now + state.remainingMs };
    case 'reset':
      return INITIAL;
    default:
      return state;
  }
}

export function useTimer({ onDone }) {
  const [state, dispatch] = useReducer(timerReducer, INITIAL);
  const { status } = state;
  const notifyDone = useEffectEvent(onDone);

  useEffect(() => {
    if (status === 'done') notifyDone();
    if (status !== 'running') return undefined;

    const tick = () => dispatch({ type: 'tick', now: Date.now() });
    const stop = createTicker(tick);
    document.addEventListener('visibilitychange', tick);
    return () => {
      stop();
      document.removeEventListener('visibilitychange', tick);
    };
  }, [status]);

  return {
    status,
    remainingSeconds: Math.ceil(state.remainingMs / 1000),
    start: (seconds) => dispatch({ type: 'start', totalMs: seconds * 1000, now: Date.now() }),
    pause: () => dispatch({ type: 'pause', now: Date.now() }),
    resume: () => dispatch({ type: 'resume', now: Date.now() }),
    reset: () => dispatch({ type: 'reset' }),
  };
}
