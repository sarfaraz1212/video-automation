"""Tests for Space Videos on the API side (api/spaces.py): the pipeline process is not started, launch is recorded. Run: api\\.venv\\Scripts\\python.exe -I -X utf8 api\\test_space_api.py"""
from __future__ import annotations

import json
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
import edits
import spaces
from book import stages
from space import video
from sqlite_db import SqliteDB

IDEA = "A short visit to Mars and then on to our Moon"
FILM = Path(__file__).resolve().parents[1] / "pipeline" / "runs" / "sp-3704c0bd"      # the first real film, when it is on this PC


class SpaceVideoTests(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory(dir=os.environ.get("TMP"))
        self.dbfile = os.path.join(self.tmp.name, "admin.db")
        self.env = mock.patch.dict(os.environ, {"VP_PIPELINE_DIR": self.tmp.name, "VP_ADMIN_SQLITE": self.dbfile})
        self.env.start()
        api.set_db(SqliteDB(self.dbfile))
        auth.ensure_default_admin(api.get_db())
        self.launched = []
        self.launch = mock.patch.object(spaces, "launch", lambda run_id, confirm=False: self.launched.append((run_id, confirm)))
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

    def make(self, **body):
        return self.client.post("/space-videos", json={"idea": IDEA, "voice": False, "language": "English", "seconds": 30, **body})

    def new(self):
        r = self.make()
        self.assertEqual(r.status_code, 202, r.text)
        return r.json()["run_id"]

    def folder(self, rid):
        return Path(self.tmp.name) / "runs" / rid

    def put(self, rid, name, data):
        (self.folder(rid) / name).parent.mkdir(parents=True, exist_ok=True)
        (self.folder(rid) / name).write_text(data if isinstance(data, str) else json.dumps(data), encoding="utf-8")

    def stop(self, rid, **rows):
        """What the pipeline process leaves behind when it stops: stage rows, no beat, the run row ok."""
        for stage, status in rows.items():
            api.get_db().query("UPDATE chapter_video_stages SET status = ? WHERE run_id = ? AND stage = ?", [status, rid, stage.replace("_", "-")])
        self.put(rid, "pipeline.json", {"pid": 1, "beat": 9e12, "running": False})
        api.get_db().query("UPDATE runs SET status = 'ok' WHERE id = ?", [rid])

    def at_gate(self, open_=()):
        """A run stopped at the approval gate with a checked plan."""
        rid = self.new()
        self.put(rid, "plan.json", {"title": "T", "scenes": []})
        self.put(rid, "facts.json", {"facts": [{"id": "f1", "claim": "c", "status": "unverified"}], "open": list(open_), "plan_sha": video._sha(self.folder(rid) / "plan.json")})
        self.stop(rid, plan="done", fact_check="done", approval="waiting")
        self.launched.clear()
        return rid

    def detail(self, rid):
        r = self.client.get(f"/space-videos/{rid}")
        self.assertEqual(r.status_code, 200, r.text)
        return r.json()

    def test_every_endpoint_needs_a_login(self):
        anon = TestClient(api.app)
        for method, path in [("post", "/space-videos"), ("get", "/space-videos/x"), ("post", "/space-videos/x/feedback"), ("post", "/space-videos/x/approval"),
                             ("post", "/space-videos/x/stages/plan/retry"), ("post", "/space-videos/x/confirm")]:
            self.assertEqual(anon.request(method, path, json={}).status_code, 401, path)

    def test_bad_input_is_refused(self):
        for body in ({"idea": "short"}, {"idea": "x" * 1001}, {"language": "Klingon"}, {"seconds": 500}, {"idea": "   a    b    c   "}):
            self.assertEqual(self.make(**body).status_code, 422, body)
        self.assertEqual(self.launched, [])
        self.assertEqual(self.client.get("/space-videos/sp-none").status_code, 404)

    def test_a_video_is_made_and_listed_only_in_its_own_workspace(self):
        rid = self.new()
        self.assertEqual(self.launched, [(rid, False)])
        self.assertEqual([v["id"] for v in self.client.get("/videos?workspace=space").json()], [rid])
        self.assertEqual(self.client.get("/videos").json(), [])
        self.assertEqual(self.client.get("/videos?workspace=book").json(), [])
        s = self.client.get("/stats?workspace=space").json()
        self.assertEqual((s["runs"], s["library"]), (1, 0))
        d = self.detail(rid)
        self.assertEqual((d["state"], d["request"]["idea"], d["plan"], d["render_url"], d["voice_mark"]), ("running", IDEA, None, None, None))
        self.assertEqual([r["stage"] for r in d["stages"]], video.NAMES)

    def test_one_space_video_runs_at_a_time(self):
        rid = self.at_gate()
        self.new()
        self.assertEqual(self.make().status_code, 409)
        self.assertEqual(self.client.post(f"/space-videos/{rid}/approval").status_code, 409)
        self.assertFalse((self.folder(rid) / "approval.json").exists())                     # refused before anything is written
        self.assertEqual(self.client.post(f"/space-videos/{rid}/feedback", json={"note": "n"}).status_code, 409)

    def test_approval_is_refused_while_a_question_is_open(self):
        rid = self.at_gate([{"id": "q1", "question": "?", "options": []}])
        r = self.client.post(f"/space-videos/{rid}/approval")
        self.assertEqual(r.status_code, 409)
        self.assertIn("q1", r.json()["detail"])
        self.assertEqual(self.launched, [])

    def test_approval_starts_the_run(self):
        rid = self.at_gate()
        self.assertEqual(self.detail(rid)["state"], "waiting")
        self.assertEqual(self.client.post(f"/space-videos/{rid}/approval").status_code, 200)
        self.assertEqual(self.launched, [(rid, False)])
        self.assertEqual(self.client.post(f"/space-videos/{rid}/approval").status_code, 409)     # it is working now
        self.assertEqual(self.detail(rid)["state"], "running")                                   # the gate's row still says waiting: the run wins

    def test_feedback_sends_the_plan_back_and_starts_the_run_confirmed(self):
        rid = self.at_gate([{"id": "q1", "question": "?", "options": []}])
        self.assertEqual(self.client.post(f"/space-videos/{rid}/feedback", json={"answers": {}, "note": " "}).status_code, 422)
        self.assertEqual(self.client.post(f"/space-videos/{rid}/feedback", json={"answers": {"q9": "x"}}).status_code, 422)
        r = self.client.post(f"/space-videos/{rid}/feedback", json={"answers": {"q1": "yes"}, "note": ""})
        self.assertEqual(r.status_code, 200, r.text)
        self.assertEqual(self.launched, [(rid, True)])
        self.assertEqual(self.detail(rid)["state"], "running")

    def test_a_finished_film_takes_no_feedback(self):
        rid = self.at_gate()
        self.stop(rid, **{n.replace("-", "_"): "done" for n in video.NAMES})
        self.assertEqual(self.client.post(f"/space-videos/{rid}/feedback", json={"note": "shorter"}).status_code, 409)

    def test_retry_and_confirm(self):
        rid = self.at_gate()
        self.stop(rid, approval="done", voice="failed")
        self.assertEqual(self.client.post(f"/space-videos/{rid}/stages/nope/retry").status_code, 404)
        self.assertEqual(self.client.post(f"/space-videos/{rid}/stages/voice/retry").status_code, 202)
        self.assertEqual(self.launched, [(rid, False)])
        self.stop(rid)
        self.assertEqual(self.client.post(f"/space-videos/{rid}/confirm").status_code, 202)
        self.assertEqual(self.launched[-1], (rid, True))

    def test_a_dead_run_is_shown_as_failed(self):
        rid = self.new()
        api.get_db().query("UPDATE chapter_video_stages SET status = 'running' WHERE run_id = ? AND stage = 'plan'", [rid])
        self.put(rid, "pipeline.json", {"pid": 1, "beat": 0, "running": True})
        d = self.detail(rid)
        self.assertEqual((d["state"], d["run"]["status"], d["run"]["stage"]), ("failed", "failed", "plan"))
        self.assertIn("interrupted", d["stages"][0]["error"])

    def test_scene_warnings_credits_and_the_film_are_shown(self):
        rid = self.at_gate()
        self.put(rid, "scenes/sc-1.json", {"warnings": ["hardly moves"]})
        self.put(rid, "assets.json", {"warnings": {"ship": ["dim"]}})
        self.put(rid, "credits.txt", "NASA")
        self.put(rid, "video/renders/final.mp4", "x")
        d = self.detail(rid)
        self.assertEqual((d["warnings"], d["credits"]), ({"ship": ["dim"], "sc-1": ["hardly moves"]}, "NASA"))
        self.assertEqual(d["render_url"], f"/api/videos/{rid}/renders/final.mp4")
        self.assertEqual(d["facts"]["facts"][0]["id"], "f1")

    def test_an_edit_of_a_space_film_launches_the_space_agent(self):
        for workspace, module in (("space", "space.edit_agent"), ("book", "book.edit_agent"), (None, "book.edit_agent")):
            film = Path(self.tmp.name) / f"film-{workspace}"
            (film / "project").mkdir(parents=True)
            (film / "edits" / "001").mkdir(parents=True)
            (film / "project" / "timeline.json").write_text(json.dumps({"workspace": workspace} if workspace else {}), encoding="utf-8")
            with mock.patch.object(edits.subprocess, "Popen") as popen:
                edits.launch(film, "001")
            self.assertIn(module, popen.call_args.args[0])

    @unittest.skipUnless((FILM / "result.json").is_file(), "the first film is not on this PC")
    def test_the_first_film_shows_whole_through_the_endpoint(self):
        import shutil
        for name in ("request.json", "plan.json", "facts.json", "assets.json", "credits.txt", "result.json"):
            (self.folder("sp-3704c0bd")).mkdir(parents=True, exist_ok=True)
            shutil.copyfile(FILM / name, self.folder("sp-3704c0bd") / name)
        shutil.copytree(FILM / "scenes", self.folder("sp-3704c0bd") / "scenes")
        self.put("sp-3704c0bd", "video/renders/final.mp4", "x")
        api.get_db().query("INSERT INTO runs (id, created, topic, title, platform, ratio, width, height, voice, stage, status, folder, workspace) VALUES ('sp-3704c0bd','2026','t','t','space video','9:16',1080,1920,'none','done','ok','f','space')")
        stages.init(self.dbfile, "sp-3704c0bd", video.NAMES)
        self.stop("sp-3704c0bd", **{n.replace("-", "_"): "done" for n in video.NAMES})
        d = self.detail("sp-3704c0bd")
        self.assertEqual((d["state"], len(d["plan"]["scenes"]), d["facts"]["open"], d["warnings"]), ("done", 10, [], {}))
        self.assertTrue(d["credits"] and d["render_url"])


if __name__ == "__main__":
    unittest.main()
