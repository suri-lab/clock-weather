import { act, renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { REFRESH_MS, useWeather } from '../src/hooks/useWeather.js';
import { findRegion } from '../src/lib/regions.js';

const JEONJU = findRegion('5211300000');
const SEOUL = findRegion('1114000000');
const body = (temperature) =>
  new Response(
    JSON.stringify({ current: { time: '2027-01-01T13:00', temperature_2m: temperature } }),
  );
const wait = (ms = 0) => act(() => vi.advanceTimersByTimeAsync(ms));
const fire = (target, name) =>
  act(async () => {
    target.dispatchEvent(new Event(name));
    await vi.advanceTimersByTimeAsync(0);
  });
const setOnline = (value) => vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(value);
const mount = (region = JEONJU) =>
  renderHook((props) => useWeather(props.region), { initialProps: { region } });

beforeEach(() => {
  vi.useFakeTimers({ now: Date.parse('2027-01-01T13:05:00+09:00') });
  fetch.mockImplementation(async () => body(1));
});

describe('조회 시점', () => {
  it('접속 시 조회하고 15분마다 갱신한다', async () => {
    const { result } = mount();
    expect(result.current.loading).toBe(true);
    await wait();
    expect(result.current).toMatchObject({ loading: false, error: null, updatedAt: Date.now() });
    await wait(REFRESH_MS - 1);
    expect(fetch).toHaveBeenCalledTimes(1);
    await wait(1);
    expect(fetch).toHaveBeenCalledTimes(2);
    await wait(REFRESH_MS);
    expect(fetch).toHaveBeenCalledTimes(3);
  });

  it('지역을 바꾸면 바로 조회하고 15분을 다시 센다', async () => {
    const { rerender } = mount();
    await wait(10 * 60 * 1000);
    rerender({ region: SEOUL });
    await wait();
    expect(fetch).toHaveBeenCalledTimes(2);
    expect(fetch.mock.lastCall[0]).toContain(`latitude=${SEOUL.lat}&longitude=${SEOUL.lon}`);
    await wait(REFRESH_MS - 1);
    expect(fetch).toHaveBeenCalledTimes(2);
    await wait(1);
    expect(fetch).toHaveBeenCalledTimes(3);
  });

  it('화면에 돌아왔을 때 15분이 지났으면 바로 조회한다', async () => {
    mount();
    await wait();
    await fire(document, 'visibilitychange');
    expect(fetch).toHaveBeenCalledTimes(1);
    vi.setSystemTime(Date.now() + REFRESH_MS);
    await fire(document, 'visibilitychange');
    expect(fetch).toHaveBeenCalledTimes(2);
  });

  it('지역이 없거나 화면을 떠나면 조회하지 않는다', async () => {
    const { rerender, unmount } = mount();
    await wait();
    rerender({ region: null });
    await wait(REFRESH_MS * 2);
    expect(fetch).toHaveBeenCalledTimes(1);
    unmount();
    await fire(window, 'online');
    expect(fetch).toHaveBeenCalledTimes(1);
  });
});

it('늦게 온 이전 지역의 응답을 무시한다', async () => {
  const resolvers = [];
  fetch.mockImplementation(() => new Promise((resolve) => resolvers.push(resolve)));
  const { result, rerender } = mount();
  rerender({ region: SEOUL });
  await act(async () => resolvers[1](body(20)));
  await act(async () => resolvers[0](body(10)));
  expect(result.current.weather.temperature).toBe(20);
});

describe('오류', () => {
  it('같은 지역의 갱신이 실패하면 이전 값과 갱신 시각을 남긴다', async () => {
    const { result } = mount();
    await wait();
    const { updatedAt } = result.current;
    fetch.mockRejectedValue(new TypeError('Failed to fetch'));
    await wait(REFRESH_MS);
    expect(result.current).toMatchObject({ error: 'failed', loading: false, updatedAt });
    expect(result.current.weather.temperature).toBe(1);

    fetch.mockImplementation(async () => body(5));
    await act(async () => result.current.retry());
    await wait();
    expect(result.current.error).toBeNull();
    expect(result.current.weather.temperature).toBe(5);
  });

  it('지역을 바꾼 뒤 실패하면 이전 지역의 값을 지운다', async () => {
    const { result, rerender } = mount();
    await wait();
    fetch.mockResolvedValue(new Response('', { status: 500 }));
    rerender({ region: SEOUL });
    expect(result.current.weather).toBeNull();
    await wait();
    expect(result.current).toMatchObject({ error: 'failed', weather: null });
  });

  it('끊기면 요청하지 않고, 다시 연결되면 바로 갱신한다', async () => {
    const { result } = mount();
    await wait();
    setOnline(false);
    await fire(window, 'offline');
    expect(result.current).toMatchObject({ error: 'offline', loading: false });
    expect(result.current.weather.temperature).toBe(1);
    await wait(REFRESH_MS * 2);
    expect(fetch).toHaveBeenCalledTimes(1);
    setOnline(true);
    await fire(window, 'online');
    expect(fetch).toHaveBeenCalledTimes(2);
    expect(result.current.error).toBeNull();
  });
});
