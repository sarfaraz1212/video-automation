#!/usr/bin/env python3
"""Open a report (file or URL) in Chrome and return at once. OPEN_REPORTS=0 switches it off.

--delay N : return at once, and open the page N seconds later from a detached child.
            Used for the form page: the Wait node only starts after this command returns,
            so the browser has to open after it.
"""
import os
import subprocess
import sys
import time
from pathlib import Path

import vp_common

args = sys.argv[1:]
delay = 0.0
if "--delay" in args:
    i = args.index("--delay")
    delay = float(args[i + 1])
    del args[i:i + 2]
if not args:
    print("usage: open_page.py [--delay N] <file or URL>", file=sys.stderr)
    sys.exit(2)
target = args[0]
if "://" not in target:   # a relative file path is read from the folder the command runs in
    target = str(Path(target).resolve())

if delay and not os.environ.get("VP_OPEN_AFTER"):
    # parent: start a detached copy of this script that waits, then opens; return now
    flags = getattr(subprocess, "DETACHED_PROCESS", 0) | getattr(subprocess, "CREATE_NEW_PROCESS_GROUP", 0)
    env = dict(os.environ, VP_OPEN_AFTER=str(delay))
    subprocess.Popen([sys.executable, "-X", "utf8", "-B", str(Path(__file__).resolve()), "--delay", str(delay), target],
                     env=env, stdin=subprocess.DEVNULL, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL,
                     creationflags=flags, close_fds=True)
    print(f"will open in {delay:g} s" if os.environ.get("OPEN_REPORTS") != "0" else "skipped (OPEN_REPORTS=0)")
    sys.exit(0)
if delay:
    time.sleep(delay)
print(vp_common.open_in_chrome(target))
