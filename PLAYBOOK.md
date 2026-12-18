# Playbook: what to ask your agent

A starter guide for people new to coding agents (Codex or Claude Code). Write to the agent the way
you would brief a person: what you want to end up with, and what matters to you. The agent
usually picks the matching skill by itself; if it does not, add "use the <name> skill".

## Install (once)

The easy way: open your agent and say *"Install everything from the Install section of
PLAYBOOK.md in github.com/grippvh/claude-skills."* Or by hand:

1. Skills from this repo:
   ```bash
   git clone https://github.com/grippvh/claude-skills.git ~/claude-skills
   ~/claude-skills/install.sh
   ```
2. Bring needs `uv` and the password of your own Bring! account (share the family list inside the
   Bring! app). Replace `you@example.com` with your Bring! email; the command then asks for the
   password, so it never appears in a chat:
   ```bash
   brew install uv
   security add-generic-password -s bring -a you@example.com -w
   ```
3. grilling and wayfinder (Matt Pocock's skills), per that project's README:
   ```bash
   codex plugin marketplace add mattpocock/skills
   codex plugin add mattpocock-skills@mattpocock
   ```
   In Claude Code: `claude plugin install mattpocock-skills@claude-plugins-official`.
4. logo-design (copied, as its author describes for Codex):
   ```bash
   rm -rf /tmp/logo-design-skill && git clone --depth 1 https://github.com/kaankiziltug/logo-design-skill.git /tmp/logo-design-skill
   mkdir -p ~/.agents/skills
   [ -e ~/.agents/skills/logo-design ] || [ -L ~/.agents/skills/logo-design ] || cp -R /tmp/logo-design-skill/skills/logo-design ~/.agents/skills/
   ```

Start a new agent session afterwards: skills are loaded at start. Update this repo's skills with
`git -C ~/claude-skills pull`.

## What you want → what to say

| You want | Say something like | Skill |
|---|---|---|
| Choose something to buy, check a sale | "I want an air fryer under €200 for two people. Which one, and is the Black Friday price real?" | compare-buy |
| Watch a price | "Watch the price of this projector, check mornings and evenings" | compare-buy |
| Groceries on the shopping list | "Put everything for a bolognese for 4 on Bring" | bring |
| Learn words from a series | "We're watching Dark episode 1 in German, I'll highlight words" | subtitle-reader |
| Find a doctor | "I need a dermatologist for a mole check" | find-doctor |
| Free up disk space | "My Mac is almost full, what can go?" | disk-space-cleanup |
| A logo or icon | "Make a logo for my coaching practice" | logo-design |
| Think a plan through | "Grill me on my moving plan" | grilling |
| A project that spans weeks | "/wayfinder Goal: …" | wayfinder |
| A question for Austrian authorities | the template below | — |

What to expect:

- **compare-buy** answers a quick question in chat; for a real comparison it makes a folder with
  an `index.html` page — photos, prices, links, scores — and checks each price against its
  history where one exists, so a fake discount usually shows; without history it says so. A price watch runs only while your
  computer (or the agent's scheduler) is on, and the agent tells you if it could not set one up.
- **bring** turns a recipe into list items with German catalogue names, so they get their icons.
- **subtitle-reader** finds the subtitles and opens a page on your computer; the video plays
  wherever you like. Click a line's time once to sync, highlight what you don't know, and the
  answer appears on the page in a few seconds and goes into your vocabulary file. Needs Node
  (`brew install node`). Expect about 10 minutes of video per half hour if you ask a lot.
- **find-doctor** asks once for your insurance fund (ÖGK, SVS…), district and languages. It shows
  the strongest Kassa doctor and Wahlarzt it found, with the cost difference, and saves a file
  only if you want one. Chest pain, breathing trouble, stroke signs: call 144, not an agent;
  1450 answers "is this urgent?".
- **disk-space-cleanup** first only looks, then shows a list sorted by risk; nothing is deleted
  until you have decided on every item.
- **logo-design** starts with questions about the brief, then shows several directions.
- **grilling** asks questions in rounds and suggests an answer to each — agree or correct.
- **wayfinder** runs only when called. It breaks a big goal into decision tickets and works through
  them one by one; without an issue tracker it keeps the tickets as files in the project.

## Template: questions for authorities

Visas, residence permits, taxes, insurance, fines: no skill, because mistakes are expensive — ask
for sources instead:

```text
Question: <what you need to find out or do>.
My situation: <citizenship, residence permit and until when, insurance, job, relevant dates>.
I need:
1. An answer with links to official sources (oesterreich.gv.at, wien.gv.at, ris.bka.gv.at, the
   authority's own site), each with the date it was checked.
2. The key conclusions separately, each re-checked against the source itself: does the rule
   actually apply to my case?
3. A list of what could not be confirmed, and whom to call or write to.
```

Document and insurance numbers are not needed for an answer — keep them out of the chat.

## Rules for your projects' AGENTS.md

Paste into the `AGENTS.md` of your projects; the design rule matters where you make websites,
logos, slides or layouts:

```markdown
## Questions and results
- A question ("how would you…", "why…", "what do you think…") gets an answer in chat; files stay
  as they are until you are asked to change or write something.
- Open a finished result meant to be looked at (HTML page, image, PDF) yourself — `open <file>`
  on macOS — and give the path in addition, not instead.

## Design
Before building anything visual (website, logo, slides, layout), show 3–4 different options as
pictures and wait for a choice. Small fixes need no options.
```

## When something is off

- The skill did not kick in → name it: "use the compare-buy skill".
- The skill is missing → start a new session; if that does not help, run
  `~/claude-skills/install.sh` again and read what it prints.
- The result is not what you wanted → say what exactly is wrong instead of starting over.
