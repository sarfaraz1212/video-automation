# Licensing: everything must be commercially usable

For every new film. Razz publishes commercially, so everything in a film must be usable that way.

## 1. Pictures
- **No copyrighted footage or film frames.** All art is original.
- **Reference videos and images are for looking only.** They stay local in the gitignored `ref/` folder, are never reused, and their frames never enter a film. Borrow grammar and ideas, not assets (OverSimplified frames, the Nalwa reel, the Akali reference video, the Carthage clip).
- **Reference downloads** go to E:, with `yt-dlp --no-cache-dir`, only the section needed. Ask before downloading public-domain images. A login, CAPTCHA or payment is a gate: record it in STATE and carry on.
- **Public-domain or CC0 data:** Natural Earth rivers (public domain); public-domain engravings and photos for tracing (`vtracer`).
- **AI-painted plates** (Cloudflare Workers AI, Nalwa v7): original generated art for this channel; check the model's output licence before use.

## 2. Voice
- **ElevenLabs needs a paid plan for commercial use.** A free plan is non-commercial and needs credit to elevenlabs.io in the description. Say this every time.
- **Fallback:** Indic Parler-TTS (Apache-2.0).
- **Never use OmniVoice** (VoiceStudio's default): CC-BY-NC, non-commercial.
- **Edge-tts is a scratch voice** (timing only); a render with it is named `-scratch` and is not published.

## 3. Sound effects and music
- **CC0, Pixabay or CC BY only.** Every CC BY credit goes in the video description and in `CREDITS.txt` (for example "Sword Clash 2" by CTCollab and "Dart-Thud-1" by CosmicEmbers, both CC BY 3.0).
- Give the credits to Razz at hand-over, in paste-ready form.
- Music is not set up (HeyGen music CLI has no native Windows build).

## 4. Fonts
SIL OFL only: Mukta, Cinzel, Tiro Devanagari Hindi, Outfit, Inter.

## 5. Uploads
- Local first; Razz watches the local file. **R2, YouTube, email and posting only after his "go".**
- R2 uploads via `E:\clipper\deliver.py`; **wrangler's limit is 300 MiB**: encode an upload copy (x264 CRF 18, slow, tune animation, SSIM >= 0.99) when the file is bigger. Akali v7 at 329 MiB hit it.
- Delete nothing on R2.

<!-- ledger:begin (written by scripts/ledger.py sync-prompts; edit prompts/notes-ledger.json, not this block) -->

## Rules (ledger)

- **P7** CREDITS.txt is updated for every sound used; CC BY credits go to Razz for the description.  
  _(enforced by: default; said in all, 2026-12-05)_

<!-- ledger:end -->

## Seen in
Lakshmana STYLE-GUIDE §8; Akali v8 and v9; Zorawar RESULT-v3; Nalwa v7 RESULT.
