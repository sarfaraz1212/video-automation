"""Tests for local_take.py: the one-take text is read aloud by a local model (OmniVoice) into voice\\take.mp3.
Run from E:\\video automation: python -I -X utf8 scripts\\test_local_take.py"""
import sys, tempfile, unittest, wave
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent))
import local_take as lt

SR = 1000   # a tiny sample rate: the tests count samples, not listen


def fake_synth(text):
    """2 bytes (one 16-bit sample) per character, so the length of a piece tells which text made it."""
    return b"\x01\x00" * len(text)


class Splitting(unittest.TestCase):
    def test_paragraphs_are_cut_at_blank_lines_and_break_tags(self):
        text = "एक दो।\nतीन।\n\n\nचार!\n\n<break time=\"1.5s\" />पाँच।\n"
        self.assertEqual(lt.paragraphs(text), ["एक दो। तीन।", "चार!", "पाँच।"])

    def test_sentences_end_at_danda_question_and_exclamation(self):
        self.assertEqual(lt.sentences("एक। दो? तीन! चार"), ["एक।", "दो?", "तीन!", "चार"])

    def test_text_without_an_ending_is_one_sentence(self):
        self.assertEqual(lt.sentences("बिना विराम के"), ["बिना विराम के"])


class Segments(unittest.TestCase):
    def test_short_gap_between_sentences_and_long_gap_between_paragraphs(self):
        segs = lt.plan_segments(["क। ख।", "ग।"])
        self.assertEqual(segs, [("say", "क।"), ("gap", lt.SENTENCE_GAP), ("say", "ख।"), ("gap", lt.PARAGRAPH_GAP), ("say", "ग।")])

    def test_no_gap_at_the_start_or_the_end(self):
        segs = lt.plan_segments(["क।"])
        self.assertEqual(segs, [("say", "क।")])

    def test_nothing_to_say_is_nothing(self):
        self.assertEqual(lt.plan_segments([]), [])


class Pieces(unittest.TestCase):
    def test_a_long_sentence_is_cut_at_its_commas_into_pieces_of_at_most_fourteen_words(self):
        sentence = "एक दो तीन चार पाँच छह सात, आठ नौ दस ग्यारह बारह तेरह चौदह, पंद्रह सोलह।"
        got = lt.pieces(sentence)
        self.assertEqual(got, ["एक दो तीन चार पाँच छह सात, आठ नौ दस ग्यारह बारह तेरह चौदह,", "पंद्रह सोलह।"])
        self.assertTrue(all(len(p.split()) <= lt.MAX_WORDS for p in got))

    def test_short_pieces_are_joined_up_to_the_limit(self):
        self.assertEqual(lt.pieces("क, ख, ग।"), ["क, ख, ग।"])

    def test_a_clause_gap_sits_between_the_pieces_of_one_sentence(self):
        long = " ".join("क" * 1 for _ in range(10)) + ", " + " ".join("ख" for _ in range(10)) + "।"
        segs = lt.plan_segments([long])
        self.assertEqual([k for k, _ in segs], ["say", "gap", "say"])
        self.assertEqual(segs[1], ("gap", lt.CLAUSE_GAP))

    def test_the_match_scores_a_cut_short_or_doubled_read_low_and_a_whole_one_high(self):
        said = "नेपोलियन की फौज रूस की बर्फ में तबाह हो गई थी"
        self.assertEqual(lt.match(said, "नेपोलियन की फोज रूस की बर्फ में तबाह हो गई थी।"), 1.0)   # spelling and marks do not matter
        self.assertLess(lt.match(said, "में तबा हो गई थी"), lt.ACCEPT)                           # words skipped
        self.assertLess(lt.match(said, said + " " + said), lt.ACCEPT)                           # words twice


class Assembling(unittest.TestCase):
    def test_pieces_and_gaps_are_joined_in_order(self):
        pcm = lt.assemble([("say", "कख"), ("gap", 0.01), ("say", "ग")], fake_synth, SR)
        # 2 chars = 4 bytes, a 0.01 s gap at 1000 Hz = 10 samples = 20 bytes, 1 char = 2 bytes
        self.assertEqual(len(pcm), 4 + 20 + 2)
        self.assertEqual(pcm[:4], b"\x01\x00\x01\x00")
        self.assertEqual(pcm[4:24], b"\x00" * 20)

    def test_the_wav_has_the_given_rate_and_sample_count(self):
        with tempfile.TemporaryDirectory() as d:
            out = Path(d) / "x.wav"
            lt.write_wav(out, b"\x01\x00" * 50, SR)
            with wave.open(str(out)) as w:
                self.assertEqual((w.getframerate(), w.getnchannels(), w.getsampwidth(), w.getnframes()), (SR, 1, 2, 50))


class Run(unittest.TestCase):
    def make_run(self, d, text="एक। दो।\n\nतीन।\n"):
        run = Path(d)
        (run / "voice").mkdir()
        (run / "voice" / "ELEVENLABS-one-take.txt").write_text(text, encoding="utf-8")
        return run

    def test_a_take_is_written_with_a_licence_note(self):
        with tempfile.TemporaryDirectory() as d:
            run = self.make_run(d)
            made = []
            lt.make_take(run, fake_synth, SR, to_mp3=lambda wav, mp3: (made.append((wav, mp3)), Path(mp3).write_bytes(b"mp3"))[0])
            self.assertTrue((run / "voice" / "take.mp3").is_file())
            self.assertEqual(len(made), 1)
            note = (run / "voice" / "LOCAL-VOICE.txt").read_text(encoding="utf-8")
            self.assertIn("never publish", note)
            self.assertIn("OmniVoice", note)

    def test_an_existing_take_is_never_overwritten(self):
        with tempfile.TemporaryDirectory() as d:
            run = self.make_run(d)
            (run / "voice" / "take.mp3").write_bytes(b"razz's own take")
            with self.assertRaises(FileExistsError):
                lt.make_take(run, fake_synth, SR, to_mp3=lambda a, b: None)
            self.assertEqual((run / "voice" / "take.mp3").read_bytes(), b"razz's own take")

    def test_a_missing_one_take_text_is_an_error_that_says_so(self):
        with tempfile.TemporaryDirectory() as d:
            with self.assertRaises(FileNotFoundError) as cm:
                lt.make_take(Path(d), fake_synth, SR, to_mp3=lambda a, b: None)
            self.assertIn("ELEVENLABS-one-take.txt", str(cm.exception))


if __name__ == "__main__":
    unittest.main()
