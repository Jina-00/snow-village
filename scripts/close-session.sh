#!/bin/bash
# 병합까지 끝낸 Claude Code 세션을 닫는다. 이 셸의 조상 중 claude 프로세스를 찾아 잠시 뒤 종료한다.
# 터미널은 남겨서 마지막 보고를 읽을 수 있게 한다. 다시 열려면 claude --resume
# 사용법: scripts/close-session.sh [기다릴 초, 기본 30] [--dry-run]
pid=$PPID
while [ "${pid:-0}" -gt 1 ] && [ "$(basename "$(ps -o comm= -p "$pid")")" != claude ]; do
  pid=$(ps -o ppid= -p "$pid" | tr -d ' ')
done
[ "${pid:-0}" -gt 1 ] || { echo "claude 세션을 찾지 못했어" >&2; exit 1; }
wait_sec=${1:-30}
if [ "$2" = --dry-run ]; then echo "닫을 세션: pid $pid (${wait_sec}초 뒤)"; exit 0; fi
nohup bash -c "sleep $wait_sec; kill -TERM $pid" >/dev/null 2>&1 &
echo "${wait_sec}초 뒤에 이 세션을 닫을게"
