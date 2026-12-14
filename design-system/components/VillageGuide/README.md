# VillageGuide

마을에 처음 들어온 사람에게 한 번 보여주는 안내 다섯 장이야. 데스크톱은 가운데 모달(420px), 모바일(≤560px)은 아래 시트야.

- 면은 눈사람 카드와 같은 `.sv-glass.sv-card`, 뒤는 눈사람 카드보다 짙은 막(`scrim-guide`). 시트의 위쪽 모서리는 `radius-sheet`.
- 순서: 걷기 → 눈 굴리기 → 꾸미기 → 카드 쓰기 → 이웃의 메시지.
- 그림은 흰 실루엣 모션(`src/ui/guide-motion.ts`, 4.9초 반복). 동작 줄이기를 켜면 결과 장면에 멈춰.
- 제목은 `font-display`, 그 밖은 `font-ui`. 조작 키는 `chip-fill-on` 칩.
- 넘기기: 양옆 화살표, 가로 스와이프, ←→. 1–4장은 '건너뛰기', 마지막 장은 `Button` '마을 둘러보기'. Esc로도 닫아.
- 보기만 할 수 있는 방문자(공유 마을, 로그인 전)는 1장과 5장만 봐. 로그인한 뒤에는 다섯 장을 한 번 봐.
- Figma: `onBoarding` 섹션의 `Village guide card`.
