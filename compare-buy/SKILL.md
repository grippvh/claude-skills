---
name: compare-buy
description: >
  Research what to buy and whether the price is real: shortlist products, check independent tests
  and price history, score quality and deal separately, and build a local HTML comparison with
  photos, prices, links and scores. Use whenever the user wants to choose or compare something to
  buy — appliances, electronics, a used laptop on willhaben, furniture, a holiday package — asks
  "which one is best", "is this a good deal", "is the Black Friday discount real", "найди лучшее
  по цене/качеству", or wants a price watched until it drops.
---

# compare-buy

Help the user buy the right thing at a real price. Two questions, kept apart the whole way:
**how good is it for this user** (quality) and **how good is this price** (deal). One merged
number hides which of the two drives the ranking.

A quick question ("is this Black Friday price real?") gets a direct answer in chat. When several
candidates are compared or the user asks for it, work in a folder per purchase, e.g.
`airfryer-2026-11/`: `notes.md` (findings, sources, dates, what is left to check — enough to
resume later), `index.html` (the comparison), `img/` (product photos). For a quick answer the
steps below still apply; their results go in the chat instead of files.

## 1. Pin down the need

Get, in one round of questions with your suggested answers:

- what it is for and who uses it (size of household, room, use case);
- **budget**;
- **must-haves** — these become a hard floor that excludes candidates;
- **nice-to-haves** — these become weights;
- new, used, or both; any deadline (a sale ending, a trip date).

A requirement is a floor, not a weight: a 16 GB laptop for someone who needs 32 GB is out, not
"scored a bit lower" — a cheap item wins any value ratio otherwise.

Done when the floor, the weights and the budget are written in `notes.md`.

## 2. Collect quality evidence

Start from independent tests, then specialist reviews; keep user reviews as a separate signal:

- DACH: Stiftung Warentest, VKI / Konsument (often paywalled — third-party summaries quote the
  grades), c't / heise for electronics; RTINGS for TVs, monitors, projectors, headphones.
- Note the test date and the exact model number tested; variants (`NA547/07` vs `NA555/00`) can
  differ.

Shortlist the models that pass the floor — usually 3–8, fewer when the market is small. Score
each 0–100 from the weights where evidence exists; without evidence the score is "unknown", not a
guess. The weights are a judgement call: show them.

Done when every shortlisted model has a score or an explicit "unknown", with the evidence in
`notes.md`.

## 3. Check the price is real

Search where the user lives, in the local language, on local shops: for Austria geizhals.at
(price comparison with history), the shops it lists (MediaMarkt, Amazon.de, alza.at,
galaxus.at), and willhaben.at for used items.

- A strike-through price is usually the RRP (UVP), not the recent price, so "−50 %" says nothing.
- Judge a price against the product's **price history** where one exists (geizhals.at has a
  price chart per product): read the low and the typical price over the last 12 months, or over
  the shorter period the history covers, and say which period and source you used.
  - `MIN` — at the low of that period
  - `GOOD` — clearly under the typical price
  - `NORMAL` — around the typical price
  - `OVER` — above it; worth waiting
  - `NO HISTORY` — new product, used item, package deal, or only a few weeks of data: compare
    across shops only and say so
- Compare the final price: shipping, the exact variant and what is in the box.
- Used: compare with the new price and with similar listings; a dealer ask and a private ask are
  different markets.
- Record shop, price, date and link for every number.

When pages need a browser, use a separate scratch browser profile, not the user's own logged-in
session.

Done when every shortlisted model has its best found price with shop, date, source and a deal
label — "best found", since no search sees every offer.

## 4. Build the comparison page

One local `index.html`, readable without the chat:

- a card per candidate: photo, exact model, best price + shop + date, deal label, quality score
  with its breakdown, 2–3 pros and cons, links to the shop and to the test;
- the floor and the weights at the top, so the user sees why the order is what it is;
- unknowns shown as unknown, never filled in by guess;
- static HTML: text from shop pages goes in as escaped text, and no scripts are copied from them.

Keep it local; publish it online only if the user asks. Open it for the user (`open index.html`
on macOS) when the environment allows; otherwise give the path.

## 5. Recommend

In chat, briefly: the pick and why (quality + deal), a cheaper alternative, and "wait" when the
best candidates are `NORMAL` or `OVER` and a sale is near.

## Price watch (only when asked)

When the user wants a price watched, check that this environment can schedule a recurring task
(the agent's scheduler, cron, launchd). If it can, set the re-check at the times they name,
confirm it was created, and on each run compare with the last result in `notes.md` and report only
what changed (new low, back in stock, offer gone). If it cannot, say that no watch is running and
offer the manual alternative (a price alert on geizhals.at or in the shop). Mention that a local
watch runs only while the computer is on.
