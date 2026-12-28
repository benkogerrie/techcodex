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
| Modules 1–13, harmonised standards, vehicle safety | Daily | 72 hours | Reported and awaiting review |
| ECHA Candidate List | Daily | 72 hours | An access block or retired endpoint leaves this unverified |
| IE and workplace inspections | Daily | 72 hours | Two INAB samples and 24 selected official sources for NL/DE duties |
| AT, BG, CY, EE, GR, LU, MT, PT, RO, SI | Daily | 72 hours | Directory identities and links only. Individual entries are outside this comparison |
| Food editions and publication history | Daily | 48 hours | Compare 60 publications and 229 relations for 15 EU acts independently |

## Jobs

- `source-check.yml` starts `python scripts/freshness/monitor.py --publish` at 05:47 UTC. The Python runner checks the six dedicated scheduled imports, invokes the legal comparisons in `laws.mjs`, compares the food publications, inspections and reference links and rotates through up to three national scripts. An edit to an individual country importer also triggers that specific comparison in the pull request and on main. Start it manually with country codes to force specific registers. Only a separate main-branch job can write the checked artifacts after the build and endpoint tests.
- Run `python scripts/freshness/monitor.py --out /tmp/techcodex-check.json` for a dry run. This leaves national importers and tracked files untouched. Requires Node 22, Python 3.12 with requests, beautifulsoup4, lxml and pdftotext from poppler-utils. `python -m unittest discover -s scripts/freshness` runs offline checks.
- [Source checks](https://techcodex.org/freshness) shows coverage, last successful check, differences and failures. The dated initial measurements for new sources are used only until a scheduled entry exists. Adding a source cannot renew an old check.
- `freshness-watch.yml` reads the live site every three hours, restarts jobs older than 26 hours (weekly sources: 7 days) and keeps one issue. It comments only when the list of affected sources changes and closes the issue when all is resolved.

A failed attempt keeps the date of the last success. The source is immediately unverified, or remains changed if an earlier difference is still unresolved. The last attempt throttles retries. A successful comparison clears the failure.

## Checking a failed import

If the Lithuanian distribution redirect returns HTTP 500 without a retry instruction, verify the same dataset, resource and both target URLs in the publisher’s DCAT export. The register pages must still be read. An unexpected redirect or denied request stops the check. For Germany, a timeout on the federal laws download allows an independent comparison with the [federal legal portal](https://testphase.rechtsinformationen.bund.de/). It must identify the one edition in force for the day in Berlin. The seven provisions have separate checks for their exact XML, including tables and footnotes.

Run `python scripts/freshness/recheck.py FR IT LT` to compare selected national snapshots in temporary directories. The command produces a receipt only when all comparisons match, including zero changes for auto-published registers. A reviewer can record this JSON in `data/freshness/rechecks.json`. The website shows a dated note only for an identical snapshot and a later independent success. The note cannot reset the scheduled check, change a status, suppress a warning or replace a missing source. The next scheduled attempt supersedes the note.

## Reviewed updates on 28 December 2026

The 27 December NANDO API snapshot contains 517 notifications. The public supplement adds three Dutch entries under Regulation 2023/1230, bringing the two publication sets to 520 notifications. The 63 public entries under this regulation include NB 1869. Its RSS title conflicts with the end date on the detail page and PDF, so the record calls for confirmation. API-only metadata remains empty. The dated PDF list is evidence of this comparison. Each run compares the seven RSS feeds against their reviewed identifiers and hashes.

PCA rotates the download paths for its Polish annexes. The index leads to each official profile and keeps the reviewed document hash, page where available and verification date. A URL change alone leaves the method comparison unchanged only if the official profile, registration, page, method labels and pinned PDF evidence still match. The comparison covers the directory and three pinned method registrations. The other PDF hashes and the 19 partial suspensions remain dated reviews.

## Limits

The NANDO check sees the ten latest notifications per act. The EA check sees names and acronyms. The check for harmonised standards searches the titles of decisions based on Regulation (EU) No 1025/2012. The vehicle safety check sees acts that amend or correct Regulation (EU) 2019/2144, not changes inside the listed UN Regulations. Registers can change between two checks. No status confirms an individual accreditation.

## Adding or updating a source

Add it to `scripts/freshness/registry.mjs`. When a reviewed snapshot is refreshed, update its pin or `snapshotAt` in the same pull request and rerun the check. Never change a pin only to silence a report.

## Independent evidence

For FR, IT and LT a second scheduled check must run the same national importers against the same source edition, in isolation. Record the comparison independently. A later error, a different snapshot or importer, missing registrations and unresolved changes prevent a positive conclusion. A diagnostic receipt from an older run does not qualify.

For the ECHA Candidate List, check the distribution route separately from chemical identity and the underlying legal decisions. An unchanged catalogue URL, entry count or announcement cannot validate the substance data.
