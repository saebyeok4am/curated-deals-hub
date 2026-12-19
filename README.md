# 생활비 절감 허브 (curated-deals-hub)

혼자 사는 집부터 세 식구·네 식구까지, **매달 반복해서 사는 물건**을 '단가'로 비교하도록 만든 정적 웹사이트입니다.
가격을 박아 두는 대신, 품목별 구매 체크포인트와 **직접 계산하는 도구**(단가 계산기·고정비 점검표)를 제공합니다.

- 라이브: https://saebyeok4am.github.io/curated-deals-hub/
- 외부 라이브러리 0개 — 프레임워크·폰트 CDN·광고·분석 스크립트 없음. 모든 파일이 사이트 안에 있습니다.
- 회원가입·서버·DB 없음 — 입력값은 이용자 브라우저(localStorage)에만 저장됩니다.
  계산기·체크리스트·고정비 값을 저장해 다시 방문하면 그대로 복원됩니다.
- 라이트·다크 모드, 모바일 320px까지 반응형, SEO 메타·구조화 데이터(JSON-LD) 포함.
- JavaScript를 끈 브라우저·크롤러를 위해 `<noscript>`에 품목 12개 요약 표를 넣었습니다.
- 제휴(어필리에이트) 링크 **슬롯**이 들어 있어, 링크만 넣으면 수익화 테스트를 시작할 수 있습니다.
- 방문 통계는 **비어 있는 토큰 자리**(`config.js`의 `ANALYTICS.CLOUDFLARE_BEACON_TOKEN`)만 있습니다. 토큰을 넣기 전에는 어떤 스크립트도 삽입되지 않습니다.

## 파일 구조

```
index.html                    메인(히어로·품목 12개·계산기·체크리스트·고정비·가이드·FAQ)
guide-sms-ledger.html         가이드 「결제 문자 그대로 버리지 마세요 — SMS 자동전달 → 큰 글씨 가계부 3단계」
pickle-prompts-10.html        가이드 「피클·AI 비서에게 바로 던지는 생활비·혜택 복붙 프롬프트 10선」
guide-heating-gas.html        가이드 「겨울 난방비 줄이는 순서」
guide-free-december-week.html 가이드 「12월 셋째 주 무료 혜택」
guide-yearend-money.html      가이드 「12월 31일에 사라지는 돈」
guide-munhwanuri.html         가이드 「문화누리카드 12월 사용」
guide-unit-price.html         가이드 「휴지·세탁세제 단가 비교」
article-per-unit-price.html   글 ①「단가 계산법」
article-toilet-paper.html     글 ②「화장지 30롤 vs 24롤」
article-cat-litter.html       글 ③「고양이 모래 20kg vs 소포장」
article-detergent-refill.html 글 ④「세제 리필 vs 본품」
privacy.html                  개인정보 처리방침
404.html                      오류 페이지(자체 CSS 내장)
robots.txt · sitemap.xml · site.webmanifest
assets/css/style.css          디자인 시스템
assets/js/config.js           사이트 이름·주소·제휴 링크 설정
assets/js/data.js             품목 12개·체크리스트·FAQ 내용
assets/js/app.js              테마·필터·계산기·저장·렌더링
assets/js/share-card.js       공유 카드(1080×1350 PNG) 생성
assets/js/copy-button.js      한 번에 복사 버튼(data-copy-target / data-copy-text / data-copy-toast 토스트)
assets/img/                   OG 커버, 앱 아이콘, favicon
```

## 로컬에서 보기

빌드 과정이 없습니다. 이 폴더에서 정적 서버만 띄우면 됩니다.

```bash
python3 -m http.server 8000
# http://localhost:8000
```

## 배포

GitHub Pages(`main` 브랜치 `/ (root)`)로 배포되어 있습니다.
Settings → Pages 에서 Source를 `Deploy from a branch` / `main` / `/ (root)` 로 두면 1~2분 뒤 반영됩니다.
저장소 이름이나 도메인이 바뀌면 `assets/js/config.js`의 `baseUrl`, 각 페이지의 `canonical`·`og:url`, `sitemap.xml`, `robots.txt` 주소를 함께 바꿔야 합니다.

## 수익화 (제휴 링크)

`assets/js/config.js`의 `AFFILIATE.enabled`를 `true`로 바꾸고 카드 id별 링크를 넣으면,
링크가 있는 카드에만 "판매처에서 보기" 버튼이 생깁니다.
경제적 대가를 받는 링크에는 공정위 심사지침상 대가성 표시가 필요하므로 `disclosure` 문구를 지우지 마세요.

## 초대(추천) 링크 — `#free-ai`

`index.html`·`guide-sms-ledger.html`·`pickle-prompts-10.html`의 ‘🎁 무료 AI 시작하기 (초대 혜택)’ 섹션에 운영자(새벽네시)의 초대 링크가 있습니다.

- 피클(Pickle): `https://pickle.com/i/KXHDLV9Q2NNG` — 초대 링크로 친구가 가입을 마치면 둘 다 한도 초기화 티켓
- 뮤즈(Muse): `https://muse.ai/join` · 초대 코드 `KM4B9Z` — 가입 후 48시간 안에 설정에서 입력, 둘 다 Muse 토큰 10억 개

초대 링크도 공정위 표시광고 심사지침상 대가성 표시 대상이므로 `rel="sponsored"`, 카드의 ‘대가성 안내’, 하단 고지 문구를 지우지 마세요.

## 유입 경로(UTM)와 통계

- 블로그·SNS에서 `?utm_source=…`로 들어오면 그 값을 탭이 닫힐 때까지(sessionStorage) 기억해 두었다가
  사이트 밖으로 나가는 링크(최저가 검색·쿠팡 검색·제휴 링크)에 그대로 붙입니다. `config.js`의 `UTM.enabled`로 끕니다.
- 방문자 수는 Cloudflare Web Analytics 토큰을 넣었을 때만 집계합니다(쿠키 없음). 토큰이 비어 있으면 스크립트를 넣지 않습니다.

## 라이선스

- 코드: MIT
- 이미지(OG 커버·아이콘): 이 프로젝트에서 직접 생성
