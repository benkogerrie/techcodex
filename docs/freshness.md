# Keeping the data current

A user must be able to tell a current snapshot from an old one at the moment of the question. `src/lib/freshness.js` decides this at request time, so a stopped job cannot leave a stale "current" label behind. `get_data_freshness` lists every source. Other tools attach the same result as `freshness`. `/freshness.json` holds the facts without a verdict.

| Status | Meaning |
| --- | --- |
| `current` | Compared within the allowed period, without an open difference |
| `changed_at_source` | The publisher changed something that is not in the snapshot |
| `overdue` | The last successful comparison is too old |
| `unverified` | The latest comparison is missing or failed |
| `not_monitored` | No automatic comparison exists |

| Sources | Check | Allowed age | When something changes |
| --- | --- | --- | --- |
| NL, DE, SE, HR, BE, LV | Daily | 48 hours | Published automatically |
| CZ, DK, FI, LT, SK | About every four days | 8 days | Small, valid changes are published. Large ones await review |
| PL, HU, FR, ES, IT | About every four days | 8 days | Differences are listed per registration and await review |
| Modules 1–13, harmonised standards, vehicle safety, marine equipment | Daily | 72 hours | Reported and awaiting review |
| ECHA Candidate List | Daily | 72 hours | Edition and identities from six public sources. The direct ECHA table is separately marked unverified |
| IE and workplace inspections | Daily | 72 hours | Two INAB samples and 24 selected official sources for NL/DE duties |
| AT, BG, CY, EE, GR, LU, MT, PT, RO, SI | Daily | 72 hours | Directory identities and links only. Individual entries are outside this comparison |
| EU wallets and Cyber Resilience Act bodies per country | Daily | 48 hours | Published automatically, with each version and change kept. Unknown formats, signers and sudden losses await review |
| EU laws behind the inspection duties per country | Daily | 72 hours | New amendments, corrigenda and repeals are reported. Read them, then update `data.js` and `reviewed-acts.json` in `src/lib/inspection-duties` |
| National inspection intervals | None | None | Read by hand on the review date. Answers say `not_monitored`. Overviews of inspection companies are leads only: an interval gets the level `national` after the act or its authority confirmed it, otherwise `national_unchecked` |
| Food editions and publication history | Daily | 48 hours | Compare 60 publications and 229 relations for 15 EU acts independently |

## Jobs

- `source-check.yml` starts `python scripts/freshness/monitor.py --publish` at 05:47 UTC. The Python runner checks the six dedicated scheduled imports, invokes the legal comparisons in `laws.mjs`, compares the food publications, inspections and reference links and rotates through up to three national scripts. An edit to an individual country importer also triggers that specific comparison in the pull request and on main. Start it manually with country codes to force specific registers. Only a separate main-branch job can write the checked artifacts after the build and endpoint tests.
- Run `python scripts/freshness/monitor.py --out /tmp/techcodex-check.json` for a dry run. This leaves national importers and tracked files untouched. Requires Node 22, Python 3.12 with requests, beautifulsoup4, lxml, pdfplumber 0.11.9 and pdftotext from poppler-utils. `python -m unittest discover -s scripts/freshness` runs offline checks.
- [Source checks](https://techcodex.org/freshness) shows coverage, last successful check, differences and failures. The dated initial measurements for new sources are used only until a scheduled entry exists. Adding a source cannot renew an old check.
- `country-progress.yml` reads five official EU lists at 07:33 UTC and writes `data/progress`: the latest reading per list, every version as a factual extract and `history.json` with changes per country. The Commission signs the two wallet lists. A new signing certificate stops the check until its fingerprint is added to `SIGNERS` in `scripts/progress/lists.mjs`. An empty result under the Cyber Resilience Act counts only if the publisher’s feed for that act is empty too. The NANDO pages are read in a browser because their search needs a key that belongs to the website. A list of more than 30 results stops the check, since only the first page is read. Changes are posted to one issue. `claimed` functions come from the country itself. Only `certified` rests on an assessment. A missing country never means that nothing exists there. A list that empties, or loses two or more entries and over a fifth at once, is refused. After review, start the whole workflow by hand with the code from the error (`list-id:content`) in `accept`. That stores exactly this content once. An older list is always refused. Start the whole workflow rather than only the failed job, which would repeat its message. The job writes `data/progress`, so do not edit it by hand. `/progress` and the MCP tool `get_country_progress` show the readings per country. Both decide when asked whether a reading is still current. If not, the tool answers `not_verified` and gives the last known entries separately.
- `freshness-watch.yml` reads the live site every three hours, restarts jobs older than 26 hours (weekly sources: 7 days) and keeps one issue. It comments only when the list of affected sources changes and closes the issue when all is resolved.

A failed attempt keeps the date of the last success. The source is immediately unverified, or remains changed if an earlier difference is still unresolved. The last attempt throttles retries. A successful comparison clears the failure.

## Checking a failed import

If the Lithuanian distribution redirect returns HTTP 500 without a retry instruction, verify the same dataset, resource and both target URLs in the publisher’s DCAT export. The register pages must still be read. An unexpected redirect or denied request stops the check. For Germany, a timeout on the federal laws download allows an independent comparison with the [federal legal portal](https://testphase.rechtsinformationen.bund.de/). It must identify the one edition in force for the day in Berlin. The seven provisions have separate checks for their exact XML, including tables and footnotes.

For a diagnostic note only, run `python scripts/freshness/recheck.py FR IT LT` to compare selected national snapshots in temporary directories. The command produces a receipt only when all comparisons match, including zero changes for auto-published registers. A reviewer can record this JSON in `data/freshness/rechecks.json`. The website shows a dated note only for an identical snapshot and a later independent success. The note cannot reset the scheduled check, change a status, suppress a warning or replace a missing source. The next scheduled attempt supersedes the note.

## Reviewed updates on 28 December 2026

The 27 December NANDO API snapshot contains 517 notifications. The public supplement adds three Dutch entries under Regulation 2023/1230, bringing the two publication sets to 520 notifications. The 63 public entries under this regulation include NB 1869. Its RSS title conflicts with the end date on the detail page and PDF, so the record calls for confirmation. API-only metadata remains empty. The dated PDF list is evidence of this comparison. Each run compares the seven RSS feeds against their reviewed identifiers and hashes.

PCA rotates the download paths for its Polish annexes. The index leads to each official profile and keeps the reviewed document hash, page where available and verification date. A URL change alone leaves the method comparison unchanged only if the official profile, registration, page, method labels and pinned PDF evidence still match. The comparison covers the directory and three pinned method registrations. The other PDF hashes and the 19 partial suspensions remain dated reviews.

On 30 December 2026 three more entries under Regulation 2023/1230 were added: NB 0477, NB 0948 and NB 1016. That makes 523 notifications and 66 entries under this regulation. The RSS title of NB 0948 also conflicts with the end date on the detail page and PDF.

## Limits

The NANDO check sees the ten latest notifications per act. The EA check sees names and acronyms. The check for harmonised standards searches the titles of decisions based on Regulation (EU) No 1025/2012. The vehicle safety check sees acts that amend or correct Regulation (EU) 2019/2144, not changes inside the listed UN Regulations. The marine equipment check sees new requirement acts under Directive 2014/90/EU and corrigenda of the current one, not new IMO resolutions or testing standards. Registers can change between two checks. No status confirms an individual accreditation.

## Adding or updating a source

Add it to `scripts/freshness/registry.mjs`. When a reviewed snapshot is refreshed, update its pin or `snapshotAt` in the same pull request and rerun the check. Never change a pin only to silence a report.

## Independent evidence

From a clean checkout of main run `python -B scripts/freshness/independent_run.py` with the same dependencies as the main job. A separate scheduled runner checks for new failures and impending expiry. Healthy primary jobs normally need no extra traffic. The runner compares publications without editing the data. It writes only `data/freshness/independent.json`. Exit 2 means at least one result needs attention. Inspect the new evidence even on exit 2. Retain the previous snapshots and use the normal review, tests and deployment path for this file. Do not copy the job’s timestamps into the primary status file.

- The second runner executes the FR, IT and LT importers in isolation, validates the candidate and compares all fields. Only LT retrieval timestamps are normalised. The French run also checks the list of holder publications. Of 120 French records, 99 registrations are checked and 21 remain dated COFRAC references. Of 167 Italian records, 165 are checked and two remain dated ACCREDIA references. The initial Lithuanian comparison covered 293 records and the 686 links listed by the publisher. It did not download all linked documents. Method labels remain dated reviews.
- The ECHA comparison checks the edition and 253 identities using the French REACH service, the French ministry annex and two Norwegian notices, then compares identities and grounds with a Swiss workbook and explanatory report. EU publications support 59 additional grounds on 37 entries. The API separates inclusion and update dates. Three document targets and two sets of member identifiers differ. Verify individual decisions and group members through ECHA CHEM. A matching EU catalogue record alone cannot clear a warning. A change to this edition requires review.
- After timeouts on inspection publications, the second runner can repeat all 24 comparisons. A partial set or an unexpected document cannot clear the warning.
- The registry verifies timestamps, coverage and input hashes. Changed evidence stays visible until reviewed. A later failed primary attempt supersedes an earlier independent success. Neither a rebuild nor a failed comparison advances the success date. Resolve discrepancies in a reviewed change including the associated evidence.

Check the deployed JSON and MCP together with `node scripts/smoke-source-checks.mjs https://techcodex.org --all-current`. Without the last option the test reports sources needing attention and checks consistency even during outages.
