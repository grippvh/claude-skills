---
name: subtitle-reader
description: Learn vocabulary from a film or series while watching it in a foreign language. Finds the subtitles (OpenSubtitles), serves them as a local page that follows the playback, answers every word or line the viewers highlight there with a translation and breakdown, and adds each to a vocabulary file. Use when the user says they are watching something in the language they learn and want help with words — "смотрим Dark на немецком, буду давать слова", "сними субтитры серии", "we're watching La Casa de Papel in Spanish, help me with vocabulary", "subtitles for S01E03" — even if they don't mention subtitles or a page.
---

# Subtitle reader

The viewers watch on one screen (TV, another laptop) and follow the subtitles on a page on this computer. They highlight what they don't understand; you answer on the page within seconds and add it to their vocabulary. Learners who look everything up get through about 10 minutes of video in half an hour — that's the intended pace, plan around it.

Everything runs through `scripts/reader.mjs` (Node 18+, no dependencies) in the folder you loaded this SKILL.md from — `~/.claude/skills/subtitle-reader` in Claude Code, `~/.agents/skills/subtitle-reader` in Codex after `install.sh`:

```bash
R=<this skill's folder>/scripts/reader.mjs
test -f "$R" || echo "reader.mjs not found at $R"
```

## 1. What are they watching

Title, season and episode (or a film), and the language they learn — the audio and subtitles are in that language. Infer what you can ("первая серия" = S01E01) and ask only for what's missing. Search by the title in the subtitle language or the original title; if they name it in another language, look up the original title or its IMDb id first. An IMDb id is the most precise key: for a series pass the series id with `--season/--episode`.

## 2. Get the subtitles

Source: the legacy OpenSubtitles REST API (`rest.opensubtitles.org`, no account; the script sends the User-Agent it requires).

```bash
node "$R" find  --lang de --query "achtsam morden" --season 1 --episode 1
node "$R" fetch --lang de --query "achtsam morden" --season 1 --episode 1 --dir "$D"
node "$R" fetch --lang de --imdb tt5753856 --season 1 --episode 1 --dir "$D"   # by IMDb id
```

- `--lang`: 2-letter code (de, es, fr, it, en, ru, …) or ISO 639-2 (`ger`).
- A text search is fuzzy ("dark" also returns True Detective "The Long Bright Dark"), so the script keeps only the film/series whose title is the query. If none or several match, `fetch` refuses and lists candidates with their IMDb ids: pick the right one and rerun with `--imdb`, or `--pick N` from `find`.
- `find` lists candidates best-first. Prefer a release from the platform they watch (Netflix → `WEBRip.Netflix`/`NF`): timings then match to a second or two. `--pick N` downloads the N-th.
- `fetch` saves `<query>.S01E01.<code>.srt` (or `<query>.<code>.srt` for a film; `<code>` is the 3-letter one, `ger`) in UTF-8 and prints the line count. Check the printed release name is what they watch and that it is in the right language — uploaders sometimes mislabel. Ad lines that uploaders insert ("tryray.app", "OpenSubtitles") are hidden on the page.
- Nothing found: try the original or English title, the IMDb id, no `--season/--episode` (some series are filed as films). Still nothing: ask the user for an `.srt`/`.vtt` file and copy it into `$D` with the same naming; the page reads both, any encoding.

Subtitles are copyrighted: never commit them.

## 3. Where things live

If the project's README or AGENTS.md says how it uses this skill (data folder, vocabulary file and its headings, answer language, commit rules), follow that over the defaults below.

- **`$D`, the data folder**: subtitles, `queue.jsonl` (questions), `answers/<id>.md`. If the current project already keeps subtitles somewhere (a folder of `.srt` files, or a mention in its README/AGENTS), use that. Otherwise `~/subtitle-reader`. Inside a git repo, make sure `$D` is in `.gitignore`.
- **The vocabulary file**: if the project has one (look for `words.md`, `vocabulary`, `словарь`, `Wortschatz` and its README), append there in its format and follow its commit rules. Otherwise create `$D/words-<code>.md` (`words-ger.md`) starting with `# Vocabulary` in the user's language, and tell the user the path once.

## 4. Start the page

```bash
node "$R" serve --dir "$D"     # run in the background; prints the URL (port 8765, or the next free one)
```

Open the URL for the user (`open` on macOS). Tell them in two lines: click a line's timestamp when that line is on screen to sync the clock, Space pauses it, ←/→ nudge it; highlight a word or line and press Enter; the box on the right is for something heard but not in the subtitles. The page lists every subtitle file in `$D`; after fetching a new one, a reload shows it. `--host 0.0.0.0` only if they want to open the page from another device — then say it is open to the network.

## 5. Answer as questions come in

Watch the queue:

- **Claude Code**: Monitor `tail -n 0 -F "$D/queue.jsonl"` with the maximum timeout. When it expires, re-arm it and run `node "$R" pending --dir "$D"` so nothing asked in between is lost.
- **Codex or anything without Monitor**: `node "$R" wait --dir "$D" --timeout 240` blocks until there are unanswered questions and prints them, or prints `no questions yet` after the timeout (seconds; keep it below your shell tool's command timeout). Answer, then run it again, until the user says they are done. While it blocks you cannot reply in chat — say so once at the start.

Each question is a JSON line: `id`, `ep` (subtitle file), `time`, `text` (what they highlighted), `line` (the subtitle line; for a typed question, the line on screen when they asked). Bracketed `[Name]` or `[Musik]` are speaker and sound labels — explain one only if it was highlighted. Read the neighbouring lines in `$D/<ep>` when the meaning depends on context (who speaks, irony, a sentence split across lines).

They wait with the video paused, so answer within a minute. Write `$D/answers/<id>.md`; the page shows it within two seconds. Write in the language the user chats in, short markdown (`**bold**`, `*italic*`, `- ` lists):

1. The whole line translated in context, one line; add who says it or the irony if it matters.
2. Each highlighted word: meaning here. Nouns: article/gender, plural if useful, and **what the word is built from** (root verb, prefix, suffix, compound parts). Verbs: separable prefix, the case or preposition it takes, irregular forms. Register: slang, formal, legal, regional.
3. Grammar in the line worth noticing (case endings, Konjunktiv, passive, word order) — only what is there.
4. Idioms, references and wordplay explained.

A highlighted long line: break down every word a B1–C1 learner might not know. Don't pad.

A word or line typed in chat instead of on the page: `grep -i` the subtitle file for it to get the time and the neighbouring lines, answer in chat, and add the vocabulary entries the same way.

Then add to the vocabulary file one entry per word or expression you explained (a whole line gives several), written in the user's language like the answer: `- **MM:SS · word** — gloss. <how it is built>. *Example from the line* — translation.` Put them under `## <Title> S01E01 · YYYY-MM-DD`; start a new heading when the episode or the day changes. Commit and push if the project's rules say so. In chat, one short line per answer is enough — they read on the page.

## Done

When they say they are done, or after half an hour of silence, ask whether to stop. Then stop the server and the watch, and note the time they stopped at (the time of the last question is a good guess) next to the vocabulary heading, so the next session resumes there.
