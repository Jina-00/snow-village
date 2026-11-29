---
name: snowman-qa
description: 눈사람 마을을 실제 브라우저에서 검사하는 QA 절차와 Playwright 스모크 스크립트. 개발 서버를 혼자 모드로 띄우고, WebGL 캔버스 렌더링과 콘솔 에러를 확인하고, 수용 기준별 시나리오를 쓰는 요령을 담았다. QA, 브라우저 확인, 회귀 검사를 할 때 쓴다.
---

# 눈사람 마을 QA

## 준비 (한 번만)
```
pip install playwright && python3 -m playwright install chromium
```

## 1. 스모크 테스트
```
python3 .claude/skills/snowman-qa/scripts/smoke.py --out docs/work/<slug>/qa
```
- 개발 서버를 **혼자 모드**로 띄운다(Supabase 환경변수를 비워 실제 DB에 쓰지 않게 한다). 이미 5173 포트에 서버가 있으면 그 서버를 쓴다
- 확인하는 것: 캔버스 크기가 0이 아닌지, WebGL 컨텍스트가 있는지, 주요 UI(#title, #tools, #dock)가 있는지, 콘솔 error와 pageerror가 없는지, 방향키로 걸었을 때 오류가 나지 않는지
- 결과: `smoke.json`, `smoke-*.png`. 종료 코드 0이 통과다

## 2. 수용 기준 시나리오 쓰기
- smoke.py의 `launch()`와 `open_app()`을 import해서 쓴다:
  ```python
  import sys; sys.path.insert(0, ".claude/skills/snowman-qa/scripts")
  from smoke import launch, open_app, dev_server
  ```
- 3D 장면은 DOM이 아니다. 판정은 다음 순서로 고른다
  1. DOM으로 보이는 결과(토스트 `#toast` 문구, `#count` 숫자, `#mode` 문구, aria-pressed, hidden 속성)
  2. localStorage `snowman-village-v1`(혼자 모드 저장 내용)
  3. 스크린샷 전후 비교. 이것만으로 PASS를 줄 때는 이미지를 직접 열어 본다
- 키 입력은 캔버스에 포커스를 준 뒤(`page.focus('#c')`) `keyboard.down/up`으로 누르고 있는 시간을 준다(굴리기 Q는 누른 채 방향키)
- 애니메이션이 있으니 고정 sleep 대신 `wait_for_function`으로 상태를 기다린다
- 헤드리스에서 WebGL은 SwiftShader로 그려져 느리다. 성능 수치는 판정에 쓰지 않는다

## 3. 자동화할 수 없는 것
- 공유 모드 실시간 동기화(두 사람), Google 로그인, 실제 모바일 터치감은 "수동 확인 필요"로 리포트에 적는다
- 공유 모드를 꼭 봐야 하면 사용자에게 테스트용 Supabase 프로젝트가 있는지 먼저 묻는다. 운영 DB에 테스트 데이터를 쓰지 않는다
