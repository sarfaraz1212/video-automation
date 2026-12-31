# Handoff: finish three films with Claude only

For any Claude Code session, on any account. Written 2026-12-30. Read this file first, then check the real state with the command below.

## Rules from the user

- Use Claude only. The local models are busy: do not start or call Ollama, VoiceStudio, OmniVoice or Whisper, and do not stop programs that use the GPU.
- Keep `"script_only": true` in `env.json`. With it, a new video stops after its script. A film whose voice is already cut and timed goes on to its render without Whisper.
- One video at a time and one Claude session at a time (`scripts/claude_cli.py` holds a lock).
- Do not upload anything. Only the user uploads.
- While a film runs, do not edit files in `kit/`, `prompts/`, `agents/` or `scripts/`: the pipeline reports them as changed by a scene writer.
- Film rules: khanda on every Sikh flag, Gurus' and Sahibzaade's faces as light, no blood, no fallen turbans, no drums, no reverb on the voice.

## The films, in this order

| # | Run id | State on 31 December, 08:00 | Left to do |
|---|---|---|---|
| 1 | `20261211-103554-the-10-sikh-gurus-and-their-lives-from-g` | Rendered 30 December, 23:39 | The user watches and listens |
| 2 | `20261217-192000-gaddar-sikh-kaum` | Rendered 30 December, 23:46; not in the panel | The user decides on two faults: a strip at the bottom in some shots (0:20, 1:24, 1:28, 1:30), and titles over the flag (0:00, 0:20, 0:32 to 0:36) |
| 3 | `20261226-142723-26-december-11-poh-shaheedi-week-today-s` | Rendered 31 December, 01:59. The user has not approved the frames | The user watches and listens |

All three have their voice and real word times. No local model is needed.

## The four new films (31 December, overnight)

All four are rendered (31 December, 08:00). The file of each is `video/renders/<run id>.mp4`. The user has not watched them yet.

| Film | Run id | What the user asked for |
|---|---|---|
| A | `20261231-001033-who-is-the-5th-sahibzada-the-video-opens` | The question first, then both people (Zorawar Singh Palit; Bhai Jaita / Baba Jiwan Singh). End: the sources clash, comment your thoughts |
| B | `20261231-003655-the-shahidis-of-sikh-history-following-t` | The Shahidis, from the user's short. No animated execution: a real picture is shown for each |
| C | `20261231-003656-amritsar-february-1809-the-east-india-co` | Amritsar 1809: a Nihang's dastar is dishonoured by soldiers of the British envoy's escort, Akali Phula Singh comes, and they fight. The user confirmed this event |
| D | `20261231-003658-how-the-sikh-empire-won-kashmir-open-the` | Kashmir 1819, with the same opening idea as the user's second short |

Rules for these four films only:

- No voice and no music. Soft effects stay. The script is made and saved in `script/narration.txt`; `script/SCRIPT-with-times.txt` has the time of each part, so that the user can speak over the film.
- `"silent": true` in `brief.json` does this. The words get their times from the normal reading speed.
- The user said yes to this: accept the recommended interview answers, look at the frames yourself, and list each decision in the morning. Do not accept standing channel rules for the user.
- Film B: the pictures, their authors and licences are in its `pictures/` folder. Some licences (CC BY-SA) need the author's name in the video description.

`python -X utf8 logs/overnight.py` runs all of it, waits 10 minutes when the usage limit is reached, and keeps the PC awake. Start it only when no other copy runs. It writes `logs/overnight.log`, and `logs/overnight-events.log` for each thing that needs a look. At `FILM ... gate`, look at `video/frames/`, then write `approved.json` as described below; the runner sees it and renders. A silent film with approved frames is rendered as it is: no scene writer or picture check runs after the approval, because that pass changed approved frames in films A and B. After a small fix by hand in a scene file, build that scene again and run `python -X utf8 logs/render-only.py <start of the run id>`. To try a stuck film again, make an empty file `logs/retry-<first 15 characters of the run id>`.

## Check the state

Look at `logs/finish-three-films.log` for what ran last. Then, for each run id:

- Finished film: `pipeline/runs/<run id>/video/renders/<run id>.mp4`, and `"failed": null` in `video/make-film.json`.
- Scenes done: `video/scenes/*.mjs`, with `"problems": []` in `video/work/<scene>/report.json`.
- Before you start a run, make sure that no `video_agent.py` process is running. A second copy for the same film stops by itself.

## Continue a film

From `E:\video automation` in PowerShell. The same command works at every step: it keeps finished scenes and goes on. n8n, Docker and the panel are not needed.

```powershell
python -X utf8 n8n/scripts/video_agent.py <run id>
```

The last line of output is JSON with a `status`:

- `film ready`: done. Look at `video/review/sheet-1s-*.jpg`, then tell the user to check every "फ़तेह" and the names by ear.
- `assets ready`: the frames wait for the user. See below.
- `needs review`: read `problems`. If a film was made, tell the user what is open.
- `stopped` with "usage limit": wait for the reset or change the account, then run the same command again.

## Frame approval

For film 3 the approval belongs to the user. The user asked to complete the film, so it is rendered for a look without `approved.json`. For films A to D, Claude looks and approves.

The stills are in `video/frames/`. For film 3, show them to the user. Then write `video/frames/approved.json` and run the command again:

- Approve: `{"approved": true, "feedback": {}}`
- Notes: `{"approved": false, "feedback": {"burj-B": "what to change"}}`. The frame id is in `video/frames/frames.json`. The frames are redrawn and shown again.

## Sync check

The Whisper sync check is skipped, so nobody has measured the words against the final sound. When the GPU is free, run it for each film:

```powershell
python -I -X utf8 kit/tools/verify_sync.py "pipeline/runs/<run id>/video" "pipeline/runs/<run id>/video/renders/<run id>.mp4" "pipeline/runs/<run id>/video/work/sync.json"
```
