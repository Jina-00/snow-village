# DecoTray

꾸미기 중 도크 위에 펼쳐지는 장식 트레이와, 그 위에 분리해 올린 색상 박스.

- 트레이: `.sv-glass.sv-tray` — 유리 농도 0, 블러 `blur-tray`, 밝기 `dim-tray`로 도크보다 더 투명합니다. 장식 7개(돌멩이 Z, 나뭇가지 X, 당근 C, 단추 V, 모자 B, 양동이 N, 목도리 H)를 `.sv-tool`(60×52)로, 트레이 안쪽 여백 6px.
- 선택된 장식은 도크와 같은 방식(바탕 살짝 밝게). 단축키는 라벨 대신 `title`·`aria-label`에.
- 색상 박스: `.sv-flat.sv-colors`, 16px 평면 원 4개(`deco-red`, `deco-cobalt`, `deco-pine`, `deco-mustard`). 선택은 흰 2px 테두리 하나. 광택·그림자 없음.
- 색 없는 장식(돌멩이·나뭇가지·당근)을 고르면 색상 박스를 숨깁니다.
