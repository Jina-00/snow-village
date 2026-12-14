# Button

흰 알약 버튼(`.sv-button`). 화면에서 유일하게 꽉 찬 면이라, 한 화면에 하나만 둬. 눈사람 카드의 '저장하기', 랜딩의 '눈사람 만들러 가기 →', 닉네임 카드의 확인이 모두 이 버튼이야.

- 높이 `button-h`(46px), 안쪽 여백 좌우 24px, 모양 `radius-pill`.
- 바탕 `button-fill`, 글자 `button-ink`(코발트 먹색), 그림자 `shadow-button`(흰 빛이 번지듯).
- 글자는 HS산토끼체(`font-display`) 1.125rem. 아이콘은 글자 뒤 8px 간격.
- 올리면 바탕이 `snow-cap`(완전한 흰색)으로. 비활성은 불투명도 .45.
- 폭은 쓰는 곳이 정해: 데스크톱 카드는 글자만큼, 모바일 시트와 닉네임 카드는 전체 폭.
- 코드: `src/ds/glass.css`. 랜딩 위치(`.ob-cta`)와 닉네임 카드 폭(`.ob-go`)만 `src/pages/page.css`에 있어.
