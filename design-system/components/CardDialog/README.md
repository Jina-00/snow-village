# CardDialog

내 눈사람 카드 작성. 데스크톱은 가운데 모달, 모바일(≤560px)은 아래 시트야.

- `.sv-glass.sv-card` — 코발트 카드 유리. 온보딩 로그인·닉네임 카드와 **같은 유리**야: 면 `card-fill-top`→`card-fill-mid`→`card-fill-bottom`(158°), 블러 `blur-card`(12px), 너머 밝기 `dim-card`(.68), 그림자 `shadow-card`, 테두리는 굴절색 없는 흰 선(`card-rim-hi`/`card-rim-lo`), 모서리 `radius-card`(36px). 뒤 장면은 `.sv-scrim`(`scrim`)으로 살짝 덮어.
- 블러가 약해 뒤 장면 형태가 비치니까, 카드 위 작은 글자(입력 칸 이름, 글자 수, 안내 문구, 입력 글자)는 `small-text-shadow`로 받쳐.
- 제목 '내 눈사람 카드'(HS산토끼체 `font-display` 1.375rem) + 닫기(44px, Esc). 온보딩 카드 제목과 같은 목소리야.
- 이름·남길 메시지 입력(`.sv-field`): 테두리 없는 반투명 칸, 선택되면 흰 1.5px 테두리. 입력 글자는 Pretendard Medium(500).
- 안내 문구(`.sv-fine`, 두 줄)와 저장하기 — 디자인 시스템의 흰 알약 버튼(`Button`, `.sv-button`)이야.
- 눈사람 사진은 넣지 않아. 모바일 시트는 위쪽 모서리 `radius-sheet`(30px), 저장하기 버튼 전체 폭.
- Figma: Components › Scene labels · Card › `Card dialog`(Platform=Desktop/Mobile), 효과 스타일 `Glass/Card`.
