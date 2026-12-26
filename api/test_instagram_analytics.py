"""Tests for the Instagram analytics sync. Run from E:\\video automation\\api: .venv\\Scripts\\python.exe -m unittest test_instagram_analytics"""

import asyncio
import json
import tempfile
import unittest
from datetime import UTC, datetime, timedelta
from pathlib import Path
from types import SimpleNamespace

from pydantic import SecretStr

from integrations.errors import Conflict
from integrations.instagram import analytics as ia
from integrations.models import AccountStatus, ProviderName
from integrations.repositories.migrate import apply_migrations
from integrations.repositories.sqlite_executor import SqliteExecutor

NOW = datetime(2026, 12, 24, 10, 0, tzinfo=UTC)


def usage(pct: int) -> str:
    return json.dumps({"1": [{"type": "instagram", "call_count": pct, "total_cputime": 1, "total_time": 1, "estimated_time_to_regain_access": 0}]})


class Http:
    """Answers like Instagram; `pct` is what every usage header says."""

    def __init__(self, pct: int = 1) -> None:
        self.pct, self.paths = pct, []

    async def get(self, url, params=None, headers=None, timeout=None):
        path = url.split("/v25.0/", 1)[1]
        self.paths.append(path)
        p = params or {}
        if path == "ig1":
            body = {"username": "panjab", "followers_count": 1769, "media_count": 1}
        elif path == "ig1/media":
            body = {"data": [{"id": "m1", "caption": "Reel one\nmore", "media_product_type": "REELS", "media_type": "VIDEO",
                              "permalink": "https://x", "thumbnail_url": "https://t", "media_url": "https://v", "timestamp": "2026-12-23T13:19:21+0000"}]}
        elif path == "m1/insights":
            body = {"data": [{"name": n, "values": [{"value": v}]} for n, v in
                             (("views", 1000), ("reach", 800), ("total_interactions", 80), ("shares", 8), ("saved", 4), ("ig_reels_avg_watch_time", 7300))]}
        elif p.get("metric") == ia.SERIES:
            body = {"data": [{"name": "reach", "values": [{"value": 5, "end_time": "2026-12-23T08:00:00+0000"}]}]}
        elif p.get("metric") == "online_followers":
            body = {"data": [{"values": [{"value": {"6": 900, "13": 100}}]}]}
        elif "breakdown" in p:
            body = {"data": [{"total_value": {"breakdowns": [{"results": [{"dimension_values": ["IN"], "value": 9}, {"dimension_values": ["US"], "value": 30}]}]}}]}
        else:
            body = {"data": [{"name": "views", "total_value": {"value": 735003}}]}
        return SimpleNamespace(status_code=200, headers={"x-business-use-case-usage": usage(self.pct)}, json=lambda: body)


def container(db: SqliteExecutor, http: Http, now: list[datetime]):
    account = SimpleNamespace(id="acc", provider=ProviderName.INSTAGRAM, status=AccountStatus.ACTIVE, provider_account_id="ig1")

    async def accounts(_user):
        return [account]

    async def creds(_a):
        return SimpleNamespace(access_token=SecretStr("t"))

    return SimpleNamespace(
        db=db, http=http, clock=lambda: now[0],
        accounts=SimpleNamespace(list_for_user=accounts), tokens=SimpleNamespace(credentials_for=creds),
        settings=SimpleNamespace(meta=SimpleNamespace(config_id="cfg", graph_api_version="v25.0")),
    )


class Pure(unittest.TestCase):
    def test_usage_takes_the_highest_figure_and_a_lockout_is_full(self):
        self.assertEqual(ia.usage_pct(usage(42)), 42)
        self.assertEqual(ia.usage_pct(json.dumps({"1": [{"call_count": 1, "estimated_time_to_regain_access": 5}]})), 100)
        self.assertEqual(ia.usage_pct(None), 0)

    def test_a_day_value_counts_for_the_pacific_day_before_its_end_time(self):
        self.assertEqual(ia.series_day("2026-12-23T08:00:00+0000"), "2026-12-22")

    def test_online_hours_move_from_pacific_to_indian_time(self):
        hours = {h["hour"]: h["value"] for h in ia.ist_hours({"6": 900}, NOW)}
        self.assertEqual(hours[19], 900)   # 06:00 PST is 19:30 IST


class Sync(unittest.TestCase):
    def setUp(self):
        self.dir = tempfile.mkdtemp()
        path = Path(self.dir) / "p.db"
        apply_migrations(path)
        self.db = SqliteExecutor(str(path))
        self.now = [NOW]
        self.probed = []
        real, ia.probe_duration = ia.probe_duration, lambda url: self.probed.append(url) or 20.0
        self.addCleanup(setattr, ia, "probe_duration", real)

    def run_sync(self, http):
        return asyncio.run(ia.InstagramAnalytics(container(self.db, http, self.now), "u").sync())

    def test_a_sync_stores_everything_and_the_page_reads_it_back(self):
        page = self.run_sync(Http())
        self.assertEqual(page["synced"]["status"], "done")
        self.assertEqual(page["profile"]["followers_count"], 1769)
        self.assertEqual(page["totals_30d"]["views"], 735003)
        self.assertEqual(page["audience"]["followers"]["country"][0], {"key": "US", "value": 30})
        reel = page["posts"][0]
        self.assertEqual((reel["title"], reel["views"], reel["engagement_rate"], reel["avg_watch_s"]), ("Reel one", 1000, 10.0, 7.3))
        self.assertEqual(page["days"], [{"day": "2026-12-22", "reach": 5}])
        self.assertEqual((reel["duration_s"], reel["watch_pct"], reel["posted_day"]), (20.0, 36.5, "2026-12-23"))
        self.assertLessEqual(page["synced"]["calls"], 20)

    def test_a_reels_length_is_read_once_not_at_every_sync(self):
        self.run_sync(Http())
        self.now[0] = NOW + timedelta(minutes=16)
        self.run_sync(Http())
        self.assertEqual(self.probed, ["https://v"])

    def test_timing_puts_the_reel_in_its_indian_time_window_and_says_the_sample_is_small(self):
        t = self.run_sync(Http())["timing"]
        self.assertEqual(t["reels"][0]["window"], "Evening")       # 13:19 UTC is 18:49 IST
        self.assertEqual(t["best_window"], "Evening")
        self.assertEqual(t["peak_hours"], [2, 19])
        self.assertIn("2 AM, 7 PM IST", t["advice"])
        self.assertIn("hint, not a pattern", t["advice"])

    def test_the_reel_page_reads_the_database_and_refuses_an_unknown_post(self):
        self.run_sync(Http())
        insights = ia.InstagramAnalytics(container(self.db, Http(), self.now), "u")
        page = asyncio.run(insights.reel("m1"))
        self.assertEqual((page["rank"], page["of"], page["compared_with"]), (1, 1, 0))
        self.assertEqual(page["growth"], [{"hours": 20.7, "views": 1000}])
        self.assertEqual(page["around"], [{"day": "2026-12-22", "reach": 5}])
        with self.assertRaises(ia.ResourceNotFound):
            asyncio.run(insights.reel("nope"))

    def test_a_retention_screenshot_is_kept_per_reel_and_only_real_images_are_taken(self):
        import base64

        from integrations.errors import ValidationFailed

        self.run_sync(Http())
        insights = ia.InstagramAnalytics(container(self.db, Http(), self.now), "u")
        png = b"\x89PNG\r\n\x1a\n" + b"0" * 20
        url = "data:image/png;base64," + base64.b64encode(png).decode()
        self.assertIsNone(asyncio.run(insights.reel("m1"))["retention"])
        asyncio.run(insights.save_retention("m1", url))
        self.assertEqual(asyncio.run(insights.reel("m1"))["retention"]["image"], url)
        with self.assertRaises(ValidationFailed):
            asyncio.run(insights.save_retention("m1", "data:image/png;base64," + base64.b64encode(b"<svg>").decode()))
        with self.assertRaises(ia.ResourceNotFound):
            asyncio.run(insights.save_retention("nope", url))

    def test_a_post_links_to_the_video_it_was_made_from_and_can_be_unlinked(self):
        self.run_sync(Http())
        insights = ia.InstagramAnalytics(container(self.db, Http(), self.now), "u")
        run_of = lambda: asyncio.run(insights.dashboard())["posts"][0]["run_id"]
        self.assertIsNone(run_of())
        asyncio.run(insights.link("m1", "run-7"))
        self.assertEqual(run_of(), "run-7")
        asyncio.run(insights.link("m1", None))
        self.assertIsNone(run_of())
        with self.assertRaises(ia.ResourceNotFound):
            asyncio.run(insights.link("nope", "run-7"))

    def test_times_read_in_am_and_pm(self):
        self.assertEqual((ia.ampm(0), ia.ampm(12), ia.ampm(19)), ("12 AM", "12 PM", "7 PM"))
        self.assertEqual(ia.clock(datetime(2026, 12, 12, 20, 12)), "8:12 PM")

    def test_suggestions_are_written_from_the_stored_numbers_and_one_writer_runs_at_a_time(self):
        self.run_sync(Http())
        insights = ia.InstagramAnalytics(container(self.db, Http(), self.now), "u")
        asked = []
        answer = 'Here: {"summary": "Fine.", "working": [{"point": "Hook", "evidence": "skip 20%"}], "confidence": "low"}'
        real, ia.ask_claude = ia.ask_claude, lambda prompt: asked.append(prompt) or answer
        self.addCleanup(setattr, ia, "ask_claude", real)
        advice_id = asyncio.run(insights.start_advice())
        self.assertIsNone(asyncio.run(insights.start_advice()))          # the first is still running
        asyncio.run(insights.write_advice(advice_id))
        advice = asyncio.run(insights.dashboard())["advice"]
        self.assertEqual((advice["status"], advice["data"]["fix"], advice["data"]["working"][0]["point"]), ("done", [], "Hook"))
        self.assertIn('"skip_rate"', asked[0])
        self.assertIn("Do not invent mistakes", asked[0])

    def test_an_answer_without_suggestions_is_kept_as_a_failure(self):
        self.run_sync(Http())
        insights = ia.InstagramAnalytics(container(self.db, Http(), self.now), "u")
        real, ia.ask_claude = ia.ask_claude, lambda prompt: "sorry"
        self.addCleanup(setattr, ia, "ask_claude", real)
        asyncio.run(insights.write_advice(asyncio.run(insights.start_advice())))
        self.assertEqual(asyncio.run(insights.dashboard())["advice"]["status"], "failed")

    def test_a_second_sync_within_15_minutes_is_refused_without_calling_instagram(self):
        self.run_sync(Http())
        http = Http()
        self.now[0] = NOW + timedelta(minutes=5)
        with self.assertRaises(Conflict):
            self.run_sync(http)
        self.assertEqual(http.paths, [])
        self.now[0] = NOW + timedelta(minutes=16)
        self.assertEqual(self.run_sync(http)["synced"]["status"], "done")

    def test_high_usage_stops_the_sync_early_and_keeps_what_it_read(self):
        page = self.run_sync(Http(pct=80))
        self.assertEqual(page["synced"]["status"], "partial")
        self.assertEqual(page["synced"]["calls"], 1)
        self.assertEqual(page["profile"]["username"], "panjab")


if __name__ == "__main__":
    unittest.main()
