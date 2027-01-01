# 시계·타이머·날씨 웹앱

현재 시간, 타이머, 전국 시·군·구 날씨를 한 화면에서 보는 React 웹앱입니다. 백엔드, 데이터베이스, API 키를 쓰지 않습니다.

- 요구사항: [requirements.md](requirements.md)
- 설계: [technical-spec.md](technical-spec.md)

## 진행 상황

- [x] 시계·날짜, 12/24시간 전환
- [x] 타이머
- [x] 지역 데이터 변환·검증, 지역 선택
- [x] 모바일 대응
- [x] Open-Meteo 날씨 조회, 15분 갱신, 오류 처리
- [ ] GitHub·Vercel 배포

## 실행

Node.js 24가 필요합니다.

```powershell
npm install
npm run dev
```

브라우저에서 http://localhost:5173 을 엽니다. 끝낼 때는 `Ctrl+C`를 누릅니다.

| 명령 | 용도 |
|---|---|
| `npm run dev` | 개발 서버 실행 |
| `npm run dev -- --host` | 같은 와이파이의 휴대폰에서도 접속 |
| `npm test` | 자동 테스트 |
| `npm run build` | `dist/`에 배포 파일 생성 |
| `npm run preview` | 빌드 결과 확인(http://localhost:4173) |
| `npm run regions` | 엑셀을 `src/data/regions.json`으로 변환 |
| `npm run regions:check` | 엑셀과 `regions.json`이 같은지 확인 |
| `npm run weather:check` | 전국 256개 지역을 실제로 한 번씩 조회해 확인(조회 256건 사용) |

PowerShell에서 스크립트 실행이 차단되면 `npm` 대신 `npm.cmd`를 입력합니다.

## 지역 자료 교체

1. 기상청 좌표 엑셀(`동네예보지점좌표…xlsx`)을 이 폴더에 하나만 둡니다.
2. `npm run regions`를 실행합니다. 빠지거나 늘어난 지역이 있으면 이름을 출력하고 저장하지 않습니다.
3. 실제 행정구역 개편이면 `scripts/regions-expected.json`의 개수를 고치고 다시 실행합니다.

엑셀 원본은 GitHub에 올리지 않습니다.

## 데이터 출처

- 날씨: [Open-Meteo](https://open-meteo.com/)([CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)), 비상업적 용도로만 무료
- 지역 좌표: 기상청
