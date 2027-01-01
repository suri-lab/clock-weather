import { afterEach, describe, expect, it, vi } from 'vitest';
import { formatDate, formatDateTime, formatDuration, getClockParts } from '../src/lib/formatTime.js';

const at = (time) => Date.parse(`2027-01-01T${time}+09:00`);

describe('시계 표시', () => {
  it.each([
    ['00:00:00', '00:00:00', '오전', '12:00:00'],
    ['09:05:07', '09:05:07', '오전', '9:05:07'],
    ['12:00:00', '12:00:00', '오후', '12:00:00'],
    ['13:00:00', '13:00:00', '오후', '1:00:00'],
    ['23:59:59', '23:59:59', '오후', '11:59:59'],
  ])('%s', (time, h24, period, h12) => {
    expect(getClockParts(at(time), false)).toEqual({ period: '', time: h24 });
    expect(getClockParts(at(time), true)).toEqual({ period, time: h12 });
  });

  it('자정에 날짜와 요일이 바뀐다', () => {
    expect(formatDate(at('23:59:59'))).toBe('2027년 1월 1일 금요일');
    expect(formatDate(at('23:59:59') + 1000)).toBe('2027년 1월 2일 토요일');
  });
});

describe('기기 시간대가 다른 경우', () => {
  afterEach(() => vi.unstubAllEnvs());

  it('한국 시간으로 표시한다', () => {
    vi.stubEnv('TZ', 'America/New_York');
    expect(new Date(at('09:00:00')).getHours()).not.toBe(9);
    expect(getClockParts(at('09:00:00'), false).time).toBe('09:00:00');
    expect(formatDate(at('09:00:00'))).toBe('2027년 1월 1일 금요일');
  });
});

it('갱신 시각을 날짜와 함께 표시한다', () => {
  expect(formatDateTime(at('13:05:30'), false)).toBe('1월 1일 13:05');
  expect(formatDateTime(at('13:05:30'), true)).toBe('1월 1일 오후 1:05');
});

it('남은 시간을 시:분:초로 표시한다', () => {
  expect(formatDuration(0)).toBe('00:00:00');
  expect(formatDuration(3661)).toBe('01:01:01');
  expect(formatDuration(86399)).toBe('23:59:59');
});
