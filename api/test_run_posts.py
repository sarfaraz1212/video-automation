"""Tests for where each pipeline video is posted. Run from E:\\video automation\\api: .venv\\Scripts\\python.exe -m unittest test_run_posts"""

import asyncio
import tempfile
import unittest
from datetime import UTC, datetime
from pathlib import Path
from types import SimpleNamespace

from integrations import run_posts as rp
from integrations.errors import ValidationFailed
from integrations.models import ProviderName
from integrations.repositories.migrate import apply_migrations
from integrations.repositories.sqlite_executor import SqliteExecutor

NOW = datetime(2026, 12, 24, 10, 0, tzinfo=UTC)


class Pick(unittest.TestCase):
    def test_a_live_post_wins_and_a_reupload_on_its_way_rides_along(self):
        live = {"state": "posted", "at": "2026-12-01"}
        later = {"state": "scheduled", "at": "2026-12-30"}
        failed = {"state": "failed", "at": "2026-12-31"}
        got = rp.pick([failed, later, live])
        self.assertEqual((got["state"], got["pending"]), ("posted", later))
        self.assertEqual(rp.pick([failed, later])["state"], "scheduled")


class Status(unittest.TestCase):
    def setUp(self):
        path = Path(tempfile.mkdtemp()) / "p.db"
        apply_migrations(path)
        self.db = SqliteExecutor(str(path))
        self.posts = rp.RunPosts(SimpleNamespace(db=self.db, clock=lambda: NOW), "u")
        real = rp.RunPosts._can_delete_youtube
        rp.RunPosts._can_delete_youtube = lambda self: asyncio.sleep(0, False)
        self.addCleanup(setattr, rp.RunPosts, "_can_delete_youtube", real)
        self.sql("INSERT INTO social_accounts (id, user_id, provider, provider_account_id, account_name, account_type, "
                 "encrypted_access_token, encrypted_refresh_token, token_expires_at, granted_scopes, encryption_key_version, status, "
                 "token_version, created_at, updated_at) VALUES ('a', 'u', 'youtube', 'p', 'n', 't', 'x', 'x', NULL, '', 1, "
                 "'active', 1, 'x', 'x')")
        self.sql("INSERT INTO ig_syncs (id, account_id, started_at, status) VALUES (1, 'acc', 'x', 'done')")

    def sql(self, q, p=()):
        return asyncio.run(self.db.execute(q, p))

    def job(self, id, run, provider, status, post=None):
        self.sql("INSERT INTO publishing_jobs (id, user_id, social_account_id, asset_id, provider, idempotency_key, request_hash, "
                 "options_json, status, external_post_id, attempts, failure_count, version, created_at, updated_at, published_at, "
                 "scheduled_at) VALUES (?, 'u', 'a', ?, ?, ?, 'h', '{}', ?, ?, 0, 0, 1, '2026-12-20', '2026-12-20', ?, ?)",
                 (id, f"{run}/film.mp4", provider, id, status, post, "2026-12-20" if post else None,
                  "2026-12-26T14:00:00Z" if status == "SCHEDULED" else None))

    def test_jobs_and_hand_matched_posts_make_each_videos_platforms(self):
        self.job("j1", "run-a", "youtube", "PUBLISHED", "yt1")
        self.job("j2", "run-b", "instagram", "SCHEDULED")
        self.job("j3", "run-b", "youtube", "CANCELLED")
        self.sql("INSERT INTO ig_media (media_id, account_id, caption, permalink, thumbnail, posted_at) VALUES "
                 "('m1', 'acc', '', 'https://ig/m1', '', '2026-12-23T13:19:21+0000')")
        self.sql("INSERT INTO ig_links (media_id, run_id, linked_at) VALUES ('m1', 'run-a', 'x')")
        self.sql("INSERT INTO yt_links (video_id, run_id, url, posted_at, linked_at) VALUES ('yt9', 'run-c', 'https://yt/9', '2026-12-02', 'x')")
        runs = asyncio.run(self.posts.status())["runs"]
        self.assertEqual(runs["run-a"]["youtube"]["post_id"], "yt1")
        self.assertEqual(runs["run-a"]["instagram"]["url"], "https://ig/m1")
        self.assertEqual(runs["run-b"], {"instagram": runs["run-b"]["instagram"]})   # the cancelled YouTube job is not shown
        self.assertEqual(runs["run-b"]["instagram"]["state"], "scheduled")
        self.assertEqual(runs["run-c"]["youtube"]["state"], "posted")

    def test_an_unlinked_post_stops_counting_and_instagram_cannot_be_deleted_by_an_app(self):
        self.sql("INSERT INTO yt_links (video_id, run_id, url, posted_at, linked_at) VALUES ('yt9', 'run-c', 'u', 'd', 'x')")
        asyncio.run(self.posts.unlink(ProviderName.YOUTUBE, "yt9"))
        self.assertEqual(asyncio.run(self.posts.status())["runs"], {})
        with self.assertRaises(ValidationFailed):
            asyncio.run(self.posts.delete(ProviderName.INSTAGRAM, "m1"))

    def test_a_replacement_upload_is_linked_to_the_post_it_replaces(self):
        self.job("j1", "run-a", "instagram", "SCHEDULED")
        asyncio.run(self.posts.replaced(ProviderName.INSTAGRAM, "m1", "j1", delete_old=False))
        self.assertEqual(self.sql("SELECT old_post_id, delete_old FROM publish_links").rows, [{"old_post_id": "m1", "delete_old": 0}])
        with self.assertRaises(ValidationFailed):
            asyncio.run(self.posts.replaced(ProviderName.INSTAGRAM, "m1", "j1", delete_old=True))

    def test_best_times_are_the_busiest_indian_hours_at_half_past(self):
        self.sql("INSERT INTO ig_snapshots (sync_id, account_id, taken_at, profile, online) VALUES "
                 "(1, 'acc', 'x', '{}', '[{\"hour\": 19, \"value\": 900}, {\"hour\": 2, \"value\": 10}, {\"hour\": 8, \"value\": 0}]')")
        self.assertEqual(asyncio.run(self.posts._best_times()), ["19:30", "02:30"])


if __name__ == "__main__":
    unittest.main()
