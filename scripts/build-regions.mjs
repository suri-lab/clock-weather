// 사용법: npm run regions [-- "파일.xlsx"] / npm run regions:check [-- "파일.xlsx"]
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { basename, join, resolve } from 'node:path';
import { readSheet } from 'read-excel-file/node';
import {
  buildRegions,
  parseRows,
  validateAgainstSource,
  validateRegions,
} from './region-rules.mjs';

const root = resolve(import.meta.dirname, '..');
const outputPath = join(root, 'src/data/regions.json');
const args = process.argv.slice(2);
const checkOnly = args.includes('--check');

function findExcel() {
  const given = args.find((arg) => !arg.startsWith('--'));
  if (given) return resolve(given);
  const files = readdirSync(root).filter((name) => {
    const normalized = name.normalize('NFC');
    return normalized.startsWith('동네예보지점좌표') && normalized.endsWith('.xlsx');
  });
  if (files.length !== 1) {
    throw new Error(
      `좌표 엑셀이 ${files.length}개 있습니다. 파일을 지정해 주세요: npm run regions -- "파일 이름.xlsx"`,
    );
  }
  return join(root, files[0]);
}

async function main() {
  const excelPath = findExcel();
  if (!existsSync(excelPath)) throw new Error(`파일이 없습니다: ${excelPath}`);
  const expected = JSON.parse(
    readFileSync(join(import.meta.dirname, 'regions-expected.json'), 'utf8'),
  );

  const records = parseRows(await readSheet(excelPath));
  const regions = buildRegions(records);
  const errors = [
    ...validateRegions(regions, expected),
    ...validateAgainstSource(records, regions, expected),
  ];
  if (errors.length > 0) {
    throw new Error(`검증 실패 ${errors.length}건. 파일을 저장하지 않았습니다.\n- ${errors.join('\n- ')}`);
  }

  const json = `${JSON.stringify(regions, null, 2)}\n`;
  if (checkOnly) {
    const saved = existsSync(outputPath) ? readFileSync(outputPath, 'utf8') : '';
    if (saved.replaceAll('\r\n', '\n') !== json) {
      throw new Error('regions.json이 엑셀과 다릅니다. npm run regions를 실행해 주세요.');
    }
  } else {
    writeFileSync(outputPath, json);
  }

  const total = regions.reduce((sum, sido) => sum + sido.districts.length, 0);
  console.log(`원본: ${basename(excelPath)} (${records.length}개 행)`);
  console.table(regions.map((s) => ({ '시·도': s.name, '시·군·구': s.districts.length })));
  console.log(`검증 통과: 시·도 ${regions.length}개, 시·군·구 ${total}개, 누락 0개`);
  console.log(checkOnly ? 'regions.json이 엑셀과 일치합니다.' : '저장: src/data/regions.json');
}

main().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
