# 시계·타이머·날씨 웹앱 기술 명세서

- 작성일: 2027-01-01
- 단계: 11장의 1~6단계를 구현했다. 실제 휴대폰·Safari 확인과 7단계 배포는 아직이다.
- 상위 문서: `requirements.md`. 문구와 세부 기준은 다시 적지 않고 ID나 장 번호로 가리킨다. 두 문서가 다르면 요구사항 명세서를 따른다.
- 표기: "요구사항 5.1"은 `requirements.md`의 5.1을, "5.1"은 이 문서의 5.1을 뜻한다.

## 1. 전체 구조

백엔드, 데이터베이스, API 키가 없는 정적 웹앱이다. Node.js는 개발, 데이터 변환, 빌드에만 쓰고 배포된 사이트에서는 실행되지 않는다.

```text
[개발할 때 한 번]
기상청 엑셀 ──(Node.js 스크립트)──> src/data/regions.json ──┐
                                                            ├─(vite build)─> dist/ ──> Vercel
React 소스 ─────────────────────────────────────────────────┘

[사용할 때]
브라우저 <── 정적 파일 ── Vercel
브라우저 ── 위도·경도 ──> Open-Meteo API ── 현재 날씨 ──> 브라우저
```

시계, 타이머, 날씨는 서로 상태를 공유하지 않는다. 날씨 조회가 늦거나 실패해도 시계와 타이머는 영향을 받지 않는다(FR-18, NFR-08).

## 2. 기술 스택

버전은 2027-01-01에 npm에서 확인한 최신 버전이다.

| 구분 | 기술 | 버전 | 용도 |
|---|---|---|---|
| 실행 환경 | Node.js | 24.x | 개발 서버, 변환 스크립트, 빌드 |
| 패키지 관리 | npm | 11.x | 설치와 명령 실행 |
| 화면 | React, React DOM | 19.3.1 | 화면 구성과 상태 관리 |
| 빌드 | Vite | 8.4.6 | 개발 서버와 배포 파일 생성 |
| 빌드 | @vitejs/plugin-react | 6.4.0 | Vite에서 React 사용 |
| 언어 | HTML, CSS, JavaScript(JSX) | | TypeScript는 쓰지 않음 |
| 변환 | read-excel-file | 9.3.35 | 엑셀 읽기(개발용) |
| 테스트 | Vitest | 5.1.2 | 자동 테스트 |
| 테스트 | jsdom | 31.3.0 | 테스트용 가상 브라우저 |
| 테스트 | @testing-library/react, dom, jest-dom | 설치 시 최신 | 화면 동작 테스트 |

- 브라우저로 전달되는 라이브러리는 React와 React DOM뿐이다. 나머지는 모두 `devDependencies`에 둔다.
- 날씨 조회는 브라우저 기본 `fetch`, 날짜는 `Intl`, 아이콘은 직접 그린 SVG, 글꼴은 운영체제 한글 글꼴을 쓴다.
- Vercel의 기본 Node.js는 26.x이므로 `package.json`의 `engines.node`를 `24.x`로 지정해 개발 환경과 맞춘다.

## 3. 폴더 구조와 파일별 역할

`clock_weather` 폴더를 프로젝트이자 GitHub 저장소의 최상위로 쓴다.

```text
clock_weather/
├─ index.html
├─ package.json
├─ package-lock.json
├─ vite.config.js
├─ vercel.json
├─ .gitignore
├─ README.md
├─ requirements.md
├─ technical-spec.md
├─ 동네예보지점좌표(위경도)_260930.xlsx     ← 내 컴퓨터에만 보관
├─ public/
│  └─ favicon.svg
├─ scripts/
│  ├─ build-regions.mjs
│  ├─ region-rules.mjs
│  ├─ check-weather.mjs
│  └─ regions-expected.json
├─ src/
│  ├─ main.jsx
│  ├─ App.jsx
│  ├─ styles.css
│  ├─ components/
│  │  ├─ Clock.jsx
│  │  ├─ Timer.jsx
│  │  ├─ Weather.jsx
│  │  ├─ RegionSelect.jsx
│  │  ├─ WeatherIcon.jsx
│  │  └─ Footer.jsx
│  ├─ hooks/
│  │  ├─ useNow.js
│  │  ├─ useTimer.js
│  │  └─ useWeather.js
│  ├─ lib/
│  │  ├─ formatTime.js
│  │  ├─ openMeteo.js
│  │  ├─ weatherCodes.js
│  │  ├─ regions.js
│  │  ├─ settings.js
│  │  ├─ beep.js
│  │  ├─ ticker.js
│  │  └─ tick.worker.js
│  └─ data/
│     └─ regions.json                       ← 스크립트가 생성, 직접 수정하지 않음
└─ tests/
   ├─ setup.js
   ├─ regionRules.test.js
   ├─ regionsData.test.js
   ├─ formatTime.test.js
   ├─ weatherCodes.test.js
   ├─ openMeteo.test.js
   ├─ settings.test.js
   ├─ useTimer.test.jsx
   ├─ useWeather.test.jsx
   └─ App.test.jsx
```

`node_modules/`와 `dist/`는 명령 실행 시 생기며 GitHub에 올리지 않는다.

### 3.1 설정과 스크립트

| 파일 | 역할 |
|---|---|
| `index.html` | 앱의 시작 문서. 한국어 지정, 모바일 화면 너비 설정, 제목과 설명 |
| `package.json` | 라이브러리 목록, 실행 명령, Node.js 버전 |
| `package-lock.json` | 설치된 정확한 버전 기록. GitHub에 함께 올림 |
| `vite.config.js` | React 플러그인과 Vitest 설정 |
| `vercel.json` | 배포 전에 테스트를 실행하도록 빌드 명령 지정 |
| `.gitignore` | `node_modules`, `dist`, `*.xlsx` 제외 |
| `README.md` | 실행 방법, 지역 자료 교체 방법, 데이터 출처 |
| `scripts/build-regions.mjs` | 엑셀을 읽어 검증하고 `regions.json`을 저장하거나 비교 |
| `scripts/region-rules.mjs` | 행 선별, 이름 다듬기, 검증 규칙. 파일을 읽고 쓰지 않는 순수 함수라 테스트하기 쉬움 |
| `scripts/check-weather.mjs` | 모든 지역을 실제 Open-Meteo로 한 번씩 조회해 값, 날씨 코드, 응답 좌표를 확인 |
| `scripts/regions-expected.json` | 시·도별 시·군·구 기대 개수와 제외 지역 |

### 3.2 화면과 동작

| 파일 | 역할 | 관련 ID |
|---|---|---|
| `main.jsx` | React 앱 시작 | |
| `App.jsx` | 네 영역 배치, 12/24시간 설정과 선택 지역 보관 | FR-12 |
| `styles.css` | 전체 스타일과 화면 너비별 배치 | NFR-01, 04, 05 |
| `Clock.jsx` | 시간, 날짜, 12/24시간 전환 버튼 | FR-01~03 |
| `Timer.jsx` | 입력칸, 남은 시간, 상태별 버튼, 완료 안내 | FR-04~08 |
| `Weather.jsx` | 날씨 값, 조회 중·오류 안내, 다시 시도, 출처 링크 | FR-13, 16, 19~23 |
| `RegionSelect.jsx` | 시·도, 시·군·구 선택 상자 | FR-09, 10 |
| `WeatherIcon.jsx` | 상태별 SVG 아이콘 | FR-13 |
| `Footer.jsx` | 전체 데이터 출처 | FR-23 |
| `useNow.js` | 1초마다 현재 시각 제공 | FR-01, 02 |
| `useTimer.js` | 타이머 상태와 남은 시간 계산 | FR-04~08, NFR-06 |
| `useWeather.js` | 조회 시점, 취소, 15분 갱신, 오류 상태 | FR-14~22 |
| `formatTime.js` | 한국 시간 표시, 타이머 시간 표시 | FR-01~03 |
| `openMeteo.js` | 요청 주소 생성, 조회, 응답 검사 | FR-13, 20, NFR-09 |
| `weatherCodes.js` | 날씨 코드를 상태 이름과 아이콘으로 변환 | 요구사항 5.3 |
| `regions.js` | `regions.json` 읽기, 코드로 지역 찾기, 기본 지역 | FR-09~11 |
| `settings.js` | 설정 저장과 불러오기 | FR-12, NFR-10 |
| `beep.js` | 완료 알림음 | FR-08 |
| `ticker.js` | 타이머 신호 시작과 정지. Worker를 쓸 수 없으면 `setInterval` 사용 | FR-08, NFR-06 |
| `tick.worker.js` | 다른 탭을 볼 때도 밀리지 않는 타이머 신호 | FR-08, NFR-06 |

## 4. 실행 방법

### 4.1 `package.json` 명령

| 명령 | 실행 내용 | 용도 |
|---|---|---|
| `npm run dev` | `vite` | 개발 서버 실행 |
| `npm run build` | `vite build` | `dist/`에 배포 파일 생성 |
| `npm run preview` | `vite preview` | 빌드 결과를 내 컴퓨터에서 확인 |
| `npm test` | `vitest run` | 자동 테스트 1회 실행 |
| `npm run regions` | `node scripts/build-regions.mjs` | 엑셀을 `regions.json`으로 변환 |
| `npm run regions:check` | `node scripts/build-regions.mjs --check` | 파일을 바꾸지 않고 엑셀과 `regions.json` 비교 |
| `npm run weather:check` | `node scripts/check-weather.mjs` | 전국 지역의 실제 조회 확인(256건 사용) |

### 4.2 처음 실행

VS Code에서 `clock_weather` 폴더를 열고 터미널에 입력한다.

```powershell
node -v          # v24로 시작하는지 확인
npm install      # 라이브러리 설치
npm run regions  # 지역 자료 생성(엑셀이 있을 때만, 처음 한 번)
npm run dev      # 개발 서버 실행
```

- 브라우저에서 `http://localhost:5173`을 연다. 파일을 저장하면 화면에 바로 반영된다. 끝낼 때는 `Ctrl+C`를 누른다.
- 같은 와이파이의 휴대폰으로 보려면 `npm run dev -- --host`를 실행하고 터미널에 나온 Network 주소를 연다.
- PowerShell에서 스크립트 실행이 차단되면 `npm` 대신 `npm.cmd`를 입력한다.

### 4.3 배포 파일 확인

```powershell
npm test
npm run build
npm run preview
```

`http://localhost:4173`에서 확인한다. `dist/index.html`을 더블클릭해서 여는 방식은 지원하지 않는다.

`npm run build`는 엑셀을 읽지 않는다. 이미 만들어 둔 `regions.json`만 사용하므로 엑셀이 없는 GitHub와 Vercel에서도 빌드된다.

## 5. 지역 데이터

### 5.1 변환 절차

1. 프로젝트 최상위에서 이름이 `동네예보지점좌표`로 시작하는 `.xlsx` 파일을 찾는다. 없거나 두 개 이상이면 멈추고 파일을 지정하게 한다. 지정 방법은 `npm run regions -- "파일 이름.xlsx"`이다.
2. 첫 시트를 읽고 머리글 이름으로 열 위치를 찾는다. 필요한 머리글이 없으면 멈춘다.
3. `null`, 빈 글자, 공백을 모두 빈칸으로 처리한다.
4. 2단계가 있고 3단계가 빈 행만 고른다. 이 행의 위도·경도를 시·군·구의 대표 좌표로 쓴다.
5. `경도(초/100)`과 `위도(초/100)`을 숫자로 바꾸고 소수 넷째 자리로 반올림한다. 약 10m 단위여서 날씨 조회에 충분하다.
6. `^(.+시)(.+구)$`에 맞는 이름은 시와 구 사이를 띄운다. 첨부 파일에서는 39개가 해당한다.
7. 시·도별로 묶고 엑셀의 순서를 유지한다. 시·도 코드는 2·3단계가 모두 빈 행에서 가져온다.
8. 5.3의 검증을 **모두 통과한 경우에만** `src/data/regions.json`을 저장한다. 하나라도 실패하면 기존 파일을 그대로 둔다.

시·도에는 좌표를 넣지 않는다. 시·군·구를 골라야 조회하므로(FR-10) 쓰이지 않기 때문이다.

### 5.2 `regions.json` 형식

```json
[
  {
    "code": "5200000000",
    "name": "전북특별자치도",
    "districts": [
      { "code": "5211300000", "name": "전주시 덕진구", "lat": 35.8264, "lon": 127.1364 }
    ]
  }
]
```

위 예시는 일부만 적은 것이다. 코드는 계산에 쓰지 않으므로 글자로 저장한다. 첨부 파일로 시험해 보니 전체 크기는 약 32KB이고 전송 시 압축하면 약 4KB이다. 작은 크기이므로 앱에 함께 묶으며, 인터넷이 끊겨도 지역 목록은 동작한다.

### 5.3 지역 누락 검증

| 번호 | 검증 | 실패로 보는 경우 |
|---|---|---|
| 1 | 전체 개수 | 시·도 16개, 시·군·구 256개가 아니다. |
| 2 | 시·도별 개수 | 아래 기대 개수와 다르다. |
| 3 | **전체 행 대조** | 읍·면·동을 포함한 모든 행에서 모은 "시·도 + 시·군·구" 조합과 결과가 다르다. 시·군·구 대표 행이 빠진 경우를 찾아낸다. |
| 4 | 시·도 누락 | 엑셀에는 있으나 시·군·구가 없는 시·도가 제외 목록(이어도)에 없다. |
| 5 | 중복 | 행정구역코드가 겹치거나, 한 시·도 안에 같은 이름이 있다. |
| 6 | 코드 | 10자리 숫자가 아니거나, 앞 두 자리가 시·도 코드와 다르다. |
| 7 | 좌표 범위 | 숫자가 아니거나, 위도 33~39도와 경도 124~132도를 벗어난다. |
| 8 | 좌표 일치 | 엑셀의 도·분·초로 계산한 값과 0.001도 넘게 차이 난다. |
| 9 | 기본 지역 | 기본 지역 코드 `5211300000`이 없다. |

**기대 개수** (`regions-expected.json`)

| 시·도 | 개수 | 시·도 | 개수 |
|---|---:|---|---:|
| 서울특별시 | 25 | 경기도 | 47 |
| 전남광주통합특별시 | 27 | 충청북도 | 14 |
| 부산광역시 | 16 | 충청남도 | 16 |
| 대구광역시 | 9 | 경상북도 | 23 |
| 인천광역시 | 11 | 경상남도 | 22 |
| 대전광역시 | 5 | 제주특별자치도 | 2 |
| 울산광역시 | 5 | 강원특별자치도 | 18 |
| 세종특별자치시 | 1 | 전북특별자치도 | 15 |
| | | **합계** | **256** |

- 실패하면 빠지거나 늘어난 지역의 이름과 코드를 모두 출력하고 오류로 종료한다.
- 성공하면 시·도별 개수와 합계를 표로 출력한다.
- `npm run regions:check`는 엑셀에서 다시 만든 결과와 저장된 `regions.json`이 완전히 같은지도 비교한다.
- 엑셀이 없는 환경에서는 `regionsData.test.js`가 저장된 JSON만으로 1, 2, 5, 6, 7, 9번을 검사한다.

첨부 파일을 미리 읽어 본 결과 1~9번에 어긋나는 행은 없었다. 최종 판정은 스크립트를 구현한 뒤 실행 결과로 한다.

### 5.4 새 좌표 파일로 교체(NFR-11)

1. 기존 엑셀을 새 파일로 바꾸고 `npm run regions`를 실행한다.
2. 개수가 달라 실패하면 출력된 지역이 실제 행정구역 개편인지 확인한다.
3. 맞다면 `regions-expected.json`을 고치고 다시 실행한다. 확인 없이 숫자만 맞추지 않는다.
4. `npm test`를 통과하면 `regions.json`과 `regions-expected.json`을 함께 커밋한다.

저장해 둔 지역 코드가 새 자료에 없으면 앱은 기본 지역으로 시작한다. 화면 코드는 고치지 않는다.

## 6. 기능 설계

### 6.1 시계

- `useNow`는 호출할 때마다 `Date.now()`를 새로 읽고, 다음 정각 초에 맞춰 `setTimeout`을 다시 건다. 횟수를 세지 않으므로 오차가 쌓이지 않는다. 화면에 돌아오면 바로 갱신한다.
- `Intl.DateTimeFormat`의 `ko-KR`, `Asia/Seoul` 설정으로 표시한다. 기기의 시간대가 달라도 한국 시간이 나온다.
- 브라우저별 차이를 피하려고 `formatToParts`로 시·분·초를 얻어 직접 조합한다. 예: `13:05:09`, `오후 1:05:09`.

### 6.2 타이머

| 현재 상태 | 동작 | 다음 상태 | 처리 |
|---|---|---|---|
| 대기 | 시작 | 실행 중 | 입력 검사 후 `종료 시각 = 현재 + 설정 시간` 저장 |
| 실행 중 | 일시정지 | 일시정지 | `남은 시간 = 종료 시각 - 현재` 저장 |
| 일시정지 | 재개 | 실행 중 | `종료 시각 = 현재 + 남은 시간`으로 다시 계산 |
| 실행 중 | 남은 시간 0 이하 | 완료 | 완료 안내와 알림음 1회 |
| 실행 중, 일시정지, 완료 | 초기화 | 대기 | 설정한 시간으로 복원 |

- 1초씩 빼지 않고 종료 시각과 현재 시각의 차이로 계산한다. 화면에는 남은 초를 올림해 표시한다.
- **다른 탭을 볼 때:** 브라우저는 숨겨진 탭의 타이머를 늦출 수 있다. 영향을 덜 받는 Web Worker(`tick.worker.js`)에서 신호를 보낸다. 이 파일은 앱에 포함(`?worker&inline`)시켜 인터넷이 끊긴 뒤에도 쓸 수 있게 한다. Worker를 만들 수 없으면 일반 `setInterval`을 쓴다.
- **화면 복귀:** `visibilitychange`가 발생하면 즉시 다시 계산한다. 이미 끝났다면 바로 완료 처리한다.
- **알림음:** 음원 파일 없이 Web Audio API로 짧은 소리를 만든다. 브라우저의 자동 재생 차단을 피하려고 "시작"과 "재개"를 누를 때 오디오를 준비한다. 실패해도 완료 안내는 표시한다.
- **입력:** 시 0~23, 분·초 0~59의 정수만 허용한다. 빈칸은 0으로 본다.
- 기기의 시계를 사용자가 바꾸면 남은 시간도 바뀐다.

### 6.3 지역 선택

- 선택 상자는 브라우저 기본 `select`를 쓴다. 모바일에서는 기기의 선택 화면이 열리고 키보드로도 쓸 수 있다.
- 시·도를 바꾸면 진행 중인 조회를 취소하고, 이전 날씨를 지우고, 15분 갱신을 멈춘다. 그 자리에 시·군·구 선택 안내를 표시한다.
- 선택한 시·도의 시·군·구가 하나뿐이면 자동으로 선택한다. 세종이라는 이름을 코드에 직접 쓰지 않는다.
- 저장과 조회는 모두 시·군·구의 행정구역코드를 기준으로 한다.

### 6.4 설정 저장

`localStorage`의 `clock-weather:settings` 하나에 아래 값만 저장한다.

```json
{ "regionCode": "5211300000", "hour12": false }
```

시·군·구까지 골랐을 때만 지역을 저장한다. 저장소를 쓸 수 없거나 값이 잘못되면 오류를 표시하지 않고 기본값을 쓴다.

## 7. 날씨 조회

### 7.1 요청과 응답

```text
GET https://api.open-meteo.com/v1/forecast
    ?latitude=35.8264
    &longitude=127.1364
    &current=temperature_2m,relative_humidity_2m,weather_code,is_day
    &timezone=Asia/Seoul
```

2027-01-01에 이 좌표로 호출해 받은 응답 중 사용하는 부분이다.

```json
{
  "current": {
    "time": "2027-01-01T13:00",
    "interval": 900,
    "temperature_2m": -3.3,
    "relative_humidity_2m": 54,
    "weather_code": 0,
    "is_day": 1
  }
}
```

- 주소는 `URLSearchParams`로 만들고 HTTPS만 쓴다. API 키나 별도 헤더는 넣지 않는다.
- `fetch`에 `cache: "no-store"`와 `referrerPolicy: "no-referrer"`를 지정한다. 단, 브라우저 통신의 특성상 접속 IP와 사이트 주소(Origin)는 전달된다.
- `current.time`에는 시간대 표시가 없다. 그대로 `new Date()`로 바꾸면 기기 시간대에 따라 틀릴 수 있으므로 한국 시간대(`+09:00`)를 붙여 해석한다.
- `current`가 없으면 조회 실패로 처리한다. 일부 값만 없거나 숫자가 아니면 그 항목만 "정보 없음"으로 표시한다.
- 기온은 소수 첫째 자리, 습도는 정수로 표시한다.

### 7.2 조회 시점과 15분 갱신

| 상황 | 처리 |
|---|---|
| 접속, 지역 변경 | 바로 조회하고 15분을 새로 센다. |
| 마지막 조회 시도 후 15분 | 자동 조회한다. 성공과 실패 모두 시도로 본다. |
| 화면 복귀 | 15분이 지났으면 바로 조회하고, 아니면 남은 시간만큼 기다린다. |
| 인터넷 재연결 | 15분과 관계없이 바로 조회한다. |
| "다시 시도" | 바로 조회하고 15분을 새로 센다. |
| 인터넷 끊김 | 요청하지 않는다. |

- `setInterval` 대신 조회를 시작할 때마다 `setTimeout`을 하나만 다시 건다. 예약이 겹치지 않는다.
- 마지막 시도 시각을 저장해 두고 `visibilitychange`와 `pageshow`에서 경과 시간을 확인한다.
- 같은 지역을 이미 조회 중이면 새 요청을 만들지 않는다.
- 화면을 벗어나면 예약, 이벤트, 진행 중인 요청을 모두 정리한다. 개발 중에는 React `StrictMode` 때문에 첫 조회가 두 번 보일 수 있으며, 배포본에서는 한 번만 일어난다.

### 7.3 늦게 온 응답 처리(FR-17)

지역을 바꾸면 `AbortController`로 이전 요청을 취소한다. 요청마다 번호를 붙여 마지막 번호의 응답만 화면에 반영한다. 취소는 오류로 표시하지 않는다.

### 7.4 오류 처리

| 상황 | 판단 기준 | 화면 | 다음 조회 |
|---|---|---|---|
| 인터넷 끊김 | `navigator.onLine`이 `false`이거나 `offline` 발생 | FR-19 문구 | 재연결 시 자동 |
| 시간 초과 | 응답을 모두 받기까지 10초 초과 | FR-20 문구와 "다시 시도" | 버튼 또는 15분 뒤 |
| 연결 실패 | 온라인 상태에서 `fetch` 실패 | 위와 같음 | 위와 같음 |
| 요청 오류 | HTTP 상태가 200번대가 아님 | 위와 같음 | 위와 같음 |
| 한도 초과 | HTTP 429 | 위와 같음 | 위와 같음 |
| 잘못된 응답 | JSON이 아니거나 `current`가 없음 | 위와 같음 | 위와 같음 |

- 실패 직후 자동으로 반복 조회하지 않는다. 무료 한도를 낭비하지 않기 위해서다.
- 와이파이는 연결되어 있지만 인터넷이 안 되면 브라우저가 온라인으로 판단할 수 있다. 이때는 "연결 실패"로 안내한다.
- 날씨 값에 지역 코드를 함께 보관한다. 현재 지역과 코드가 같을 때만 직전 값을 남기고, 다르면 지운다(FR-21).
- 직전 값이 있는 상태에서 갱신하면 값을 유지한 채 조회 중 문구만 표시해 화면이 깜빡이지 않게 한다.
- 날씨 값에는 지역 이름, 갱신 시각(앱이 조회에 성공한 시각), 자료 기준 시각을 함께 표시한다. 갱신에 실패해 남은 값에는 "이전 날씨" 표시를 붙인다.
- API가 보낸 영문 오류는 화면에 표시하지 않는다(NFR-03).

### 7.5 아이콘

`weatherCodes.js`에 요구사항 5.3의 표를 그대로 옮긴다. 맑음과 구름 조금만 `is_day`가 `0`일 때 달 모양을 쓴다. SVG는 앱에 포함해 인터넷이 끊긴 뒤에도 보이게 하며, 옆에 상태 이름을 글자로 표시한다.

## 8. 화면과 모바일 대응

### 8.1 배치

모바일 스타일을 기본으로 작성하고 `@media (min-width: 768px)`에서 PC 배치로 바꾼다.

| 항목 | 모바일(768px 미만) | PC(768px 이상) |
|---|---|---|
| 배치 | CSS Grid 1열: 시계, 타이머, 날씨, 출처 | 2열. 시계와 출처는 두 열 전체, 타이머와 날씨는 나란히 |
| 바깥 여백 | 16px | 24px |
| 본문 최대 너비 | 화면 전체 | 1080px, 가운데 |
| 시계 글자 | `clamp(2.5rem, 14vw, 4rem)` | `clamp(4rem, 8vw, 6rem)` |
| 타이머 글자 | 2.5rem | 3.5rem |
| 지역 선택 상자 | 세로로 2개 | 가로로 2개 |
| 스크롤 | 세로 스크롤 허용 | 1280×720에서 스크롤 없음 |

- 화면 순서와 HTML 순서를 같게 해 키보드와 화면 낭독기의 이동 순서를 맞춘다.
- 숫자에 `font-variant-numeric: tabular-nums`를 적용해 시간이 바뀔 때 글자가 흔들리지 않게 한다.
- Grid 안의 영역에 `min-width: 0`을 지정해 긴 지역 이름이 화면을 밀어내지 않게 한다.
- 입력칸 글자를 16px 이상으로 해 iPhone에서 입력할 때 화면이 확대되지 않게 한다.
- 타이머 입력칸에는 `inputmode="numeric"`을 지정해 숫자 키패드를 띄운다.
- 화면 높이는 `100dvh`로 지정해 모바일 주소창이 내용을 가리지 않게 한다.
- 화면 확대를 막지 않는다.

### 8.2 색상

| 용도 | 색상 |
|---|---|
| 페이지 배경 | `#F4F6F9` |
| 영역 배경 | `#FFFFFF` |
| 본문 글자 | `#142335` |
| 보조 글자 | `#56616F` |
| 버튼 배경, 링크 | `#0B5CAD` |
| 오류 글자 | `#B42318` |

색상과 간격은 `styles.css` 맨 위에 CSS 변수로 한 번만 정의한다. 오류는 색상만이 아니라 문구로도 알린다.

### 8.3 접근성

- 모든 입력칸과 선택 상자에 `label`을 연결하고 초점 테두리를 표시한다.
- 타이머 완료와 오류에는 `role="alert"`, 조회 중 안내에는 `role="status"`를 쓴다. 매초 바뀌는 시계와 남은 시간은 자동으로 읽지 않게 한다.
- 입력 오류는 `aria-describedby`로 입력칸과 연결한다.

## 9. 테스트

### 9.1 자동 테스트

`npm test`로 실행한다. 실제 시간을 기다리지 않도록 가짜 시계를 쓰고, Open-Meteo는 가짜 응답으로 대신한다.

| 파일 | 확인 내용 |
|---|---|
| `regionRules.test.js` | 행 선별, 두 가지 빈칸, 띄어쓰기, 지역이 빠지거나 중복된 자료에서 실패하는지 |
| `regionsData.test.js` | 저장된 JSON의 개수, 중복, 코드, 좌표 범위, 기본 지역 |
| `formatTime.test.js` | 0시·12시·13시, 자정 날짜 변경, 기기 시간대가 다른 경우 |
| `weatherCodes.test.js` | 요구사항 5.3의 모든 코드, 모르는 코드, 밤 아이콘 |
| `openMeteo.test.js` | 요청 주소, 정상 응답, 값 누락, HTTP 400·429·500, 잘못된 JSON, 10초 초과 |
| `settings.test.js` | 저장과 불러오기, 잘못된 값, 저장소 차단 |
| `useTimer.test.jsx` | 모든 상태 변화, 일시정지 시간 제외, 늦은 신호, 알림음 1회 |
| `useWeather.test.jsx` | 접속·지역 변경·15분·화면 복귀·재연결, 늦은 응답 무시, 직전 값 유지와 삭제 |
| `App.test.jsx` | 지역 선택 흐름, 세종 자동 선택, 오류 중에도 시계와 타이머 동작, 출처 표시 |

### 9.2 직접 확인

`npm run preview`와 배포 주소에서 확인한다.

| 항목 | 방법 |
|---|---|
| 화면 너비 | 개발자 도구에서 360, 768, 1280×720, 1920px 확인 |
| 인터넷 끊김 | 타이머를 켜고 개발자 도구 Network를 Offline으로 바꾼 뒤 완료까지 확인하고 다시 연결 |
| 느린 응답 | Network 속도를 낮추고 시계와 타이머가 계속 움직이는지 확인 |
| 다른 탭 | 5분 타이머를 켜고 다른 탭을 3분 본 뒤 오차 확인 |
| 실제 날씨 | 서울 중구, 부산 중구, 세종, 전주시 덕진구의 요청 좌표와 표시 값을 응답과 비교 |
| 15분 갱신 | 페이지를 16분 열어 두고 Network에서 요청이 추가되는지 확인 |
| 브라우저 | PC Chrome·Edge·Safari, Android Chrome, iPhone Safari |
| 키보드 | Tab, Enter, Space, 방향키만으로 전체 기능 사용 |
| Lighthouse | 배포 주소에서 모바일 성능과 접근성 각각 90점 이상 |

Mac이 없으면 PC Safari는 확인하지 못한 항목으로 기록한다.

## 10. GitHub와 Vercel 배포

### 10.1 배포 전 확인

1. `npm run regions:check`, `npm test`, `npm run build`가 모두 성공한다.
2. `git status`의 목록에 엑셀, `node_modules`, `dist`가 없다.
3. `regions.json`, `regions-expected.json`, `package-lock.json`이 목록에 있다.

엑셀 원본은 배포에 필요하지 않고 재배포 조건도 확인하지 않았으므로 GitHub에 올리지 않는다.

### 10.2 GitHub

GitHub에서 빈 저장소 `clock-weather`를 만든 뒤, `clock_weather` 폴더에서 실행한다.

```powershell
git init -b main
git add .
git status
git commit -m "시계·타이머·날씨 웹앱 첫 버전"
git remote add origin https://github.com/<GitHub 아이디>/clock-weather.git
git push -u origin main
```

공개 저장소에서는 커밋에 기록된 이메일도 공개된다. 감추려면 커밋 전에 GitHub가 제공하는 `noreply` 주소를 Git에 설정한다.

### 10.3 Vercel

1. GitHub 계정으로 Vercel에 로그인하고 **Add New → Project**에서 저장소를 가져온다.
2. 아래 설정을 확인하고 **Deploy**를 누른다.

| 항목 | 값 |
|---|---|
| Framework Preset | Vite |
| Root Directory | 저장소 최상위 |
| Build Command | `npm test && npm run build`(`vercel.json`에서 지정) |
| Output Directory | `dist` |
| Node.js | 24.x(`package.json`에서 지정) |
| 환경 변수 | 없음 |

3. 발급된 `https://….vercel.app` 주소에서 9.2를 확인한다.

- 이후 `main`에 올리면 자동으로 다시 배포된다. 테스트나 빌드가 실패하면 새 버전이 배포되지 않고 기존 버전이 유지된다.
- 배포 후 문제가 생기면 Vercel의 **Deployments**에서 이전 배포로 되돌린다.
- Vercel Hobby 요금제와 Open-Meteo 무료 이용은 모두 비상업적 용도에 한한다.

## 11. 구현 순서

| 단계 | 작업 | 다음 단계로 넘어가는 기준 |
|---|---|---|
| 1 | 설정 파일 작성과 설치 | `npm run dev`로 빈 화면이 열린다. |
| 2 | 지역 변환과 검증 | `regions:check`와 지역 테스트를 통과한다. |
| 3 | 시계와 타이머 | 시간과 타이머 테스트를 통과한다. |
| 4 | 지역 선택과 날씨 조회 | 실제 날씨가 표시되고 조회 테스트를 통과한다. |
| 5 | 15분 갱신과 오류 처리 | 끊김, 재연결, 시간 초과를 확인한다. |
| 6 | 모바일 배치와 접근성 | 360~1920px와 키보드 사용을 확인한다. |
| 7 | GitHub와 Vercel 배포 | 배포 주소에서 요구사항 7장을 모두 확인한다. |

폴더에 이미 문서와 엑셀이 있으므로 `npm create vite`로 덮어쓰지 않고 3장의 파일을 직접 만든다.

## 12. 구현 전 확인 항목

새로 결정할 항목은 없다. 요구사항 8장의 4개 항목은 제안값을 적용해 설계했으며, 값이 바뀌면 아래를 고친다.

| 요구사항 8장 | 고칠 파일 |
|---|---|
| 1. 기본 지역 | `regions.js`, 5.3의 9번 |
| 2. 설정 저장 | `settings.js`, `App.jsx` |
| 3. 타이머 완료 안내 | `beep.js`, `Timer.jsx` |
| 4. 실패 시 직전 값 | `useWeather.js`, `Weather.jsx` |

## 참고 자료

- [Open-Meteo API 문서](https://open-meteo.com/en/docs), [이용 조건](https://open-meteo.com/en/terms), [라이선스](https://open-meteo.com/en/licence)
- [Vercel Node.js 지원 버전](https://vercel.com/docs/functions/runtimes/node-js/node-js-versions), [Hobby 요금제](https://vercel.com/docs/plans/hobby)
