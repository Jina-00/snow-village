# Onboarding

마을 밖 첫 화면 세 장: 랜딩(`/`) → 로그인(`/login/`) → 최초 가입 닉네임. 코드는 `src/pages/Onboarding.tsx`, 스타일은 `src/pages/page.css`(`.ob-*`).

- **배경** — 하늘·눈밭 그림(`public/landing/`) 위에 안개 막(`ob-sky-tint`, 세기 `ob-sky-tint-strength`)과 그레인(`ob-grain-*`)을 얹어 마을과 같은 푸른 밤으로 맞춰. 랜딩만 위쪽을 `ob-shade`로 어둡게 해.
- **글꼴** — 헤드라인, 카드 제목, 버튼, 소셜 타일 이름, '그냥 둘러볼게!'는 HS산토끼체(`font-display`). 나머지는 Pretendard.
- **랜딩** — 가운데 눈사람 그림과 양옆 '나랑 눈사람 / 만들래?' 글자 그림(`public/landing/snowman`·`headline`, 같은 틀로 잘라 겹쳐 놓음, `.ob-art`). 아래에 흰 알약 버튼 '눈사람 만들러 가기 →'.
- **카드** — `.sv-glass.sv-card.ob-card`. 유리는 눈사람 카드(`CardDialog`)와 **같아**. 온보딩은 가운데 정렬과 흰 빛 글자 그림자(`ob-card-text-shadow`)만 더해. 18px 미만 글자는 `small-text-shadow`. 단 '그냥 둘러볼게!'(산토끼체 17px)는 카드 제목처럼 흰 빛 그림자(`ob-card-text-shadow`)를 그대로 써. 로그인 부제('사용할 계정을 선택해줘')와 소셜 타일 이름(구글·카카오)은 그림자를 쓰지 않아.
- **로그인 카드** — 눈꽃 아이콘, 제목 '마을에 들어가기', 부제 '사용할 계정을 선택해줘', 소셜 타일 2개(네이버는 붙이기 전까지 숨김, 64px, `radius-tile`, 바탕 `brand-*`), 구분선(`chip-ring-on`), '그냥 둘러볼게!'. 오른쪽 위 처음으로 버튼(38px 원, `chip-fill`). 맨 아래에 '개인정보 처리방침' 링크(12px, `on-glass-soft`, 새 탭).
- **닉네임 카드** — 제목 '이름이 뭐야?', 가운데 정렬 입력 칸(`.sv-field.ob-field`), 도움말(2–10자·글자 수), 카드 폭 흰 알약 확인 버튼.
- **흰 알약 버튼** — 디자인 시스템 `Button`(`.sv-button`)을 그대로 써. `.ob-cta`(랜딩 시작)는 위치만, `.ob-go`(닉네임 확인)는 카드 폭만 더해.
- Figma: Components › Onboarding, Screens › 랜딩·로그인·닉네임(데스크톱·모바일).
