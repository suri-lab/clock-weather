import { DEFAULT_REGION_CODE, findRegion } from './regions.js';

const KEY = 'clock-weather:settings';

/** 저장값이 없거나 잘못되었거나 저장소를 쓸 수 없으면 기본값을 쓴다. */
export function loadSettings() {
  let saved;
  try {
    saved = JSON.parse(localStorage.getItem(KEY));
  } catch {
    saved = null;
  }
  return {
    regionCode: findRegion(saved?.regionCode) ? saved.regionCode : DEFAULT_REGION_CODE,
    hour12: saved?.hour12 === true,
  };
}

export function saveSettings({ regionCode, hour12 }) {
  try {
    localStorage.setItem(KEY, JSON.stringify({ regionCode, hour12 }));
  } catch {
    // 저장할 수 없어도 현재 화면에서는 그대로 동작한다.
  }
}
