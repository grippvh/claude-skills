---
name: find-doctor
description: >
  Find and shortlist doctors in Austria (especially Vienna) via docfinder.at — match by
  specialty, district, insurance and rating, and give a ranked shortlist (saved as a case file
  if the user wants). Use this WHENEVER the user wants to find, choose, or compare a doctor / Arzt / Facharzt /
  specialist (dermatologist/Hautarzt, dentist/Zahnarzt, gynecologist, orthopedist, etc.), has a
  referral (Überweisung) to a specialist, asks "which doctor should I go to" or "who's the best
  X in Wien", mentions docfinder / Arztsuche, or needs to book a medical appointment in Vienna or
  Austria — even if they don't name docfinder. Also covers ÖGK / SVS / BVAEB / Wahlarzt vs
  Kassenarzt coverage and reimbursement when choosing a doctor.
---

# find-doctor

Pick the right doctor in Austria: search **docfinder.at**, extract the facts that decide the
choice (insurance contract, rating, services, location, languages), and give a ranked shortlist.

**Urgent symptoms come first.** Chest pain, breathing trouble, signs of stroke, heavy bleeding or
sudden severe pain: tell the user to call **144** (or 112) now, before any search. For "is this
urgent?" without such signs, **1450** is the medical advice line.

## 1. Know the user's profile

The ranking depends on four facts about the user:

- **Insurance fund:** ÖGK (employees), SVS (self-employed), BVAEB (public sector), or private.
- **City and home district** (Vienna: Bezirk number or PLZ).
- **Languages** for the visit — a bonus, or a requirement when the user needs it.

Look for them in what you already know about the user (memory, `AGENTS.md`, earlier messages).
Ask in one short question only for what is still missing. Store the profile for next time only
when the user agrees. State the profile you are using in one line.

## 2. Confirm the request

Gather the **specialty**, the **reason** (e.g. Muttermalkontrolle — it decides which services to
check) and any **hard constraint** the user imposes ("must be Kassa"). Fill other gaps with the
profile and state the assumptions.

## 3. Find candidates on docfinder

docfinder URL patterns:

- Listing: `https://www.docfinder.at/suche/<fachrichtung>/<plz>-wien`
  (e.g. `.../suche/hautarzt/1200-wien`) — names, ratings, review counts, addresses.
- Profile: `https://www.docfinder.at/<fachrichtung>/<plz>-wien/<name-slug>`
  (slug = lowercase, hyphenated, umlauts expanded ü→ue, ö→oe, ä→ae; titles like Dr./OA dropped).
- Reviews: append `/bewertungen`. Services: append `/leistungen/<service>`.

Use web search restricted to docfinder.at to discover profiles and correct slugs, then fetch the
listing pages. Search the home district first, then the neighbouring districts.

**Vienna PLZ ↔ Bezirk:** `1<NN>0`, NN = zero-padded Bezirk (1010 = 1., 1090 = 9., 1200 = 20.,
1220 = 22.). Derive the Bezirk from the PLZ yourself; page summarisers sometimes mislabel it.

Done when the candidate set covers the home district and at least one or two districts beyond it.
The result is the strongest options found in that area, not a proven "best".

## 4. Pull the deciding facts

For each promising candidate, fetch the profile and extract:

- **Kassenverträge** — which funds? Is the user's fund (or "alle Kassen") listed, or is it
  Wahlarzt / Privat?
- **Rating and review count.**
- **Address and Bezirk.**
- **Relevant services** for the reason (moles: Muttermalkontrolle, Auflichtmikroskopie /
  Dermatoskopie, excision + histology). Confirm the specific study is offered — a radiology
  institute doing CT/MRT may still lack Sonographie.
- **Appointment policy** — Termin required, or walk-in ("Terminvereinbarung nicht erforderlich")?
  Often the deciding convenience factor, especially for imaging.
- **Languages.** Profiles often omit them; a missing language is "unknown", worth a phone check.

docfinder is dynamic: the insurance line sometimes does not come through on the first fetch. When
the Kasse is missing, re-fetch a sub-page (`/kontakt`, `/bewertungen`) or search the doctor's name
+ "Kasse ÖGK SVS Wahlarzt" and check the practice website, arztsuche24 or herold. "Alle Kassen"
covers every fund; still mark it "confirm by phone".

Every claim in the shortlist comes from a fetched page. Mark anything unverified as unverified and
say how to confirm it.

Done when the strongest Kassa option and the strongest Wahlarzt are named with sources, or you can say
which of the two you could not find and why.

## 5. Rank — soft preferences, not filters

Hard constraints the user states are filters. Everything else is a preference — a trade-off, not a
gate: a strong doctor who misses one preference stays visible.

1. **Kassa over Wahlarzt — but not absolutely.** A Kassenarzt with the user's fund is billed via
   e-card. A Wahlarzt with a much stronger fit (the actual sub-specialist for the problem, far
   better reviews) is still shown with the cost spelled out.
2. **Closer is better — but not absolutely.** A notably better doctor a few districts further out
   is worth showing.
3. **Rating weighs score and volume.** 5.0 from 4 reviews is weaker than 4.5 from 128. Reviews
   describe the experience (waiting, manner, organisation), not clinical quality. Read the
   negative ones for recurring themes.
4. **Language is a bonus**, unless the user said they need it.

Lead with one clear recommendation, then show the strongest Kassa option and the strongest
Wahlarzt with an honest comparison. With few verified candidates, call the shortlist provisional
and say what is missing.

## 6. Offer a case file

The answer in chat is the main result. Offer to save it as a file (suggest
`medical/<specialty>.md`) and write it only when the user agrees, at the place they choose. If
that folder is inside a git repository, say so: a commit would publish it to everyone with access.
The file holds the search — doctors, criteria, links, next steps; diagnoses, insurance numbers and
scans stay out. Write in the user's language; keep German medical and booking terms in German,
they matter at the Ordination.

```markdown
# <Specialty> — <reason> (<German term>)

**Date:** <YYYY-MM-DD>   **Status:** <shortlist ready — recommendation: ...>
**Criteria:** <fund, districts, rating, language — and which were soft>

## ⭐ Recommendation — <why it wins>
<name> — <PLZ + Bezirk, address>
- Kasse: <fund or Wahlarzt> → <what that means for cost>
- Rating: <score / N Bewertungen>
- Booking: <online link / phone> · website · docfinder link

## Alternatives — Kassenärzte by rating
| Doctor | Bezirk / Adresse | Kasse | Rating (reviews) | docfinder |

## Strongest Wahlarzt (pay upfront, the fund refunds part — see its rules)
<name> — <why>, rating, link

## Next steps
- [ ] book (phrase to use: "<Leistung> ..."; confirm the fund on the phone)
- [ ] bring: e-card + Überweisung
```

## 7. Present

In chat: the recommendation first, the Kassa-vs-Wahlarzt trade-off, concrete booking steps (the
German phrase to say, what to bring: **e-card + Überweisung**), a short list of docfinder source
links, and the case file path if one was saved.

## Austrian insurance primer

Rules change and differ per fund: link the fund's current page instead of promising an amount.

- **Kassenarzt / Vertragsarzt:** contract with the fund, billed via e-card. ÖGK: no co-payment
  per visit. SVS: usually a Selbstbehalt (20 %, halved with the "Selbständig gesund" programme;
  details depend on the insurance group). Downside: in some specialties (e.g. dermatology in Vienna) Kassa slots are scarce —
  weeks or months out.
- **Wahlarzt:** private bill; the patient pays, submits the invoice to the fund and gets back part
  of what a Kassenarzt would have cost — typically up to 80 % of the Kassentarif, not of the
  invoice. ÖGK may refuse the refund when a Kassenarzt and a Wahlarzt of the same specialty were
  both visited in the same calendar quarter, and refunds one Wahlarzt per specialty per quarter;
  exceptions exist, so check the fund's page. Usually faster appointments; many top-rated specialists are Wahlärzte.
  ÖGK: https://www.gesundheitskasse.at/cdscontent/load?contentid=10007.870516 ·
  SVS: https://www.svs.at/cdscontent/?contentid=10007.816681&portal=svsportal
- **Privatarzt:** the statutory fund pays nothing; a private supplementary insurance may.
- **"Alle Kassen"** = ÖGK + SVS + BVAEB + KFA.
- **Überweisung:** most funds let you see a Facharzt without one, but some practices expect it;
  bring it when you have it.

## Specialty notes

- **Imaging / Radiologie (Röntgen, Sonographie, MRT, CT, Mammographie):** a Zuweisung is required,
  and institutes are usually "alle Kassen" — rank on rating, location and appointment policy
  instead of Kassa vs Wahlarzt. Preparation depends on the examination (abdominal ultrasound is
  usually done nüchtern, pelvic ultrasound often with a full bladder): tell the user to follow the
  institute's own instructions.
