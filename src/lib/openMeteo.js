const ENDPOINT = 'https://api.open-meteo.com/v1/forecast';
const TIMEOUT_MS = 10_000;

export function buildWeatherUrl({ lat, lon }) {
  const params = new URLSearchParams({
    latitude: lat,
    longitude: lon,
    current: 'temperature_2m,relative_humidity_2m,weather_code,is_day',
    timezone: 'Asia/Seoul',
  });
  return `${ENDPOINT}?${params}`;
}

const numberOrNull = (value) => (Number.isFinite(value) ? value : null);

/** 일부 값만 없으면 그 값만 null로 둔다. 현재 날씨가 아예 없으면 오류로 본다. */
export function parseWeather(body) {
  const current = body?.current;
  if (!current || typeof current !== 'object') throw new Error('현재 날씨가 없는 응답');
  // 응답 시각에는 시간대가 없으므로 요청한 한국 시간대를 붙여 해석한다.
  return {
    temperature: numberOrNull(current.temperature_2m),
    humidity: numberOrNull(current.relative_humidity_2m),
    code: numberOrNull(current.weather_code),
    isDay: current.is_day !== 0,
    observedAt: numberOrNull(Date.parse(`${current.time}:00+09:00`)),
  };
}

/** 10초 안에 응답을 모두 받지 못하거나 signal이 취소되면 실패한다. */
export async function fetchWeather(region, signal) {
  const controller = new AbortController();
  const abort = () => controller.abort();
  const timeoutId = setTimeout(abort, TIMEOUT_MS);
  signal?.addEventListener('abort', abort);
  try {
    const response = await fetch(buildWeatherUrl(region), {
      cache: 'no-store',
      referrerPolicy: 'no-referrer',
      signal: controller.signal,
    });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    return parseWeather(await response.json());
  } finally {
    clearTimeout(timeoutId);
    signal?.removeEventListener('abort', abort);
  }
}
