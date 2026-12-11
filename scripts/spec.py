"""The video's spec (docs/SPEC.md in the run folder): written by the interview after research, read by every later Claude session.

A run without one (made before the interview existed) gets "" everywhere, so those runs behave as before.
"""
from pathlib import Path

CHANGES = "## Changes after the first cut"


def path(run_dir):
    return Path(run_dir) / "docs" / "SPEC.md"


def spec_text(run_dir):
    try:
        return path(run_dir).read_text(encoding="utf-8").strip()
    except OSError:
        return ""


def spec_block(run_dir):
    """The prompt part every later session gets inline, or "" when the run has no spec."""
    text = spec_text(run_dir)
    if not text:
        return ""
    return ("THE USER'S SPEC FOR THIS VIDEO (decided with him in the interview; it wins over your own taste, "
            "never over the facts or the kit's rules):\n" + text + "\n\n")


def append_change(run_dir, note, result=""):
    """An edit's note (and how its checklist came out) goes under "Changes after the first cut", so later edits and re-renders keep it.
    Plain file work, no Claude call. Does nothing for a run without a spec."""
    f = path(run_dir)
    if not f.is_file():
        return False
    text = f.read_text(encoding="utf-8").rstrip()
    if CHANGES not in text:
        text += f"\n\n{CHANGES}"
    line = " ".join(str(note).split()) + (f" ({' '.join(str(result).split())})" if result else "")
    f.write_text(text + f"\n- {line}\n", encoding="utf-8")
    return True
