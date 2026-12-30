# L'Assemblée en mots (prototype)

Votes, deputies, groups and speeches of the current French term (17th, since July 2024), built
only from the Assemblée's open data. No paid API anywhere. The only AI step is the tone score, a
local model.

```bash
python3.12 -m http.server 8033 --bind 127.0.0.1 --directory france/site
```

Run that from `ep_discourse`, then open http://localhost:8033. To rebuild: `./update.sh` (new
files) or `./update.sh 2026-12-28` (same files again).

## What is in it (snapshot of 28 December 2026)

| | |
| --- | --- |
| Roll calls | 10,506, from 8 Oct 2024 to 18 Dec 2026, no number missing |
| Ballots cast | 1,515,112 |
| Deputies | 658 people for 577 seats (resignations, ministers, by-elections) |
| Speeches | 146,880, of which 138,461 by people with a seat this term |
| Votes linked to a bill | 10,186 of 10,506 (4,841 named by the Assemblée, 5,345 matched by us) |

## Files

- `fr/`: parsers, standard library only.
- `build_db.py` writes `data/france/france.sqlite`; `check.py` compares it with the source.
- `export_site.py` + `web/` write `site/` (static; `--web` copies only the page itself).
- `web/ranking.js` is the ranking page (`#/ranking`): one line per person
  and role with at least 20 speeches, by average tone or by the gap to their own side in the same debate
  on the same day (at least 3 speeches by others, at least 20 such speeches). Margins are 95%.
- `fetch_images.py` gets portraits and party logos from Wikimedia Commons (free licences only) into
  `web/img/`, with `web/images.json` and `web/credits.json`. Deputies are matched on the Assembly's id
  (Wikidata P4123), never on a name; candidates and parties are listed by hand in the script. The site
  shows author and licence under each profile portrait and all of them on `#/credits`. Logos are
  trademarks: a group shows the logo of the party it is named after (not GDR, LIOT, NI; SOC has no free file).
- `export_discourse.py` writes the Discourse page's data: one row per scored speech and the sentences in
  blocks of 100. Topics are the Assembly's own debate titles; the committee comes from the bill debated.
  The site has its own look on purpose (30 Dec 2026): same features as `/discourse` on Check Some Votes,
  not the same design.
- Raw files: `data/raw_an/<day>/` with checksums. **Do not publish them**: they contain birth
  dates, addresses and the names of assistants. The parsers never read those fields.

## Tone and presidential candidates

Same model and thresholds as for the EU speeches (`classla/xlm-r-parlasent`, run on this Mac).

```bash
PY=/opt/homebrew/Caskroom/miniforge/base/envs/epd-arm/bin/python
$PY tone_prepare.py      # Assembly speeches of 50 words or more
$PY tone_candidates.py   # candidates.json -> their speeches + random speeches by others
$PY tone_score.py data/processed_an/analysis_set_an.csv parlasent_v0.2.0_an            # hours; resumes
$PY tone_score.py data/processed_candidates/analysis_set_candidates.csv parlasent_v0.2.0_candidates
$PY tone_score.py data/processed_an/analysis_set_an.csv parlasent_v0.2.0_an --report   # what is scored so far
$PY tone_summary.py && python3.12 export_site.py
```

- State on 30 Dec 2026: all 67,959 Assembly speeches (50 words or more, up to 18 Dec 2026) and all
  10,987 candidate and comparison speeches are scored.
- Compared only within chamber, term and side: ministers with ministers, opposition with opposition,
  government side with government side (`fr/sides.py`). Current Assembly: opposition -0.38,
  government side -0.22, so mixing them misled.
- Sides are what groups declared to the Assembly. The official field is empty for the current term:
  there they come from the published declarations, read on the French Wikipedia page of the 17th
  term, including the Droite républicaine's switch of 8 October 2024. Checked against 37 motions of
  censure: every declared opposition group except LIOT voted for one by a majority, and no
  government-side group did.
- The Senate publishes no declarations. Its groups take their party's side at the Assembly; UC,
  RDSE and the new UNT group are on neither. **This is our reading, not an official label.**
- Check: 120 random sentences rated blind by an AI (Claude), **not by a person**. Spearman 0.86, same
  band 73 %, model 0.28 too negative on 0-5. It cannot tell hostility from a grim topic. A blank
  sheet for a human rater is in `data/validation/parlasent_v0.2.0_an_random/`.
- `candidates.json` is provisional: Toute l'Europe's list of 24 Dec 2026 plus Xavier Bertrand.
- Gap: the 2017-2022 Assembly file (149 MB) keeps cutting off while downloading.

## Hostility (clear attacks)

```bash
$PY hostility_score.py --status      # what is scored
$PY hostility_filter.py              # about 2 minutes: which sentences the big model must read
$PY hostility_score.py               # resumable; writes attacks.csv when finished
$PY hostility_second.py embed        # about 15 minutes, resumable; then train, then apply
python3.12 hostility_watch.py        # live view
```

- An attack goes after a person, group or the government itself; criticism of a policy does not count. Rules and
  labels: `data/validation/hostility_an/`. All labels are by an AI (Claude), **not by a person**.
- `hostility_model.npz`: logistic regression on layers 17 and 24 of the tone model, 830 training sentences.
  300 unseen sentences: AUC 0.97 (tone alone 0.69), but only 23 attacks among them.
- 332,880 of 754,957 sentences read by the big model. A small filter set aside the other 422,077 as very unlikely;
  on a random sample it lost about 10 % of the attacks among the less negative sentences, about 1 % of all.
- **v0.2** (`hostility_second.py embed`, then `train`, then `apply`; run after `hostility_score.py`). A blind check of
  601 sentences showed v0.1 was right only about 70 % of the time at its cut-off (+1), not the 45 of 50 first reported:
  that figure came from the check used to choose the cut-off. A second model (layers 17, 20, 24, about 2,500 labels) now
  re-reads the 47,596 sentences above -1 and keeps those above +1: 2,725 clear attacks instead of 7,985.
- Fresh blind test, never used for training, cut-off fixed beforehand (`second_test.csv`): **112 of 142 right (79 %)**;
  opposition 50 of 60, government side 37 of 52, ministers 25 of 30 (95 % margins 72-91, 58-82, 66-93).
  (The sample was drawn from what an earlier fit placed above +0.5, so 157 later additions are thinly covered.)
  The ranking lists only people with 5 or more marked sentences.
  Just under the cut-off about 6 in 10 were attacks too, so it misses more than half of them. How evenly it misses them
  between sides is unknown, so **sides are never ranked together**. Same AI for labels and checks.
- A person's figure is attacks per 100 sentences, with a 95 % margin that treats the speech as the unit.

## Wording repairs

`fr/wording.py` leaves out stage directions the record prints inside a speech ("Applaudissements...") before a tone is
averaged (92 Assembly speeches change) and gives a debate one name ("(suite)", capitals, hyphens), 501 debates in all.

## Links that stay valid

`#/speech/<sitting>/<position>` is one speech. Filters name debates by slug and people by their Assembly number, not by
row, so shared links survive a rebuild. The ranking can be downloaded as a CSV.

## Traps in the source, and what we do

1. **A seat's `dateDebut` is the election day, not the day someone took office.** Used naively,
   up to 646 deputies "sit" at once and substitutes are absent for years before they arrive. We
   use `datePriseFonction`; then it is never more than 577, and nobody voted without a seat.
2. **Absent deputies are not published.** `nonVotants` are only ministers and whoever presides.
   Absence is derived, by the same rule as on the EP side.
3. **Motions of censure record only votes for.** They are left out of every figure.
4. **`positionMajoritaire` contradicts the group's own ballots in 3 % of cases.** We count the
   ballots, like the EP side does.
5. **`nonVotantsVolontaires` inside a group is a copy of the abstentions.** Ignored.
6. **14 votes name no group**; there the deputy's dated membership decides.
7. **The bill is named for 45 % of votes.** Otherwise: title plus same sitting. Right in 4,615 of
   4,634 cases where the answer is known. 320 votes stay unlinked, with the reason stored.
8. Vote no. 1 lists 21 excused by name but 10 in its total. That is in the source.

## How far to trust the figures

- Totals, results and seats: equal to the source for every vote (`check.py`).
- Voting with the group: compared with Datan's published scores (file of 16 Nov 2026) for 564
  deputies: Spearman 0.97, median difference 0.3 points. The two largest gaps (Brun 45 against
  our 96, Delannoy) are deputies who left their group; we compare each ballot with the group they
  were in that day. Among the 540 who never changed, the largest gap is 8.4 points. The biggest
  ones we looked at (Serva, Molac, Taupiac, Warsmann) all sat in LIOT, a small group that often votes freely:
  6-8 % of their votes are ties inside the group (left out here), and in 2-13 % they were its only voter, which counts as
  voting with it (up to 1.7 points). That may explain part of the gap; **we have not shown that it does**.
- "Took part in votes" is **not attendance**. Half of all votes had 130 voters or fewer.

## Licences

- Assembly data: [Licence Ouverte](https://data.assemblee-nationale.fr/licence-ouverte-open-licence).
  Free reuse, the source must be named.
- Portraits and logos: Wikimedia Commons, each under its own licence, listed on the site under `#/credits`.

## In this repository

`main` holds the code. The branch `gh-pages` holds only the built site, ready for GitHub Pages.
The raw files, the database and the scores stay out: the scripts expect them in `../data/`.

## Not in it

Summaries and AI topics (the lead committee stands in as an official topic), translations of
titles and speeches, amendment texts, earlier terms, and the Senate (its speeches are used only
for the candidates' tone).
