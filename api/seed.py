#!/usr/bin/env python3
"""Load library.json and three catalog films into D1 (or VP_ADMIN_SQLITE)."""
from __future__ import annotations

import argparse
import getpass
import json
import os
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(Path(__file__).resolve().parent))

import auth
from brief import build_brief
from store import ensure_schema, upsert_library, upsert_run


def db():
    if os.environ.get("VP_ADMIN_SQLITE"):
        from sqlite_db import SqliteDB

        return SqliteDB(os.environ["VP_ADMIN_SQLITE"])
    from d1 import D1

    return D1()


def seed_library(con, library_path: Path) -> int:
    data = json.loads(library_path.read_text(encoding="utf-8"))
    entries = data.get("entries", [])
    updated = data.get("updated", "")
    for e in entries:
        upsert_library(
            con,
            {
                "id": e["id"],
                "kind": e.get("kind"),
                "title": e.get("title"),
                "names": e.get("names", []),
                "card": e.get("card"),
                "approved_in": e.get("approved_in"),
                "refs": e.get("refs", []),
                "kit": e.get("kit"),
                "updated": updated,
            },
        )
    return len(entries)


def seed_catalog(con) -> None:
    films = [
        {
            "id": "catalog-nalwa",
            "topic": "Hari Singh Nalwa",
            "length_s": 178,
            "platform": "YouTube Shorts",
            "voice": "elevenlabs",
            "stage": "catalog",
            "created": "2026-12-05T00:00:00",
        },
        {
            "id": "catalog-akali",
            "topic": "Akali Phula Singh",
            "length_s": 178,
            "platform": "YouTube Shorts",
            "voice": "elevenlabs",
            "stage": "catalog",
            "created": "2026-12-05T00:00:01",
        },
    ]
    for f in films:
        brief = build_brief(
            topic=f["topic"],
            references=[],
            platform=f["platform"],
            voice=f["voice"],
            length_s=f["length_s"],
            run_id=f["id"],
        )
        brief["stage"] = "catalog"
        brief["created"] = f["created"]
        brief["warnings"] = [w for w in brief["warnings"] if "scratch" not in w]
        upsert_run(con, brief)


def ask_login() -> tuple[str, str, bool]:
    """(email, password, True) typed by the user."""
    try:
        while "@" not in (email := input("  Email: ").strip()):
            print("  That is not an email address.")
        while len(password := getpass.getpass("  Password (8 characters or more, not shown while you type): ")) < 8 or password == auth.DEFAULT_PASSWORD:
            print("  Too short, or the built-in one. Choose another.")
    except (EOFError, KeyboardInterrupt):
        raise SystemExit("\n  Cancelled.") from None
    return email, password, True


def main() -> int:
    ap = argparse.ArgumentParser(description="Seed the library, catalog films and a login.")
    ap.add_argument("--email", default=os.environ.get("VP_ADMIN_EMAIL", auth.DEFAULT_EMAIL))
    ap.add_argument("--password", default=os.environ.get("VP_ADMIN_PASSWORD", auth.DEFAULT_PASSWORD))
    ap.add_argument("--name", default=auth.DEFAULT_NAME)
    ap.add_argument("--reset", action="store_true", help="replace the password if this login already exists")
    ap.add_argument("--ask", action="store_true", help="type the email and the password here; the password is not shown")
    args = ap.parse_args()
    if args.ask:
        args.email, args.password, args.reset = ask_login()

    library_path = ROOT / "prompts" / "library" / "library.json"
    con = db()
    ensure_schema(con)
    login = auth.upsert_user(con, args.email, args.password, name=args.name, reset=args.reset)
    n = seed_library(con, library_path)
    seed_catalog(con)
    print(json.dumps({"library": n, "catalog": 3, "login": login}, ensure_ascii=False))
    if login == "exists":
        print(f"login {args.email.lower()} already exists (use --reset to set a new password)")
    else:
        print(f"login {login}: {args.email.lower()}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
