"""Tests for the FastAPI admin backend. Run: python -I -X utf8 api/test_api.py"""
from __future__ import annotations

import json
import os
import sqlite3
import sys
import unittest
import urllib.parse
from datetime import datetime, timedelta, timezone
from pathlib import Path
from unittest import mock

sys.path.insert(0, str(Path(__file__).resolve().parent))
os.environ["VP_PIPELINE_BRIDGE"] = "0"   # the tests never reach for the real n8n; the bridge tests switch it on

from fastapi.testclient import TestClient

import app as api
import auth
import n8n
import pipeline
import posts
from brief import build_brief, videos_for
from sqlite_db import SqliteDB
from store import get_run, list_library, stats, upsert_library, upsert_run


class StoreTests(unittest.TestCase):
    def setUp(self):
        self.db = SqliteDB()

    def test_upsert_and_list_run(self):
        brief = build_brief(
            topic="Zorawar Singh",
            references="https://a.example\nhttps://b.example",
            platform="YouTube Shorts",
            voice="scratch",
            length_s=120,
            run_id="r1",
        )
        upsert_run(self.db, brief)
        from store import list_runs

        got = list_runs(self.db)
        self.assertEqual(len(got), 1)
        self.assertEqual(got[0]["id"], "r1")
        self.assertEqual(got[0]["topic"], "Zorawar Singh")
        self.assertEqual(got[0]["references"], ["https://a.example", "https://b.example"])
        self.assertEqual(got[0]["ratio"], "9:16")
        self.assertEqual(got[0]["voice"], "scratch")
        self.assertTrue(any("scratch" in w for w in got[0]["warnings"]))

    def test_shorts_over_limit_warns(self):
        brief = build_brief(topic="x", references=[], platform="YouTube Shorts", voice="elevenlabs", length_s=200)
        self.assertTrue(any("179" in w for w in brief["warnings"]))

    def test_library_and_stats(self):
        upsert_library(
            self.db,
            {
                "id": "nalwa",
                "kind": "cast",
                "title": "Hari Singh Nalwa",
                "names": ["Nalwa", "नलवा"],
                "card": "cast/hari-singh-nalwa.md",
                "approved_in": "Nalwa v5",
                "refs": ["refs/a.jpg"],
                "kit": "port needed",
                "updated": "2026-12-05",
            },
        )
        brief = build_brief(topic="Nalwa", references=[], platform="TikTok", voice="elevenlabs", length_s=40, run_id="r2")
        upsert_run(self.db, brief)
        lib = list_library(self.db, "cast")
        self.assertEqual(lib[0]["names"], ["Nalwa", "नलवा"])
        s = stats(self.db)
        self.assertEqual(s["runs"], 1)
        self.assertEqual(s["library"], 1)
        self.assertEqual(s["by_stage"]["brief saved"], 1)

    def test_missing_run(self):
        self.assertIsNone(get_run(self.db, "nope"))


class MigrationTests(unittest.TestCase):
    def test_existing_database_is_upgraded_in_place(self):
        import json
        from store import ensure_schema
        db = SqliteDB()
        brief = build_brief(topic="old", references=[], platforms=["YouTube landscape", "Instagram Reel"], voice="scratch", run_id="old-1",
                            platform_lengths={"YouTube landscape": 1800, "Instagram Reel": 120})
        upsert_run(db, brief)
        # a database made before run_videos existed: scripts in run_scripts and run_cuts, research without open questions
        db.query("DROP TABLE run_videos")
        db.query("DROP TABLE run_research")
        db.query("CREATE TABLE run_research (run_id TEXT PRIMARY KEY, dossier TEXT NOT NULL, length_s INTEGER, created TEXT NOT NULL)")
        db.query("INSERT INTO run_research VALUES ('old-1', 'saved dossier', 1800, '2026-01-01T00:00:00')")
        script = {"hooks": [{"kind": "question", "text": "Who?"}], "pick": 0, "paragraphs": ["One.", "Two."]}
        db.query("INSERT INTO run_scripts VALUES ('old-1', ?, 1, '2026-01-01T00:00:00')", [json.dumps(script)])
        db.query("INSERT INTO run_cuts VALUES ('old-1', '120', 120, '[\"Instagram Reel\"]', ?, 0, '2026-01-01T00:00:00')",
                 [json.dumps({**script, "paragraphs": ["One."]})])
        for _ in range(2):  # twice: it must be safe to repeat
            ensure_schema(db)
            rows = db.query("SELECT key, role, approved, status FROM run_videos WHERE run_id = 'old-1' ORDER BY length_s DESC")
            self.assertEqual([(r["key"], r["role"], r["approved"], r["status"]) for r in rows],
                             [("1800", "master", 1, "approved"), ("120", "cut", 0, "drafted")])
        self.assertIn("open_questions_json", {r["name"] for r in db.query("PRAGMA table_info(run_research)")})
        self.assertEqual(pipeline.get_research(db, "old-1")["open_questions"], [])
        self.assertEqual(pipeline.get_research(db, "old-1")["dossier"], "saved dossier")
        self.assertTrue(pipeline.get_script(db, "old-1")["approved"])
        self.assertFalse(pipeline.get_script(db, "old-1", "120")["approved"])
        self.assertEqual(len(db.query("SELECT * FROM run_scripts")), 1)  # the old tables are left as they were



class BridgeTests(unittest.TestCase):
    """Make video fires n8n, and the run page copies the pipeline's progress back into D1."""

    def setUp(self):
        import tempfile

        import bridge

        self.bridge = bridge
        self.tmp = tempfile.TemporaryDirectory()
        self.env = mock.patch.dict(os.environ, {"VP_PIPELINE_BRIDGE": "1", "VP_PIPELINE_DIR": self.tmp.name})
        self.env.start()
        api.set_db(SqliteDB())
        auth.ensure_default_admin(api.get_db())
        self.client = TestClient(api.app)
        token = self.client.post("/auth/login", json={"email": auth.DEFAULT_EMAIL, "password": auth.DEFAULT_PASSWORD}).json()["token"]
        self.client.headers["Authorization"] = f"Bearer {token}"
        self.rid = self.client.post("/videos", json={
            "topic": "Chamkaur", "references": ["https://a.example"], "platforms": ["YouTube Shorts", "Instagram Story"],
            "platform_lengths": {"YouTube Shorts": 150, "Instagram Story": 150}, "voice": "scratch", "model": "opus"}).json()["id"]

    def tearDown(self):
        self.env.stop()
        api.set_db(None)
        self.tmp.cleanup()

    def test_a_render_is_served_and_nothing_outside_its_folder(self):
        renders = Path(self.tmp.name) / "runs" / self.rid / "video" / "renders"
        renders.mkdir(parents=True)
        (renders / "film draft.mp4").write_bytes(b"0123456789")
        (renders.parent / "secret.json").write_text("{}", encoding="utf-8")
        got = self.client.get(f"/videos/{self.rid}/renders/film%20draft.mp4", headers={"Range": "bytes=2-4"})
        self.assertEqual((got.status_code, got.content), (206, b"234"))   # Range works, so a player can seek
        for bad in ("..%2Fsecret.json", "%2E%2E", "nope.mp4"):
            self.assertEqual(self.client.get(f"/videos/{self.rid}/renders/{bad}").status_code, 404, bad)
        self.assertEqual(self.client.get(f"/videos/%2E%2E/renders/x").status_code, 404)
        self.assertEqual(TestClient(api.app).get(f"/videos/{self.rid}/renders/film%20draft.mp4").status_code, 401)
        items = self.bridge.details(Path(self.tmp.name) / "runs" / self.rid, "film", None)
        self.assertEqual(items[0]["url"], f"/api/videos/{self.rid}/renders/film%20draft.mp4")

    def test_the_frames_are_served_and_the_users_notes_are_kept_for_the_pipeline(self):
        frames = Path(self.tmp.name) / "runs" / self.rid / "video" / "frames"
        frames.mkdir(parents=True)
        (frames / "frames.json").write_text(json.dumps([{"id": "s01-A", "file": "s01-A.jpg"}]), encoding="utf-8")
        (frames / "s01-A.jpg").write_bytes(b"jpg")
        got = self.client.get(f"/videos/{self.rid}/frames").json()
        self.assertEqual((got["frames"][0]["id"], got["approved"]), ("s01-A", False))
        self.assertEqual(self.client.get(f"/videos/{self.rid}/frames/s01-A.jpg").content, b"jpg")
        self.assertEqual(self.client.get(f"/videos/{self.rid}/frames/..%2Fframes.json").status_code, 404)
        with mock.patch.object(pipeline, "continue_run") as go:
            self.assertEqual(self.client.post(f"/videos/{self.rid}/frames", json={"feedback": {"s01-A": "sky red", "s02-B": " "}, "approve": False}).status_code, 202)
            self.assertEqual(self.client.post(f"/videos/{self.rid}/frames", json={"approve": True}).status_code, 202)
        self.assertEqual(go.call_count, 2)
        got = self.client.get(f"/videos/{self.rid}/frames").json()
        self.assertEqual((got["approved"], got["feedback"]), (True, {"s01-A": "sky red"}))   # a blank note is dropped, an earlier note stays

    def test_the_local_voice_choice_is_saved_and_the_run_carries_on(self):
        run = Path(self.tmp.name) / "runs" / self.rid
        (run / "video" / "narration").mkdir(parents=True)
        (run / "video" / "narration" / "lines.json").write_text('{"lines": []}', encoding="utf-8")
        with mock.patch.object(pipeline, "continue_run") as go:
            self.assertEqual(self.client.post(f"/videos/{self.rid}/voice/choice", json={"choice": "other"}).status_code, 422)
            self.assertEqual(self.client.post(f"/videos/{self.rid}/voice/choice", json={"choice": "local"}).status_code, 202)
        self.assertEqual(go.call_count, 1)
        self.assertEqual(json.loads((run / "voice" / "choice.json").read_text(encoding="utf-8")), {"choice": "local"})
        (run / "voice" / "take.mp3").write_bytes(b"ID3x")                    # an uploaded take (it has take.json) is put aside, a local one stays
        (run / "voice" / "take.json").write_text("{}", encoding="utf-8")
        with mock.patch.object(pipeline, "continue_run"):
            self.client.post(f"/videos/{self.rid}/voice/choice", json={"choice": "local"})
        self.assertEqual(((run / "voice" / "take.mp3").exists(), (run / "voice" / "take-uploaded.mp3").exists()), (False, True))

    def test_payload_is_what_save_brief_reads(self):
        p = self.bridge.payload_for(get_run(api.get_db(), self.rid))
        self.assertEqual((p["run_id"], p["about"], p["length"], p["platform"], p["voice"], p["model"]),
                         (self.rid, "Chamkaur", 150, "YouTube Shorts", "Scratch voice", "opus"))
        self.assertEqual(p["references"], "https://a.example")
        story = self.client.post("/videos", json={"topic": "y", "platforms": ["Instagram Story"], "voice": "elevenlabs"}).json()["id"]
        q = self.bridge.payload_for(get_run(api.get_db(), story))
        self.assertEqual((q["platform"], q["voice"]), ("TikTok", "ElevenLabs"))   # a 9:16 platform save_brief does not know

    def test_a_step_shows_its_progress_and_time_left_and_100_only_when_done(self):
        import json as _j, tempfile
        run = Path(tempfile.mkdtemp(prefix="prog-")) / "video"
        (run / "narration").mkdir(parents=True)
        (run / "voice").mkdir()
        (run / "narration" / "lines.json").write_text(_j.dumps({"lines": [{"id": "a"}, {"id": "b"}]}), encoding="utf-8")
        (run / "voice" / "a.mp3").write_bytes(b"x")
        folder = run.parent
        self.assertEqual(self.bridge.progress(folder, "voice", "done", 5), (100, 0))
        self.assertEqual(self.bridge.progress(folder, "voice", "pending", 0), (0, self.bridge.TYPICAL_S["voice"]))
        self.assertEqual(self.bridge.progress(folder, "voice", "running", 5), (50, 60))   # one of two voice files: counted, not guessed
        (run / "voice" / "b.mp3").write_bytes(b"x")
        self.assertEqual(self.bridge.progress(folder, "voice", "running", 5)[0], 95)      # all there but the step is not done: never 100
        self.assertEqual(self.bridge.progress(folder, "script", "running", 180), (None, 180))   # no folder evidence: no percent, only the usual time left
        self.assertIsNone(self.bridge.progress(folder, "script", "running", 99999)[1])          # past the usual time: no guess
        (run / "make-film.json").write_text(_j.dumps({"failed": "check", "steps": [{"name": "build", "ok": True}, {"name": "check", "ok": False}]}), encoding="utf-8")
        pct, left = self.bridge.progress(folder, "film", "running", 10)
        self.assertEqual((pct, left > 0), (4, True))

    def test_the_usual_time_of_a_step_is_learned_from_past_runs(self):
        from sqlite_db import SqliteDB

        db = SqliteDB()
        for i, (key, secs) in enumerate([("scenes", 1000), ("scenes", 3000), ("scenes", 2000), ("voice", 43603), ("voice", 5)]):
            db.query("INSERT INTO run_steps (run_id, n, key, label, status, started, finished) VALUES (?,?,?,?,?,?,?)",
                     [f"r{i}", 1, key, key, "done", "2026-12-10T10:00:00", (datetime(2026, 12, 10, 10) + timedelta(seconds=secs)).isoformat()])
        self.bridge._learned_cache.clear()
        learned = self.bridge.learned_typical(db)
        self.assertEqual(learned, {"scenes": 2000}, "the median; a 12 h wait and a 5 s jump are left out")
        import tempfile

        folder = Path(tempfile.mkdtemp())
        self.assertEqual(self.bridge.progress(folder, "scenes", "pending", 0, 0, learned), (0, 2000))
        self.assertEqual(self.bridge.progress(folder, "voice", "pending", 0, 0, learned), (0, self.bridge.TYPICAL_S["voice"]), "no history: the fixed number")

    def test_the_label_names_the_most_specific_task_of_the_run(self):
        mk = (130, "python.exe -I -X utf8 scripts/make_film.py pipeline/runs/x/video --draft")
        self.assertEqual(self.bridge.label_for([mk, (95, "node cli.js check E:/x/hyperframes/dist/cli.js check E:\\p")]),
                         {"step": "film", "label": "Checking the built project", "note": "running for 1 min"})
        self.assertEqual(self.bridge.label_for([mk, (7, "node hyperframes/dist/cli.js render E:/p -q draft")])["label"], "Rendering the film")
        scene = (50, "python.exe scripts/scene_agent.py E:/x/video")
        self.assertEqual(self.bridge.label_for([scene, (8, "node kit/build.mjs E:/x/video --probe")]),
                         {"step": "scenes", "label": "Building the scenes and probing each one in a browser", "note": "running for 8 s"})
        self.assertEqual(self.bridge.label_for([mk, (8, "node kit/build.mjs E:/x/video --probe")])["step"], "film")   # a build under make_film is the Film step
        self.assertEqual(self.bridge.label_for([scene, (3, "claude.exe -p x")])["label"], "Claude is writing or fixing")
        writer = (40, "python.exe scripts/script_agent.py 20261210-x")   # the 5 pyaare run: the script writer's Claude showed as Scenes
        self.assertEqual(self.bridge.label_for([writer, (30, "claude.exe -p You are the script writer ... runs/20261210-x")])["step"], "script")
        self.assertEqual(self.bridge.label_for([scene, (3, "claude.exe -p x")])["step"], "scenes")
        self.assertIsNone(self.bridge.label_for([(30, "claude.exe -p x runs/20261210-x")])["step"])   # whose Claude is unknown: no step jump
        self.assertIsNone(self.bridge.label_for([]))

    def test_the_panel_shows_what_a_live_process_is_doing_and_moves_to_its_step(self):
        from pathlib import Path

        with mock.patch.object(self.bridge, "fire"):
            self.client.post(f"/videos/{self.rid}/start")
        folder = Path(self.tmp.name) / "runs" / self.rid
        folder.mkdir(parents=True)
        (folder / "status.json").write_text('{"stage": "scenes built"}', encoding="utf-8")   # the saved stage says Voice
        live = {"step": "film", "label": "Rendering the film", "note": "running for 2 min"}
        with mock.patch.object(self.bridge, "doing", return_value=live), mock.patch.object(self.bridge, "agents_busy", return_value=False):
            snap = self.client.get(f"/videos/{self.rid}/pipeline").json()
        by = {s["key"]: s for s in snap["steps"]}
        self.assertEqual((by["voice"]["status"], by["film"]["status"]), ("done", "running"))
        self.assertEqual(by["film"]["items"][-1], {"label": "Rendering the film", "status": "running", "note": "running for 2 min"})
        with mock.patch.object(self.bridge, "doing", return_value=None), mock.patch.object(self.bridge, "agents_busy", return_value=False):
            snap = self.client.get(f"/videos/{self.rid}/pipeline").json()
        self.assertEqual({s["key"]: s["status"] for s in snap["steps"]}["film"], "running")   # no process: the saved stage rules, as before

    def test_approving_the_frames_does_not_leave_the_panel_waiting(self):
        from pathlib import Path

        with mock.patch.object(self.bridge, "fire"):
            self.client.post(f"/videos/{self.rid}/start")
        folder = Path(self.tmp.name) / "runs" / self.rid
        folder.mkdir(parents=True)
        (folder / "status.json").write_text('{"stage": "assets ready"}', encoding="utf-8")
        with mock.patch.object(self.bridge, "doing", return_value=None), mock.patch.object(self.bridge, "agents_busy", return_value=False):
            self.assertEqual(self.client.get(f"/videos/{self.rid}/pipeline").json()["status"], "ok")
            with mock.patch.object(self.bridge, "fire"):
                self.client.post(f"/videos/{self.rid}/continue")
            snap = self.client.get(f"/videos/{self.rid}/pipeline").json()   # the agent has not written its next stage yet
        self.assertEqual(snap["status"], "running")

    def test_a_second_look_at_an_unchanged_run_writes_nothing(self):
        """The panel asks every second; D1's free tier allows 100,000 row writes a day and then refuses every write."""
        from pathlib import Path

        with mock.patch.object(self.bridge, "fire"):
            self.client.post(f"/videos/{self.rid}/start")
        folder = Path(self.tmp.name) / "runs" / self.rid
        folder.mkdir(parents=True)
        (folder / "status.json").write_text('{"stage": "storyboard ready"}', encoding="utf-8")
        db, writes = api.get_db(), []
        real = db.query

        def spy(sql, params=None):
            if sql.lstrip().upper().startswith(("INSERT", "UPDATE", "DELETE")):
                writes.append(sql[:40])
            return real(sql, params)

        with mock.patch.object(db, "query", spy), mock.patch.object(self.bridge, "doing", return_value=None):
            self.client.get(f"/videos/{self.rid}/pipeline")
            self.assertTrue(writes)   # the first look records the stage
            writes.clear()
            self.client.get(f"/videos/{self.rid}/pipeline")
        self.assertEqual(writes, [])

    def test_local_copy_replaces_each_table_with_the_sources_rows(self):
        import local_copy
        from sqlite_db import SqliteDB

        src, dst = SqliteDB(), SqliteDB()
        src.query("INSERT INTO events (run_id, ts, stage, message) VALUES (?,?,?,?)", ["r1", "t", "research", "m"])
        dst.query("INSERT INTO events (run_id, ts, stage, message) VALUES (?,?,?,?)", ["old", "t", "old", "m"])
        counts = local_copy.copy(src, dst)
        self.assertEqual(counts["events"], 1)
        self.assertEqual([r["run_id"] for r in dst.query("SELECT run_id FROM events")], ["r1"])

    def test_start_fires_n8n_and_marks_the_run_running(self):
        with mock.patch.object(self.bridge, "fire") as fire:
            self.assertEqual(self.client.post(f"/videos/{self.rid}/start").status_code, 202)
        self.assertEqual(fire.call_args[0][0]["run_id"], self.rid)
        run = self.client.get(f"/videos/{self.rid}").json()
        self.assertEqual((run["status"], run["stage"]), ("running", "research"))
        snap = self.client.get(f"/videos/{self.rid}/pipeline").json()
        self.assertTrue(snap["connected"])
        self.assertEqual([(s["key"], s["status"]) for s in snap["steps"]], [("research", "running"), ("interview", "pending"), ("script", "pending"), ("approval", "pending"), ("voice", "pending"), ("storyboard", "pending"), ("scenes", "pending"), ("film", "pending")])
        with mock.patch.object(self.bridge, "fire") as again:   # a second click does not fire it twice
            self.assertEqual(self.client.post(f"/videos/{self.rid}/start").status_code, 503)
        again.assert_not_called()

    def second(self):
        return self.client.post("/videos", json={
            "topic": "Sirhind", "references": [], "platforms": ["Instagram Reel"], "platform_lengths": {"Instagram Reel": 150},
            "voice": "scratch", "model": "opus"}).json()["id"]

    def test_a_second_video_waits_its_turn_and_starts_when_the_first_is_done(self):
        rid2 = self.second()
        with mock.patch.object(self.bridge, "fire") as fire, mock.patch.object(self.bridge, "start_watcher") as watcher:
            self.client.post(f"/videos/{self.rid}/start")
            self.assertEqual(self.client.post(f"/videos/{rid2}/start").status_code, 202)
            self.assertEqual(fire.call_count, 1)                          # only the first one runs
            self.assertEqual(self.client.get(f"/videos/{rid2}").json()["status"], "queued")
            watcher.assert_called()                                       # someone must start it once the first is done
            self.assertIsNone(self.bridge.advance(api.get_db()))         # the first still holds the turn
            api.get_db().query("UPDATE runs SET status = 'done' WHERE id = ?", [self.rid])
            self.assertEqual(self.bridge.advance(api.get_db()), rid2)
        self.assertEqual(fire.call_args[0][0]["run_id"], rid2)
        self.assertEqual(self.client.get(f"/videos/{rid2}").json()["status"], "running")

    def test_start_over_puts_the_old_work_aside_and_starts_the_video_fresh(self):
        with mock.patch.object(self.bridge, "fire") as fire, mock.patch.object(self.bridge.watchdog, "agent_processes", return_value=[]):
            self.client.post(f"/videos/{self.rid}/start")
            folder = Path(self.tmp.name) / "runs" / self.rid
            (folder / "research").mkdir(parents=True)
            (folder / "research" / "DOSSIER.md").write_text("old", encoding="utf-8")
            api.get_db().query("UPDATE runs SET stage = 'storyboard ready' WHERE id = ?", [self.rid])
            api.get_db().query("UPDATE run_steps SET status = 'done' WHERE run_id = ?", [self.rid])
            local = sqlite3.connect(Path(self.tmp.name) / "runs.db")
            with local:
                local.execute("CREATE TABLE runs (id TEXT PRIMARY KEY, stage TEXT, status TEXT)")
                local.execute("INSERT INTO runs VALUES (?, 'storyboard ready', 'ok')", [self.rid])
            local.close()
            self.assertEqual(self.client.post(f"/videos/{self.rid}/start").status_code, 503)   # a plain start still refuses
            self.assertEqual(self.client.post(f"/videos/{self.rid}/restart").status_code, 202)
        self.assertFalse(folder.exists())                                     # the pipeline makes a new folder
        kept = list((Path(self.tmp.name) / "runs" / "_old").glob(f"{self.rid}-*/research/DOSSIER.md"))
        self.assertEqual(len(kept), 1)                                        # nothing is deleted
        self.assertNotIn("resume", fire.call_args[0][0])
        run = self.client.get(f"/videos/{self.rid}").json()
        self.assertEqual((run["status"], run["stage"]), ("running", "research"))
        steps = api.get_db().query("SELECT status FROM run_steps WHERE run_id = ? ORDER BY n", [self.rid])
        self.assertEqual([s["status"] for s in steps[:2]], ["running", "pending"])
        local = sqlite3.connect(Path(self.tmp.name) / "runs.db")
        self.assertEqual(local.execute("SELECT stage FROM runs").fetchone()[0], "brief saved")   # the pipeline's own record starts over too
        local.close()

    def test_a_stalled_video_does_not_hold_up_the_queue(self):
        rid2 = self.second()
        with mock.patch.object(self.bridge, "fire") as fire, mock.patch.object(self.bridge, "start_watcher"):
            self.client.post(f"/videos/{self.rid}/start")
            with mock.patch.object(self.bridge, "is_stalled", return_value=True):
                self.client.post(f"/videos/{rid2}/start")
        self.assertEqual(fire.call_count, 2)

    def test_a_video_waiting_for_you_lets_the_next_one_run(self):
        rid2 = self.second()
        with mock.patch.object(self.bridge, "fire") as fire, mock.patch.object(self.bridge, "start_watcher"):
            self.client.post(f"/videos/{self.rid}/start")
            api.get_db().query("UPDATE runs SET status = 'ok' WHERE id = ?", [self.rid])   # e.g. waiting for the voice take
            self.client.post(f"/videos/{rid2}/start")
        self.assertEqual(fire.call_count, 2)

    def test_if_n8n_does_not_answer_nothing_changes(self):
        with mock.patch.object(self.bridge, "fire", side_effect=self.bridge.NotStarted("n8n is not answering")):
            r = self.client.post(f"/videos/{self.rid}/start")
        self.assertEqual((r.status_code, r.json()["detail"]), (503, "n8n is not answering"))
        run = self.client.get(f"/videos/{self.rid}").json()
        self.assertEqual((run["status"], run["stage"]), ("ok", "brief saved"))
        self.assertEqual(self.client.get(f"/videos/{self.rid}/pipeline").json()["steps"], [])

    def test_nothing_starts_while_docker_is_down(self):
        import deps
        with mock.patch.object(deps, "missing", return_value="Docker Desktop is not running."), \
                mock.patch("urllib.request.urlopen") as net:
            r = self.client.post(f"/videos/{self.rid}/start")
        self.assertEqual((r.status_code, r.json()["detail"]), (503, "Docker Desktop is not running."))
        net.assert_not_called()  # n8n was never asked
        self.assertEqual(self.client.get(f"/videos/{self.rid}").json()["status"], "ok")
        with mock.patch.object(deps, "docker_check", return_value={"connected": False}):
            self.assertIn("Docker Desktop", deps.missing())

    def test_progress_comes_back_from_the_run_folder_and_runs_db(self):
        import json
        import sqlite3

        with mock.patch.object(self.bridge, "fire"):
            self.client.post(f"/videos/{self.rid}/start")
        root = Path(self.tmp.name)
        folder = root / "runs" / self.rid
        (folder / "research").mkdir(parents=True)
        (folder / "script").mkdir()
        con = sqlite3.connect(root / "runs.db")
        con.executescript("""CREATE TABLE runs (id TEXT PRIMARY KEY, stage TEXT, status TEXT);
            CREATE TABLE sources (run_id TEXT, n INTEGER, kind TEXT, url TEXT, title TEXT, credibility TEXT, reason TEXT, file TEXT, chars INTEGER,
              user_reference INTEGER, error TEXT, method TEXT, open_questions_json TEXT);
            CREATE TABLE facts (id INTEGER PRIMARY KEY, run_id TEXT, source_n INTEGER, claim TEXT, date TEXT, people TEXT, place TEXT);""")
        con.execute("INSERT INTO runs VALUES (?,?,?)", [self.rid, "research done", "ok"])
        con.execute("INSERT INTO sources (run_id, n, kind, url, title, user_reference, open_questions_json) VALUES (?,?,?,?,?,?,?)", [self.rid, 1, "web", "https://a.example", "A", 1, "[]"])
        con.execute("INSERT INTO facts (run_id, source_n, claim) VALUES (?,?,?)", [self.rid, 1, "They fought at Chamkaur."])
        con.commit(); con.close()
        (folder / "research" / "DOSSIER.md").write_text("The dossier.", encoding="utf-8")
        snap = self.client.get(f"/videos/{self.rid}/pipeline").json()
        self.assertEqual((snap["stage"], snap["status"]), ("research done", "running"))
        self.assertEqual([(s["key"], s["status"]) for s in snap["steps"]], [("research", "done"), ("interview", "running"), ("script", "pending"), ("approval", "pending"), ("voice", "pending"), ("storyboard", "pending"), ("scenes", "pending"), ("film", "pending")])
        self.assertEqual(self.client.get(f"/videos/{self.rid}/research").json()["dossier"], "The dossier.")
        self.assertEqual(len(self.client.get(f"/videos/{self.rid}").json()["facts"]), 1)
        (folder / "script" / "narration.txt").write_text("पहला।{BREAK}\n\nदूसरा।", encoding="utf-8")
        con = sqlite3.connect(root / "runs.db"); con.execute("UPDATE runs SET stage='script drafted'"); con.commit(); con.close()
        snap = self.client.get(f"/videos/{self.rid}/pipeline").json()
        self.assertEqual(snap["stage"], "script drafted")
        self.assertEqual([(s["key"], s["status"]) for s in snap["steps"]], [("research", "done"), ("interview", "done"), ("script", "done"), ("approval", "running"), ("voice", "pending"), ("storyboard", "pending"), ("scenes", "pending"), ("film", "pending")])
        script = self.client.get(f"/videos/{self.rid}/script").json()
        self.assertEqual((script["script"]["hooks"][0]["text"], script["script"]["paragraphs"], script["approved"]), ("पहला।", ["दूसरा।"], True))
        # the video agent takes over: the script is approved by itself and the voice comes first, then the shot plan, then the film
        con = sqlite3.connect(root / "runs.db"); con.execute("UPDATE runs SET stage='script approved'"); con.commit(); con.close()
        snap = self.client.get(f"/videos/{self.rid}/pipeline").json()
        self.assertEqual([(s["key"], s["status"]) for s in snap["steps"]][3:6], [("approval", "done"), ("voice", "running"), ("storyboard", "pending")])
        con = sqlite3.connect(root / "runs.db"); con.execute("UPDATE runs SET stage='film ready'"); con.commit(); con.close()
        snap = self.client.get(f"/videos/{self.rid}/pipeline").json()
        self.assertEqual((snap["status"], {s["status"] for s in snap["steps"]}), ("done", {"done"}))

    def test_continue_on_a_finished_film_is_not_called_done_before_the_agent_has_started(self):
        import sqlite3

        with mock.patch.object(self.bridge, "fire"):
            self.client.post(f"/videos/{self.rid}/start")
            root = Path(self.tmp.name)
            (root / "runs" / self.rid).mkdir(parents=True)
            con = sqlite3.connect(root / "runs.db")
            con.executescript("CREATE TABLE runs (id TEXT PRIMARY KEY, stage TEXT, status TEXT); CREATE TABLE sources (run_id TEXT, n INTEGER); CREATE TABLE facts (run_id TEXT);")
            con.execute("INSERT INTO runs VALUES (?,?,?)", [self.rid, "film ready", "ok"])
            con.commit(); con.close()
            with mock.patch.object(self.bridge, "doing", return_value=None):
                self.assertEqual(self.client.get(f"/videos/{self.rid}/pipeline").json()["status"], "done")
                self.client.post(f"/videos/{self.rid}/continue")
                self.assertEqual(self.client.get(f"/videos/{self.rid}/pipeline").json()["status"], "running")

    def test_stop_ends_the_agents_and_the_run_can_be_continued(self):
        import subprocess

        with mock.patch.object(self.bridge, "fire"):
            self.client.post(f"/videos/{self.rid}/start")
        with mock.patch.object(self.bridge.watchdog, "agent_processes", return_value=[111]), mock.patch.object(subprocess, "run") as run:
            r = self.client.post(f"/videos/{self.rid}/kill")
        self.assertEqual(r.json(), {"ok": True, "killed": True})
        self.assertEqual(run.call_args[0][0], ["taskkill", "/F", "/T", "/PID", "111"])
        snap = self.client.get(f"/videos/{self.rid}/pipeline").json()
        self.assertEqual((snap["status"], snap["steps"][0]["status"], snap["can_continue"]), ("killed", "killed", True))

    def test_a_resumed_run_shows_the_step_its_files_are_at_not_its_old_stage(self):
        import json
        import sqlite3

        with mock.patch.object(self.bridge, "fire"):
            self.client.post(f"/videos/{self.rid}/start")
        root = Path(self.tmp.name)
        video = root / "runs" / self.rid / "video"
        (video / "narration").mkdir(parents=True)
        (video / "voice").mkdir()
        (video / "scenes").mkdir()
        (video / "storyboard.json").write_text(json.dumps({"scenes": [{"id": "s01"}, {"id": "s02"}]}), encoding="utf-8")
        (video / "narration" / "lines.json").write_text(json.dumps({"lines": [{"id": "n01"}]}), encoding="utf-8")
        (video / "voice" / "n01.mp3").write_bytes(b"x")
        (video / "scenes" / "s01.mjs").write_text("x", encoding="utf-8")
        con = sqlite3.connect(root / "runs.db")
        con.executescript("CREATE TABLE runs (id TEXT PRIMARY KEY, stage TEXT, status TEXT); CREATE TABLE sources (run_id TEXT, n INTEGER); CREATE TABLE facts (run_id TEXT);")
        con.execute("INSERT INTO runs VALUES (?,?,?)", [self.rid, "self-review passed", "ok"])   # left by the attempt that failed
        con.commit(); con.close()
        with mock.patch.object(self.bridge, "agents_busy", return_value=True), mock.patch.object(self.bridge, "doing", return_value=None):
            snap = self.client.get(f"/videos/{self.rid}/pipeline").json()
        self.assertEqual([(s["key"], s["status"], s["progress"]) for s in snap["steps"]][5:], [("storyboard", "done", 100), ("scenes", "running", 50), ("film", "pending", 0)])

    def test_an_agent_that_stopped_shows_why_on_the_step_that_stopped(self):
        import sqlite3

        with mock.patch.object(self.bridge, "fire"):
            self.client.post(f"/videos/{self.rid}/start")
        root = Path(self.tmp.name)
        (root / "runs" / self.rid).mkdir(parents=True)
        con = sqlite3.connect(root / "runs.db")
        con.executescript("""CREATE TABLE runs (id TEXT PRIMARY KEY, stage TEXT, status TEXT);
            CREATE TABLE events (id INTEGER PRIMARY KEY AUTOINCREMENT, run_id TEXT, ts TEXT, stage TEXT, message TEXT);
            CREATE TABLE sources (run_id TEXT, n INTEGER); CREATE TABLE facts (run_id TEXT);""")
        con.execute("INSERT INTO runs VALUES (?,?,?)", [self.rid, "storyboard ready", "stopped"])
        con.execute("INSERT INTO events (run_id, stage, message) VALUES (?,?,?)", [self.rid, "storyboard ready", "Claude usage limit reached: resets 6:20pm"])
        con.commit(); con.close()
        with mock.patch.object(self.bridge, "agents_busy", return_value=False), mock.patch.object(self.bridge, "doing", return_value=None):
            snap = self.client.get(f"/videos/{self.rid}/pipeline").json()
            self.assertEqual([(s["key"], s["status"]) for s in snap["steps"]][4:], [("voice", "done"), ("storyboard", "done"), ("scenes", "paused"), ("film", "pending")])
            self.assertIn("usage limit", snap["steps"][6]["items"][-1]["label"])
            self.assertEqual(snap["status"], "running", "a usage-limit stop stays running: the watchdog resumes it after the reset")
            con = sqlite3.connect(root / "runs.db")
            con.execute("INSERT INTO events (run_id, stage, message) VALUES (?,?,?)", [self.rid, "storyboard ready", "script: the model said no"])
            con.commit(); con.close()
            snap = self.client.get(f"/videos/{self.rid}/pipeline").json()
        self.assertEqual((snap["status"], snap["steps"][6]["status"], snap["can_continue"]), ("failed", "failed", True))
        self.assertIn("the model said no", snap["steps"][6]["note"])

    def test_a_run_nothing_has_touched_for_a_while_can_be_continued(self):
        with mock.patch.object(self.bridge, "fire"):
            self.client.post(f"/videos/{self.rid}/start")
        folder = Path(self.tmp.name) / "runs" / self.rid
        (folder / "research").mkdir(parents=True)
        old = __import__("time").time() - 3600
        os.utime(folder / "research", (old, old))
        (folder / "status.json").write_text('{"stage": "brief saved"}'); os.utime(folder / "status.json", (old, old))
        snap = self.client.get(f"/videos/{self.rid}/pipeline").json()
        self.assertEqual((snap["status"], snap["can_continue"], snap["resume_from"]), ("interrupted", True, "research"))
        self.assertIn("No progress", " ".join(i["label"] for i in snap["steps"][0]["items"]))
        with mock.patch.object(self.bridge, "fire") as fire:
            self.assertEqual(self.client.post(f"/videos/{self.rid}/continue").status_code, 202)
        self.assertTrue(fire.call_args[0][0]["resume"])

    def test_the_research_estimate_comes_from_past_runs_of_the_same_kind(self):
        import time as t

        runs = Path(self.tmp.name) / "estimate"
        def make(name, refs, length, mode=None, took=None):
            d = runs / name
            (d / "research").mkdir(parents=True)
            (d / "brief.json").write_text(json.dumps({"references": refs, "length_s": length}), encoding="utf-8")
            if mode:
                done = datetime.fromtimestamp((d / "brief.json").stat().st_mtime + took).isoformat(timespec="seconds")
                (d / "research" / "dossier.json").write_text(json.dumps({"research_mode": mode, "created": done}), encoding="utf-8")
            return d
        make("a", ["https://youtu.be/x"], 170, "video", 600)
        make("b", ["https://youtu.be/y"], 60, "video", 900)
        make("c", [], 300, "full", 7200)
        now = make("d", ["https://youtube.com/shorts/z", "https://www.sikhiwiki.org/index.php/P"], 170)
        self.assertAlmostEqual(self.bridge.research_typical(now), 750, delta=2)   # median of the two video runs, not the long film's
        self.assertEqual(self.bridge.research_typical(make("e", [], 60)), self.bridge.RESEARCH_S["short"])   # no short run yet
        self.assertEqual(self.bridge.progress(now, "research", "pending", 0), (0, self.bridge.research_typical(now)))
        (now / "research" / "transcripts").mkdir()
        (now / "research" / "transcripts" / "01-z.md").write_text("t", encoding="utf-8")
        self.assertEqual(self.bridge.progress(now, "research", "running", 700)[0], 50)   # 1 of the 2 links read, whatever the clock says

    def test_facts_that_disagree_wait_for_the_users_ticks_then_the_run_carries_on(self):
        import sqlite3

        with mock.patch.object(self.bridge, "fire"):
            self.client.post(f"/videos/{self.rid}/start")
        root = Path(self.tmp.name)
        research = root / "runs" / self.rid / "research"
        research.mkdir(parents=True)
        (research / "DOSSIER.md").write_text("# Research dossier\n", encoding="utf-8")
        (research / "dossier.json").write_text(json.dumps({"sources": [{"n": 2, "title": "Bhai Himmat Singh - SikhiWiki"}], "conflicts": [
            {"id": "c1", "video": "Himmat Rai was from Puri", "source": "Himmat Rai was a water-carrier from Jagannath Puri", "source_n": 2, "pick": None},
            {"id": "c2", "video": "It was 1699", "source": "It was 1698", "source_n": None, "pick": None}]}), encoding="utf-8")
        (root / "runs" / self.rid / "status.json").write_text('{"stage": "research done"}', encoding="utf-8")
        con = sqlite3.connect(root / "runs.db")
        con.executescript("""CREATE TABLE runs (id TEXT PRIMARY KEY, stage TEXT, status TEXT);
            CREATE TABLE sources (run_id TEXT, n INTEGER); CREATE TABLE facts (run_id TEXT, source_n INTEGER);""")
        con.execute("INSERT INTO runs VALUES (?,?,?)", [self.rid, "research done", "ok"])
        con.commit(); con.close()
        snap = self.client.get(f"/videos/{self.rid}/pipeline").json()
        asking = next(s for s in snap["steps"] if s["key"] == "interview")   # the picks come before the interview
        self.assertEqual((snap["status"], asking["status"], snap["can_continue"]), ("ok", "waiting", False))
        self.assertIn("2 left", asking["note"])
        got = self.client.get(f"/videos/{self.rid}/facts").json()
        self.assertEqual((got["left"], got["conflicts"][0]["source_title"]), (2, "Bhai Himmat Singh - SikhiWiki"))
        self.assertEqual(self.client.post(f"/videos/{self.rid}/facts", json={"picks": {"c1": "maybe"}}).status_code, 422)
        with mock.patch.object(self.bridge, "fire") as fire:
            self.assertEqual(self.client.post(f"/videos/{self.rid}/facts", json={"picks": {"c1": "source"}}).json(), {"ok": True, "left": 1, "started": False})
            fire.assert_not_called()
            self.assertIn("1 left", next(s for s in self.client.get(f"/videos/{self.rid}/pipeline").json()["steps"] if s["key"] == "interview")["note"])
            self.assertEqual(self.client.post(f"/videos/{self.rid}/facts", json={"picks": {"c2": "video"}}).json(), {"ok": True, "left": 0, "started": True})
            self.assertTrue(fire.call_args[0][0]["resume"])
        md = (research / "DOSSIER.md").read_text(encoding="utf-8")
        self.assertIn("- USE: Himmat Rai was a water-carrier from Jagannath Puri\n  - NOT: Himmat Rai was from Puri", md)
        self.assertIn("- USE: It was 1699\n  - NOT: It was 1698", md)

    def test_an_interview_round_waits_for_answers_then_the_run_carries_on(self):
        import sqlite3

        with mock.patch.object(self.bridge, "fire"):
            self.client.post(f"/videos/{self.rid}/start")
        root = Path(self.tmp.name)
        asked = root / "runs" / self.rid / "docs" / "interview"
        asked.mkdir(parents=True)
        (asked / "round-01.json").write_text(json.dumps({"questions": [
            {"n": 1, "title": "Hook", "question": "Open on the snow?", "recommended": "Yes"},
            {"n": 2, "title": "Flag", "question": "Show the Nishan Sahib?", "recommended": "Yes"}], "done": False}), encoding="utf-8")
        con = sqlite3.connect(root / "runs.db")
        con.executescript("""CREATE TABLE runs (id TEXT PRIMARY KEY, stage TEXT, status TEXT);
            CREATE TABLE sources (run_id TEXT, n INTEGER); CREATE TABLE facts (run_id TEXT, source_n INTEGER);""")
        con.execute("INSERT INTO runs VALUES (?,?,?)", [self.rid, "interviewing", "ok"])
        con.commit(); con.close()
        snap = self.client.get(f"/videos/{self.rid}/pipeline").json()
        step = next(s for s in snap["steps"] if s["key"] == "interview")
        self.assertEqual((snap["status"], step["status"]), ("ok", "waiting"))
        self.assertEqual(next(s for s in snap["steps"] if s["key"] == "research")["status"], "done")
        got = self.client.get(f"/videos/{self.rid}/interview").json()
        self.assertEqual((got["waiting"], len(got["rounds"]), got["spec"]), (True, 1, ""))
        self.assertEqual(self.client.post(f"/videos/{self.rid}/interview", json={"answers": {"9": "x"}}).status_code, 422)
        with mock.patch.object(self.bridge, "fire") as fire:
            got = self.client.post(f"/videos/{self.rid}/interview", json={"answers": {"2": "  No flag in this one  "}}).json()
            self.assertEqual((got["round"], got["started"]), (1, True))
            self.assertTrue(fire.call_args[0][0]["resume"])
        saved = json.loads((asked / "round-01.answers.json").read_text(encoding="utf-8"))["answers"]
        self.assertEqual(saved, {"1": "", "2": "No flag in this one"})   # empty: the recommendation is accepted
        self.assertEqual(self.client.post(f"/videos/{self.rid}/interview", json={"answers": {}}).status_code, 409)   # nothing waits now
        self.assertEqual(TestClient(api.app).get(f"/videos/{self.rid}/interview").status_code, 401)

    def test_a_plan_that_stopped_for_review_says_so_and_continue_keeps_it(self):
        import sqlite3

        with mock.patch.object(self.bridge, "fire"):
            self.client.post(f"/videos/{self.rid}/start")
        root = Path(self.tmp.name)
        video = root / "runs" / self.rid / "video"
        video.mkdir(parents=True)
        (video / "storyboard-report.json").write_text(json.dumps({"problems": ["source: s02 A: a quote is not in the research"]}), encoding="utf-8")
        con = sqlite3.connect(root / "runs.db")
        con.executescript("""CREATE TABLE runs (id TEXT PRIMARY KEY, stage TEXT, status TEXT);
            CREATE TABLE sources (run_id TEXT, n INTEGER); CREATE TABLE facts (run_id TEXT, source_n INTEGER);""")
        con.execute("INSERT INTO runs VALUES (?,?,?)", [self.rid, "storyboard ready", "check"])
        con.commit(); con.close()
        with mock.patch.object(self.bridge, "doing", return_value=None), mock.patch.object(self.bridge, "agents_busy", return_value=False):
            snap = self.client.get(f"/videos/{self.rid}/pipeline").json()
        self.assertEqual((snap["status"], snap["can_continue"], snap["resume_from"]), ("failed", True, "storyboard"))
        board = next(s for s in snap["steps"] if s["key"] == "storyboard")
        self.assertEqual(board["status"], "failed")
        self.assertIn("a quote is not in the research", " ".join(i["label"] for i in board["items"]))
        self.assertEqual(next(s for s in snap["steps"] if s["key"] == "scenes")["status"], "pending")
        with mock.patch.object(self.bridge, "fire") as fire:
            self.assertEqual(self.client.post(f"/videos/{self.rid}/continue").status_code, 202)
        self.assertTrue(fire.call_args[0][0]["resume"])
        self.assertTrue(json.loads((video / "storyboard-report.json").read_text(encoding="utf-8"))["accepted"])


class EditTests(unittest.TestCase):
    """Watching a render in the panel, pointing at frames and asking for changes: the edits routes."""
    JPEG = b"\xff\xd8\xff\xe0" + b"0" * 20
    PNG = b"\x89PNG\r\n\x1a\n" + b"0" * 20

    def setUp(self):
        import base64
        import json
        import tempfile

        import edits

        self.edits, self.b64, self.json = edits, base64.b64encode, json
        self.tmp = tempfile.TemporaryDirectory()
        self.env = mock.patch.dict(os.environ, {"VP_PIPELINE_DIR": self.tmp.name})
        self.env.start()
        api.set_db(SqliteDB())
        auth.ensure_default_admin(api.get_db())
        self.client = TestClient(api.app)
        token = self.client.post("/auth/login", json={"email": auth.DEFAULT_EMAIL, "password": auth.DEFAULT_PASSWORD}).json()["token"]
        self.client.headers["Authorization"] = f"Bearer {token}"
        self.rid = self.client.post("/videos", json={"topic": "Chamkaur", "references": [], "platforms": ["YouTube Shorts"], "platform_lengths": {"YouTube Shorts": 60},
                                                     "voice": "scratch", "model": "opus"}).json()["id"]
        self.video = Path(self.tmp.name) / "runs" / self.rid / "video"
        (self.video / "project").mkdir(parents=True)
        (self.video / "renders").mkdir()
        (self.video / "renders" / "a-draft.mp4").write_bytes(b"0123")
        (self.video / "project" / "timing.json").write_text(json.dumps({"ORDER": ["hook", "mid"], "OFF": {"hook": 0, "mid": 10}, "DUR": {"hook": 10, "mid": 20}, "TOTAL": 30}), encoding="utf-8")
        (self.video / "project" / "build-data.json").write_text(json.dumps({"scenes": [
            {"id": "hook", "shots": [{"name": "A", "t0": 0, "t1": 10}]},
            {"id": "mid", "shots": [{"name": "A", "t0": 0, "t1": 8}, {"name": "B", "t0": 8, "t1": 20}]}]}), encoding="utf-8")

    def tearDown(self):
        self.env.stop()
        api.set_db(None)
        self.tmp.cleanup()

    def url(self, raw=None, kind="jpeg"):
        return f"data:image/{kind};base64," + self.b64(raw or self.JPEG).decode()

    def post(self, refs=None, text="darker sky [1]", rid=None):
        refs = [{"n": 1, "t": 19.5, "image": self.url()}] if refs is None else refs
        with mock.patch.object(self.edits, "launch") as launch:
            r = self.client.post(f"/videos/{rid or self.rid}/edits", json={"text": text, "render": "a-draft.mp4", "refs": refs})
        return r, launch

    def test_an_edit_is_written_to_its_folder_and_launched(self):
        r, launch = self.post([{"n": 1, "t": 19.5, "image": self.url()}, {"n": 2, "t": 3, "image": self.url(self.PNG, "png")}])
        self.assertEqual(r.status_code, 202, r.text)
        body = r.json()
        folder = self.video / "edits" / "001"
        launch.assert_called_once_with(self.video.resolve(), "001")
        self.assertEqual(self.json.loads((folder / "status.json").read_text(encoding="utf-8"))["status"], "queued")
        saved = self.json.loads((folder / "request.json").read_text(encoding="utf-8"))
        self.assertEqual([(x["n"], x["scene"], x["scene_t"], x["shot"], x["image"]) for x in saved["refs"]], [(1, "mid", 9.5, "B", "frame-1.jpg"), (2, "hook", 3.0, "A", "frame-2.png")])
        self.assertEqual((folder / "frame-1.jpg").read_bytes(), self.JPEG)
        self.assertEqual((folder / "frame-2.png").read_bytes(), self.PNG)
        self.assertNotIn("data:", r.text)
        self.assertEqual(body["refs"][0]["url"], f"/api/videos/{self.rid}/edits/001/frames/frame-1.jpg")
        self.assertEqual(body["watched"], "a-draft.mp4")

    def test_each_frame_keeps_its_own_note_and_an_edit_without_frame_notes_is_stored_as_before(self):
        r, _ = self.post([{"n": 1, "t": 19.5, "image": self.url(), "note": "  brighter  "}, {"n": 2, "t": 3, "image": self.url(self.PNG, "png")}], text="see the frames")
        self.assertEqual(r.status_code, 202, r.text)
        saved = self.json.loads((self.video / "edits" / "001" / "request.json").read_text(encoding="utf-8"))
        self.assertEqual([(x["n"], x.get("note"), x["scene"]) for x in saved["refs"]], [(1, "brighter", "mid"), (2, None, "hook")])   # frame 2 has no note key at all
        self.assertEqual([x.get("note") for x in r.json()["refs"]], ["brighter", None])
        plain, _ = self.post([{"n": 1, "t": 19.5, "image": self.url()}])
        self.assertEqual(plain.status_code, 409)                                  # the first edit is still queued
        (self.video / "edits" / "001" / "status.json").write_text(self.json.dumps({"status": "done"}), encoding="utf-8")
        plain, _ = self.post([{"n": 1, "t": 19.5, "image": self.url()}])
        self.assertEqual(self.json.loads((self.video / "edits" / "002" / "request.json").read_text(encoding="utf-8"))["refs"][0].keys(), {"n": 0, "t": 0, "scene": 0, "scene_t": 0, "shot": 0, "image": 0}.keys())

    def test_a_note_over_1000_characters_is_refused(self):
        self.assertEqual(self.post([{"n": 1, "t": 1, "image": self.url(), "note": "x" * 1001}])[0].status_code, 422)

    def test_a_book_video_is_edited_by_the_book_agent_and_a_sikh_one_by_the_sikh_agent(self):
        (self.video / "edits" / "001").mkdir(parents=True)
        with mock.patch.object(self.edits.subprocess, "Popen") as popen:
            self.edits.launch(self.video, "001")
            self.assertIn("edit_agent.py", " ".join(map(str, popen.call_args.args[0])))
            (self.video / "project" / "timeline.json").write_text("{}", encoding="utf-8")        # a Book project has its own timeline file
            self.edits.launch(self.video, "001")
            self.assertEqual(popen.call_args.args[0][-4:-2], ["-m", "book.edit_agent"])

    def test_bad_input_is_refused(self):
        too_big = self.url(self.JPEG + b"0" * (3 * 1024 * 1024))
        for refs in ([{"n": 1, "t": 1, "image": "data:image/jpeg;base64,!!!not base64"}],
                     [{"n": 1, "t": 1, "image": self.url(b"just some text, not a picture")}],
                     [{"n": 1, "t": 1, "image": "https://example.com/a.jpg"}],
                     [{"n": 1, "t": 1, "image": too_big}],
                     [{"n": 1, "t": 1, "image": self.url()}, {"n": 1, "t": 2, "image": self.url()}],
                     [{"n": 0, "t": 1, "image": self.url()}], [{"n": 1, "t": -1, "image": self.url()}]):
            r, launch = self.post(refs)
            self.assertIn(r.status_code, (400, 422), refs[0]["image"][:40])
            launch.assert_not_called()
        self.assertEqual(self.post(text="")[0].status_code, 422)
        self.assertEqual(self.post(text="x" * 4001)[0].status_code, 422)
        self.assertFalse((self.video / "edits").exists())

    def test_the_take_of_a_waiting_edit_is_saved_and_the_same_edit_goes_on(self):
        self.post()
        folder = self.video / "edits" / "001"
        url = f"/videos/{self.rid}/edits/001/voice"
        with mock.patch.object(self.edits, "launch") as launch:
            self.assertEqual(self.client.post(url, content=b"ID3take").status_code, 409)   # the edit is not waiting
            (folder / "status.json").write_text(self.json.dumps({"status": "waiting", "step": "waiting for voice", "voice": {"text": "x"}}), encoding="utf-8")
            self.assertEqual(self.client.post(url, content=b"not an mp3").status_code, 422)
            self.assertEqual(self.client.post(f"/videos/{self.rid}/edits/002/voice", content=b"ID3take").status_code, 404)
            self.assertEqual(self.client.post(f"/videos/{self.rid}/edits/..%2F..%2Fx/voice", content=b"ID3take").status_code, 404)
            r = self.client.post(url, content=b"ID3take")
        self.assertEqual(r.status_code, 202, r.text)
        self.assertEqual((folder / "take.mp3").read_bytes(), b"ID3take")
        self.assertEqual(r.json()["status"], "queued")
        launch.assert_called_once_with(self.video.resolve(), "001")

    def test_a_note_while_an_edit_waits_for_the_voice_joins_that_edit_so_one_render_has_every_change(self):
        self.post(text="new hook line")
        folder = self.video / "edits" / "001"
        (folder / "status.json").write_text(self.json.dumps({"status": "waiting", "step": "waiting for voice", "voice": {"text": "x"}}), encoding="utf-8")
        (folder / "words-plan.json").write_text("{}", encoding="utf-8")
        r, launch = self.post([{"n": 1, "t": 3, "image": self.url(self.PNG, "png"), "note": "bigger title"}], text="and a darker sky [1]")
        self.assertFalse((folder / "words-plan.json").exists())                  # the spoken lines are planned again from the whole note
        self.assertEqual(r.status_code, 202, r.text)
        self.assertFalse((self.video / "edits" / "002").exists())                 # no second edit working on the film beside it
        saved = self.json.loads((folder / "request.json").read_text(encoding="utf-8"))
        self.assertIn("new hook line", saved["text"]); self.assertIn("and a darker sky [2]", saved["text"])   # its frame is renumbered
        self.assertEqual([(x["n"], x["image"], x.get("note")) for x in saved["refs"]], [(1, "frame-1.jpg", None), (2, "frame-2.png", "bigger title")])
        self.assertEqual((folder / "frame-2.png").read_bytes(), self.PNG)
        self.assertEqual(self.json.loads((folder / "status.json").read_text(encoding="utf-8"))["status"], "queued")   # it re-plans: the lines to record may change
        launch.assert_called_once_with(self.video.resolve(), "001")
        self.assertEqual(r.json()["id"], "001")

    def test_a_failed_edit_runs_again_in_its_own_folder(self):
        self.post()
        status = self.video / "edits" / "001" / "status.json"
        url = f"/videos/{self.rid}/edits/001/rerun"
        with mock.patch.object(self.edits, "launch") as launch:
            self.assertEqual(self.client.post(url).status_code, 409)              # still queued
            status.write_text(self.json.dumps({"status": "failed", "message": "usage limit"}), encoding="utf-8")
            self.assertEqual(self.client.post(f"/videos/{self.rid}/edits/002/rerun").status_code, 404)
            r = self.client.post(url)
        self.assertEqual((r.status_code, r.json()["status"], r.json()["message"]), (202, "queued", ""))
        launch.assert_called_once_with(self.video.resolve(), "001")

    def test_unknown_run_no_film_running_run_and_busy_edit(self):
        self.assertEqual(self.post(rid="nope")[0].status_code, 404)
        self.assertEqual(self.post(rid="%2E%2E")[0].status_code, 404)
        (self.video / "project" / "timing.json").rename(self.video / "project" / "t.json")
        self.assertEqual(self.post()[0].status_code, 404)
        (self.video / "project" / "t.json").rename(self.video / "project" / "timing.json")
        self.assertEqual(self.post()[0].status_code, 202)
        self.assertEqual(self.post()[0].status_code, 409)          # the first is still queued
        (self.video / "edits" / "001" / "status.json").write_text(self.json.dumps({"status": "done"}), encoding="utf-8")
        self.assertEqual(self.post()[0].status_code, 202)          # and the next one is 002
        self.assertTrue((self.video / "edits" / "002").is_dir())
        (self.video / "edits" / "002" / "status.json").write_text(self.json.dumps({"status": "failed"}), encoding="utf-8")
        api.get_db().query("UPDATE runs SET status = 'running' WHERE id = ?", [self.rid])
        self.assertEqual(self.post()[0].status_code, 409)

    def test_an_edit_quiet_for_two_hours_no_longer_blocks(self):
        self.assertEqual(self.post()[0].status_code, 202)
        status = self.video / "edits" / "001" / "status.json"
        old = status.stat().st_mtime - 3 * 3600                    # killed by a reboot: status.json still says queued
        os.utime(status, (old, old))
        self.assertEqual(self.client.get(f"/videos/{self.rid}/edits").json()["edits"][0]["status"], "failed")
        self.assertEqual(self.post()[0].status_code, 202)

    def test_a_launch_that_fails_leaves_a_failed_edit_not_a_queued_one(self):
        with mock.patch.object(self.edits, "launch", side_effect=OSError("no python")):
            r = self.client.post(f"/videos/{self.rid}/edits", json={"text": "x", "refs": []})
        self.assertEqual((r.status_code, r.json()["status"]), (202, "failed"))
        self.assertEqual(self.post()[0].status_code, 202)

    def test_needs_sign_in(self):
        bare = TestClient(api.app)
        self.assertEqual(bare.post(f"/videos/{self.rid}/edits", json={"text": "x"}).status_code, 401)
        self.assertEqual(bare.get(f"/videos/{self.rid}/edits").status_code, 401)
        self.assertEqual(bare.get(f"/videos/{self.rid}/edits/001/frames/frame-1.jpg").status_code, 401)

    def test_listing_has_the_renders_and_the_edits_newest_first(self):
        self.assertEqual(self.client.get(f"/videos/{self.rid}/edits").json()["edits"], [])
        self.post()
        (self.video / "edits" / "001" / "status.json").write_text(self.json.dumps({"status": "done", "render": "a-draft-edit-001.mp4"}), encoding="utf-8")
        (self.video / "renders" / "a-draft-edit-001.mp4").write_bytes(b"01234567")
        self.post(refs=[])
        got = self.client.get(f"/videos/{self.rid}/edits").json()
        self.assertEqual({r["name"] for r in got["renders"]}, {"a-draft.mp4", "a-draft-edit-001.mp4"})
        self.assertEqual(got["renders"][0]["url"].split("/")[1:4], ["api", "videos", self.rid])
        self.assertEqual([e["id"] for e in got["edits"]], ["002", "001"])
        self.assertEqual(got["edits"][1]["render_url"], f"/api/videos/{self.rid}/renders/a-draft-edit-001.mp4")
        self.assertEqual((got["edits"][0]["status"], got["edits"][0]["render_url"]), ("queued", None))
        self.assertNotIn("data:", self.client.get(f"/videos/{self.rid}/edits").text)

    def test_a_frame_is_served_and_nothing_else(self):
        self.post()
        got = self.client.get(f"/videos/{self.rid}/edits/001/frames/frame-1.jpg")
        self.assertEqual((got.status_code, got.content), (200, self.JPEG))
        (self.video / "edits" / "001" / "request.json.bak").write_text("{}", encoding="utf-8")
        for path in ("001/frames/request.json", "001/frames/frame-1.png", "001/frames/frame-x.jpg", "001/frames/%2E%2E%2Frequest.json", "001/frames/..%5Crequest.json",
                     "%2E%2E/frames/frame-1.jpg", "1/frames/frame-1.jpg", "999/frames/frame-1.jpg"):
            self.assertEqual(self.client.get(f"/videos/{self.rid}/edits/{path}").status_code, 404, path)
        self.assertEqual(self.client.get(f"/videos/%2E%2E/edits/001/frames/frame-1.jpg").status_code, 404)


class DraftTests(unittest.TestCase):
    """The Publish card's text: the model writes it once, edits are kept, deleting the video removes it."""

    def test_generate_edit_and_delete(self):
        import json

        import drafts
        from store import delete_run, upsert_run

        db = SqliteDB()
        upsert_run(db, {"id": "r1", "created": "2026-01-01", "topic": "A film"})
        db.query("INSERT INTO run_videos (run_id, key, length_s, role, script_json, updated) VALUES ('r1', 'master', 60, 'master', ?, 'now')",
                 [json.dumps({"paragraphs": ["पहली पंक्ति"]})])
        prompts = []

        def ask(prompt):
            prompts.append(prompt)
            return json.dumps({"title": "शीर्षक", "description": "विवरण", "tags": ["#sikh", "history"]})

        self.assertEqual(drafts.get(db, "r1"), {})
        self.assertEqual(drafts.generate(db, "r1", ask), {"title": "शीर्षक", "caption": "विवरण", "tags": "sikh, history", "thumb_text": "", "thumb_at": 0})
        self.assertIn("पहली पंक्ति", prompts[0])
        drafts.save(db, "r1", "mine", "my words", "")
        self.assertEqual(drafts.get(db, "r1")["title"], "mine")
        with self.assertRaises(Exception):
            drafts.generate(db, "r1", lambda p: "not json")
        self.assertEqual(drafts.get(db, "r1")["title"], "mine")   # a bad answer keeps the saved text
        delete_run(db, "r1")
        self.assertEqual(drafts.get(db, "r1"), {})


class ThumbnailUploadTests(unittest.TestCase):
    """The official YouTube thumbnail goes up once the video is processed, and a refusal never fails the upload."""

    def test_set_after_processing_only(self):
        import asyncio
        from types import SimpleNamespace as N

        from integrations.models import PublishStatus
        from integrations.youtube.publisher import YouTubePublisher

        sent, state = [], [PublishStatus.PROCESSING]

        class Client:
            async def set_thumbnail(self, token, video_id, jpeg):
                sent.append((video_id, jpeg))
                if video_id == "refused":
                    raise RuntimeError("403")

        class Assets:
            async def describe(self, user, asset):
                return N(size_bytes=3)

            async def read(self, user, asset, offset, length):
                return b"jpg"

        async def status_of(token, video_id):
            return N(status=state[0])

        publisher = YouTubePublisher(Client(), Assets())
        publisher._status_of = status_of
        checkpoint = {"thumb": ["u", "r/film-thumb-upload.jpg"]}
        asyncio.run(publisher._status(None, "v", checkpoint))
        self.assertEqual(sent, [])
        state[0] = PublishStatus.PUBLISHED
        asyncio.run(publisher._status(None, "v", checkpoint))
        self.assertEqual(sent, [("v", b"jpg")])
        with self.assertLogs("integrations.youtube.publisher", "WARNING"):
            self.assertIs(asyncio.run(publisher._status(None, "refused", checkpoint)).status, PublishStatus.PUBLISHED)
        asyncio.run(publisher._status(None, "plain", {}))
        self.assertEqual(len(sent), 2)


class VoiceTests(unittest.TestCase):
    """The ElevenLabs step: the text with each line's time, and the take uploaded back."""

    def setUp(self):
        import tempfile
        self.tmp = tempfile.TemporaryDirectory()
        self.env = mock.patch.dict(os.environ, {"VP_PIPELINE_DIR": self.tmp.name})
        self.env.start()
        api.set_db(SqliteDB())
        auth.ensure_default_admin(api.get_db())
        self.client = TestClient(api.app)
        token = self.client.post("/auth/login", json={"email": auth.DEFAULT_EMAIL, "password": auth.DEFAULT_PASSWORD}).json()["token"]
        self.client.headers["Authorization"] = f"Bearer {token}"
        self.rid = self.client.post("/videos", json={"topic": "Panj Pyare", "references": [], "platforms": ["YouTube Shorts"], "platform_lengths": {"YouTube Shorts": 58},
                                                     "voice": "scratch", "model": "sonnet"}).json()["id"]
        self.run = Path(self.tmp.name) / "runs" / self.rid
        (self.run / "video" / "narration").mkdir(parents=True)
        (self.run / "video" / "project").mkdir()
        (self.run / "video" / "narration" / "lines.json").write_text(json.dumps({"lines": [{"id": "n01_hook", "text": "पहला"}, {"id": "n02_a", "text": "दूसरा।"}]}), encoding="utf-8")
        (self.run / "video" / "project" / "timing.json").write_text(json.dumps({"VOICE": [{"id": "n01_hook", "start": 0.3, "len": 4.04}, {"id": "n02_a", "start": 5.0, "len": 6.0}]}), encoding="utf-8")

    def tearDown(self):
        self.env.stop()
        api.set_db(None)
        self.tmp.cleanup()

    def test_the_text_to_paste_and_each_lines_time(self):
        got = self.client.get(f"/videos/{self.rid}/voice").json()
        self.assertEqual(got["text"], "पहला\n\nदूसरा।\n")
        self.assertEqual([(l["id"], l["start"], l["end"]) for l in got["lines"]], [("n01_hook", 0.3, 4.3), ("n02_a", 5.0, 11.0)])
        self.assertFalse(got["take"])
        self.assertEqual(self.client.get("/videos/nope/voice").status_code, 404)

    def test_a_take_is_saved_and_the_run_carries_on(self):
        with mock.patch.object(api.pipeline, "continue_run") as go:
            r = self.client.post(f"/videos/{self.rid}/voice", content=b"ID3" + b"0" * 100, headers={"content-type": "audio/mpeg", "x-filename": "Nadir%20take.mp3"})
        self.assertEqual(r.status_code, 202, r.text)
        go.assert_not_called()                                      # the user clicks Continue
        self.assertEqual((self.run / "voice" / "take.mp3").read_bytes(), b"ID3" + b"0" * 100)
        got = self.client.get(f"/videos/{self.rid}/voice").json()
        self.assertEqual((got["take"], got["take_name"], got["take_size"]), (True, "Nadir take.mp3", 103))

    def test_bad_takes_and_busy_runs_are_refused(self):
        with mock.patch.object(api.pipeline, "continue_run") as go:
            for body in (b"", b"not an mp3 at all"):
                self.assertEqual(self.client.post(f"/videos/{self.rid}/voice", content=body).status_code, 422)
            api.get_db().query("UPDATE runs SET status = 'running' WHERE id = ?", [self.rid])
            self.assertEqual(self.client.post(f"/videos/{self.rid}/voice", content=b"ID3xx").status_code, 409)
        go.assert_not_called()
        self.assertFalse((self.run / "voice" / "take.mp3").exists())
        self.assertEqual(TestClient(api.app).post(f"/videos/{self.rid}/voice", content=b"ID3xx").status_code, 401)


class AssetTests(unittest.TestCase):
    """The Library page: the kit's drawings grouped by card, each with its sheet as the preview."""

    def setUp(self):
        api.set_db(SqliteDB())
        auth.ensure_default_admin(api.get_db())
        self.client = TestClient(api.app)
        token = self.client.post("/auth/login", json={"email": auth.DEFAULT_EMAIL, "password": auth.DEFAULT_PASSWORD}).json()["token"]
        self.client.headers["Authorization"] = f"Bearer {token}"

    def tearDown(self):
        api.set_db(None)

    def test_the_library_lists_the_kit_by_group_with_previews(self):
        got = self.client.get("/assets").json()["groups"]
        by = {g["id"]: g for g in got}
        self.assertIn("soldiers", by)
        self.assertIn("characters", by)
        ghazi = next(b for b in by["soldiers"]["blocks"] if b["id"] == "ghazi")
        self.assertEqual((ghazi["where"], ghazi["preview"]), ("kit/soldiers/afghan/index.mjs", "/api/assets/ghazi/preview"))
        self.assertEqual(sum(len(g["blocks"]) for g in got), len(json.loads((Path(__file__).resolve().parents[1] / "kit" / "blocks.json").read_text(encoding="utf-8"))["blocks"]))

    def test_sync_takes_only_ids_it_listed_and_needs_a_login(self):
        listed = json.dumps([{"id": "r:new/a.mjs:camel", "name": "camel", "video": "r", "category": "animals", "state": "new", "reason": "", "still": None},
                             {"id": "r:new/a.mjs:dog", "name": "dog", "video": "r", "category": "animals", "state": "blocked", "reason": "test fails", "still": None}])
        with mock.patch.object(api.assets.subprocess, "run", return_value=mock.Mock(returncode=0, stdout=listed)):
            items = self.client.get("/assets/pending").json()["items"]
        self.assertEqual([(i["name"], i["preview"], "still" in i) for i in items], [("camel", None, False), ("dog", None, False)])
        with mock.patch.object(api.assets.subprocess, "Popen") as popen:
            for bad in ([], ["r:new/a.mjs:dog"], ["../x"]):
                self.assertEqual(self.client.post("/assets/sync", json={"ids": bad}).status_code, 422, bad)
            popen.assert_not_called()
            self.assertEqual(self.client.post("/assets/sync", json={"ids": ["r:new/a.mjs:camel"]}).status_code, 202)
            self.assertEqual(popen.call_args[0][0][-2:], ["add", "r:new/a.mjs:camel"])
        api.assets._job = None
        self.assertEqual(self.client.get("/assets/pending/preview?id=nope").status_code, 404)
        self.assertEqual(TestClient(api.app).get("/assets/pending").status_code, 401)
        self.assertEqual(TestClient(api.app).post("/assets/sync", json={"ids": []}).status_code, 401)

    def test_a_preview_is_served_and_nothing_else(self):
        r = self.client.get("/assets/ghazi/preview")
        self.assertEqual((r.status_code, r.headers["content-type"]), (200, "image/jpeg"))
        for bad in ("nope", "..%2F..%2Fapi%2Fapp.py", "%2E%2E"):
            self.assertEqual(self.client.get(f"/assets/{bad}/preview").status_code, 404, bad)
        self.assertEqual(TestClient(api.app).get("/assets").status_code, 401)
        self.assertEqual(TestClient(api.app).get("/assets/ghazi/preview").status_code, 401)


class SocialHostTests(unittest.TestCase):
    """The glue between the publishing module (api/integrations) and this app: who is signed in, and which files it may upload."""

    def setUp(self):
        import base64
        import tempfile

        import social_host

        self.host = social_host
        self.tmp = tempfile.TemporaryDirectory()
        self.env = mock.patch.dict(os.environ, {
            "VP_PIPELINE_DIR": self.tmp.name, "SQLITE_PATH": str(Path(self.tmp.name) / "data" / "publishing.db"),
            "ALLOWED_MEDIA_HOSTS": "media.example.com", "FRONTEND_CALLBACK_URL": "http://localhost:3000/dashboard/connections",
            "TOKEN_ENCRYPTION_KEYS": "1:" + base64.b64encode(b"k" * 32).decode(), "TOKEN_ENCRYPTION_ACTIVE_VERSION": "1",
            "SOCIAL_MEDIA_BASE_URL": ""})
        self.env.start()
        self.no_env_file = mock.patch.object(social_host, "ENV_FILE", Path(self.tmp.name) / "missing.env")
        self.no_env_file.start()
        self.renders = Path(self.tmp.name) / "runs" / "r1" / "video" / "renders"
        self.renders.mkdir(parents=True)
        (self.renders / "film.mp4").write_bytes(b"0123456789")
        (self.renders.parent / "secret.json").write_text("{}", encoding="utf-8")
        api.set_db(SqliteDB())
        auth.ensure_default_admin(api.get_db())

    def tearDown(self):
        self.no_env_file.stop()
        self.env.stop()
        api.set_db(None)
        self.tmp.cleanup()

    def run_async(self, coro):
        import asyncio

        return asyncio.run(coro)

    def test_assets_are_renders_only(self):
        from integrations.errors import ConfigurationError, ResourceNotFound

        assets = self.host.RenderAssets()
        self.assertEqual(self.run_async(assets.describe("channel", "r1/film.mp4")).size_bytes, 10)
        self.assertEqual(self.run_async(assets.read("channel", "r1/film.mp4", 2, 3)), b"234")
        for bad in ("r1/../secret.json", "r1/nope.mp4", "r1", "../r1/film.mp4", "/film.mp4", "r1/"):
            with self.assertRaises(ResourceNotFound, msg=bad):
                self.run_async(assets.describe("channel", bad))
        with self.assertRaises(ResourceNotFound):
            self.run_async(assets.describe("someone-else", "r1/film.mp4"))
        with self.assertRaises(ConfigurationError):   # Instagram stays off until there is a public address
            self.run_async(assets.public_url("channel", "r1/film.mp4"))
        with mock.patch.dict(os.environ, {"SOCIAL_MEDIA_BASE_URL": "https://media.example.com/renders/"}):
            self.assertEqual(self.run_async(assets.public_url("channel", "r1/film.mp4")), "https://media.example.com/renders/r1/film.mp4")

    def test_routes_need_a_panel_login(self):
        from integrations.api.app import create_app

        social = TestClient(create_app(self.host.container(api.get_db)))
        self.assertEqual(social.get("/api/integrations").status_code, 401)
        self.assertEqual(social.get("/api/integrations", headers={"Authorization": "Bearer forged"}).status_code, 401)
        token = auth.make_token(auth.find_user_by_email(api.get_db(), auth.DEFAULT_EMAIL)["id"])
        got = social.get("/api/integrations", headers={"Authorization": f"Bearer {token}"})
        self.assertEqual(got.status_code, 200)
        self.assertIn("youtube", json.dumps(got.json()))
        gone = auth.make_token(999)   # a valid signature for a user that does not exist
        self.assertEqual(social.get("/api/social-accounts", headers={"Authorization": f"Bearer {gone}"}).status_code, 401)


class HttpTests(unittest.TestCase):
    def setUp(self):
        api.set_db(SqliteDB())
        auth.ensure_default_admin(api.get_db())
        self.client = TestClient(api.app)
        token = self.client.post("/auth/login", json={"email": auth.DEFAULT_EMAIL, "password": auth.DEFAULT_PASSWORD}).json()["token"]
        self.client.headers["Authorization"] = f"Bearer {token}"

    def tearDown(self):
        api.set_db(None)

    def test_health(self):
        r = self.client.get("/health")
        self.assertEqual(r.status_code, 200)
        self.assertTrue(r.json()["ok"])

    def test_delete_video(self):
        brief = build_brief(topic="Gone", references=[], platform="YouTube Shorts", voice="scratch", length_s=60, run_id="del1")
        upsert_run(api.get_db(), brief)
        self.assertEqual(self.client.get("/videos/del1").status_code, 200)
        self.assertEqual(self.client.delete("/videos/del1").status_code, 200)
        self.assertEqual(self.client.get("/videos/del1").status_code, 404)
        self.assertEqual(api.get_db().query("SELECT COUNT(*) AS n FROM events WHERE run_id = 'del1'")[0]["n"], 0)
        self.assertEqual(self.client.delete("/videos/del1").status_code, 404)

    def test_cannot_delete_a_running_video(self):
        brief = build_brief(topic="Busy", references=[], platform="YouTube Shorts", voice="scratch", length_s=60, run_id="del2")
        upsert_run(api.get_db(), brief)
        api.get_db().query("UPDATE runs SET status = 'running' WHERE id = 'del2'")
        self.assertEqual(self.client.delete("/videos/del2").status_code, 409)
        self.assertEqual(self.client.get("/videos/del2").status_code, 200)

    def test_create_and_fetch_video(self):
        r = self.client.post(
            "/videos",
            json={
                "topic": "अकाली फूला सिंह",
                "references": "https://a.example",
                "minutes": 2,
                "seconds": 30,
                "platform": "YouTube Shorts",
                "voice": "ElevenLabs Maahir",
            },
        )
        self.assertEqual(r.status_code, 201, r.text)
        body = r.json()
        self.assertEqual(body["topic"], "अकाली फूला सिंह")
        self.assertEqual(body["length_s"], 150)
        self.assertEqual(body["platform"], "YouTube Shorts")
        self.assertEqual(body["voice"], "elevenlabs")
        rid = body["id"]
        listed = self.client.get("/videos").json()
        self.assertEqual(listed[0]["id"], rid)
        detail = self.client.get(f"/videos/{rid}").json()
        self.assertEqual(detail["sources"], [])
        self.assertEqual(detail["events"][0]["stage"], "brief saved")

    def test_requires_login(self):
        anon = TestClient(api.app)
        self.assertEqual(anon.get("/videos").status_code, 401)
        self.assertEqual(anon.get("/videos", headers={"Authorization": "Bearer junk"}).status_code, 401)
        self.assertEqual(anon.get("/health").status_code, 200)

    def test_login(self):
        anon = TestClient(api.app)
        bad = anon.post("/auth/login", json={"email": auth.DEFAULT_EMAIL, "password": "nope"})
        self.assertEqual(bad.status_code, 401)
        me = self.client.get("/auth/me").json()
        self.assertEqual(me["email"], auth.DEFAULT_EMAIL)
        self.assertNotIn("password_hash", me)

    def test_seed_admin_is_idempotent(self):
        self.assertFalse(auth.ensure_default_admin(api.get_db()))
        self.assertEqual(len(api.get_db().query("SELECT id FROM users")), 1)

    def test_upsert_user_reset(self):
        db = api.get_db()
        self.assertEqual(auth.upsert_user(db, "new@x.com", "pw-one"), "created")
        self.assertEqual(auth.upsert_user(db, "new@x.com", "pw-two"), "exists")
        row = auth.find_user_by_email(db, "new@x.com")
        self.assertTrue(auth.verify_password("pw-one", row["password_hash"]))
        self.assertEqual(auth.upsert_user(db, "NEW@x.com", "pw-two", reset=True), "reset")
        row = auth.find_user_by_email(db, "new@x.com")
        self.assertTrue(auth.verify_password("pw-two", row["password_hash"]))

    def test_expired_token_rejected(self):
        self.assertIsNone(auth.read_token(auth.make_token(1, ttl_s=-5)))

    def test_multiple_platforms(self):
        r = self.client.post(
            "/videos",
            json={"topic": "Nalwa", "minutes": 2, "platforms": ["YouTube Shorts", "Instagram Reel", "LinkedIn", "Nope"], "voice": "elevenlabs"},
        )
        self.assertEqual(r.status_code, 201, r.text)
        body = r.json()
        self.assertEqual(body["platforms"], ["YouTube Shorts", "Instagram Reel", "LinkedIn"])
        self.assertEqual(body["platform"], "YouTube Shorts")
        self.assertFalse(any("different shapes" in w for w in body["warnings"]))  # each shape is rendered on its own now
        self.assertEqual(body["summary"], "This makes 1 video: 2:00 (YouTube Shorts, Instagram Reel, LinkedIn)")
        self.assertEqual([(r["ratio"], r["platforms"]) for r in body["videos"][0]["renders"]],
                         [("9:16", ["YouTube Shorts", "Instagram Reel"]), ("16:9", ["LinkedIn"])])
        self.assertTrue(any("not recognised" in w for w in body["warnings"]))
        self.assertEqual(self.client.get(f"/videos/{body['id']}").json()["platforms"], body["platforms"])

    def test_length_per_platform(self):
        r = self.client.post(
            "/videos",
            json={
                "topic": "Nalwa",
                "platforms": ["YouTube Shorts", "YouTube landscape"],
                "platform_lengths": {"YouTube Shorts": 58, "YouTube landscape": 600},
                "voice": "elevenlabs",
            },
        )
        body = r.json()
        self.assertEqual(body["platform_lengths"], {"YouTube Shorts": 58, "YouTube landscape": 600})
        self.assertEqual(body["length_s"], 58)
        self.assertEqual(body["summary"], "This makes 2 videos: 10:00 (YouTube landscape) and 0:58 (YouTube Shorts)")
        self.assertFalse(any("makes 2 videos" in w for w in body["warnings"]))
        self.assertFalse(any("must be" in w for w in body["warnings"]))
        again = self.client.get(f"/videos/{body['id']}").json()
        self.assertEqual(again["platform_lengths"]["YouTube landscape"], 600)
        long_short = self.client.post(
            "/videos", json={"topic": "x", "platforms": ["YouTube Shorts"], "platform_lengths": {"YouTube Shorts": 300}, "voice": "scratch"}
        ).json()
        self.assertTrue(any("must be 179" in w for w in long_short["warnings"]))

    def test_models_status_lists_what_is_on_the_machine_and_what_to_download(self):
        import json as _json
        import tempfile
        import threading
        from http.server import BaseHTTPRequestHandler, HTTPServer

        import models

        class Ollama(BaseHTTPRequestHandler):
            def do_GET(self):
                self.send_response(200)
                self.end_headers()
                self.wfile.write(_json.dumps({"models": [{"name": "qwen3.5-9b:q4_k_m"}]}).encode())

            def do_POST(self):
                self.rfile.read(int(self.headers["Content-Length"]))   # unread, Windows may reset the connection
                self.send_response(200)
                self.end_headers()
                self.wfile.write(_json.dumps({"capabilities": ["completion", "vision"]}).encode())

            def log_message(self, *a):
                pass

        server = HTTPServer(("127.0.0.1", 0), Ollama)
        threading.Thread(target=server.serve_forever, daemon=True).start()
        hf = Path(tempfile.mkdtemp())
        (hf / "hub" / "models--Systran--faster-whisper-large-v3" / "snapshots" / "abc").mkdir(parents=True)
        (hf / "hub" / "models--Systran--faster-whisper-large-v3" / "snapshots" / "abc" / "model.bin").write_bytes(b"x")
        try:
            env = {"OLLAMA_URL": f"http://127.0.0.1:{server.server_port}", "HF_HOME": str(hf), "VP_VISION_OLLAMA": "qwen3-vl:8b"}
            r = models.check(env=env, conf={})
            got = {m["id"]: (m["status"], m.get("sees_images")) for m in r["models"]}
            self.assertEqual(got, {"vision": ("missing", None), "whisper": ("available", None), "omnivoice": ("missing", None)})
            self.assertEqual(next(m["get"] for m in r["models"] if m["id"] == "vision"), "ollama pull qwen3-vl:8b")
            self.assertEqual(next(m["get"] for m in r["models"] if m["id"] == "omnivoice"), f'hf download k2-fsa/OmniVoice --cache-dir "{(hf / "hub").as_posix()}"')   # into the cache the pipeline reads
            row = models.check(env={**env, "VP_VISION_OLLAMA": "1"}, conf={})["models"][0]      # 1: the default model
            self.assertEqual((row["id"], row["model"], row["status"], row["sees_images"]), ("vision", "qwen3.5-9b:q4_k_m", "available", True))
        finally:
            server.shutdown()
            server.server_close()
        down = models.check(env={"OLLAMA_URL": "http://127.0.0.1:9", "HF_HOME": str(hf), "VP_VISION_OLLAMA": "1"}, conf={})
        self.assertFalse(down["ollama"]["connected"])
        self.assertEqual(down["models"][0]["status"], "unknown")
        self.assertEqual(TestClient(api.app).get("/models/status").status_code, 401)

    def test_n8n_status(self):
        import os
        import threading
        from http.server import BaseHTTPRequestHandler, HTTPServer

        class Ok(BaseHTTPRequestHandler):
            def do_GET(self):
                self.send_response(200)
                self.end_headers()
                self.wfile.write(b'{"status":"ok"}')

            def log_message(self, *a):
                pass

        server = HTTPServer(("127.0.0.1", 0), Ok)
        threading.Thread(target=server.handle_request, daemon=True).start()
        old = os.environ.get("N8N_URL")
        try:
            os.environ["N8N_URL"] = f"http://127.0.0.1:{server.server_port}"
            up = self.client.get("/n8n/status").json()
            self.assertTrue(up["connected"])
            server.server_close()
            os.environ["N8N_URL"] = "http://127.0.0.1:9"
            down = self.client.get("/n8n/status").json()
            self.assertFalse(down["connected"])
            self.assertIn("no answer", down["detail"])
            self.assertEqual(TestClient(api.app).get("/n8n/status").status_code, 401)
        finally:
            if old is None:
                os.environ.pop("N8N_URL", None)
            else:
                os.environ["N8N_URL"] = old

    def _seed_run(self):
        """A run with what the real pipeline would have saved in D1: steps, a master script, a cut and the research."""
        body = {"topic": "Nalwa", "platforms": ["YouTube landscape", "Instagram Reel"], "voice": "scratch",
                "platform_lengths": {"YouTube landscape": 1800, "Instagram Reel": 120}}
        rid = self.client.post("/videos", json=body).json()["id"]
        db = api.get_db()
        db.query("INSERT INTO run_steps (run_id, n, key, label, blurb, status, note, items_json, started, finished) VALUES (?,?,?,?,?,?,?,?,?,?)",
                 [rid, 1, "research", "Research", "", "done", "", '[{"label": "Read 6 sources"}]', "2026-12-09T10:00:00", "2026-12-09T10:02:00"])
        db.query("INSERT INTO run_steps (run_id, n, key, label, blurb, status, note, items_json, started, finished) VALUES (?,?,?,?,?,?,?,?,?,?)",
                 [rid, 2, "script", "Script", "", "waiting", "", "[]", "2026-12-09T10:02:00", None])
        script = {"hooks": [{"kind": "question", "text": "Who was he?"}], "pick": 0, "paragraphs": ["One two three.", "Four five."]}
        for key, length, role in (("1800", 1800, "master"), ("120", 120, "cut")):
            db.query("INSERT INTO run_videos (run_id, key, length_s, role, platforms_json, script_json, approved, status, updated) VALUES (?,?,?,?,?,?,?,?,?)",
                     [rid, key, length, role, "[]", __import__("json").dumps(script), 0, "drafted", "2026-12-09T10:03:00"])
        db.query("INSERT INTO run_research (run_id, dossier, length_s, open_questions_json, created) VALUES (?,?,?,?,?)", [rid, "The dossier.", 1800, '["Which year?"]', "2026-12-09T10:01:00"])
        return rid

    def test_the_page_shows_what_is_saved_in_d1_and_nothing_made_up(self):
        rid = self._seed_run()
        snap = self.client.get(f"/videos/{rid}/pipeline").json()
        self.assertFalse(snap["connected"])
        self.assertNotIn("simulated", snap)
        self.assertEqual([(s["key"], s["status"]) for s in snap["steps"]], [("research", "done"), ("script", "waiting")])
        self.assertEqual(snap["steps"][0]["seconds"], 120)
        self.assertEqual(snap["steps"][0]["items"], [{"label": "Read 6 sources"}])
        self.assertEqual(snap["summary"], "This makes 2 videos: 30:00 (YouTube landscape) and 2:00 (Instagram Reel)")
        self.assertEqual([(v["key"], v["status"]) for v in snap["videos"]], [("1800", "drafted"), ("120", "drafted")])
        self.assertFalse(snap["can_continue"])

    def test_a_run_nothing_has_touched_has_no_steps(self):
        rid = self.client.post("/videos", json={"topic": "x", "platform": "YouTube Shorts", "voice": "scratch"}).json()["id"]
        snap = self.client.get(f"/videos/{rid}/pipeline").json()
        self.assertEqual(snap["steps"], [])
        self.assertEqual(snap["status"], "ok")

    def test_scripts_and_research_are_read_from_d1(self):
        rid = self._seed_run()
        master = self.client.get(f"/videos/{rid}/script").json()
        self.assertEqual((master["video"], master["role"], master["editable"], master["approved"]), ("1800", "master", False, False))
        self.assertEqual(master["words"], 8)
        self.assertEqual(self.client.get(f"/videos/{rid}/script", params={"video": "120"}).json()["role"], "cut")
        self.assertEqual(self.client.get(f"/videos/{rid}/script", params={"video": "999"}).status_code, 404)
        research = self.client.get(f"/videos/{rid}/research").json()
        self.assertEqual((research["dossier"], research["open_questions"]), ("The dossier.", ["Which year?"]))
        empty = self.client.post("/videos", json={"topic": "y", "platform": "YouTube Shorts", "voice": "scratch"}).json()["id"]
        self.assertEqual(self.client.get(f"/videos/{empty}/script").status_code, 404)
        self.assertEqual(self.client.get(f"/videos/{empty}/research").status_code, 404)

    def test_starting_stopping_and_approving_say_the_pipeline_is_not_connected(self):
        rid = self._seed_run()
        for call in (self.client.post(f"/videos/{rid}/start"), self.client.post(f"/videos/{rid}/continue"), self.client.post(f"/videos/{rid}/kill"),
                     self.client.post(f"/videos/{rid}/approve", json={})):
            self.assertEqual(call.status_code, 503, call.text)
            self.assertEqual(call.json()["detail"], "the pipeline is not connected yet")
        self.assertEqual(self.client.get(f"/videos/{rid}").json()["status"], "ok")   # and nothing was changed

    def test_videos_are_grouped_by_length(self):
        run = {"platforms": ["YouTube landscape", "Instagram Reel", "YouTube Shorts"],
               "platform_lengths": {"YouTube landscape": 1800, "Instagram Reel": 120, "YouTube Shorts": 120}}
        vids = videos_for(run)
        self.assertEqual([(v["length_s"], v["role"]) for v in vids], [(1800, "master"), (120, "cut")])
        self.assertEqual(vids[1]["platforms"], ["Instagram Reel", "YouTube Shorts"])  # same length: one video
        same = videos_for({"platforms": ["YouTube Shorts", "Instagram Reel"], "platform_lengths": {"YouTube Shorts": 58, "Instagram Reel": 58}})
        self.assertEqual(len(same), 1)
        self.assertEqual([(r["ratio"], r["platforms"]) for r in same[0]["renders"]], [("9:16", ["YouTube Shorts", "Instagram Reel"])])

    def test_pipeline_404_and_auth(self):
        self.assertEqual(self.client.get("/videos/nope/pipeline").status_code, 404)
        self.assertEqual(self.client.post("/videos/nope/start").status_code, 404)
        self.assertEqual(self.client.post("/videos/nope/continue").status_code, 404)
        self.assertEqual(self.client.post("/videos/nope/kill").status_code, 404)
        self.assertEqual(TestClient(api.app).post("/videos/x/kill").status_code, 401)

    def test_missing_video_404(self):
        r = self.client.get("/videos/nope")
        self.assertEqual(r.status_code, 404)

    def test_library_404(self):
        r = self.client.get("/library/nope")
        self.assertEqual(r.status_code, 404)

class FakePlatforms:
    """Stands in for posts._request: 30 YouTube videos and 20 Instagram posts, served a few at a time like the real thing."""
    YT_PAGE, IG_PAGE = 7, 5

    def __init__(self):
        self.calls: list[str] = []
        self.youtube_login_fails = False
        self.instagram_fails = False
        self.youtube_fails_from_page = None  # playlist page number (1 = first) where YouTube starts failing
        self.garbage = False
        base = datetime(2026, 12, 1, tzinfo=timezone.utc)
        self.yt = []
        for i in range(30):
            when = base - timedelta(days=2 * i)
            self.yt.append({
                "id": f"y{i:02d}",
                "snippet": {"title": f"Zorawar Singh part {i}" if i % 5 == 0 else f"Video {i}",
                            "publishedAt": when.isoformat().replace("+00:00", "Z"),
                            "thumbnails": {"high": {"url": f"https://img.example/y{i}.jpg"}}},
                "statistics": {"viewCount": str((i * 37) % 101 * 10 + 1), "likeCount": str((i * 11) % 53), "commentCount": str((i * 7) % 29)},
                "contentDetails": {"duration": "PT45S" if i % 2 == 0 else "PT10M5S"},
            })
        self.yt[3]["statistics"].pop("likeCount")  # a channel can hide likes
        self.yt[4]["contentDetails"]["duration"] = "PT3M"  # exactly 180 s is still a short
        self.yt[6]["contentDetails"]["duration"] = "PT3M1S"
        self.ig = []
        kinds = [("VIDEO", "REELS"), ("IMAGE", "FEED"), ("CAROUSEL_ALBUM", "FEED")]
        for i in range(20):
            when = base + timedelta(hours=12) - timedelta(days=2 * i)
            media_type, product = kinds[i % 3]
            m = {
                "id": f"m{i:02d}", "media_type": media_type, "media_product_type": product,
                "permalink": f"https://www.instagram.com/p/m{i:02d}/", "timestamp": when.strftime("%Y-%m-%dT%H:%M:%S+0000"),
                "caption": f"Post {i}\nHari Singh Nalwa in the second line" if i % 4 == 0 else f"Post {i}",
                "like_count": (i * 13) % 47, "comments_count": (i * 5) % 17,
            }
            m["thumbnail_url" if media_type == "VIDEO" else "media_url"] = f"https://img.example/m{i}.jpg"
            self.ig.append(m)

    def __call__(self, url, data=None, headers=None, timeout=5.0):
        self.calls.append(url)
        parsed = urllib.parse.urlparse(url)
        query = {k: v[0] for k, v in urllib.parse.parse_qs(parsed.query).items()}
        if self.garbage:
            return {"access_token": "t", "data": [{"oops": 1}]}
        if url.startswith(posts.TOKEN_URL):
            if self.youtube_login_fails:
                raise RuntimeError("Token has been expired or revoked.")
            return {"access_token": "tok", "expires_in": 3600}
        if parsed.path.endswith("/channels"):
            return {"items": [{"contentDetails": {"relatedPlaylists": {"uploads": "UU1"}}}]}
        if parsed.path.endswith("/playlistItems"):
            start = int(query.get("pageToken", 0))
            if self.youtube_fails_from_page and start // self.YT_PAGE + 1 >= self.youtube_fails_from_page:
                raise RuntimeError("Backend error")
            chunk = self.yt[start:start + self.YT_PAGE]
            out = {"items": [{"contentDetails": {"videoId": v["id"]}} for v in chunk]}
            if start + self.YT_PAGE < len(self.yt):
                out["nextPageToken"] = str(start + self.YT_PAGE)
            return out
        if parsed.path.endswith("/videos"):
            wanted = query["id"].split(",")
            return {"items": [v for v in self.yt if v["id"] in wanted]}
        if parsed.path.endswith("/media"):
            if self.instagram_fails:
                raise RuntimeError("Error validating access token: Session has expired")
            start = int(query.get("after", 0))
            out = {"data": self.ig[start:start + self.IG_PAGE]}
            if start + self.IG_PAGE < len(self.ig):
                out["paging"] = {"cursors": {"after": str(start + self.IG_PAGE)}, "next": "https://graph.example/next"}
            return out
        raise AssertionError(f"unexpected call {url}")


class PostsTests(unittest.TestCase):
    def setUp(self):
        api.set_db(SqliteDB())
        auth.ensure_default_admin(api.get_db())
        self.client = TestClient(api.app)
        token = self.client.post("/auth/login", json={"email": auth.DEFAULT_EMAIL, "password": auth.DEFAULT_PASSWORD}).json()["token"]
        self.client.headers["Authorization"] = f"Bearer {token}"
        self.fake = FakePlatforms()
        patches = [
            mock.patch.object(posts, "_request", self.fake),
            mock.patch.dict(os.environ, {"YT_CLIENT_ID": "a", "YT_CLIENT_SECRET": "b", "YT_REFRESH_TOKEN": "c", "IG_ACCESS_TOKEN": "d", "IG_USER_ID": "9"}),
        ]
        for p in patches:
            p.start()
            self.addCleanup(p.stop)
        posts.reset_cache()
        self.addCleanup(posts.reset_cache)
        self.addCleanup(api.set_db, None)

    def get(self, **params):
        r = self.client.get("/posts", params=params)
        self.assertEqual(r.status_code, 200, r.text)
        return r.json()

    def everything(self, **params):
        """Follow the cursor to the end."""
        items, cursor = [], None
        for _ in range(40):
            got = self.get(**params, **({"cursor": cursor} if cursor else {}))
            items += got["items"]
            cursor = got["next_cursor"]
            if not cursor:
                return items
        self.fail("the cursor never ran out")

    def test_youtube_alone(self):
        got = self.get(platform="youtube")
        self.assertEqual(got["errors"], {})
        self.assertEqual(len(got["items"]), 12)
        self.assertTrue(got["next_cursor"])
        first, third = got["items"][0], got["items"][3]
        self.assertEqual(first, {
            "platform": "youtube", "id": "y00", "type": "short", "title": "Zorawar Singh part 0",
            "thumbnail": "https://img.example/y0.jpg", "url": "https://www.youtube.com/shorts/y00",
            "posted_at": "2026-12-01T00:00:00+00:00", "views": 1, "likes": 0, "comments": 0,
        })
        self.assertEqual(got["items"][1]["type"], "video")
        self.assertEqual(got["items"][1]["url"], "https://www.youtube.com/watch?v=y01")
        self.assertNotIn("likes", third)  # hidden by the channel, so left out
        self.assertEqual(got["items"][4]["type"], "short")  # 180 s
        self.assertEqual(got["items"][6]["type"], "video")  # 181 s
        self.assertFalse(any("/search" in c for c in self.fake.calls))
        self.assertFalse(any(c.startswith(posts.GRAPH) for c in self.fake.calls))

    def test_instagram_alone(self):
        got = self.get(platform="instagram")
        self.assertEqual(got["errors"], {})
        self.assertEqual([i["type"] for i in got["items"][:3]], ["reel", "photo", "carousel"])
        first = got["items"][0]
        self.assertEqual(first["title"], "Post 0")  # first line of the caption
        self.assertEqual((first["likes"], first["comments"]), (0, 0))
        self.assertEqual(first["thumbnail"], "https://img.example/m0.jpg")
        self.assertEqual(first["url"], "https://www.instagram.com/p/m00/")
        self.assertEqual(first["posted_at"], "2026-12-01T12:00:00+00:00")
        self.assertTrue(all("views" not in i for i in got["items"]))
        self.assertIn("fields=", self.fake.calls[0])
        self.assertNotIn("views", self.fake.calls[0].split("fields=")[1].split("&")[0])

    def test_not_set_up(self):
        import social_host
        nothing = RuntimeError("not connected")  # no old-style keys and nothing on the Connections page
        with mock.patch.dict(os.environ, {}, clear=True), mock.patch.object(social_host, "youtube_login", side_effect=nothing), \
                mock.patch.object(social_host, "instagram_login", side_effect=nothing):
            got = self.get()
        self.assertEqual(got["items"], [])
        self.assertIn("Connections", got["errors"]["youtube"])
        self.assertIn("Connections", got["errors"]["instagram"])
        self.assertIsNone(got["next_cursor"])
        self.assertEqual(self.fake.calls, [])
        with mock.patch.dict(os.environ, {k: "x" for k in ("YT_CLIENT_ID", "YT_CLIENT_SECRET", "YT_REFRESH_TOKEN")}, clear=True), \
                mock.patch.object(social_host, "instagram_login", side_effect=nothing):
            got = self.get(platform="all")
        self.assertEqual(list(got["errors"]), ["instagram"])  # only the one that is missing
        self.assertTrue(got["items"])

    def test_expired_tokens(self):
        self.fake.youtube_login_fails = True
        got = self.get(platform="youtube")
        self.assertEqual(got["items"], [])
        self.assertIn("expired or revoked", got["errors"]["youtube"])
        self.fake.instagram_fails = True
        got = self.get(platform="instagram")
        self.assertEqual(got["items"], [])
        self.assertIn("expired", got["errors"]["instagram"])

    def test_one_platform_fails_other_still_shows(self):
        self.fake.instagram_fails = True
        got = self.get()
        self.assertEqual(len(got["items"]), 12)
        self.assertTrue(all(i["platform"] == "youtube" for i in got["items"]))
        self.assertEqual(list(got["errors"]), ["instagram"])
        posts.reset_cache()
        self.fake.instagram_fails, self.fake.youtube_login_fails = False, True
        got = self.get(sort="most_likes")
        self.assertTrue(all(i["platform"] == "instagram" for i in got["items"]))
        self.assertEqual(list(got["errors"]), ["youtube"])

    def test_platform_stops_answering_part_way(self):
        self.fake.youtube_fails_from_page = 2
        got = self.get(platform="youtube")
        self.assertEqual(len(got["items"]), 7)  # the first page was fine
        self.assertIn("Backend error", got["errors"]["youtube"])
        self.assertIsNone(got["next_cursor"])

    def test_nothing_is_a_500(self):
        self.fake.garbage = True
        r = self.client.get("/posts")
        self.assertEqual(r.status_code, 200)
        self.assertEqual(r.json()["items"], [])
        self.assertEqual(sorted(r.json()["errors"]), ["instagram", "youtube"])
        self.assertIn("unexpected", r.json()["errors"]["instagram"])
        self.fake.garbage = False
        with mock.patch.object(posts, "_request", side_effect=RuntimeError("no answer (timed out)")):
            posts.reset_cache()
            got = self.get()
        self.assertEqual(got["errors"]["youtube"], "YouTube login failed: no answer (timed out). Make a new refresh token.")
        self.assertEqual(got["errors"]["instagram"], "Instagram did not answer.")

    def test_all_merges_newest_first(self):
        got = self.get()
        dates = [i["posted_at"] for i in got["items"]]
        self.assertEqual(dates, sorted(dates, reverse=True))
        self.assertEqual({i["platform"] for i in got["items"]}, {"youtube", "instagram"})
        self.assertEqual([i["id"] for i in got["items"][:4]], ["m00", "y00", "m01", "y01"])
        self.assertEqual(len(self.everything()), 50)

    def test_type_filter(self):
        self.assertEqual({i["type"] for i in self.everything(type="short")}, {"short"})
        self.assertEqual(len(self.everything(type="short")), 14)  # 15 even videos, less y06 which runs 61 s
        self.assertEqual({i["type"] for i in self.everything(type="short,reel")}, {"short", "reel"})
        self.assertEqual(len(self.everything(type="reel")), 7)
        self.assertEqual({i["type"] for i in self.everything(type="photo,carousel")}, {"photo", "carousel"})
        self.assertEqual({i["platform"] for i in self.everything(type="video")}, {"youtube"})

    def test_type_of_one_platform_does_not_ask_the_other(self):
        self.get(type="carousel")
        self.assertTrue(self.fake.calls)
        self.assertTrue(all(c.startswith(posts.GRAPH) for c in self.fake.calls))

    def test_date_range(self):
        got = self.everything(**{"from": "2026-11-20", "to": "2026-11-25"})
        self.assertTrue(got)
        for i in got:
            self.assertTrue("2026-11-20" <= i["posted_at"][:10] <= "2026-11-25", i["posted_at"])
        self.assertEqual(len(got), 6)  # 3 YouTube (11-21, 23, 25) and 3 Instagram, the same days
        only_to = self.everything(to="2026-11-24")
        self.assertTrue(all(i["posted_at"] <= "2026-11-24T23:59:59+00:00" for i in only_to))
        only_from = self.everything(**{"from": "2026-12-01"})
        self.assertEqual([i["id"] for i in only_from], ["m00", "y00"])
        self.assertEqual(self.everything(sort="oldest", **{"from": "2026-12-01"})[0]["id"], "y00")

    def test_date_filter_stops_reading_old_pages(self):
        self.get(platform="youtube", **{"from": "2026-11-25"})
        self.assertEqual(len([c for c in self.fake.calls if "/playlistItems" in c]), 1)

    def test_text_search(self):
        got = self.everything(q="zorawar")
        self.assertEqual(sorted(i["id"] for i in got), ["y00", "y05", "y10", "y15", "y20", "y25"])
        got = self.everything(q="NALWA")  # an Instagram caption, found beyond its first line
        self.assertEqual({i["platform"] for i in got}, {"instagram"})
        self.assertEqual(len(got), 5)
        self.assertEqual(self.everything(q="  post 7 "), self.everything(q="post 7"))  # spaces around the words do not matter

    def test_sorts(self):
        self.assertEqual(self.get(sort="newest")["items"][0]["id"], "m00")
        oldest = self.get(sort="oldest")["items"]
        self.assertEqual([i["id"] for i in oldest[:2]], ["y29", "y28"])
        dates = [i["posted_at"] for i in oldest]
        self.assertEqual(dates, sorted(dates))
        views = self.everything(sort="most_views", platform="youtube")
        counts = [i["views"] for i in views]
        self.assertEqual(counts, sorted(counts, reverse=True))
        self.assertEqual(len(views), 30)
        likes = self.get(sort="most_likes")["items"]
        self.assertEqual([i.get("likes", -1) for i in likes], sorted((i.get("likes", -1) for i in likes), reverse=True))
        comments = self.everything(sort="most_comments")
        self.assertEqual(len(comments), 50)
        c = [i.get("comments", -1) for i in comments]
        self.assertEqual(c, sorted(c, reverse=True))
        hidden = self.everything(sort="most_likes", platform="youtube")
        self.assertEqual(hidden[-1]["id"], "y03")  # no like count, so last

    def test_paging_with_the_cursor(self):
        first = self.get()
        self.assertEqual(len(first["items"]), 12)
        second = self.get(cursor=first["next_cursor"])
        self.assertEqual(len(second["items"]), 12)
        ids = [i["id"] for i in first["items"] + second["items"]]
        self.assertEqual(len(set(ids)), 24)
        self.assertLess(second["items"][0]["posted_at"], first["items"][-1]["posted_at"])
        whole = self.everything()
        self.assertEqual([i["id"] for i in whole][:24], ids)
        self.assertEqual(len({i["id"] for i in whole}), 50)
        self.assertEqual([i["posted_at"] for i in whole], sorted((i["posted_at"] for i in whole), reverse=True))
        last = self.get(cursor=self.get(cursor=self.get(cursor=self.get(cursor=first["next_cursor"])["next_cursor"])["next_cursor"])["next_cursor"])
        self.assertEqual(len(last["items"]), 2)
        self.assertIsNone(last["next_cursor"])

    def test_paging_one_platform_and_filters_together(self):
        whole = self.everything(platform="youtube", type="video", q="video")
        self.assertEqual(len(whole), 13)  # 12 odd ones titled "Video n", plus y06 at 181 s
        expected = [v["id"] for v in self.fake.yt if v["contentDetails"]["duration"] not in ("PT45S", "PT3M") and "video" in v["snippet"]["title"].lower()]
        self.assertEqual([i["id"] for i in whole], expected)

    def test_paging_for_other_sorts(self):
        first = self.get(sort="most_views")
        again = self.get(sort="most_views", cursor=first["next_cursor"])
        self.assertEqual(len(again["items"]), 12)
        before = len(self.fake.calls)
        self.get(sort="most_views", cursor=first["next_cursor"])
        self.assertEqual(len(self.fake.calls), before)  # the list is kept, so Load more costs no platform calls
        whole = self.everything(sort="most_views")
        self.assertEqual(len({i["id"] for i in whole}), 50)

    def test_no_match_is_empty_not_an_error(self):
        got = self.get(q="nothing like this anywhere")
        self.assertEqual(got, {"items": [], "next_cursor": None, "errors": {}})
        got = self.get(sort="most_views", q="nothing like this anywhere")
        self.assertEqual(got, {"items": [], "next_cursor": None, "errors": {}})
        got = self.get(**{"from": "2030-01-01"})
        self.assertEqual(got, {"items": [], "next_cursor": None, "errors": {}})

    def test_bad_requests(self):
        for params in ({"from": "yesterday"}, {"to": "31/12/2026"}, {"sort": "random"}, {"platform": "tiktok"}, {"type": "story"}, {"cursor": "junk"}):
            self.assertEqual(self.client.get("/posts", params=params).status_code, 422, params)
        cursor = self.get()["next_cursor"]
        self.assertEqual(self.client.get("/posts", params={"cursor": cursor, "sort": "oldest"}).status_code, 422)

    def test_requires_login(self):
        self.assertEqual(TestClient(api.app).get("/posts").status_code, 401)


class ShortTitle(unittest.TestCase):
    def test_keeps_the_date_and_a_whole_sentence_so_two_films_on_one_place_differ(self):
        from store import short_title

        self.assertEqual(short_title("Chamkaur, 23 December 1704 (Shaheedi Week), the episode after"), "Chamkaur, 23 December 1704")
        self.assertEqual(short_title("Why Guru Gobind Singh Ji's arrows carried gold. A short follow-up"), "Why Guru Gobind Singh Ji's arrows carried gold")
        self.assertEqual(short_title("General Zorawar Singh Kahluria: Jammu, Ladakh"), "General Zorawar Singh Kahluria")
        self.assertTrue(short_title("word " * 40).endswith("…"))


class ThumbnailPicks(unittest.TestCase):
    """Backgrounds one per scene, the main figure's first; the hero is that figure where it is biggest."""

    def test_picks_and_headline(self):
        import thumbnail

        els = [{"k": ["fig", "named"], "id": "a-Z1-fig"}, {"k": ["text"]}, {"k": ["fig", "named"], "id": "d-N1-fig"}]
        fig = lambda x0, t, scene, *extra: {"why": "grid", "scene": scene, "t": t, "rows": [[0, x0, 600, x0 + 200, 1200, 100], *extra]}
        probe = {"els": {s: els for s in "abcd"}, "samples": [
            fig(440, 1.0, "a"), fig(0, 2.0, "a"), fig(440, 3.0, "b", [1, 0, 0, 9, 9, 100]), fig(300, 4.0, "c"), {"why": "grid", "scene": "d", "t": 5.0, "rows": [[2, 440, 600, 640, 1200, 100]]}]}
        backs, hero = thumbnail.picks(probe)
        self.assertEqual([b["t"] for b in backs], [1.0, 4.0, 3.0])   # the other person ranks last, however central
        self.assertEqual((backs[0]["hide"], hero["only"]), (["a-Z1-fig"], "a-Z1-fig"))
        self.assertEqual(thumbnail.headline("800 YEARS STOPPED")[0], "800 YEARS<b>STOPPED</b>")
        # a note ("make it about N, at the fort") picks another hero and puts its scenes first
        backs, hero = thumbnail.picks(probe, hero="N", scenes=["d"])
        self.assertEqual((backs[0]["scene"], hero["only"]), ("d", "d-N1-fig"))
        self.assertEqual(thumbnail.cast(probe), {"figures": ["N", "Z"], "scenes": ["a", "b", "c", "d"]})

    def test_a_note_becomes_choices_only_from_what_the_film_has(self):
        import thumbnail

        cast = {"figures": ["N", "Z"], "scenes": ["a", "b"]}
        got = thumbnail.read_choice('Sure: {"text": "नवा", "hero": "N", "scenes": ["b", "zz"]}', cast)
        self.assertEqual(got, {"text": "नवा", "hero": "N", "scenes": ["b"]})
        self.assertEqual(thumbnail.read_choice('{"hero": "Q"}', cast), {"text": None, "hero": None, "scenes": []})
        self.assertEqual(thumbnail.read_choice("no idea", cast), {"text": None, "hero": None, "scenes": []})


class RenderQueueTests(unittest.TestCase):
    """The panel reads the Render queue and cancels from it; the lock itself is tested in scripts/test_render_queue.py with real processes."""

    def setUp(self):
        import tempfile

        import render_queue

        self.rq = render_queue
        self.tmp = tempfile.TemporaryDirectory()
        self.db = str(Path(self.tmp.name) / "admin.db")
        self.env = mock.patch.dict(os.environ, {"VP_ADMIN_SQLITE": self.db})   # the queue's file: the same one the pipeline processes use
        self.env.start()
        api.set_db(SqliteDB())
        auth.ensure_default_admin(api.get_db())
        self.client = TestClient(api.app)
        token = self.client.post("/auth/login", json={"email": auth.DEFAULT_EMAIL, "password": auth.DEFAULT_PASSWORD}).json()["token"]
        self.client.headers["Authorization"] = f"Bearer {token}"

    def tearDown(self):
        self.env.stop()
        self.tmp.cleanup()
        api.set_db(None)

    def jobs(self):
        running, _ = self.rq.enqueue("running-film", "sikh", self.db)
        self.rq.wait(running["id"], self.db, poll=0.01)
        return running, [self.rq.enqueue(name, ws, self.db)[0] for name, ws in (("first", "book"), ("second", "sikh"))]

    def test_the_running_job_and_the_queued_ones_with_their_positions(self):
        running, queued = self.jobs()
        body = self.client.get("/render-queue").json()
        self.assertEqual((body["running"]["film"], body["running"]["workspace"]), ("running-film", "sikh"))
        self.assertEqual([(j["film"], j["position"], j["message"]) for j in body["queued"]],
                         [("first", 1, "Queued — waiting for the current render to finish"), ("second", 2, "Queued — waiting for the current render to finish")])

    def test_cancelling_a_queued_job_moves_the_ones_behind_it_up(self):
        running, queued = self.jobs()
        r = self.client.post(f"/render-queue/{queued[0]['id']}/cancel")
        self.assertEqual((r.status_code, r.json()["status"]), (200, "cancelled"))
        body = self.client.get("/render-queue").json()
        self.assertEqual([(j["film"], j["position"]) for j in body["queued"]], [("second", 1)])
        self.assertEqual([j["status"] for j in body["recent"]], ["cancelled"])

    def test_cancelling_the_running_job_frees_the_lock_for_the_next(self):
        running, queued = self.jobs()
        self.assertEqual(self.client.post(f"/render-queue/{running['id']}/cancel").json()["status"], "cancelled")
        self.rq.wait(queued[0]["id"], self.db, poll=0.01)
        self.assertEqual(self.client.get("/render-queue").json()["running"]["film"], "first")

    def test_an_unknown_job_is_404_and_the_queue_needs_a_login(self):
        self.assertEqual(self.client.post("/render-queue/999/cancel").status_code, 404)
        self.assertEqual(TestClient(api.app).get("/render-queue").status_code, 401)
        self.assertEqual(TestClient(api.app).post("/render-queue/1/cancel").status_code, 401)


class WorkspaceTests(unittest.TestCase):
    """Sikh History and Book Animation share one database; each Workspace lists only its own rows."""

    def setUp(self):
        api.set_db(SqliteDB())
        auth.ensure_default_admin(api.get_db())
        self.client = TestClient(api.app)
        token = self.client.post("/auth/login", json={"email": auth.DEFAULT_EMAIL, "password": auth.DEFAULT_PASSWORD}).json()["token"]
        self.client.headers["Authorization"] = f"Bearer {token}"

    def tearDown(self):
        api.set_db(None)

    def run_in(self, rid, workspace=None):
        brief = build_brief(topic=rid, references=[], platform="YouTube Shorts", voice="scratch", length_s=60, run_id=rid)
        upsert_run(api.get_db(), {**brief, "workspace": workspace} if workspace else brief)

    def test_a_database_made_before_workspaces_gets_the_column_and_every_old_run_is_sikh(self):
        from store import ensure_schema
        db = SqliteDB()
        upsert_run(db, build_brief(topic="old", references=[], platform="YouTube Shorts", voice="scratch", length_s=60, run_id="old-1"))
        db.query("ALTER TABLE runs DROP COLUMN workspace")   # a database made before workspaces existed
        for _ in range(2):  # twice: it must be safe to repeat
            ensure_schema(db)
            self.assertEqual(db.query("SELECT workspace FROM runs WHERE id = 'old-1'"), [{"workspace": "sikh"}])

    def test_each_workspace_lists_only_its_own_videos_and_sikh_is_the_default(self):
        self.run_in("s1")
        self.run_in("s2", "sikh")
        self.run_in("b1", "book")
        ids = lambda q: sorted(v["id"] for v in self.client.get("/videos" + q).json())
        self.assertEqual((ids(""), ids("?workspace=sikh"), ids("?workspace=book")), (["s1", "s2"], ["s1", "s2"], ["b1"]))
        self.assertEqual(self.client.get("/videos?workspace=other").status_code, 422)

    def test_the_overview_counts_only_the_workspace_asked_for(self):
        self.run_in("s1")
        self.run_in("b1", "book")
        self.run_in("b2", "book")
        self.assertEqual([self.client.get(f"/stats?workspace={w}").json()["runs"] for w in ("sikh", "book")], [1, 2])
        self.assertEqual(self.client.get("/stats").json()["runs"], 1)

    def test_the_book_tables_exist_and_the_book_library_lists_its_books(self):
        db = api.get_db()
        for table in ("books", "book_chapters", "chapter_videos", "chapter_video_stages"):
            self.assertEqual(db.query(f"SELECT COUNT(*) AS n FROM {table}"), [{"n": 0}], table)
        self.assertEqual(self.client.get("/books").json(), [])
        db.query("INSERT INTO books (id, title, filename, status, created, updated) VALUES ('b1', 'The 48 Laws of Power', 'laws.pdf', 'uploaded', '2026-12-15', '2026-12-15')")
        self.assertEqual([(b["id"], b["title"], b["status"]) for b in self.client.get("/books").json()], [("b1", "The 48 Laws of Power", "uploaded")])
        self.assertEqual(TestClient(api.app).get("/books").status_code, 401)

    def test_deleting_a_video_removes_its_chapter_video_rows(self):
        self.run_in("b1", "book")
        db = api.get_db()
        db.query("INSERT INTO chapter_videos (run_id, book_id, chapter_n, version, created) VALUES ('b1', 'bk', 3, 1, '2026-12-15')")
        db.query("INSERT INTO chapter_video_stages (run_id, stage) VALUES ('b1', 'analysis')")
        self.assertEqual(self.client.delete("/videos/b1").status_code, 200)
        self.assertEqual([db.query(f"SELECT COUNT(*) AS n FROM {t}")[0]["n"] for t in ("chapter_videos", "chapter_video_stages")], [0, 0])


class BookTests(unittest.TestCase):
    """Uploading a Book PDF stores it, extracts its Chapters once (the extractor is a fake here; scripts/test_book_extract.py covers the real one) and lists them."""

    def setUp(self):
        import tempfile
        import books
        self.books = books
        self.tmp = tempfile.TemporaryDirectory(dir=os.environ.get("TMP"))
        self.env = mock.patch.dict(os.environ, {"VP_PIPELINE_DIR": self.tmp.name})
        self.env.start()
        self.runs = []
        self.chapters = [{"n": 1, "title": "Front matter", "subtitle": "", "page_from": 1, "page_to": 3, "kind": "front", "text": "", "status": "ok", "note": ""},
                         {"n": 2, "title": "Law 1", "subtitle": "Never Outshine", "page_from": 4, "page_to": 9, "kind": "chapter", "text": "words " * 400, "status": "ok", "note": ""},
                         {"n": 3, "title": "Law 2", "subtitle": "Conceal", "page_from": 10, "page_to": 12, "kind": "chapter", "text": "more words " * 300, "status": "uncertain", "note": "check"}]
        self.result = {"ok": True, "method": "toc", "pages": 12, "chapters": self.chapters, "errors": []}
        self.patches = [mock.patch.object(books, "EXTRACT", lambda pdf: self.runs.append(Path(pdf)) or self.result), mock.patch.object(books, "spawn", lambda fn: fn())]
        for p in self.patches:
            p.start()
        api.set_db(SqliteDB())
        auth.ensure_default_admin(api.get_db())
        self.client = TestClient(api.app)
        token = self.client.post("/auth/login", json={"email": auth.DEFAULT_EMAIL, "password": auth.DEFAULT_PASSWORD}).json()["token"]
        self.client.headers["Authorization"] = f"Bearer {token}"

    def tearDown(self):
        for p in self.patches:
            p.stop()
        self.env.stop()
        self.tmp.cleanup()
        api.set_db(None)

    def upload(self, name="The Laws ( PDFDrive.com ).pdf", data=b"%PDF-1.4 fake body"):
        return self.client.post("/books", params={"filename": name}, content=data, headers={"Content-Type": "application/pdf"})

    def test_an_uploaded_pdf_is_stored_extracted_once_and_its_chapters_are_listed(self):
        r = self.upload()
        self.assertEqual(r.status_code, 200, r.text)
        book = r.json()
        self.assertEqual((book["title"], book["status"], book["extraction_version"], book["pages"]), ("The Laws", "ready", 1, 12))
        self.assertEqual(len(self.runs), 1)
        self.assertEqual(self.client.get(f"/books/{book['id']}/pdf").content, b"%PDF-1.4 fake body")
        rows = self.client.get(f"/books/{book['id']}/chapters").json()
        self.assertEqual([(c["n"], c["title"], c["page_from"], c["page_to"], c["kind"], c["status"]) for c in rows],
                         [(1, "Front matter", 1, 3, "front", "ok"), (2, "Law 1", 4, 9, "chapter", "ok"), (3, "Law 2", 10, 12, "chapter", "uncertain")])
        self.assertNotIn("text", rows[0])
        self.assertEqual(rows[1]["chars"], len("words " * 400))
        self.assertIsNone(rows[1]["video"])
        self.client.get(f"/books/{book['id']}/chapters")
        self.assertEqual(len(self.runs), 1)       # choosing a Chapter never reprocesses the PDF

    def test_a_file_that_is_not_a_pdf_is_refused(self):
        self.assertEqual(self.upload(data=b"not a pdf").status_code, 422)
        self.assertEqual(self.upload(name="a.txt").status_code, 422)
        self.assertEqual(self.client.get("/books").json(), [])

    def test_the_same_pdf_uploaded_again_is_the_same_book(self):
        a, b = self.upload().json(), self.upload(name="again.pdf").json()
        self.assertEqual(a["id"], b["id"])
        self.assertEqual(len(self.client.get("/books").json()), 1)
        self.assertEqual(len(self.runs), 1)

    def test_a_scanned_pdf_fails_the_book_with_the_extractor_s_message(self):
        self.result = {"ok": False, "method": None, "pages": 6, "chapters": [], "errors": ["this PDF has no text layer (it looks scanned) and OCR is not installed"]}
        book = self.upload().json()
        self.assertEqual(book["status"], "failed")
        self.assertIn("OCR is not installed", book["error"])
        self.assertEqual(self.client.get(f"/books/{book['id']}/chapters").json(), [])

    def test_reprocessing_makes_a_new_extraction_version_and_keeps_the_old_rows(self):
        book = self.upload().json()
        self.chapters[1]["title"] = "Law 1 (fixed)"
        again = self.client.post(f"/books/{book['id']}/reprocess").json()
        self.assertEqual(again["extraction_version"], 2)
        self.assertEqual(self.client.get(f"/books/{book['id']}/chapters").json()[1]["title"], "Law 1 (fixed)")
        self.assertEqual(api.get_db().query("SELECT COUNT(*) AS n FROM book_chapters WHERE extraction_version = 1")[0]["n"], 3)

    def test_a_chapter_shows_its_latest_video_and_the_style_that_is_chosen(self):
        book = self.upload().json()
        db = api.get_db()
        db.query("INSERT INTO runs (id, created, workspace, status, stage) VALUES ('v1', '2026-12-15', 'book', 'ok', 'finalize')")
        db.query("INSERT INTO runs (id, created, workspace, status, stage) VALUES ('v2', '2026-12-16', 'book', 'running', 'voice')")
        db.query("INSERT INTO chapter_videos (run_id, book_id, chapter_n, extraction_version, version, created) VALUES ('v1', ?, 2, 1, 1, '2026-12-15')", [book["id"]])
        db.query("INSERT INTO chapter_videos (run_id, book_id, chapter_n, extraction_version, version, created) VALUES ('v2', ?, 2, 1, 2, '2026-12-16')", [book["id"]])
        video = self.client.get(f"/books/{book['id']}/chapters").json()[1]["video"]
        self.assertEqual((video["run_id"], video["version"], video["status"], video["stage"], video["versions"]), ("v2", 2, "running", "voice", 2))
        with mock.patch.object(self.books, "chosen_style", lambda: "flat-vector"):
            self.assertEqual(self.client.get("/book-style").json(), {"style": "flat-vector"})

    def test_deleting_a_book_removes_its_pdf_and_chapters_and_keeps_its_videos_unless_asked(self):
        book = self.upload().json()
        db = api.get_db()
        db.query("INSERT INTO runs (id, created, workspace, status, stage) VALUES ('v1', '2026-12-15', 'book', 'ok', 'finalize')")
        db.query("INSERT INTO chapter_videos (run_id, book_id, chapter_n, extraction_version, version, created) VALUES ('v1', ?, 2, 1, 1, '2026-12-15')", [book["id"]])
        pdf = Path(db.query("SELECT pdf_path FROM books")[0]["pdf_path"])
        self.assertTrue(pdf.exists())
        self.assertEqual(self.client.delete(f"/books/{book['id']}").status_code, 200)
        self.assertFalse(pdf.exists())
        self.assertEqual([db.query(f"SELECT COUNT(*) AS n FROM {t}")[0]["n"] for t in ("books", "book_chapters")], [0, 0])
        self.assertEqual(db.query("SELECT book_id FROM chapter_videos")[0]["book_id"], None)    # the video survives, detached
        self.assertEqual(len(self.client.get("/videos?workspace=book").json()), 1)
        book2 = self.upload(data=b"%PDF-1.4 other").json()
        db.query("UPDATE chapter_videos SET book_id = ? WHERE run_id = 'v1'", [book2["id"]])
        self.assertEqual(self.client.delete(f"/books/{book2['id']}", params={"videos": "true"}).status_code, 200)
        self.assertEqual(self.client.get("/videos?workspace=book").json(), [])

    def test_a_book_that_is_not_there_is_404(self):
        for call in (self.client.get("/books/zzz/chapters"), self.client.get("/books/zzz/pdf"), self.client.post("/books/zzz/reprocess"), self.client.delete("/books/zzz")):
            self.assertEqual(call.status_code, 404)

    def test_the_book_endpoints_need_a_login(self):
        self.assertEqual(TestClient(api.app).post("/books", content=b"%PDF-1").status_code, 401)


class ChapterVideoTests(unittest.TestCase):
    """A Chapter video from the panel's side: Generate (only with a chosen style, one at a time), the stages, the script gate, Retry and confirmation. The pipeline process is not started: launch is recorded."""

    def setUp(self):
        BookTests.setUp(self)
        # the pipeline process and the API share one SQLite file: this class runs on a file, not on the in-memory database
        self.dbfile = os.path.join(self.tmp.name, "admin.db")
        self.dbenv = mock.patch.dict(os.environ, {"VP_ADMIN_SQLITE": self.dbfile})
        self.dbenv.start()
        api.set_db(SqliteDB(self.dbfile))
        auth.ensure_default_admin(api.get_db())
        self.launched = []
        self.style = mock.patch.object(self.books, "chosen_style", lambda: self.chosen)
        self.chosen = "flat-vector"
        self.style.start()
        self.launch = mock.patch.object(self.books, "launch", lambda run_id, confirm=False: self.launched.append((run_id, confirm)))
        self.launch.start()
        self.book = BookTests.upload(self).json()

    def tearDown(self):
        self.launch.stop()
        self.style.stop()
        api.get_db().con.close()                       # the file is deleted with the temp folder: close it first
        self.dbenv.stop()
        BookTests.tearDown(self)

    def generate(self, n=2, **body):
        return self.client.post(f"/books/{self.book['id']}/chapters/{n}/video", json=body or None)

    def stop_pipeline(self, run_id):
        """What the pipeline process leaves behind when it stops at a gate, at a stale stage or at the end: no beat, and the run row ok."""
        (Path(self.tmp.name) / "runs" / run_id / "pipeline.json").write_text(json.dumps({"pid": 1, "beat": 9e12, "running": False}), encoding="utf-8")
        api.get_db().query("UPDATE runs SET status = 'ok' WHERE id = ?", [run_id])

    def test_generate_is_refused_until_a_style_is_chosen(self):
        self.chosen = None
        r = self.generate()
        self.assertEqual(r.status_code, 409)
        self.assertIn("style", r.json()["detail"])
        self.assertEqual(self.launched, [])

    def test_generate_makes_a_book_run_for_that_chapter_and_starts_its_pipeline(self):
        r = self.generate()
        self.assertEqual(r.status_code, 202, r.text)
        run_id = r.json()["run_id"]
        self.assertEqual(self.launched, [(run_id, False)])
        self.assertEqual([v["id"] for v in self.client.get("/videos?workspace=book").json()], [run_id])
        self.assertEqual(self.client.get("/videos").json(), [])                       # never in the Sikh list
        self.assertEqual(self.client.get(f"/books/{self.book['id']}/chapters").json()[1]["video"]["run_id"], run_id)

    def test_the_language_of_the_video_is_chosen_when_it_is_generated(self):
        r = self.generate(language="Hindi")
        self.assertEqual(r.status_code, 202, r.text)
        request = json.loads((Path(self.tmp.name) / "runs" / r.json()["run_id"] / "request.json").read_text(encoding="utf-8"))
        self.assertEqual(request["language"], "Hindi")
        self.stop_pipeline(r.json()["run_id"])
        self.assertEqual(self.generate(3, language="Klingon").status_code, 422)

    def test_a_chapter_video_is_made_one_at_a_time_and_only_of_a_real_chapter(self):
        self.assertEqual(self.generate().status_code, 202)
        self.assertEqual(self.generate(3).status_code, 409)                           # the first one is still running
        self.assertEqual(self.generate(1).status_code, 422)                           # front matter
        self.assertEqual(self.generate(99).status_code, 422)
        self.assertEqual(self.client.post("/books/zzz/chapters/2/video").status_code, 404)

    def test_the_detail_shows_every_stage_with_its_status_and_what_the_script_was_built_from(self):
        run_id = self.generate().json()["run_id"]
        folder = Path(self.tmp.name) / "runs" / run_id
        folder.mkdir(parents=True, exist_ok=True)
        (folder / "analysis.json").write_text(json.dumps({"central_idea": "Idea"}), encoding="utf-8")
        (folder / "script.json").write_text(json.dumps({"title": "T", "segments": [{"id": "s01", "scene_id": "sc-1", "narration": "Hello."}]}), encoding="utf-8")
        d = self.client.get(f"/chapter-videos/{run_id}").json()
        self.assertEqual([s["stage"] for s in d["stages"]][:3], ["load", "analysis", "script"])
        self.assertEqual({"status", "seconds", "error", "retries", "artifact"} <= set(d["stages"][0]), True)
        self.assertEqual((d["analysis"]["central_idea"], d["script"]["segments"][0]["scene_id"]), ("Idea", "sc-1"))
        self.assertEqual((d["chapter"]["title"], d["version"], d["voice_mark"]), ("Law 1", 1, "non-commercial voice"))
        self.assertIsNone(d["render_url"])
        self.assertEqual(self.client.get("/chapter-videos/nope").status_code, 404)

    def test_the_final_film_is_offered_when_it_exists(self):
        run_id = self.generate().json()["run_id"]
        final = Path(self.tmp.name) / "runs" / run_id / "video" / "renders" / "final.mp4"
        final.parent.mkdir(parents=True)
        final.write_bytes(b"mp4")
        self.assertEqual(self.client.get(f"/chapter-videos/{run_id}").json()["render_url"], f"/api/videos/{run_id}/renders/final.mp4")

    def test_a_run_whose_process_died_is_shown_failed_at_its_stage_with_a_retry(self):
        run_id = self.generate().json()["run_id"]
        db = api.get_db()
        db.query("UPDATE chapter_video_stages SET status = 'running' WHERE run_id = ? AND stage = 'analysis'", [run_id])
        (Path(self.tmp.name) / "runs" / run_id / "pipeline.json").write_text(json.dumps({"pid": 1, "beat": 1.0, "running": True}), encoding="utf-8")
        d = self.client.get(f"/chapter-videos/{run_id}").json()
        self.assertEqual(d["state"], "failed")
        stage = next(s for s in d["stages"] if s["stage"] == "analysis")
        self.assertEqual(stage["status"], "failed")
        self.assertIn("interrupted", stage["error"])
        self.assertEqual(self.generate(3).status_code, 202)                           # the dead run no longer blocks the next one

    def test_approving_the_script_records_it_and_starts_the_rest_and_rejecting_does_not(self):
        run_id = self.generate().json()["run_id"]
        self.stop_pipeline(run_id)
        self.launched.clear()
        self.assertEqual(self.client.post(f"/chapter-videos/{run_id}/approval", json={"approved": False}).status_code, 200)
        self.assertEqual(self.launched, [])
        self.assertEqual(self.client.post(f"/chapter-videos/{run_id}/approval", json={"approved": True}).status_code, 200)
        self.assertEqual(self.launched, [(run_id, False)])
        self.assertTrue(json.loads((Path(self.tmp.name) / "runs" / run_id / "approval.json").read_text(encoding="utf-8"))["approved"])

    def test_retry_puts_one_stage_back_and_marks_the_later_finished_ones_stale_until_confirmed(self):
        run_id = self.generate().json()["run_id"]
        db = api.get_db()
        db.query("UPDATE chapter_video_stages SET status = 'done' WHERE run_id = ? AND stage IN ('load', 'analysis', 'script', 'script-check')", [run_id])
        self.stop_pipeline(run_id)
        self.launched.clear()
        self.assertEqual(self.client.post(f"/chapter-videos/{run_id}/stages/analysis/retry").status_code, 202)
        got = {s["stage"]: s["status"] for s in self.client.get(f"/chapter-videos/{run_id}").json()["stages"]}
        self.assertEqual((got["load"], got["analysis"], got["script"], got["script-check"]), ("done", "pending", "stale", "stale"))
        self.assertEqual(self.launched, [(run_id, False)])
        self.stop_pipeline(run_id)                                                    # the retried stage ran and the pipeline stopped at the first stale one
        self.assertEqual(self.client.post(f"/chapter-videos/{run_id}/confirm").status_code, 202)
        self.assertEqual(self.launched[-1], (run_id, True))
        self.assertEqual(self.client.post(f"/chapter-videos/{run_id}/stages/nonsense/retry").status_code, 404)

    def test_a_running_pipeline_is_not_started_twice(self):
        run_id = self.generate().json()["run_id"]
        self.launched.clear()
        self.assertEqual(self.client.post(f"/chapter-videos/{run_id}/stages/load/retry").status_code, 409)
        self.assertEqual(self.launched, [])

    def test_these_endpoints_need_a_login(self):
        c = TestClient(api.app)
        self.assertEqual(c.post("/books/x/chapters/1/video").status_code, 401)
        self.assertEqual(c.get("/chapter-videos/x").status_code, 401)


if __name__ == "__main__":
    unittest.main()
