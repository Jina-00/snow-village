---
name: ship
description: 눈사람 마을 기능 작업을 기획 → 디자인 → 개발 → QA → 검토 → 커밋 → master 병합 순서로 돌리는 오케스트레이터. planner, designer, developer, qa 서브에이전트를 차례로 부르고, 기획과 디자인 뒤와 커밋 전에 사용자 승인을 받는다. QA에서 실패하면 개발로 되돌려 최대 3회 다시 돌린다. "/ship <요구사항>", "기능 만들어줘", "기획부터 병합까지 해줘"라는 요청에 쓴다.
argument-hint: "<요구사항> | --from <plan|design|dev|qa|review> <slug>"
disable-model-invocation: true
---

# /ship 오케스트레이터

이 스킬은 **메인 세션에서** 돈다. 서브에이전트는 다른 서브에이전트를 부를 수 없으니, 단계 전환과 승인 질문은 모두 여기서 한다. 단계 사이에는 파일만 주고받는다. 산출물 내용을 대화에 길게 옮기지 않는다.

인자: `$ARGUMENTS`

## 0. 준비
- `--from <단계> <slug>`가 있으면 `docs/work/<slug>/`를 그대로 쓰고 그 단계부터 시작한다. 앞 단계 산출물이 없으면 멈추고 알린다
- 그렇지 않으면 요구사항에서 짧은 영문 kebab-case slug를 만들고, 앞에 날짜를 붙여 `docs/work/YYYYMMDD-<slug>/`를 만든 뒤 요구사항 원문을 `00-request.md`에 저장한다
- `git status --short`로 작업 전 상태를 기록한다. 이미 바뀐 파일이 있으면 사용자에게 알리고, 그 파일들은 나중에 커밋에서 뺀다
- **브랜치**(`CLAUDE.md` 브랜치 규칙): `master`에서 `git checkout -b feature/<slug>`로 만든다. 이미 같은 이름이 있으면 사용자에게 이어서 할지 묻는다. `--from`으로 다시 시작하면 `feature/<slug>`로 checkout한다

## 1. 기획 — planner
- Agent(subagent_type: `planner`)를 부르고 작업 폴더 경로를 넘긴다
- 끝나면 `01-plan.md`의 수용 기준과 "위험과 확인 필요"만 짧게 보여준다
- ⏸ **승인 게이트 1**: AskUserQuestion으로 "승인 / 수정 요청 / 중단" 중 하나를 고르게 한다
  - 수정 요청이면 피드백을 붙여 planner를 다시 부르고 게이트로 돌아간다

## 2. 디자인 — designer
- Agent(subagent_type: `designer`)를 부르고 작업 폴더를 넘긴다
- 끝나면 디자인 방향, 화면/부품, 새로 제안한 토큰만 짧게 보여준다
- ⏸ **승인 게이트 2**: 기획 단계와 같은 방식

## 3. 개발 — developer
- Agent(subagent_type: `developer`)를 부른다. build가 실패한 채로 돌아오면 같은 에이전트에게 SendMessage로 한 번 더 고치게 한다. 그래도 실패하면 멈추고 보고한다

## 4. QA — qa
- Agent(subagent_type: `qa`)를 부른다
- `04-qa-report.md` 첫 줄이 `결과: PASS`면 5단계로 간다
- `결과: FAIL`이면 **수정 루프**를 돈다
  - developer에게 "04-qa-report.md의 FAIL 항목만 고쳐라"라고 맡긴다 → qa를 다시 부른다
  - 이 루프는 **최대 3회**까지 돈다. 3회 뒤에도 FAIL이면 멈추고, 남은 FAIL과 추정 원인을 보고한다. 이 경우 커밋 단계로 가지 않는다
  - 같은 AC가 두 번 연속 같은 이유로 실패하면, 기획이나 디자인 문제일 수 있다고 알리고 어느 단계로 되돌릴지 묻는다

## 5. 검토 — 사용자
다음을 한 화면에 정리해 보여준다.
- 작업 폴더 경로와 산출물 01~04
- 변경 파일과 규모(`git diff --stat`, 새 파일은 `git status --short`)
- 핵심 변경 요약(파일별 1줄)과 기획·디자인 스펙과 달라진 점(`03-dev-notes.md`)
- QA 결과: AC별 PASS 수, "수동 확인 필요" 항목, 스크린샷 경로
- 직접 확인하는 방법: `npm run dev` 후 무엇을 해 보면 되는지
- 제안 커밋 메시지(아래 6단계 규칙으로 미리 작성)

⏸ **승인 게이트 3**: AskUserQuestion으로 고르게 한다.
- **커밋하고 master에 병합** → 6단계와 7단계
- **수정 요청** → 피드백을 developer에게 넘겨 고치게 하고, qa를 다시 부른 뒤 5단계로 돌아온다
- **커밋 메시지만 수정** → 메시지를 고쳐 다시 묻는다
- **커밋만 하고 병합 안 함** → 6단계까지만 하고 브랜치를 남긴다
- **커밋하지 않고 끝내기** → 변경은 기능 브랜치 작업 트리에 두고 끝낸다

## 6. 커밋 (기능 브랜치)
`CLAUDE.md`의 **커밋 규칙**을 따른다. 요약:
1. 현재 브랜치가 `feature/<slug>`인지 확인한다. `master`면 멈춘다
2. `npm run build`를 한 번 더 실행해 통과하는지 확인한다
3. 이번 작업에서 바뀐 파일만 이름을 지정해서 `git add`한다. 0단계에서 이미 바뀌어 있던 파일, `.env*`, `dist/`, `docs/work/<slug>/qa/`는 넣지 않는다. 산출물 md(00~04)는 함께 넣는다
4. `git diff --cached --stat`으로 스테이징된 내용을 다시 확인한다
5. 승인받은 한국어 메시지(`feat: …` 같은 type 접두사)로 커밋한다(HEREDOC 사용, 끝에 Co-Authored-By 줄)

## 7. master 병합
5단계 검토 승인에 병합도 포함된다. 따로 묻지 않고 진행한다.
1. `git checkout master` → `git merge --no-ff feature/<slug> -m "merge: feature/<slug>" -m "<기능 한 줄 요약(한국어)>" -m "Co-Authored-By: …"` (git merge는 `-F -`로 stdin 메시지를 받지 못하니 `-m`을 여러 번 쓴다)
2. 충돌이 나면 `git merge --abort`로 되돌리고, 충돌 파일을 보여주고 어떻게 할지 묻는다
3. 병합 후 `npm run build`를 실행한다. 실패하면 브랜치를 지우지 말고 보고한다
4. 통과하면 `git branch -d feature/<slug>`로 브랜치를 지운다
5. `git log --oneline --graph -5`로 결과를 보여준다

**푸시는 하지 않는다.** 사용자가 따로 요청할 때만 한다.
