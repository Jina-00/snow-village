# FeedbackDialog

개발자에게 의견을 보내는 카드야. 데스크톱은 가운데 모달(460px), 모바일(≤560px)은 아래 시트야.

- 면은 눈사람 카드와 같은 `.sv-glass.sv-card`, 뒤는 `.sv-scrim`(`scrim`). 시트의 위쪽 모서리는 `radius-sheet`.
- 제목 '의견 보내기'는 Pretendard SemiBold(`.card-title`). 산토끼체는 버튼(`Button`)에만.
- 제목 바로 아래에 종류 칩 3개(불편한 점·바라는 점·하고 싶은 말), `.sv-chip[role=radio]`. 위에 라벨은 달지 않아. 꺼짐은 `chip-fill`에 `on-glass-soft`, 선택은 `chip-fill-on`에 `field-ring-focus` 1.5px 안쪽 테두리와 굵기 600. 빛나지 않아.
- 그 아래로 내용 칸, 연락처 칸(라벨 뒤 '(선택)'을 `on-glass-muted`로), 알림 줄(`.sv-alert`, 실패·제한 때만), 보내기(`Button`) 순서야. 안내 문구(`.sv-fine`)는 두지 않아. 보내기 왼쪽에 '개인정보 처리방침' 링크(12px, `on-glass-muted`, 새 탭)만 둬. Tab 순서는 연락처 → 링크 → 보내기 → 닫기야.
- 보내기는 `aria-disabled`로 꺼 두고, 보내는 동안에는 '보내는 중…'.
- 로그인 전에는 같은 카드에 안내 한 줄과 '로그인' 버튼만.
- 진입점: 위 띠 아이콘 줄 맨 앞의 `letter` 아이콘 버튼. 데스크톱과 모바일이 같아.
