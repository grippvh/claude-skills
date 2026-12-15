---
name: bring
description: Read and edit the user's Bring! shopping lists (getbring.com): show lists, add items with quantities, check items off, remove them. Use whenever the user wants something on their shopping/grocery list — "закинь в Bring", "добавь в список покупок", "что купить" after a recipe, "put this on my shopping list", "what's on the Einkaufsliste", "отметь купленное" — even if they don't say "Bring" explicitly.
---

# Bring! shopping lists

All work goes through `scripts/bring.py` next to this SKILL.md (unofficial Bring! API, `bring-api` package, run by `uv` — no install step). Set `S` to it inside the folder you loaded this SKILL.md from (after `install.sh`: `~/.agents/skills/bring` or `~/.claude/skills/bring`):

```bash
S=~/.agents/skills/bring/scripts/bring.py   # this skill's folder + /scripts/bring.py
test -f "$S" || echo "bring.py not found at $S"
"$S" lists                                 # all lists, marks the default
"$S" show [--list "Zuhause"]               # open items
"$S" add  [--list NAME] "Milch" "Rinderfilet:500 g" "Schlagobers:2× 250 ml"
"$S" done [--list NAME] "Milch"            # checked off → "recently purchased"
"$S" remove [--list NAME] "Milch"          # deleted completely
```

Every command prints the list afterwards, so you can confirm the result to the user without a second call. Without `--list` the account's default list is used; run `lists` first if the user names a list you haven't seen.

## Item names

- Format is `name:specification` — the part after the first colon is the quantity/note shown under the item.
- Use **catalog names in the list's language** — for a German list: Milch, Butter, Schalotten, Weißkraut, Schnittlauch, Rindsuppe. Bring! maps those names to its catalog — that's what gives items their icon and sorting. Unknown names still work, they just show as custom items with a letter icon.
- One product per item; put the amount in the specification, not in the name.

## Turning a recipe into a list

Aggregate first (one entry per product, summed amounts), drop pantry staples the user said they have (salt, oil…), then `add` them all in one call. Show the user what you're about to add if it's more than a handful of items or there is any doubt about scaling.

## Setup / errors

Credentials come from `BRING_EMAIL`/`BRING_PASSWORD` or the macOS Keychain item `bring`. If the script says "No credentials", tell the user to run (password is prompted, never goes into chat):

```bash
security add-generic-password -s bring -a their@email -w
```

Login failure with a correct email usually means the account uses Google/Apple sign-in and has no password — the user must set one in the Bring! app. The API is unofficial; if it starts returning errors that look like a changed endpoint, `uv run --refresh --script "$S" lists` picks up the latest library version.
