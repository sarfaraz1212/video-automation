"""Tests for book/voice.py (the Book Animation narrator: VoiceStudio over HTTP). Run from E:\\video automation: python -I -X utf8 scripts\\test_book_voice.py
A fake VoiceStudio server stands in for the app: it answers /generate with a sine wave as long as the text and /transcribe with what the test says it heard."""
import io
import json
import re
import sys
import tempfile
import threading
import unittest
import wave
from http.server import BaseHTTPRequestHandler, HTTPServer
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "scripts"))
sys.path.insert(0, str(ROOT))
import envcfg
from book import voice

RATE = 24000


def wav_bytes(seconds):
    buf = io.BytesIO()
    with wave.open(buf, "wb") as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(RATE)
        w.writeframes(b"\x01\x00" * int(RATE * seconds))
    return buf.getvalue()


def fields(body, content_type):
    """The text fields of a multipart/form-data body."""
    boundary = content_type.split("boundary=")[1].encode()
    out = {}
    for part in body.split(b"--" + boundary):
        m = re.search(rb'name="([^"]+)"\r\n(?:Content-Type:[^\r\n]*\r\n)?\r\n(.*?)\r\n$', part, re.S)
        if m and b"filename=" not in part:
            out[m.group(1).decode()] = m.group(2).decode("utf-8")
    return out


class Fake:
    """A VoiceStudio on a local port. heard(text, seed) says what its speech-to-text returns for a take made from `text` with `seed`."""

    def __init__(self, heard=lambda text, seed: text):
        self.requests, self.heard, fake = [], heard, self

        class Handler(BaseHTTPRequestHandler):
            def log_message(self, *a):
                pass

            def do_POST(self):
                body = self.rfile.read(int(self.headers["Content-Length"]))
                if self.path == "/generate":
                    f = fields(body, self.headers["Content-Type"])
                    fake.requests.append(f)
                    data = wav_bytes(len(f["text"]) / 20)          # one second per 20 characters
                    self.send_response(200)
                    self.send_header("Content-Type", "audio/wav")
                    self.send_header("x-seed", f["seed"])
                    self.send_header("Content-Length", str(len(data)))
                    self.end_headers()
                    self.wfile.write(data)
                else:                                              # /transcribe: it hears the text of the last take made
                    last = fake.requests[-1]
                    out = json.dumps({"text": fake.heard(last["text"], int(last["seed"]))}).encode()
                    self.send_response(200)
                    self.send_header("Content-Type", "application/json")
                    self.send_header("Content-Length", str(len(out)))
                    self.end_headers()
                    self.wfile.write(out)

        self.server = HTTPServer(("127.0.0.1", 0), Handler)
        self.url = f"http://127.0.0.1:{self.server.server_port}"
        threading.Thread(target=self.server.serve_forever, daemon=True).start()

    def close(self):
        self.server.shutdown()
        self.server.server_close()


SEGMENTS = ["Every city begins as a quiet idea.", "Then someone draws a map, and a crowd arrives to build it."]


class Narrator(unittest.TestCase):
    def setUp(self):
        self.tmp = Path(tempfile.mkdtemp(prefix="bv-", dir=envcfg.load()["env"]["TMP"]))
        self.fake = Fake()
        self.addCleanup(self.fake.close)

    def narrate(self, segments=SEGMENTS, **kw):
        return voice.narrate(segments, self.tmp, url=self.fake.url, profile="p1", seed=11, **kw)

    def test_every_segment_is_made_with_the_same_profile_seed_and_settings(self):
        take = self.narrate()
        got = [(r["profile_id"], r["seed"], r["language"], r["engine"]) for r in self.fake.requests]
        self.assertEqual(got, [("p1", "11", "English", "omnivoice")] * 2)
        self.assertEqual([s["seed"] for s in take["segments"]], [11, 11])
        self.assertEqual(take["profile"], "p1")

    def test_segment_timings_equal_the_joined_audio(self):
        take = self.narrate(pause=0.35)
        a, b = take["segments"]
        self.assertAlmostEqual(a["start"], 0.0)
        self.assertAlmostEqual(a["end"], len(SEGMENTS[0]) / 20, places=2)
        self.assertAlmostEqual(b["start"], a["end"] + 0.35, places=2)
        with wave.open(take["file"]) as w:
            self.assertAlmostEqual(w.getnframes() / w.getframerate(), take["duration"], places=2)
        self.assertAlmostEqual(take["duration"], b["end"], places=2)

    def test_a_segment_whose_words_are_missing_is_made_again_with_another_seed(self):
        self.fake.heard = lambda text, seed: text if seed != 11 else text.replace("quiet ", "")
        take = self.narrate()
        first = take["segments"][0]
        self.assertEqual((first["seed"], first["attempts"], first["status"]), (12, 2, "ok"))
        self.assertEqual(take["segments"][1]["attempts"], 1)

    def test_when_no_try_is_right_the_best_one_is_kept_and_flagged(self):
        words = lambda text, seed: " ".join(text.split()[: len(text.split()) - (seed - 10)])   # seed 11 loses 1 word, 12 loses 2, 13 loses 3
        self.fake.heard = words
        take = self.narrate([SEGMENTS[1]], tries=3)
        seg = take["segments"][0]
        self.assertEqual((seg["seed"], seg["attempts"], seg["status"]), (11, 3, "mismatch"))
        self.assertNotEqual(seg["heard"], SEGMENTS[1])

    def test_punctuation_and_case_do_not_count_as_a_miss(self):
        self.fake.heard = lambda text, seed: text.lower().replace(",", "").replace(".", "")
        self.assertEqual([s["attempts"] for s in self.narrate()["segments"]], [1, 1])

    def test_hindi_is_accepted_when_the_speech_to_text_spells_one_word_differently(self):
        self.fake.heard = lambda text, seed: text.replace("crowd", "crowds")          # 1 word of 11 differs
        self.assertEqual(self.narrate([SEGMENTS[1]], language="Hindi")["segments"][0]["attempts"], 1)
        self.assertEqual(self.narrate([SEGMENTS[1]], language="English")["segments"][0]["attempts"], 3)

    def test_voicestudio_not_running_fails_with_that_message(self):
        with self.assertRaises(voice.VoiceError) as caught:
            voice.narrate(SEGMENTS, self.tmp, url="http://127.0.0.1:9", profile="p1", seed=11)
        self.assertIn("VoiceStudio is not running", str(caught.exception))

    def test_a_take_over_the_limit_is_refused(self):
        with self.assertRaises(voice.TooLong):
            self.narrate(limit=3)


class Speech(unittest.TestCase):
    def test_the_span_is_where_the_loud_part_is(self):
        buf = io.BytesIO()
        with wave.open(buf, "wb") as w:
            w.setnchannels(1)
            w.setsampwidth(2)
            w.setframerate(RATE)
            w.writeframes(b"\x00\x00" * int(RATE * 0.5) + b"\x00\x40" * int(RATE * 1.0) + b"\x00\x00" * int(RATE * 0.3))
        path = Path(tempfile.mkdtemp()) / "x.wav"
        path.write_bytes(buf.getvalue())
        a, b = voice.speech_span(path)
        self.assertAlmostEqual(a, 0.5, delta=0.03)
        self.assertAlmostEqual(b, 1.5, delta=0.03)

    def test_hindi_words_match_with_or_without_the_dot_under_a_letter(self):
        self.assertEqual(voice.words("सबसे तेज़ तरीका, सब कुछ?"), voice.words("सबसे तेज तरीका सब कुछ"))
        self.assertEqual(len(voice.words("क्या होगा अगर")), 3)
        self.assertEqual(voice.words("आप रहेंगे। हाँ।"), ["आप", "रहेंगे", "हाँ"])           # the Hindi full stop is not part of a word


if __name__ == "__main__":
    unittest.main()
