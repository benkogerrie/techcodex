# Keeping the data current

A user must be able to tell a current snapshot from an old one at the moment of the question. `src/lib/freshness.js` decides this at request time, so a stopped job cannot leave a stale "current" label behind. `get_data_freshness` lists every source. Other tools attach the same result as `freshness`. `/freshness.json` holds the facts without a verdict.

| Status | Meaning |
| --- | --- |
| `current` | Compared within the allowed period, without an open difference |
| `changed_at_source` | The publisher changed something that is not in the snapshot |
| `overdue` | The last successful comparison is too old |
| `unverified` | No successful automatic comparison |
| `not_monitored` | No automatic comparison exists |

| Sources | Check | Allowed age | When something changes |
| --- | --- | --- | --- |
| NL, DE, SE, HR, BE, LV | Daily | 48 hours | Published automatically |
| CZ, DK, FI, LT, SK | About every four days | 8 days | Small, valid changes are published. Large ones await review |
| PL, HU, FR, ES, IT | About every four days | 8 days | Differences are listed per registration and await review |
| Modules 1–13, harmonised standards | Daily | 72 hours | Reported and awaiting review |
| ECHA Candidate List | Blocked by ECHA | — | Always `unverified` |
| IE, workplace inspections | None | — | Always `not_monitored` |

## Jobs

- `source-check.yml` runs `scripts/freshness/laws.mjs` and up to three countries through `national.py`. Start it by hand with country codes to force a check.
- `freshness-watch.yml` reads the live site every three hours, restarts jobs older than 26 hours (weekly sources: 7 days) and keeps one issue. It comments only when the list of affected sources changes and closes the issue when all is resolved.

A failed attempt keeps the date of the last success. The status then expires by itself.

## Limits

The NANDO check sees the ten latest notifications per act. The EA check sees names and acronyms. The check for harmonised standards searches the titles of decisions based on Regulation (EU) No 1025/2012. Registers can change between two checks. No status confirms an individual accreditation.

## Adding or updating a source

Add it to `scripts/freshness/registry.mjs`. When a reviewed snapshot is refreshed, update its pin or `snapshotAt` in the same pull request and rerun the check. Never change a pin only to silence a report.
