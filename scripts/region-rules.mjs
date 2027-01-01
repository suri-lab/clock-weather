// 기상청 좌표 엑셀의 행을 지역 목록으로 바꾸고 검증한다. 파일은 읽거나 쓰지 않는다.

const HEADERS = {
  code: '행정구역코드',
  sido: '1단계',
  district: '2단계',
  town: '3단계',
  lonDeg: '경도(시)',
  lonMin: '경도(분)',
  lonSec: '경도(초)',
  latDeg: '위도(시)',
  latMin: '위도(분)',
  latSec: '위도(초)',
  lon: '경도(초/100)',
  lat: '위도(초/100)',
};

const clean = (value) => (value == null ? '' : String(value).trim());
// Number('')는 0이므로 빈칸이 정상 좌표로 통과하지 않게 막는다.
const toNumber = (text) => (text === '' ? NaN : Number(text));
const round4 = (value) => Math.round(value * 10000) / 10000;

export function displayName(name) {
  return name.replace(/^(.+시)(.+구)$/, '$1 $2');
}

/** 엑셀 행(첫 행은 머리글)을 이름표가 붙은 객체로 바꾼다. */
export function parseRows(rows) {
  const header = (rows[0] ?? []).map(clean);
  const missing = Object.values(HEADERS).filter((title) => !header.includes(title));
  if (missing.length > 0) {
    throw new Error(`엑셀에 필요한 머리글이 없습니다: ${missing.join(', ')}`);
  }
  const columns = Object.entries(HEADERS).map(([key, title]) => [key, header.indexOf(title)]);
  return rows
    .slice(1)
    .map((row) => Object.fromEntries(columns.map(([key, index]) => [key, clean(row[index])])))
    .filter((row) => Object.values(row).some((value) => value !== ''));
}

export function buildRegions(records) {
  const regions = new Map();
  for (const row of records) {
    if (!row.sido || !row.district || row.town) continue;
    if (!regions.has(row.sido)) {
      const sidoRow = records.find((r) => r.sido === row.sido && !r.district && !r.town);
      regions.set(row.sido, { code: sidoRow?.code ?? '', name: row.sido, districts: [] });
    }
    regions.get(row.sido).districts.push({
      code: row.code,
      name: displayName(row.district),
      lat: round4(toNumber(row.lat)),
      lon: round4(toNumber(row.lon)),
    });
  }
  return [...regions.values()];
}

/** 완성된 지역 목록만으로 할 수 있는 검증. 문제 설명의 배열을 돌려준다. */
export function validateRegions(regions, expected) {
  const errors = [];
  const counts = new Map(regions.map((sido) => [sido.name, sido.districts.length]));

  const expectedTotal = Object.values(expected.counts).reduce((sum, n) => sum + n, 0);
  const total = regions.reduce((sum, sido) => sum + sido.districts.length, 0);
  const expectedSido = Object.keys(expected.counts).length;
  if (regions.length !== expectedSido || total !== expectedTotal) {
    errors.push(
      `전체 개수: 시·도 ${regions.length}개(기대 ${expectedSido}), 시·군·구 ${total}개(기대 ${expectedTotal})`,
    );
  }
  for (const name of new Set([...Object.keys(expected.counts), ...counts.keys()])) {
    const actual = counts.get(name) ?? 0;
    const want = expected.counts[name] ?? 0;
    if (actual !== want) errors.push(`시·도별 개수: ${name} ${actual}개(기대 ${want})`);
  }

  const codes = new Set();
  const sidoNames = new Set();
  const checkCode = (code, label) => {
    if (!/^\d{10}$/.test(code)) errors.push(`코드 형식: ${label} "${code}"`);
    if (codes.has(code)) errors.push(`코드 중복: ${label} ${code}`);
    codes.add(code);
  };
  for (const sido of regions) {
    if (sidoNames.has(sido.name)) errors.push(`이름 중복: ${sido.name}`);
    sidoNames.add(sido.name);
    checkCode(sido.code, sido.name);

    const names = new Set();
    for (const district of sido.districts) {
      const label = `${sido.name} ${district.name}`;
      checkCode(district.code, label);
      if (district.code.slice(0, 2) !== sido.code.slice(0, 2)) {
        errors.push(`코드 앞자리 불일치: ${label} ${district.code}`);
      }
      if (names.has(district.name)) errors.push(`이름 중복: ${label}`);
      names.add(district.name);
      const { lat, lon } = district;
      if (!(lat >= 33 && lat <= 39 && lon >= 124 && lon <= 132)) {
        errors.push(`좌표 범위: ${label} 위도 ${lat}, 경도 ${lon}`);
      }
    }
  }
  if (!regions.some((s) => s.districts.some((d) => d.code === expected.defaultRegionCode))) {
    errors.push(`기본 지역 없음: ${expected.defaultRegionCode}`);
  }
  return errors;
}

/** 엑셀의 모든 행(읍·면·동 포함)과 지역 목록을 대조한다. */
export function validateAgainstSource(records, regions, expected) {
  const errors = [];
  const source = new Map();
  for (const row of records) {
    if (row.sido && row.district) {
      source.set(`${row.sido} ${displayName(row.district)}`, row.code);
    }
  }
  const result = new Map(
    regions.flatMap((s) => s.districts.map((d) => [`${s.name} ${d.name}`, d.code])),
  );
  for (const [name, code] of source) {
    if (!result.has(name)) errors.push(`지역 누락: ${name}(엑셀 행 코드 ${code})`);
  }
  for (const [name, code] of result) {
    if (!source.has(name)) errors.push(`엑셀에 없는 지역: ${name}(${code})`);
  }

  const sidoNames = new Set(regions.map((s) => s.name));
  for (const name of new Set(records.map((row) => row.sido))) {
    if (!sidoNames.has(name) && !expected.excluded.includes(name)) {
      errors.push(`시·도 누락: ${name || '(이름 없음)'}`);
    }
  }

  const dms = (deg, min, sec) => toNumber(deg) + toNumber(min) / 60 + toNumber(sec) / 3600;
  for (const row of records) {
    if (!row.sido || !row.district || row.town) continue;
    const latGap = Math.abs(toNumber(row.lat) - dms(row.latDeg, row.latMin, row.latSec));
    const lonGap = Math.abs(toNumber(row.lon) - dms(row.lonDeg, row.lonMin, row.lonSec));
    if (!(latGap <= 0.001 && lonGap <= 0.001)) {
      errors.push(`좌표 불일치: ${row.sido} ${row.district}(${row.code})`);
    }
  }
  return errors;
}
