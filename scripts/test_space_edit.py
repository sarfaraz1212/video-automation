"""Tests for space/edit_agent.py on a film made by the pipeline with fakes. Run from E:\\video automation: python -I -X utf8 scripts\\test_space_edit.py"""
import json
import sys
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT))
sys.path.insert(0, str(ROOT / "scripts"))
from space import edit_agent
from test_space_video import CFG, Case


class Edit(Case):
    def film(self, note="make the light warmer", at=None, scene=1):
        rid = self.done(voiced=True)
        self.run_dir = self.tmp / rid
        tl = json.loads((self.run_dir / "timeline.json").read_text(encoding="utf-8"))
        self.ids = [s["id"] for s in tl["scenes"]]
        self.old = {s: (self.run_dir / "scenes" / f"{s}.js").read_text(encoding="utf-8") for s in self.ids}
        folder = self.run_dir / "video" / "edits" / "001"
        folder.mkdir(parents=True)
        (folder / "frame-1.jpg").write_bytes(b"\xff\xd8\xff")
        t = tl["scenes"][scene]["start"] + 0.5
        (folder / "request.json").write_text(json.dumps({"id": "001", "text": "keep it calm", "refs": [{"n": 1, "t": t, "image": "frame-1.jpg", "note": note}]}), encoding="utf-8")
        self.rendered, self.asked = [], []

    def edit(self, reply=None, ok=True):
        def ask(prompt):
            self.asked.append(prompt)
            sid = self.ids[1]
            return reply or f"```js\nimport {{ scene }} from '../lib/director.js';\nscene('{sid}', () => ({{ update() {{ /* warmer */ }} }}));\n```"

        def render(folder, tl, final_name, **kw):
            self.rendered.append(final_name)
            return {"ok": ok, "failed": None if ok else "render", "error": None if ok else "boom"}
        take = (self.run_dir / "voice" / "take.wav").stat().st_mtime_ns
        edit_agent.run(self.run_dir / "video", "001", ask=ask, render=render, cfg=CFG, probe=self.fakes.probe, film_check=lambda *a: {"ok": True, "faults": [], "errors": []})
        self.assertEqual((self.run_dir / "voice" / "take.wav").stat().st_mtime_ns, take)      # the voice is never made again
        self.assertEqual(self.fakes.narrated, 1)
        return json.loads((self.run_dir / "video" / "edits" / "001" / "status.json").read_text(encoding="utf-8"))

    def code(self, folder, sid):
        return (self.run_dir / folder / f"{sid}.js").read_text(encoding="utf-8")

    def test_a_note_changes_only_the_scene_of_its_frame_into_a_new_film(self):
        self.film()
        status = self.edit()
        self.assertEqual((status["status"], status["scenes"], status["render"], self.rendered), ("done", [self.ids[1]], "final-edit-001.mp4", ["final-edit-001.mp4"]), status["message"])
        self.assertEqual(len(self.asked), 1)
        for part in ("make the light warmer", "keep it calm", "frame-1.jpg", self.old[self.ids[1]]):
            self.assertIn(part, self.asked[0])
        self.assertNotIn("<<", self.asked[0])
        self.assertIn("warmer", self.code("scenes", self.ids[1]))
        self.assertEqual(self.code("scenes", self.ids[0]), self.old[self.ids[0]])
        self.assertEqual(self.code("scenes", f"{self.ids[1]}.before-edit-001"), self.old[self.ids[1]])
        self.assertIn("warmer", self.code("video/project/scenes", self.ids[1]))
        self.assertTrue((self.run_dir / "video" / "renders" / "final.mp4").is_file())
        calls = len(self.fakes.scene_calls)      # making the Scenes stage again keeps the edited code
        from space import video
        video.stages.retry(self.db, self.run_dir.name, "scenes", video.NAMES)
        self.go(self.run_dir.name, confirm=True)
        self.assertEqual(len(self.fakes.scene_calls), calls)

    def test_a_failed_render_leaves_the_film_as_it_was(self):
        self.film()
        status = self.edit(ok=False)
        self.assertEqual(status["status"], "failed")
        self.assertIn("boom", status["message"])
        self.assertEqual(self.code("scenes", self.ids[1]), self.old[self.ids[1]])
        self.assertEqual(self.code("video/project/scenes", self.ids[1]), self.old[self.ids[1]])

    def test_new_narration_ends_with_a_clear_message(self):
        self.film(note="say something else here")
        status = self.edit(reply="CANNOT: the narration is fixed")
        self.assertEqual((status["status"], self.rendered, len(self.asked)), ("failed", [], 1))
        self.assertEqual(status["message"], "This needs a new video, so nothing was changed. scene 2: the narration is fixed")
        self.assertEqual(self.code("scenes", self.ids[1]), self.old[self.ids[1]])


if __name__ == "__main__":
    unittest.main(defaultTest="Edit")
