# Verification for agents

[Run examples](https://techcodex.org/verification) · [Coverage JSON](https://techcodex.org/verification.json) · [Reviewed sources](verification-sources.md) · [Report a correction](https://github.com/benkogerrie/techcodex/issues/34)

Use JSON-RPC 2.0 at [the public MCP endpoint](https://techcodex.org/mcp). Discover current schemas with `tools/list`. Request only public facts. Read `result.structuredContent`. The top-level claim describes the precise proposition. Never substitute a nested status result for the overall decision.

| Decision | Interpretation |
| --- | --- |
| verified | The cited version supports the narrow proposition on the supplied facts. Read restrictions and unchecked dimensions. |
| contradicted | A direct conflict exists, such as a frequency over the row ceiling. A single row cannot disqualify an entire organisation. |
| conditional | A missing condition can change the decision. Resolve the listed inputs or check the procedure. |
| insufficient_evidence | Evidence is missing, ambiguous, stale or inconsistent. Check the authority directly. |
| not_covered | This method, source, selector or date lies outside the supported evidence. Absence implies no negative finding. |

## Accreditation

1. Use `search_eu_accreditations`, `find_accredited_companies` or `get_accreditation_scope` to discover candidates. A keyword can come from an adjacent row or the name of the laboratory.
2. Use `get_verification_coverage` with optional exact `country`, `registration` and `standard` filters. Check the reviewed edition. A matching revision is only one prerequisite.
3. Use `verify_accreditation_scope` for one listed reference. The question concerns the reviewed row, its printed edition and the supplied criteria. For a German flexible scope confirm the laboratory's current method list. For a Dutch undated reference confirm the current standard edition and material separately. A company address cannot establish the activity site.

```json
{"jsonrpc":"2.0","id":1,"method":"tools/call","params":{"name":"verify_accreditation_scope","arguments":{"country":"DE","registration":"D-PL-14119-01-02","standard":"EN 50413","site":"Planegg","frequency":40,"unit":"GHz","operation":"measurement","quantity":"field_strength"}}}
```

Change 40 to 60 to test a ceiling violation. For an interval pass the lower endpoint in `fromFrequency` and the upper endpoint in `frequency`, both in the same unit. The reviewed German rows only specify upper limits. Units are Hz, kHz, MHz and GHz. For specific editions use `edition` alongside the undated standard. Unreviewed clauses and quantities cannot yield confirmation.

```json
{"jsonrpc":"2.0","id":2,"method":"tools/call","params":{"name":"verify_accreditation_scope","arguments":{"country":"NL","registration":"I019","standard":"EN 10307","site":"Beverwijk"}}}
```

`get_accreditation_status` takes country and registration. It checks active status in the DAkkS snapshot or the absence of indexed RvA suspension and withdrawal notices. Read the actual proposition. NL activity dates and document flags are checked separately in the scope tool. The register freshness policy for both authorities is 72 hours after observation. This allows for two missed daily observations. Reviewed German editions are scheduled for daily checks. Their document check date may precede the snapshot day by at most two days. The rest of the German candidate index uses the 28-day rotation. Dutch PDF hashes are checked during the national refresh. A changed document, unresolved restriction or stale status prevents an affirmative row finding. `asOf` on these two tools accepts only the indexed day. Register timestamps describe observations, with NL dates in Amsterdam and DE dates in UTC.

`get_accreditation_changes` accepts country, optional registration, inclusive UTC observation days `from` and `to`, offset and limit (1–30). It returns observed, none_observed or unknown within retained history. Check retention and current notices independently. An empty initial feed cannot reconstruct historic status.

## Legal propositions

`verify_claim` accepts a rule and a date. Its schedule follows the cited source edition. A date after review projects that edition forward. Recheck amendments before acting. Supply known facts only.

```json
{"jsonrpc":"2.0","id":3,"method":"tools/call","params":{"name":"verify_claim","arguments":{"rule":"data-act-switching","asOf":"2027-01-12","switchingCharge":true,"limitedTest":false,"customBuilt":true}}}
```

This tests the Article 29(1) prohibition on an otherwise in-scope service. Determine whether the provider distributes it broadly through its catalogue. Set `broadCatalogue` only if known. `limitedTest` requires all the conditions in Article 31(2). Read the separate information duty in Article 31(3). A result before the prohibition starts does not authorise an unlimited fee. Request `get_article` with module `eu-data-act-2023-2854` and article `29` or `31` to see the paired excerpts.

```json
{"jsonrpc":"2.0","id":4,"method":"tools/call","params":{"name":"verify_claim","arguments":{"rule":"machinery-application","article":"50(1)","asOf":"2026-10-20"}}}
```

Omit article for the general Machinery Regulation Article 54 date. Specify paragraphs of 6, 50 and 53 to resolve split dates. Check product scope, transitional cases and individual deadlines separately.

```json
{"jsonrpc":"2.0","id":6,"method":"tools/call","params":{"name":"verify_claim","arguments":{"rule":"harmonised-standard","standard":"EN ISO 13849-1:2015","asOf":"2027-01-19"}}}
{"jsonrpc":"2.0","id":7,"method":"tools/call","params":{"name":"verify_claim","arguments":{"rule":"harmonised-standard","standard":"EN ISO 20345:2011","asOf":"2026-12-28"}}}
```

This tests whether an edition of a harmonised standard is cited in the Official Journal on the date a product is placed on the market. The lists for machinery, personal protective equipment, explosive atmospheres (ATEX, from 29 September 2022) and pressure equipment (from 1 February 2025) are covered. `law` (`machinery`, `ppe`, `atex` or `pressure`) is optional: the number usually decides. A number on several lists returns `conditional` with `law` in `missing` and the full answer for each law in `byLaw`. The dates can differ per law. `machinery-standard` remains available for existing clients and always means `machinery`.

`listedUntil` is exclusive: the last day of the listing is the day before. For transitional annexes that print a date of withdrawal, the acts can be read as including that date (Regulation (EEC, Euratom) No 1182/71, Art. 4(3)). A check on that single day therefore returns `conditional`. `listedAs` gives the printed form when a reference uses another notation, for example `EN 60079-7:2015+A1:2018`. Repeat the check with it. A missing edition may have been listed before the indexed lists began. When `listedUntil` is null, no end date had been published on the review date. Supply the EN reference with its year. Omit the year to receive `listedEditions`. A verified result concerns the citation only. A `conditional` result with `publishedWith` means that Annex I cites the edition only together with those amendments. Repeat the full citation, for example `EN ISO 11202:2010 with EN ISO 11202:2010/A1:2021`. When `restricted` is true, read `restrictions` in the evidence, because the notice can limit the presumption, correct a reference or add a condition. It does not show which requirements the standard covers or that a product conforms. EN 60079-28 and EN IEC 60079-28 count as one number.

For machinery, until 19 January 2027 the list belongs to Directive 2006/42/EC. From 20 January 2027 that list is repealed and the result is `insufficient_evidence` until a published list under Regulation (EU) 2023/1230 has been reviewed. The transitional Annexes II and III are outside coverage. 

The complete lists are published at [/standards](https://techcodex.org/standards) as HTML, Markdown and JSON.

```json
{"jsonrpc":"2.0","id":8,"method":"tools/call","params":{"name":"verify_claim","arguments":{"rule":"vehicle-safety","requirement":"event data recorder","category":"N3","stage":"registration","asOf":"2026-12-28"}}}
```

This tests whether Annex II to Regulation (EU) 2019/2144 applies a safety requirement to new vehicles of one category on a date, from 6 July 2022. `requirement` is a row code or a name. Common abbreviations such as ISA, AEB and EDR work. A partial name, or several matching rows, gives `conditional` with `candidates`. Repeat the check with one code.

`stage` separates approval of new types from registration of every new vehicle. Without it, the result is `verified` once the registration date has been reached, and `conditional` between the two dates. For units and components, `registration` means placing on the market. Where a note or the third column splits a category, for example by mass, steering or equipment, `branches` gives the dates for each case. The result is decided only when all branches agree. Code A prints no type-approval date, so that question stays `insufficient_evidence`.

A `verified` result concerns the table. Each listed act has its own scope and exemptions. A row can regulate equipment without requiring it on every vehicle. Only the limits in the listed acts for rows A21, A26, A27, C4, C7, D10 and F10 and the IF marks in Regulation (EU) 2018/858 are included as branches.

The rule covers the general safety table only. Emissions, eCall, two-wheelers, tractors, the applicable series of amendments to each UN Regulation, and the special rules for small series, individual approval, special purpose and end-of-series vehicles need a separate check. The complete table is at [/vehicles/safety](https://techcodex.org/vehicles/safety).

```json
{"jsonrpc":"2.0","id":9,"method":"tools/call","params":{"name":"verify_claim","arguments":{"rule":"marine-equipment","item":"MED/1.4","row":1,"asOf":"2026-12-28"}}}
```

This tests whether marine equipment certified to one row of the Annex to Implementing Regulation (EU) 2026/1434 may be placed on board an EU ship on a date, from 31 August 2026. `item` is a MED number or the full name. A partial name gives `conditional` with `candidates`. A row is one set of approval rules, testing standards and notes, numbered as in this act. Numbers differ from earlier acts, and rows can share the same standards (`sameTestingStandardsAs`). Without `row`, the result is `conditional` when some rows have ended, and `rows` shows them all.

The last day is included. The act defines "placing on board" in three ways, quoted in `placingOnBoard`. `asOf` is the day of first installation, or of stowing where the row says so. Under definition (iii) delivery to the shipyard counts, within 30 months before installation. For 30 months after such an end date the result is `conditional` on the delivery date. It is also `conditional` where an item note still allows spare parts for existing installations, or limits a certification basis to an earlier date. `conditions` explains each case. A row without dates stays usable. Two printed dates (MED/1.20a row 3 and MED/4.23 row 2) contradict the previous act. They are reported in `discrepancy` and never decide. Items in section 9 are not subject to MED certification. The rule does not check a certificate, a declaration of conformity, a ship or the text of a standard. The complete list is at [/marine/equipment](https://techcodex.org/marine/equipment).

## Batches and reproducibility

```json
{"jsonrpc":"2.0","id":5,"method":"tools/call","params":{"name":"verify_batch","arguments":{"claims":[{"country":"NL","registration":"I019","standard":"EN 10307","site":"Beverwijk"},{"rule":"machinery-application","asOf":"2027-01-14"}]}}}
```

Supply 1–20 argument objects in input order. Rule objects have a rule. Scope objects require a standard. Country and registration alone request a status check. Invalid input rejects the batch with an index. Larger sets can be split into groups. Retain the request, exact claim, checkedAt, returned evidence and outcome. Report suspected errors with a public reproducer and the source revision. Do not include customer information.
