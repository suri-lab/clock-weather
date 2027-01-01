import regions from '../data/regions.json';

export { regions };

/** 전북특별자치도 전주시 덕진구 */
export const DEFAULT_REGION_CODE = '5211300000';

const byCode = new Map(
  regions.flatMap((sido) =>
    sido.districts.map((district) => [
      district.code,
      { ...district, sidoCode: sido.code, sidoName: sido.name },
    ]),
  ),
);

export const findRegion = (code) => byCode.get(code) ?? null;
export const findSido = (code) => regions.find((sido) => sido.code === code);
