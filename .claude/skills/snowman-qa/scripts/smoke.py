#!/usr/bin/env python3
"""눈사람 마을 스모크 테스트.

개발 서버를 혼자 모드(Supabase 환경변수 비움)로 띄우고 Chromium으로 열어
캔버스/WebGL/주요 UI/콘솔 에러/키보드 이동을 확인한다.

    python3 .claude/skills/snowman-qa/scripts/smoke.py --out docs/work/<slug>/qa

다른 시나리오 스크립트에서 launch(), open_app(), dev_server()를 import해서 쓸 수 있다.
"""
from __future__ import annotations

import argparse
import contextlib
import json
import os
import socket
import subprocess
import sys
import time
from pathlib import Path

ROOT = Path(__file__).resolve().parents[4]  # repo root (.claude/skills/snowman-qa/scripts → ../../../..)
PORT = 5173
URL = f"http://localhost:{PORT}/"


def _port_open(port: int) -> bool:
    with socket.socket() as s:
        s.settimeout(0.3)
        return s.connect_ex(("127.0.0.1", port)) == 0


@contextlib.contextmanager
def dev_server(port: int = PORT, timeout: float = 40.0):
    """Start `vite` in solo mode unless something already listens on the port."""
    if _port_open(port):
        yield None
        return
    env = {**os.environ, "VITE_SUPABASE_URL": "", "VITE_SUPABASE_ANON_KEY": ""}
    proc = subprocess.Popen(
        ["npx", "vite", "--port", str(port), "--strictPort"],
        cwd=ROOT, env=env, stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True,
    )
    try:
        deadline = time.time() + timeout
        while not _port_open(port):
            if proc.poll() is not None:
                raise RuntimeError("vite exited early:\n" + (proc.stdout.read() if proc.stdout else ""))
            if time.time() > deadline:
                raise TimeoutError(f"vite did not open port {port} in {timeout}s")
            time.sleep(0.3)
        yield proc
    finally:
        proc.terminate()
        try:
            proc.wait(5)
        except subprocess.TimeoutExpired:
            proc.kill()


def launch(pw, headless: bool = True):
    return pw.chromium.launch(
        headless=headless,
        args=["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"],
    )


def open_app(browser, url: str = URL, viewport=(1280, 800), query: str = ""):
    """New page with console/pageerror capture. Returns (page, logs)."""
    ctx = browser.new_context(viewport={"width": viewport[0], "height": viewport[1]})
    page = ctx.new_page()
    logs: dict[str, list[str]] = {"error": [], "warning": [], "pageerror": []}
    page.on("console", lambda m: logs[m.type].append(m.text) if m.type in logs else None)
    page.on("pageerror", lambda e: logs["pageerror"].append(str(e)))
    page.goto(url + query, wait_until="domcontentloaded")
    page.wait_for_selector("#c", state="attached", timeout=15000)
    page.wait_for_timeout(2500)  # first frames, fonts, boot()
    return page, logs


def run(out: Path, headless: bool = True) -> int:
    from playwright.sync_api import sync_playwright

    out.mkdir(parents=True, exist_ok=True)
    checks: list[dict] = []

    def check(name: str, ok: bool, detail: str = ""):
        checks.append({"name": name, "ok": bool(ok), "detail": detail})

    with dev_server(), sync_playwright() as pw:
        browser = launch(pw, headless)
        page, logs = open_app(browser)

        size = page.evaluate("() => { const c = document.querySelector('#c'); return [c.width, c.height]; }")
        check("canvas has size", size[0] > 0 and size[1] > 0, f"{size}")
        gl = page.evaluate(
            "() => { const c = document.querySelector('#c');"
            " return !!(c.getContext('webgl2') || c.getContext('webgl')); }"
        )
        check("webgl context", gl)
        for sel in ("#title", "#tools", "#dock", "#count", "#mode"):
            check(f"{sel} present", page.locator(sel).count() == 1)
        check("solo mode label", "혼자" in (page.text_content("#mode") or ""), page.text_content("#mode") or "")

        page.screenshot(path=str(out / "smoke-initial.png"))

        page.focus("#c")
        for key in ("ArrowUp", "ArrowLeft"):
            page.keyboard.down(key)
            page.wait_for_timeout(700)
            page.keyboard.up(key)
        page.wait_for_timeout(400)
        page.screenshot(path=str(out / "smoke-walked.png"))

        errors = logs["error"] + logs["pageerror"]
        check("no console errors", not errors, "\n".join(errors[:10]))
        browser.close()

    ok = all(c["ok"] for c in checks)
    report = {"ok": ok, "checks": checks, "warnings": logs["warning"][:20]}
    (out / "smoke.json").write_text(json.dumps(report, ensure_ascii=False, indent=2))
    for c in checks:
        print(("PASS " if c["ok"] else "FAIL ") + c["name"] + (f"  — {c['detail']}" if c["detail"] and not c["ok"] else ""))
    print(f"\n{'PASS' if ok else 'FAIL'}  ({out / 'smoke.json'})")
    return 0 if ok else 1


if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("--out", default="docs/work/_smoke/qa")
    ap.add_argument("--headed", action="store_true")
    a = ap.parse_args()
    sys.exit(run(Path(a.out) if Path(a.out).is_absolute() else ROOT / a.out, headless=not a.headed))
