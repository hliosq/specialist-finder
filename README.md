# 우리 동네 전문의 찾기

👉 https://near-doctor.pages.dev

진료과를 고르면 **그 과 전문의가 있는** 가까운 병원을 거리순으로 보여주는 웹앱이에요.

"이비인후과를 진료하는 곳"과 "이비인후과 전문의가 있는 곳"은 달라요.
이 앱은 근처에서 그 과를 진료하는 병원을 찾은 뒤, 병원마다 전문과목별 전문의 수를 확인해서 전문의가 있는 곳만 골라 보여줘요.

## 사용한 공개 API

| API | 쓰는 곳 |
| --- | --- |
| 건강보험심사평가원 병원정보서비스 (`getHospBasisList`) | 근처 병원 목록 |
| 건강보험심사평가원 의료기관별상세정보서비스 (`getSpcSbjtSdrInfo2.8`) | 병원별 전문과목 전문의 수 |
| OpenStreetMap Nominatim | 동네·역 이름 → 좌표 |

공공데이터포털 API는 인증키가 필요해요. 키가 화면 코드에 드러나지 않도록 `functions/api/` 의 작은 중계 함수(Cloudflare Pages Functions)가 키를 붙여서 대신 불러와요.

## 폴더 구조

```
src/               화면 (React)
functions/api/     중계 함수: /api/hospitals, /api/specialists
lib/hira.js        중계 공통 코드 (키 붙이기, 재시도, 캐시)
scripts/dev-api.mjs  로컬에서 중계 함수 켜기
```

## 내 컴퓨터에서 실행하기

1. 패키지 설치

   ```
   npm install
   ```

2. `.dev.vars.example` 을 복사해서 `.dev.vars` 를 만들고, 공공데이터포털 **일반 인증키**를 넣어요.
   (`.dev.vars` 는 GitHub에 올라가지 않아요)

   ```
   HIRA_API_KEY=여기에_인증키
   ```

3. 개발 서버 켜기 → http://localhost:5173

   ```
   npm run dev
   ```

배포용 빌드로 확인하려면 `npm run preview` (http://localhost:8789)

## Cloudflare Pages 배포

이 PC에서 직접 올려요 (wrangler 로그인 필요).

```
npm run deploy
```

- 프로젝트 이름: `near-doctor` → https://near-doctor.pages.dev
- 인증키는 Cloudflare에 Secret으로 등록돼 있어요: `npx wrangler pages secret put HIRA_API_KEY --project-name near-doctor`
- 대시보드에서 Git 연결로 배포할 때는: 빌드 명령 `npm run build`, 출력 폴더 `dist`, 환경 변수(Secret) `HIRA_API_KEY`

## 알아두기

- 공공데이터 서버가 느릴 때가 있어요 (병원 한 곳에 10초 이상). 같은 검색은 잠시 기억해 두었다가 바로 보여줘요.
- 이 앱은 참고용이에요. 진료 시간과 진료 여부는 병원에 전화로 확인해 주세요. 응급 상황에서는 119에 연락하세요.
