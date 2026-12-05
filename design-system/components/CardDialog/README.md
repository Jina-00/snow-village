# CardDialog

내 눈사람 카드 작성. 데스크톱은 가운데 모달, 모바일(≤560px)은 아래 시트.

- `.sv-glass.sv-card` — 우윳빛 서리 유리. 블러 `blur-card`(28px)로 뒤 장면을 색만 남기고, 면은 `card-fill-top`→`card-fill-bottom`, 밝기 `dim-card`(0.9). 모서리 `radius-card`(36px), 테두리는 굴절색 없는 흰 선(`card-rim-hi`/`card-rim-lo`), 그림자 `shadow-card`. 뒤 장면은 `.sv-scrim`(`scrim`)으로 살짝 덮습니다.
- 제목 '내 눈사람 카드'(17px 세미볼드) + 닫기(44px, Esc).
- 이름·남길 메시지 입력(`.sv-field`): 테두리 없는 반투명 칸, 선택되면 흰 1.5px 테두리. 입력 글자는 Pretendard Medium(500).
- 안내 문구(`.sv-fine`)와 저장(`.sv-save`) — 카드에서 유일하게 꽉 찬 버튼.
- 눈사람 사진은 넣지 않습니다. 모바일 시트는 위쪽 모서리 30px, 저장 버튼 전체 폭.
