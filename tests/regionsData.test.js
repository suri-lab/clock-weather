import { expect, it } from 'vitest';
import expected from '../scripts/regions-expected.json';
import { validateRegions } from '../scripts/region-rules.mjs';
import { DEFAULT_REGION_CODE, findRegion, regions } from '../src/lib/regions.js';

it('저장된 지역 목록에 누락, 중복, 잘못된 좌표가 없다', () => {
  expect(validateRegions(regions, expected)).toEqual([]);
});

it('앱의 기본 지역과 검증 기준이 같다', () => {
  expect(DEFAULT_REGION_CODE).toBe(expected.defaultRegionCode);
  expect(findRegion(DEFAULT_REGION_CODE).name).toBe('전주시 덕진구');
});

it('제외 지역은 들어 있지 않다', () => {
  expect(regions.map((s) => s.name)).not.toContain('이어도');
});
