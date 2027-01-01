import { expect, it } from 'vitest';
import { describeWeather } from '../src/lib/weatherCodes.js';

it.each([
  ['맑음', 'sun', [0]],
  ['구름 조금', 'partly-sunny', [1, 2]],
  ['흐림', 'cloud', [3]],
  ['안개', 'fog', [45, 48]],
  ['이슬비', 'drizzle', [51, 53, 55]],
  ['어는 비', 'freezing-rain', [56, 57, 66, 67]],
  ['비', 'rain', [61, 63, 65]],
  ['눈', 'snow', [71, 73, 75, 77]],
  ['소나기', 'shower', [80, 81, 82]],
  ['소낙눈', 'snow', [85, 86]],
  ['뇌우', 'thunder', [95, 96, 97, 99]],
  ['정보 없음', 'unknown', [4, 100, null, undefined]],
])('%s', (label, icon, codes) => {
  for (const code of codes) expect(describeWeather(code)).toEqual({ label, icon });
});

it('밤에는 해를 달로 바꾸고 나머지는 그대로 둔다', () => {
  expect(describeWeather(0, false).icon).toBe('moon');
  expect(describeWeather(2, false).icon).toBe('partly-night');
  expect(describeWeather(3, false).icon).toBe('cloud');
});
