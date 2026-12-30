#!/usr/bin/env python3
"""
ANTIGRAVITY: SOLSTICE v2.3 — Automated Physics, 18-Level Solver & WebGL2 Visual QA Runner
"""

import http.server
import json
import os
import re
import shutil
import socketserver
import subprocess
import sys
import threading
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent


def find_chrome():
    candidates = [
        os.environ.get("CHROME_BIN"),
        "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
        shutil.which("google-chrome"),
        shutil.which("google-chrome-stable"),
        shutil.which("chromium"),
        shutil.which("chromium-browser"),
    ]
    for path in candidates:
        if path and Path(path).exists():
            return path
    return candidates[1]


CHROME = find_chrome()
OUT_DIR = Path("/tmp/solstice_qa")


class QuietHandler(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(ROOT), **kwargs)

    def log_message(self, format, *args):
        pass


def start_server():
    httpd = socketserver.TCPServer(("127.0.0.1", 0), QuietHandler)
    port = httpd.server_address[1]
    thread = threading.Thread(target=httpd.serve_forever, daemon=True)
    thread.start()
    return httpd, port


def run_solver(port):
    node_bin = shutil.which("node")
    solver_mjs = ROOT / "tests" / "solver.mjs"
    if node_bin and solver_mjs.exists() and not os.environ.get("SOLSTICE_FORCE_CHROME_SOLVER"):
        res = subprocess.run([node_bin, str(solver_mjs)], capture_output=True, text=True, timeout=180)
        if res.returncode != 0:
            print("Node solver failed:", res.stderr[:1200], file=sys.stderr)
            sys.exit(1)
        data = json.loads(res.stdout)
        print(json.dumps(data, indent=2))
        return data

    url = f"http://127.0.0.1:{port}/tests/solver.html"
    cmd = [
        CHROME,
        "--headless=new",
        "--no-sandbox",
        "--disable-gpu",
        "--disable-dev-shm-usage",
        "--disable-gpu-sandbox",
        "--no-first-run",
        "--virtual-time-budget=35000",
        "--dump-dom",
        url,
    ]
    res = subprocess.run(cmd, capture_output=True, text=True, timeout=180)
    if res.returncode != 0:
        print("Chrome solver failed:", res.stderr[:1200], file=sys.stderr)
        sys.exit(1)

    m = re.search(r'<pre id="output">(.*?)</pre>', res.stdout, re.S)
    if not m:
        print("Could not find solver output in DOM!", file=sys.stderr)
        print(res.stdout[:1000], file=sys.stderr)
        sys.exit(1)

    raw = m.group(1).replace("&amp;", "&").replace("&lt;", "<").replace("&gt;", ">")
    data = json.loads(raw)
    print(json.dumps(data, indent=2))
    return data


def capture_screenshots(port):
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    shots = [
        ("01_title.png", f"http://127.0.0.1:{port}/index.html"),
        ("02_sol01.png", f"http://127.0.0.1:{port}/index.html?qa=level:0"),
        ("03_sol04_blackhole.png", f"http://127.0.0.1:{port}/index.html?qa=level:3"),
        ("04_sol13_mirror.png", f"http://127.0.0.1:{port}/index.html?qa=level:12"),
        ("05_sol14_pulsar.png", f"http://127.0.0.1:{port}/index.html?qa=level:13"),
        ("06_sol18_transcendence.png", f"http://127.0.0.1:{port}/index.html?qa=level:17"),
        ("07_sandbox_binary_bh.png", f"http://127.0.0.1:{port}/index.html?qa=preset:2"),
        ("08_sandbox_mirror_kaleido.png", f"http://127.0.0.1:{port}/index.html?qa=preset:3"),
        ("09_cosmic_drift.png", f"http://127.0.0.1:{port}/index.html?qa=drift:1"),
    ]
    for name, url in shots:
        out_path = OUT_DIR / name
        cmd = [
            CHROME,
            "--headless=new",
            "--use-gl=angle",
            "--use-angle=metal",
            "--enable-webgl",
            "--ignore-gpu-blocklist",
            "--window-size=1440,900",
            "--virtual-time-budget=3500",
            f"--screenshot={out_path}",
            url,
        ]
        res = subprocess.run(cmd, capture_output=True, text=True, timeout=35)
        ok = out_path.exists() and out_path.stat().st_size > 10000
        print(f"Screenshot {name}: {'OK' if ok else 'FAIL'} ({out_path.stat().st_size if out_path.exists() else 0} bytes)")
        if not ok:
            print("  stderr:", res.stderr[:400])


def main():
    mode = sys.argv[1] if len(sys.argv) > 1 else "solver"
    httpd, port = start_server()
    try:
        if mode in ("solver", "all"):
            data = run_solver(port)
            total = len(data["levels"])
            unsolved = [l["code"] for l in data["levels"] if not l["solvable"]]
            trivial = [l["code"] for l in data["levels"] if l["defaultWins"]]
            print(f"\nSUMMARY: solvable={total - len(unsolved)}/{total}, unsolved={unsolved}, trivialDefault={trivial}")
            print(f"INVARIANTS: {data['invariants']}")
        if mode in ("shots", "all"):
            capture_screenshots(port)
    finally:
        httpd.shutdown()


if __name__ == "__main__":
    main()
