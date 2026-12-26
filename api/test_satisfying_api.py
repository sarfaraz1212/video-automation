"""Tests for Oddly Satisfying Videos on the API side (api/satisfying_api.py) and for the prerequisites of every Workspace (api/prereqs.py). The pipeline
process is not started, launch is recorded. Run: api\\.venv\\Scripts\\python.exe -I -X utf8 api\\test_satisfying_api.py"""
from __future__ import annotations

import base64
import os
import sys
import tempfile
import unittest
from pathlib import Path
from unittest import mock

sys.path.insert(0, str(Path(__file__).resolve().parent))
os.environ["VP_PIPELINE_BRIDGE"] = "0"

from fastapi.testclient import TestClient

import app as api
import auth
import deps
import prereqs
import satisfying_api
from book import stages
from satisfying import video
from sqlite_db import SqliteDB, admin_db

JPG = base64.b64encode(b"\xff\xd8\xff" + b"0" * 50).decode()
PLAN = {"top": "CAN YOU GUESS IT?", "end": "TOUCAN!", "look": "molten", "focus": [.5, .5], "seconds": 35,
        "youtube_title": "Can you guess it?", "youtube_description": "One block.", "instagram_caption": "How early did you know?"}


class Case(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.dbfile = os.path.join(self.tmp.name, "admin.db")
        self.env = mock.patch.dict(os.environ, {"VP_PIPELINE_DIR": self.tmp.name, "VP_ADMIN_SQLITE": self.dbfile})
        self.env.start()
        api.set_db(SqliteDB(self.dbfile))
        auth.ensure_default_admin(api.get_db())
        self.launched = []
        self.launch = mock.patch.object(satisfying_api, "launch", self.launched.append)
        self.launch.start()
        self.client = TestClient(api.app)
        token = self.client.post("/auth/login", json={"email": auth.DEFAULT_EMAIL, "password": auth.DEFAULT_PASSWORD}).json()["token"]
        self.client.headers["Authorization"] = f"Bearer {token}"

    def tearDown(self):
        self.launch.stop()
        api.get_db().con.close()
        api.set_db(None)
        self.env.stop()
        self.tmp.cleanup()


class SatisfyingVideoTests(Case):
    def make(self, **body):
        return self.client.post("/satisfying-videos", json={"type": "slice", "picture": JPG, **body})

    def new(self, **body):
        r = self.make(**body)
        self.assertEqual(r.status_code, 202, r.text)
        return r.json()["run_id"]

    def folder(self, rid):
        return Path(self.tmp.name) / "runs" / rid

    def detail(self, rid):
        r = self.client.get(f"/satisfying-videos/{rid}")
        self.assertEqual(r.status_code, 200, r.text)
        return r.json()

    def finish(self, rid):
        """What the pipeline process leaves behind when it is done."""
        api.get_db().query("UPDATE chapter_video_stages SET status = 'done' WHERE run_id = ?", [rid])
        api.get_db().query("UPDATE runs SET status = 'ok', stage = 'done' WHERE id = ?", [rid])
        stages.beat(self.folder(rid), False)
        video.write(self.folder(rid) / "plan.json", PLAN)

    def test_every_endpoint_needs_a_login(self):
        anon = TestClient(api.app)
        for method, path in [("post", "/satisfying-videos"), ("get", "/satisfying-videos/x"), ("post", "/satisfying-videos/x/edit"),
                             ("post", "/satisfying-videos/x/stages/render/retry"), ("get", "/workspaces/satisfying/prerequisites")]:
            with self.subTest(path):
                self.assertEqual(getattr(anon, method)(path).status_code, 401)

    def test_create_starts_the_pipeline_and_the_video_belongs_to_its_workspace(self):
        rid = self.new(channel="@me", name="toucan")
        self.assertEqual(self.launched, [rid])
        shown = self.detail(rid)
        self.assertEqual((shown["state"], shown["render_url"], [s["stage"] for s in shown["stages"]]), ("running", None, video.NAMES))
        self.assertEqual((shown["request"]["model"], shown["request"]["channel"]), ("claude-sonnet-5-6", "@me"))
        self.assertEqual([(v["id"], v["title"]) for v in self.client.get("/videos?workspace=satisfying").json()], [(rid, "toucan (Knife slicer)")])
        self.assertEqual(self.client.get("/videos").json(), [])
        self.assertEqual(self.client.get("/stats?workspace=satisfying").json()["runs"], 1)

    def test_ten_pictures_wait_in_line_and_are_made_one_after_another(self):
        rids = [self.new(type=t) for t in ("slice", "popcorn", "tray", "board", "reveal") * 2]
        self.assertEqual(self.launched, rids[:1])
        self.assertEqual([self.detail(r)["state"] for r in rids], ["running"] + ["waiting"] * 9)
        self.assertEqual(self.client.post(f"/satisfying-videos/{rids[1]}/edit", json={"top": "NEW"}).status_code, 409)
        self.assertEqual(self.client.delete(f"/videos/{rids[1]}").status_code, 200)      # taken out of the line
        self.client.get("/render-queue")
        self.assertEqual(len(self.launched), 1)      # the first is still being made
        stages.beat(self.folder(rids[0]), False)      # its process died
        self.client.get("/render-queue")
        self.assertEqual((self.detail(rids[0])["state"], self.launched), ("failed", [rids[0], rids[2]]))

    def test_a_waiting_film_is_never_handed_to_the_n8n_pipeline(self):
        self.new()
        rid = self.new()
        with mock.patch.object(api.bridge, "holder", lambda db, but=None: None), mock.patch.object(api.bridge, "fire", side_effect=AssertionError("sent to n8n")):
            self.assertIsNone(api.bridge.advance(api.get_db()))
        self.assertEqual(self.detail(rid)["state"], "waiting")

    def test_wrong_requests_are_refused_and_leave_nothing(self):
        for bad in ({"picture": None}, {"picture": "not base64!"}, {"picture": base64.b64encode(b"GIF89a").decode()}, {"seconds": 5}, {"type": "nope"},
                    {"claude": False, "top": "ONLY ONE"}, {"model": "claude-haiku-5-5"}):
            with self.subTest(bad):
                r = self.make(**bad)
                self.assertEqual(r.status_code, 422, r.text)
                self.assertTrue(r.json()["detail"])
        self.assertEqual(self.client.get("/videos?workspace=satisfying").json(), [])
        self.assertEqual(self.client.get("/satisfying-videos/os-00000000").status_code, 404)

    def test_a_dead_process_is_failed_and_can_be_retried(self):
        rid = self.new()
        stages.beat(self.folder(rid), False)
        shown = self.detail(rid)
        self.assertEqual((shown["state"], shown["stages"][0]["status"]), ("failed", "failed"))
        self.assertIn("interrupted", shown["stages"][0]["error"])
        self.assertEqual(self.client.post(f"/satisfying-videos/{rid}/stages/prepare/retry").status_code, 202)
        self.assertEqual((self.launched[-1], self.detail(rid)["state"]), (rid, "running"))

    def test_an_edit_makes_the_film_again(self):
        rid = self.new()
        self.assertEqual(self.client.post(f"/satisfying-videos/{rid}/edit", json={"top": "NEW"}).status_code, 409)      # still running
        self.finish(rid)
        self.assertEqual(self.detail(rid)["state"], "done")
        self.assertEqual(self.client.post(f"/satisfying-videos/{rid}/edit", json={"look": "nope"}).status_code, 422)
        self.assertEqual(self.client.post(f"/satisfying-videos/{rid}/edit", json={"top": "NEW", "seconds": 50}).status_code, 202)
        shown = self.detail(rid)
        self.assertEqual((shown["plan"]["top"], shown["plan"]["seconds"], self.launched[-1]), ("NEW", 50, rid))
        self.assertEqual([s["status"] for s in shown["stages"]], ["done", "done", "pending", "stale", "stale", "stale", "stale"])

    def test_the_finished_film_can_be_published_but_not_sent_to_an_edit_agent(self):
        rid = self.new()
        self.finish(rid)
        film = self.folder(rid) / "video" / "renders" / "final.mp4"
        film.parent.mkdir(parents=True)
        film.write_bytes(b"film")
        (self.folder(rid) / "video" / "project").mkdir()
        video.write(self.folder(rid) / "video" / "project" / "timing.json", {"TOTAL": 35, "ORDER": ["film"], "OFF": {"film": 0}})
        self.assertEqual(self.detail(rid)["render_url"], f"/api/videos/{rid}/renders/final.mp4")
        self.assertIn("final.mp4", self.client.get(f"/videos/{rid}/edits").text)
        r = self.client.post(f"/videos/{rid}/edits", json={"text": "make it blue", "refs": []})
        self.assertEqual((r.status_code, r.json()["detail"]), (409, "Change this video on its own page."), r.text)


class PrerequisiteTests(Case):
    def test_a_pc_with_nothing_gets_a_full_list_and_no_error(self):
        nothing = {k: f"/nowhere/{k}" for k in ("node", "hyperframes", "chrome", "ffmpeg", "ffprobe", "claude", "python")}
        with mock.patch.object(prereqs.envcfg, "load", lambda *a: {**nothing, "hyperframes_version": "0.9.37", "env": {}, "voicestudio_url": "http://127.0.0.1:9"}), \
                mock.patch.dict(os.environ, {"OLLAMA_URL": "http://127.0.0.1:9", "SEARXNG_URL": "http://127.0.0.1:9", "N8N_URL": "http://127.0.0.1:9", "DOCKER_BIN": "/nowhere/docker"}):
            for workspace in prereqs.NEEDS:
                with self.subTest(workspace):
                    r = self.client.get(f"/workspaces/{workspace}/prerequisites")
                    self.assertEqual(r.status_code, 200, r.text)
                    self.assertFalse(r.json()["ready"])
                    for item in r.json()["items"]:
                        if item["status"] != "ready":
                            self.assertTrue(item["get"] or item["detail"], item)

    def test_the_satisfying_workspace_needs_only_the_film_tools(self):
        with mock.patch.object(prereqs.preflight, "_check_tool", lambda cfg, name, runner: {"ok": name != "claude", "detail": name}), \
                mock.patch.object(deps, "docker_check", side_effect=AssertionError("asked Docker")), \
                mock.patch.object(prereqs, "_answers", side_effect=AssertionError("asked a service")):
            got = self.client.get("/workspaces/satisfying/prerequisites").json()
        self.assertTrue(got["ready"])      # without Claude too
        self.assertEqual([i["id"] for i in got["items"] if i["required"]], ["node", "hyperframes", "chrome", "ffmpeg", "ffprobe"])

    def test_an_unknown_workspace_is_refused(self):
        self.assertEqual(self.client.get("/workspaces/nope/prerequisites").status_code, 422)


class NewPcTests(unittest.TestCase):
    def test_the_database_folder_is_made(self):
        with tempfile.TemporaryDirectory() as tmp, mock.patch.dict(os.environ, {"VP_ADMIN_SQLITE": os.path.join(tmp, "pipeline", "tmp", "admin.db")}):
            db = admin_db()
            self.assertEqual(db.query("SELECT COUNT(*) AS n FROM users"), [{"n": 0}])
            db.con.close()


if __name__ == "__main__":
    unittest.main()
