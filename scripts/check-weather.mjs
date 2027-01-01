// 실제 Open-Meteo로 모든 지역을 한 번씩 조회해 확인한다. 사용법: npm run weather:check
import { readFileSync } from 'node:fs';
import { buildWeatherUrl, parseWeather } from '../src/lib/openMeteo.js';
import { describeWeather } from '../src/lib/weatherCodes.js';

const regions = JSON.parse(
  readFileSync(new URL('../src/data/regions.json', import.meta.url), 'utf8'),
);
const queue = regions.flatMap((sido) =>
  sido.districts.map((d) => ({ ...d, label: `${sido.name} ${d.name}` })),
);
const total = queue.length;
const problems = [];
const summary = {};

async function check(region) {
  const response = await fetch(buildWeatherUrl(region), { signal: AbortSignal.timeout(10_000) });
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  const body = await response.json();
  const weather = parseWeather(body);
  const missing = Object.entries(weather).filter(([, value]) => value === null);
  if (missing.length > 0) throw new Error(`값 없음: ${missing.map(([key]) => key).join(', ')}`);
  const { label } = describeWeather(weather.code);
  if (label === '정보 없음') throw new Error(`모르는 날씨 코드: ${weather.code}`);
  // 응답 좌표는 가까운 예보 격자점이라 요청 좌표와 조금 다르다.
  const gap = Math.max(Math.abs(body.latitude - region.lat), Math.abs(body.longitude - region.lon));
  if (!(gap <= 0.2)) throw new Error(`응답 좌표가 멉니다: ${body.latitude}, ${body.longitude}`);
  summary[label] = (summary[label] ?? 0) + 1;
}

async function worker() {
  for (let region = queue.shift(); region; region = queue.shift()) {
    try {
      await check(region);
    } catch (error) {
      problems.push(`${region.label}: ${error.message}`);
    }
  }
}

await Promise.all(Array.from({ length: 6 }, worker));
console.log(`조회 성공 ${total - problems.length}/${total}개 지역`, summary);
if (problems.length > 0) {
  console.error(`실패 ${problems.length}건\n- ${problems.join('\n- ')}`);
  process.exitCode = 1;
}
