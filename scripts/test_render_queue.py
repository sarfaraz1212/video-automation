"""Tests for render_queue.py (the one Render queue for every Workspace). Run from E:\\video automation: python -I -X utf8 scripts\\test_render_queue.py
The lock is taken in separate pipeline processes, so these tests start real worker processes against one SQLite file."""
import json
import subprocess
import sys
import tempfile
import time
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import envcfg
import render_queue as rq

HERE = Path(__file__).resolve()


def worker(db, film, workspace, hold, out):
    """What a pipeline process does: hold the lock for `hold` seconds and write when it ran. Run as a child by the tests."""
    with rq.lock(film, workspace, db, log=lambda s: None):
        start = time.time()
        time.sleep(float(hold))
        Path(out).write_text(json.dumps({"start": start, "end": time.time()}), encoding="utf-8")


class QueueCase(unittest.TestCase):
    def setUp(self):
        self.tmp = Path(tempfile.mkdtemp(prefix="rq-", dir=envcfg.load()["env"]["TMP"]))
        self.db = str(self.tmp / "admin.db")
        self.kids = []

    def tearDown(self):
        for p in self.kids:
            if p.poll() is None:
                p.kill()
            p.wait()

    def spawn(self, name, workspace="sikh", hold=0.6):
        """A worker process for film `name`; returns once its ticket is in the queue, so tickets are taken in the order spawned."""
        out = self.tmp / f"{name}.json"
        p = subprocess.Popen([sys.executable, "-I", "-X", "utf8", str(HERE), "worker", self.db, name, workspace, str(hold), str(out)])
        self.kids.append(p)
        self.until(lambda: any(j["film"] == name for j in self.jobs()), f"the ticket of {name}")
        return p, out

    def jobs(self):
        snap = rq.snapshot(self.db)
        return ([snap["running"]] if snap["running"] else []) + snap["queued"] + snap["recent"]

    def until(self, test, what, seconds=30):
        end = time.time() + seconds
        while time.time() < end:
            if test():
                return
            time.sleep(0.05)
        self.fail(f"timed out waiting for {what}: {self.jobs()}")

    def ran(self, out):
        return json.loads(out.read_text(encoding="utf-8"))


class Serial(QueueCase):
    def test_renders_of_both_workspaces_run_one_after_the_other_in_ticket_order(self):
        (a, oa), (b, ob), (c, oc) = self.spawn("a", "sikh"), self.spawn("b", "book"), self.spawn("c", "sikh")
        for p in (a, b, c):
            self.assertEqual(p.wait(timeout=60), 0)
        ra, rb, rc = self.ran(oa), self.ran(ob), self.ran(oc)
        self.assertLessEqual(ra["end"], rb["start"])
        self.assertLessEqual(rb["end"], rc["start"])
        self.assertEqual([j["status"] for j in rq.snapshot(self.db)["recent"]], ["succeeded"] * 3)

    def test_a_repeated_request_for_a_film_returns_its_job(self):
        first, created = rq.enqueue("film-x", "sikh", self.db)
        again, created_again = rq.enqueue("film-x", "sikh", self.db)
        self.assertEqual((created, created_again, again["id"]), (True, False, first["id"]))
        self.assertEqual(len(rq.snapshot(self.db)["queued"]), 1)


class Failures(QueueCase):
    def status(self, name):
        return next(j for j in self.jobs() if j["film"] == name)

    def test_a_failing_render_releases_the_lock_and_stays_failed(self):
        with self.assertRaises(RuntimeError):
            with rq.lock("bad", "sikh", self.db, log=lambda s: None):
                raise RuntimeError("chrome died")
        self.assertEqual((self.status("bad")["status"], "chrome died" in self.status("bad")["error"]), ("failed", True))
        with rq.lock("next", "book", self.db, log=lambda s: None):
            pass
        self.assertEqual(self.status("next")["status"], "succeeded")

    def test_an_error_set_on_the_job_ends_it_as_failed(self):
        with rq.lock("soft", "sikh", self.db, log=lambda s: None) as job:
            job["error"] = "stopped at check"
        self.assertEqual((self.status("soft")["status"], self.status("soft")["error"]), ("failed", "stopped at check"))

    def test_a_retry_takes_a_new_ticket_at_the_back(self):
        with self.assertRaises(RuntimeError):
            with rq.lock("again", "sikh", self.db, log=lambda s: None):
                raise RuntimeError("x")
        holder, _ = self.spawn("holder", hold=2)
        self.until(lambda: rq.snapshot(self.db)["running"], "the holder to run")
        self.spawn("waiting")
        job, created = rq.enqueue("again", "sikh", self.db)
        self.assertTrue(created)
        self.assertEqual([(j["film"], j["position"]) for j in rq.snapshot(self.db)["queued"]], [("waiting", 1), ("again", 2)])

    def test_cancelling_a_queued_job_makes_its_waiter_exit(self):
        holder, oh = self.spawn("holder", hold=3)
        self.until(lambda: rq.snapshot(self.db)["running"], "the holder to run")
        waiter, ow = self.spawn("waiter")
        self.assertEqual(rq.cancel(self.status("waiter")["id"], self.db)["status"], "cancelled")
        self.assertNotEqual(waiter.wait(timeout=30), 0)
        self.assertFalse(ow.exists())
        self.assertEqual(holder.wait(timeout=30), 0)

    def test_cancelling_the_running_job_stops_its_process_and_frees_the_lock(self):
        holder, _ = self.spawn("holder", hold=120)
        self.until(lambda: rq.snapshot(self.db)["running"], "the holder to run")
        nxt, on = self.spawn("next", hold=0.2)
        rq.cancel(rq.snapshot(self.db)["running"]["id"], self.db)
        self.assertNotEqual(holder.wait(timeout=30), 0)
        self.assertEqual(nxt.wait(timeout=60), 0)
        self.assertEqual(self.status("holder")["status"], "cancelled")

    def test_a_holder_killed_mid_render_is_marked_failed_and_the_queue_keeps_its_order(self):
        holder, _ = self.spawn("holder", hold=120)
        self.until(lambda: rq.snapshot(self.db)["running"], "the holder to run")
        (q1, o1), (q2, o2) = self.spawn("q1", hold=0.2), self.spawn("q2", hold=0.2)
        holder.kill()
        self.assertEqual((q1.wait(timeout=60), q2.wait(timeout=60)), (0, 0))
        self.assertLessEqual(self.ran(o1)["end"], self.ran(o2)["start"])
        h = self.status("holder")
        self.assertEqual(h["status"], "failed")
        self.assertIn("interrupted", h["error"])

    def test_a_job_with_a_stale_heartbeat_is_failed_even_if_its_process_lives(self):
        job, _ = rq.enqueue("ghost", "sikh", self.db)
        with rq._tx(self.db) as con:      # as if it ran, then froze 10 minutes ago (this test's own process is alive)
            con.execute("UPDATE render_jobs SET status = 'running', started = ?, heartbeat = ? WHERE id = ?", [time.time() - 600, time.time() - 600, job["id"]])
        mine, _ = rq.enqueue("mine", "book", self.db)
        rq.wait(mine["id"], self.db, poll=0.05)
        self.assertEqual(self.status("ghost")["status"], "failed")
        self.assertEqual(self.status("mine")["status"], "running")


class MakeFilm(QueueCase):
    """make_film takes a ticket and holds the lock for the whole film-making call (the fake programs of test_make_film.Flow stand in for the real ones)."""

    def setUp(self):
        super().setUp()
        import test_make_film as tmf
        self.flow = tmf.Flow("test_all_steps_run_in_order_and_the_result_has_the_numbers")
        self.flow.setUp()
        self.runner, self.calls = self.flow.make()
        self.times = []

    def film(self, **kw):
        def timed(cmd, cwd=None, env=None):
            self.times.append(time.time())
            return self.runner(cmd, cwd=cwd, env=env)
        import make_film
        return make_film.make_film(self.flow.film, draft=True, runner=timed, cfg=self.flow.cfg, measure=lambda p: (-14.5, -1.8), log=lambda s: None, **kw)

    def test_a_film_waits_for_the_render_in_front_of_it_and_its_job_succeeds(self):
        holder, oh = self.spawn("holder", hold=1.5)
        self.until(lambda: rq.snapshot(self.db)["running"], "the holder to run")
        res = self.film(queue=self.db)
        self.assertEqual(res["failed"], None, res)
        self.assertGreaterEqual(self.times[0], self.ran(oh)["end"] - 0.05)
        job = self.status_of(str(Path(self.flow.film).resolve()))
        self.assertEqual((job["status"], job["workspace"]), ("succeeded", "sikh"))

    def test_a_failed_film_ends_its_job_as_failed(self):
        self.runner, _ = self.flow.make(fail_on=" render ")
        res = self.film(queue=self.db)
        self.assertEqual(res["failed"], "render")
        job = self.status_of(str(Path(self.flow.film).resolve()))
        self.assertEqual((job["status"], job["error"]), ("failed", "stopped at render"))

    def test_a_film_that_is_already_queued_is_not_made_twice(self):
        rq.enqueue(str(Path(self.flow.film).resolve()), "sikh", self.db)
        res = self.film(queue=self.db)
        self.assertEqual(res["failed"], "queue")
        self.assertEqual(self.times, [])
        self.assertFalse((Path(self.flow.film) / "make-film.json").exists())   # the earlier render's record is left alone

    def test_a_film_cancelled_while_it_waits_is_not_made(self):
        holder, _ = self.spawn("holder", hold=3)
        self.until(lambda: rq.snapshot(self.db)["running"], "the holder to run")
        import threading
        film = str(Path(self.flow.film).resolve())
        threading.Timer(0.5, lambda: rq.cancel(self.status_of(film)["id"], self.db)).start()
        res = self.film(queue=self.db)
        self.assertEqual((res["failed"], self.times), ("queue", []))
        self.assertEqual(json.loads((Path(self.flow.film) / "make-film.json").read_text(encoding="utf-8"))["failed"], "queue")

    def test_a_scratch_film_in_the_tmp_folder_takes_no_ticket(self):
        from unittest import mock
        with mock.patch.dict("os.environ", {"VP_ADMIN_SQLITE": self.db}):
            res = self.film()
        self.assertEqual(res["failed"], None, res)
        self.assertEqual(self.jobs(), [])

    def status_of(self, film):
        return next(j for j in self.jobs() if j["film"] == film)


class Consumers(unittest.TestCase):
    """The agents that read make_film's result must not take a film that never rendered for a made one."""

    def test_an_edit_whose_render_never_ran_ends_failed_not_done(self):
        from unittest import mock
        import test_edit_agent as tea
        t = tea.Running("test_a_failed_render_names_its_step")
        t.setUp()
        t.request("darker sky", [tea.ref(1, 12, "mid")])
        out, *_ = t.go(film=mock.Mock(return_value={"failed": "queue", "film": None}))
        self.assertEqual(out["status"], "failed")
        self.assertIn("queue step", out["message"])

    def test_a_film_that_never_rendered_is_not_collected_as_made(self):
        sys.path.insert(0, str(HERE.parents[1] / "n8n" / "scripts"))
        import video_agent
        old = Path(tempfile.mkdtemp(prefix="rq-", dir=envcfg.load()["env"]["TMP"])) / "old.mp4"
        old.write_bytes(b"an earlier render")
        problems, video, _ = video_agent._collect({"film": str(old), "failed_step": "queue", "problems": []})
        self.assertEqual(video, "")


if __name__ == "__main__":
    if sys.argv[1:2] == ["worker"]:
        worker(*sys.argv[2:7])
    else:
        unittest.main()
