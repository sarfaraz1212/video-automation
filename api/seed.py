#!/usr/bin/env python3
"""Load library.json and three catalog films into D1 (or VP_ADMIN_SQLITE)."""
from __future__ import annotations

import argparse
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
        {
            "id": "catalog-zorawar",
            "topic": "General Zorawar Singh",
            "length_s": 178,
            "platform": "YouTube Shorts",
            "voice": "scratch",
            "stage": "catalog",
            "created": "2026-12-05T00:00:02",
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
    # sample findings on the Zorawar catalog row so the detail page has something to show
    existing = con.query("SELECT 1 AS ok FROM sources WHERE run_id = ?", ["catalog-zorawar"])
    if not existing:
        con.query(
            "INSERT INTO sources (run_id, n, kind, url, title, credibility, reason, file, chars, user_reference, error, method, open_questions_json)"
            " VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)",
            [
                "catalog-zorawar",
                1,
                "page",
                "https://en.wikipedia.org/wiki/Zorawar_Singh_Kahluria",
                "Zorawar Singh Kahluria",
                "medium",
                "overview page",
                "",
                0,
                0,
                "",
                "seed",
                "[]",
            ],
        )
        con.query(
            "INSERT INTO facts (run_id, source_n, claim, date, people, place) VALUES (?,?,?,?,?,?)",
            ["catalog-zorawar", 1, "Born in Kahlur (Bilaspur)", "1786", "Zorawar Singh", "Kahlur"],
        )


def main() -> int:
    ap = argparse.ArgumentParser(description="Seed the library, catalog films and a login.")
    ap.add_argument("--email", default=os.environ.get("VP_ADMIN_EMAIL", auth.DEFAULT_EMAIL))
    ap.add_argument("--password", default=os.environ.get("VP_ADMIN_PASSWORD", auth.DEFAULT_PASSWORD))
    ap.add_argument("--name", default=auth.DEFAULT_NAME)
    ap.add_argument("--reset", action="store_true", help="replace the password if this login already exists")
    args = ap.parse_args()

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
        print(f"login {login}: {args.email.lower()} / {args.password}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
