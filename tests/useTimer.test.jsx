import { act, renderHook } from '@testing-library/react';
import { beforeEach, expect, it, vi } from 'vitest';
import { useTimer } from '../src/hooks/useTimer.js';

const wait = (ms) => act(() => vi.advanceTimersByTime(ms));
let onDone;
let result;

beforeEach(() => {
  vi.useFakeTimers();
  onDone = vi.fn();
  ({ result } = renderHook(() => useTimer({ onDone })));
});

it('남은 시간이 줄고 완료 알림은 한 번만 나온다', () => {
  act(() => result.current.start(10));
  expect(result.current).toMatchObject({ status: 'running', remainingSeconds: 10 });
  wait(3000);
  expect(result.current.remainingSeconds).toBe(7);
  wait(6800);
  expect(result.current).toMatchObject({ status: 'running', remainingSeconds: 1 });
  wait(200);
  expect(result.current).toMatchObject({ status: 'done', remainingSeconds: 0 });
  wait(5000);
  expect(onDone).toHaveBeenCalledTimes(1);
});

it('일시정지한 시간만큼 늦게 완료된다', () => {
  act(() => result.current.start(10));
  wait(4000);
  act(() => result.current.pause());
  wait(60000);
  expect(result.current).toMatchObject({ status: 'paused', remainingSeconds: 6 });
  act(() => result.current.resume());
  wait(5800);
  expect(result.current.status).toBe('running');
  wait(200);
  expect(result.current.status).toBe('done');
});

it('신호가 멈췄다가 화면에 돌아오면 바로 맞춘다', () => {
  act(() => result.current.start(300));
  vi.setSystemTime(Date.now() + 180000);
  act(() => document.dispatchEvent(new Event('visibilitychange')));
  expect(result.current.remainingSeconds).toBe(120);
  vi.setSystemTime(Date.now() + 180000);
  act(() => document.dispatchEvent(new Event('visibilitychange')));
  expect(result.current.status).toBe('done');
});

it('실행 중, 일시정지, 완료 상태에서 초기화하면 대기로 돌아간다', () => {
  const moves = [() => {}, () => act(() => result.current.pause()), () => wait(10000)];
  for (const move of moves) {
    act(() => result.current.start(10));
    move();
    act(() => result.current.reset());
    wait(20000);
    expect(result.current.status).toBe('idle');
  }
  expect(onDone).toHaveBeenCalledTimes(1);
});
