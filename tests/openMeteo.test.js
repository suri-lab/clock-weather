import { beforeEach, expect, it, vi } from 'vitest';
import { buildWeatherUrl, fetchWeather, parseWeather } from '../src/lib/openMeteo.js';

const REGION = { lat: 35.8264, lon: 127.1364 };
const BODY = {
  current: {
    time: '2027-01-01T13:00',
    temperature_2m: -3.3,
    relative_humidity_2m: 54,
    weather_code: 0,
    is_day: 1,
  },
};
const reply = (body, init) => fetch.mockResolvedValue(new Response(body, init));

beforeEach(() => vi.useFakeTimers());

it('좌표와 필요한 항목만 HTTPS로 요청한다', () => {
  const url = new URL(buildWeatherUrl(REGION));
  expect(url.origin + url.pathname).toBe('https://api.open-meteo.com/v1/forecast');
  expect(Object.fromEntries(url.searchParams)).toEqual({
    latitude: '35.8264',
    longitude: '127.1364',
    current: 'temperature_2m,relative_humidity_2m,weather_code,is_day',
    timezone: 'Asia/Seoul',
  });
});

it('정상 응답을 읽는다', async () => {
  reply(JSON.stringify(BODY));
  await expect(fetchWeather(REGION)).resolves.toEqual({
    temperature: -3.3,
    humidity: 54,
    code: 0,
    isDay: true,
    observedAt: Date.parse('2027-01-01T04:00:00Z'),
  });
});

it('일부 값만 없으면 그 값만 비운다', () => {
  expect(parseWeather({ current: { temperature_2m: 0, relative_humidity_2m: null } })).toEqual({
    temperature: 0,
    humidity: null,
    code: null,
    isDay: true,
    observedAt: null,
  });
});

it.each([400, 429, 500])('HTTP %i는 실패로 처리한다', async (status) => {
  reply('{"error":true}', { status });
  await expect(fetchWeather(REGION)).rejects.toThrow(String(status));
});

it.each(['<html>', '{}', 'null'])('잘못된 응답은 실패로 처리한다: %s', async (body) => {
  reply(body);
  await expect(fetchWeather(REGION)).rejects.toThrow();
});

it('10초 안에 응답이 없으면 취소한다', async () => {
  fetch.mockImplementation(
    (url, { signal }) =>
      new Promise((resolve, reject) => {
        signal.addEventListener('abort', () => reject(signal.reason));
      }),
  );
  const settled = vi.fn();
  fetchWeather(REGION).catch(settled);
  await vi.advanceTimersByTimeAsync(9999);
  expect(settled).not.toHaveBeenCalled();
  await vi.advanceTimersByTimeAsync(1);
  expect(settled).toHaveBeenCalledTimes(1);
});
