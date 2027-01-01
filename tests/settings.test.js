import { expect, it, vi } from 'vitest';
import { DEFAULT_REGION_CODE } from '../src/lib/regions.js';
import { loadSettings, saveSettings } from '../src/lib/settings.js';

const KEY = 'clock-weather:settings';
const DEFAULTS = { regionCode: DEFAULT_REGION_CODE, hour12: false };

it('저장한 값을 다시 불러온다', () => {
  saveSettings({ regionCode: '1114000000', hour12: true });
  expect(loadSettings()).toEqual({ regionCode: '1114000000', hour12: true });
});

it.each([null, '깨진 값', 'null', '{"regionCode":"0000000000","hour12":"yes"}'])(
  '값이 없거나 잘못되면 기본값을 쓴다: %s',
  (value) => {
    if (value !== null) localStorage.setItem(KEY, value);
    expect(loadSettings()).toEqual(DEFAULTS);
  },
);

it('저장소가 막혀 있어도 오류가 나지 않는다', () => {
  const blocked = () => {
    throw new Error('blocked');
  };
  vi.spyOn(Storage.prototype, 'getItem').mockImplementation(blocked);
  vi.spyOn(Storage.prototype, 'setItem').mockImplementation(blocked);
  expect(loadSettings()).toEqual(DEFAULTS);
  expect(() => saveSettings(DEFAULTS)).not.toThrow();
});
