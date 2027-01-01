import { describe, expect, it } from 'vitest';
import {
  buildRegions,
  displayName,
  parseRows,
  validateAgainstSource,
  validateRegions,
} from '../scripts/region-rules.mjs';

const HEADER = [
  '구분', '행정구역코드', '1단계', '2단계', '3단계', '격자 X', '격자 Y',
  '경도(시)', '경도(분)', '경도(초)', '위도(시)', '위도(분)', '위도(초)',
  '경도(초/100)', '위도(초/100)',
];
const row = (code, sido, district, town) => [
  'kor', code, sido, district, town, '60', '127',
  '127', '30', '0', '36', '30', '0', '127.5', '36.5',
];
const expected = {
  excluded: ['이어도'],
  defaultRegionCode: '1111000000',
  counts: { 서울특별시: 2, 전북특별자치도: 1 },
};
const sourceRows = () => [
  HEADER,
  row('1100000000', '서울특별시', '', ''),
  row('1111000000', '서울특별시', '종로구', ''),
  row('1111051500', '서울특별시', '종로구', '청운효자동'),
  row('1114000000', '서울특별시', '중구', ' '),
  row('1114052000', '서울특별시', '중구', '소공동'),
  row('5019000000', '이어도', '', ''),
  row('5200000000', '전북특별자치도', null, null),
  row('5211300000', '전북특별자치도', '전주시덕진구', null),
];
const check = (rows) => {
  const records = parseRows(rows);
  const regions = buildRegions(records);
  return [
    ...validateRegions(regions, expected),
    ...validateAgainstSource(records, regions, expected),
  ].join('\n');
};

describe('지역 변환', () => {
  it('두 가지 빈칸을 같게 보고 시·군·구 행만 고른다', () => {
    const regions = buildRegions(parseRows(sourceRows()));
    expect(regions.map((s) => s.name)).toEqual(['서울특별시', '전북특별자치도']);
    expect(regions[1]).toEqual({
      code: '5200000000',
      name: '전북특별자치도',
      districts: [{ code: '5211300000', name: '전주시 덕진구', lat: 36.5, lon: 127.5 }],
    });
  });

  it('시와 구가 붙은 이름만 띄운다', () => {
    expect(displayName('고양시일산동구')).toBe('고양시 일산동구');
    expect(displayName('구리시')).toBe('구리시');
    expect(displayName('세종특별자치시')).toBe('세종특별자치시');
  });

  it('필요한 머리글이 없으면 멈춘다', () => {
    expect(() => parseRows([['구분']])).toThrow('머리글');
  });
});

describe('누락 검증', () => {
  it('정상 자료는 통과한다', () => {
    expect(check(sourceRows())).toBe('');
  });

  it('시·군·구 대표 행이 빠지면 읍·면·동 행으로 찾아낸다', () => {
    const errors = check(sourceRows().filter((r) => r[1] !== '1114000000'));
    expect(errors).toContain('지역 누락: 서울특별시 중구');
    expect(errors).toContain('시·도별 개수: 서울특별시 1개(기대 2)');
  });

  it('시·도 전체가 빠지거나 시·도 행만 남으면 실패한다', () => {
    expect(check(sourceRows().filter((r) => r[2] !== '전북특별자치도'))).toContain(
      '전북특별자치도 0개(기대 1)',
    );
    expect(check(sourceRows().filter((r) => r[1] !== '5211300000'))).toContain(
      '시·도 누락: 전북특별자치도',
    );
  });

  it('중복된 지역을 찾아낸다', () => {
    const errors = check([...sourceRows(), row('1114000000', '서울특별시', '중구', '')]);
    expect(errors).toContain('코드 중복');
    expect(errors).toContain('이름 중복');
  });

  it('빈 좌표와 도·분·초가 맞지 않는 좌표를 찾아낸다', () => {
    const empty = sourceRows();
    empty[2][14] = '';
    expect(check(empty)).toContain('좌표 범위: 서울특별시 종로구');
    const shifted = sourceRows();
    shifted[2][14] = '36.6';
    expect(check(shifted)).toContain('좌표 불일치: 서울특별시 종로구');
  });
});
