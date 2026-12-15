# claude-skills

Agent skills I use with Claude Code and Codex. Each one is distilled from tasks I actually did with
an agent, so the judgement that made the good run good is written down and repeated next time.

I put them together for my dear wife, so she has the same tools in our shared projects. If
someone else finds them useful too, that would be fun.

| Skill | What it does | The idea that makes it work |
|---|---|---|
| [`compare-buy`](compare-buy/SKILL.md) | Choose what to buy and check whether the price is real; builds a local HTML comparison | Quality and deal are scored apart, so a product cannot win just by being cheap. Must-haves are a floor, not a weight. A sale price is judged against the price history, not the strike-through RRP. |
| [`find-doctor`](find-doctor/SKILL.md) | Shortlist doctors in Austria via docfinder.at | Hard constraints filter, preferences only weigh (a stronger doctor two districts away still shows up); the strongest Kassa doctor and Wahlarzt found are compared side by side with the cost difference; claims are tied to the pages they came from. |
| [`disk-space-cleanup`](disk-space-cleanup/SKILL.md) | Free disk space on macOS, Windows or Linux, for anyone from a non-technical user to a developer | Read-only audit first, every decision recorded before the first delete, the owning app's own cleanup over `rm -rf`, admin commands run by the user. |
| [`bring`](bring/SKILL.md) | Read and edit Bring! shopping lists | A small CLI around the unofficial API, run by `uv` with inline dependencies; credentials come from environment variables or the macOS Keychain, never from the chat. |

## Install

```bash
git clone https://github.com/grippvh/claude-skills.git ~/claude-skills
~/claude-skills/install.sh                       # all skills
~/claude-skills/install.sh bring find-doctor     # or some
```

`install.sh` symlinks each skill into `~/.claude/skills` (Claude Code) and `~/.agents/skills`
(Codex), so `git pull` updates both. It never replaces an existing folder; it reports the
conflict instead. Start a new agent session afterwards.

## Layout

Each skill is a folder with a `SKILL.md`: the frontmatter `description` decides when the agent
loads it, the body holds the steps, and `references/` holds material the agent opens only when a
step needs it. Scripts carry their dependencies inline (`uv run --script`), so there is no install
step beyond `uv` (the first run downloads the dependencies).

## Tests

```bash
bring/scripts/test_bring.py     # bring.py helpers; no account, offline once uv has cached bring-api
tests/test_install.sh           # install.sh in a throwaway HOME: fresh, rerun, conflict, bad names
```

These cover the code only. The instructions to the agent are not machine-tested: they were refined
on real tasks and reviewed by a second model, and the safety rules in them (read-only audit,
consent before deleting or saving personal data) are instructions, not enforced guarantees.

## For newcomers

[PLAYBOOK.md](PLAYBOOK.md) is a short guide for someone starting with coding agents: what to ask
for, which skill answers, and how to add a few third-party skills.

## License

[MIT](LICENSE)
