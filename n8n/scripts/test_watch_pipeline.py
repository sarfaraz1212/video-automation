"""Tests for the watcher loop (watch_pipeline.py --keep). Run: python -I -X utf8 n8n/scripts/test_watch_pipeline.py"""
import importlib.util
import json
import tempfile
import unittest
from pathlib import Path

spec = importlib.util.spec_from_file_location("watch_pipeline", Path(__file__).resolve().parent / "watch_pipeline.py")
wp = importlib.util.module_from_spec(spec)
spec.loader.exec_module(wp)


class Keep(unittest.TestCase):
    def test_it_looks_while_videos_are_running_or_queued_then_stops(self):
        looks, sleeps, left = [], [], [True, True, False]
        beat = Path(tempfile.mkdtemp()) / "watcher.json"
        look = lambda: looks.append(json.loads(beat.read_text(encoding="utf-8")))   # noqa: E731
        wp.keep(look=look, busy=lambda: left.pop(0), sleep=sleeps.append, beat_file=beat)
        self.assertEqual((len(looks), sleeps), (3, [wp.KEEP_EVERY, wp.KEEP_EVERY]))
        self.assertIn("beat", looks[0])           # while it runs, a second watcher is not started beside it
        self.assertFalse(beat.exists())           # once it stops, the next queued video can start a new one

    def test_a_failed_look_does_not_end_the_watcher(self):
        left = [True, False]

        def boom():
            raise RuntimeError("n8n down")

        wp.keep(look=boom, busy=lambda: left.pop(0), sleep=lambda s: None, beat_file=Path(tempfile.mkdtemp()) / "w.json")
        self.assertEqual(left, [])


if __name__ == "__main__":
    unittest.main()
