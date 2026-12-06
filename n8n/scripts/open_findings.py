#!/usr/bin/env python3
"""Open the findings page for one run, starting the local findings server first if it is not running.

Usage: open_findings.py <run id>     (port: env VP_GUI_PORT, default 8765; OPEN_REPORTS=0 skips the browser)
Prints {"url": ...}.
"""
import json
import os
import socket
import subprocess
import sys
import time
from pathlib import Path

import vp_common

port = int(os.environ.get("VP_GUI_PORT", 8765))


def up():
    try:
        with socket.create_connection(("127.0.0.1", port), timeout=0.5):
            return True
    except OSError:
        return False


if len(sys.argv) < 2:
    print("usage: open_findings.py <run id>", file=sys.stderr)
    sys.exit(2)
run_id = sys.argv[1]
if not up():
    flags = getattr(subprocess, "DETACHED_PROCESS", 0) | getattr(subprocess, "CREATE_NEW_PROCESS_GROUP", 0)
    subprocess.Popen([sys.executable, "-X", "utf8", "-B", str(Path(__file__).resolve().with_name("gui_server.py")), "--port", str(port), "--no-open"],
                     env=dict(os.environ), stdin=subprocess.DEVNULL, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL,
                     creationflags=flags, close_fds=True)
    for _ in range(50):
        if up():
            break
        time.sleep(0.1)
url = f"http://127.0.0.1:{port}/run/{run_id}"
print(json.dumps({"url": url, "opened": vp_common.open_in_chrome(url)}), flush=True)
