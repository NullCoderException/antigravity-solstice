#!/usr/bin/env python3
"""
ANTIGRAVITY: SOLSTICE — Solver v2 QA Gate & WebGL2 Visual QA Runner

    python3 tests/run_qa.py solver   # campaign + stability + 500 Cosmic Drift seeds
    python3 tests/run_qa.py shots    # headless screenshots
    python3 tests/run_qa.py all

Exits with code 1 if ANY solver check fails. The full JSON report is written to
/tmp/solstice_qa/solver.json.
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
import time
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
    """Run Solver v2 and return its JSON report (the caller decides pass / fail)."""
    node_bin = shutil.which("node")
    solver_mjs = ROOT / "tests" / "solver.mjs"
    if node_bin and solver_mjs.exists() and not os.environ.get("SOLSTICE_FORCE_CHROME_SOLVER"):
        res = subprocess.run([node_bin, str(solver_mjs)], capture_output=True, text=True, timeout=180)
        # The solver itself exits 1 when a check fails but still prints its report
        try:
            return json.loads(res.stdout)
        except json.JSONDecodeError:
            print("Node solver crashed:", res.stderr[:2000], file=sys.stderr)
            sys.exit(1)

    url = f"http://127.0.0.1:{port}/tests/solver.html"
    cmd = [
        CHROME,
        "--headless=new",
        "--no-sandbox",
        "--disable-gpu",
        "--disable-dev-shm-usage",
        "--disable-gpu-sandbox",
        "--no-first-run",
        "--virtual-time-budget=120000",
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

    raw = m.group(1).replace("&lt;", "<").replace("&gt;", ">").replace("&quot;", '"').replace("&amp;", "&")
    try:
        return json.loads(raw)
    except json.JSONDecodeError:
        print("Solver page did not produce a report:", raw[:1000], file=sys.stderr)
        sys.exit(1)


def print_solver_report(data, elapsed):
    """Human-readable summary of the Solver v2 report. Returns True when every check passed."""
    print("CAMPAIGN  (3-mote window = full angle x speed width through the reference solution)")
    print(f"  {'sector':<7} {'required mechanic':<18} {'default':<8} {'motes':<6} {'3-mote window':<21} {'box':<9} {'bypass':<12} result")
    for lvl in data.get("levels", []):
        tol = lvl.get("tolerance") or {}
        byp = lvl.get("bypass")
        window = f"{tol.get('angleWidth', 0):.3f} rad x {tol.get('speedWidth', 0)} u/s"
        box = f"{tol.get('boxShots', 0) - tol.get('boxFailures', 0)}/{tol.get('boxShots', 0)}"
        bypass = f"{byp['bypasses']}/{byp['shots']}" if byp else "n/a"
        req = "+".join(lvl.get("requires") or []) or "-"
        default = "WINS" if lvl.get("defaultWins") else "loses"
        result = "PASS" if not lvl.get("failures") else "FAIL"
        print(f"  {lvl['code']:<7} {req:<18} {default:<8} {lvl.get('motesHit', 0)}/3    {window:<21} {box:<9} {bypass:<12} {result}")

    print("\nSTABILITY  (moving bodies, 18 s)")
    for st in data.get("stability", []):
        print(f"  {st['label']:<18} min gap {st.get('minGap')}  max |x| {st.get('maxAbsX')}  max |y| {st.get('maxAbsY')}  {'PASS' if st.get('pass') else 'FAIL'}")

    drift = data.get("drift")
    if drift:
        n = drift["seeds"]
        print(f"\nCOSMIC DRIFT  ({n} seeds)")
        print(f"  generated {drift['generated']}/{n}   solvable {drift['solvable']}/{n}   tolerance box {drift['tolerant']}/{n}")
        print(f"  default-aim wins {drift['defaultWins']}   direct-aim wins {drift['directAimWins']}   mote overlaps {drift['moteOverlaps']}")
        print(f"  bend: mean {drift['meanBendDeg']} deg, min {drift['minBendDeg']} deg   attempts: mean {drift['meanAttempts']}, max {drift['maxAttempts']}")
        for name, a in drift["archetypes"].items():
            print(f"  {name:<20} {a['count']:>4}  ({a['share'] * 100:.1f}%)")

    inv = data.get("invariants", {})
    print(f"\nINVARIANTS: figure-8 energy drift {inv.get('figure8EnergyDrift')}, codec {'ok' if inv.get('codecOk') else 'BROKEN'}, "
          f"prediction metadata {'ok' if inv.get('predictionMetadataOk') else 'MISSING'}")

    summary = data.get("summary", {})
    failures = data.get("failures", [])
    ok = bool(data.get("ok")) and not failures
    print(f"\nSUMMARY: sectors {summary.get('levelsPassed')}/{summary.get('levelsTotal')}, "
          f"stability {summary.get('stabilityPassed')}/{summary.get('stabilityTotal')}, "
          f"drift {summary.get('driftSolvable')}/{summary.get('driftSeeds')}, runtime {elapsed:.1f} s")
    if ok:
        print("RESULT: PASS")
    else:
        print(f"RESULT: FAIL ({len(failures)} failed check(s))")
        for f in failures:
            print(f"  - {f}")
    return ok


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
    ok = True
    try:
        if mode in ("solver", "all"):
            started = time.monotonic()
            data = run_solver(port)
            elapsed = time.monotonic() - started
            OUT_DIR.mkdir(parents=True, exist_ok=True)
            (OUT_DIR / "solver.json").write_text(json.dumps(data, indent=2))
            ok = print_solver_report(data, elapsed)
        if mode in ("shots", "all"):
            capture_screenshots(port)
    finally:
        httpd.shutdown()
    sys.exit(0 if ok else 1)


if __name__ == "__main__":
    main()
