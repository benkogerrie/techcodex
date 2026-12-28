# RvA scope index

TechCodex module 14 indexes public accreditation annexes from the [Raad voor Accreditatie](https://www.rva.nl/alle-geaccrediteerden/). The original PDF and current registration are authoritative. PDF URLs may serve newer revisions than this snapshot. Compare SHA-256, page and dates before relying on an entry.

## Reuse review, 28 December 2026

The [RvA](https://www.rva.nl/open-overheid/) performs a public function. Review included the site footer, sitemap, public scope documents and the [Dutch public sector information reuse act](https://openwet.nl/nl/BWBR0036795/2025-11-21.html), particularly exclusions and Article 6. No blanket licence for republishing all files was identified. This project publishes a factual search index and source links. It does not host the PDFs, reproduce standards, use RvA marks or claim endorsement. Third-party rights remain with their holders. Check changes to reuse terms before refreshing.

## Rebuild

Run the following at repository root. The release build uses local data only. Install PyMuPDF 1.26.6 for the offline extraction step. Put the matching PDF files under a private work directory in pdf/ as L106-NL.pdf and so on. Use the URLs in the module 13 registration list. Fetch with bounded concurrency, back off on temporary errors and check that all register records are accounted for. For a different snapshot update dates, registry input, counts and tests together.

```sh
mkdir -p "$WORK/out"
for pdf in "$WORK"/pdf/*.pdf; do
  python scripts/rva/extract.py "$pdf" "$WORK/out/$(basename "$pdf" .pdf).json"
done
python scripts/rva/pack.py "$WORK" data/rva
npm run build
npm run verify:rva
```

The manifest pairs documents in order with gzip-compressed JSON lines. Each entry holds page, column labels, abbreviated field values, resolved location where available, and additional search terms. The page number is one-based. Merged cells, continuation rows, struck text, exclusions and flexible scopes require human verification. A page with unreadable table structure yields keywords. Page keywords do not establish that terms belong to one activity. No inferred accreditation status. Date filters use the snapshot date. Query a registration directly to include past documents. The duplicated prefix in I218 is handled only for the observed header. The ambiguous start on I266 stays null.

The build checks part hashes, registration-language pairs and full page coverage. Static /rva-data/ contains a catalogue, a file per edition and term postings. The Worker reads assets on demand. Site filters use a mapped activity location when present and otherwise the registration city. Queries use whole words, not machine translation. Comparison matches extracted reference labels only. The optional query narrows evidence and counts, while the reference comparison spans both annexes.

### Site evidence

Each edition has its own location legend. The extractor retains a code, the
printed legend page and either a Dutch postcode and town or a recognised
description of work on site or in a mobile facility. The latter entries
keep the source wording with `mode: "on_site"` or `mode: "mobile"` in
`siteEvidence`. Neither setting establishes a customer address. A separate
edition of the same annex can use different keys. On page 3 of I251 the code
`Hoe` appears in both languages, but only the [Dutch legend](https://www.rva.nl/wp-content/uploads/scopes_files/home/rva-ftp/I251-scn.pdf#page=2)
maps it. The [English legend](https://www.rva.nl/wp-content/uploads/scopes_files/home/rva-ftp/I251-sce.pdf#page=2)
lists `Ter` instead. A location list containing `Hoe` stays unresolved there.

The build requires every component of a comma, semicolon or whitespace list
to match a distinct code exactly. It rejects footnotes, wrapped fragments,
partial matches and empty cells. `siteMerged` holds zero-based table-row
ordinals, excluding keyword records, where the previous extractor carried
a location across a merged cell. These rows receive no new mapping. The
Dutch scope search flags them with `locationCell: "merged_continuation"`
so clients can check the original span even for older address matches. The
existing [I019 key](https://www.rva.nl/wp-content/uploads/scopes_files/home/rva-ftp/I019-sce.pdf#page=1)
and its row 40 control remain pinned to the reviewed digest and language.
Keyword evidence, document dates, source addresses, registry status and
the original compressed scope records are unchanged by this backfill.

To reproduce the offline backfill, use Python 3.12 with PyMuPDF 1.26.6
and lxml 6.0.2. Keep the matching official editions outside the web root.
The script checks every digest, page count and extracted table position
before replacing the manifest. A revised edition requires the normal
refresh and a new review. The optional prior manifest must have identical
data parts and source editions.

```sh
cp data/rva/manifest.json "$WORK/prior.json"
python scripts/rva/backfill.py "$WORK/pdf"
node scripts/rva/site-audit.mjs "$WORK/prior.json"
```

#### Review on 28 December 2026

The two language editions count separately. As in [#40](https://github.com/benkogerrie/techcodex/issues/40),
the denominator is a row with a column label beginning with `Locati` or
`Site`. The current snapshot includes two extra resolved L099 rows since
the original measurement.

| Stage | Rows | Resolved | Code present, unresolved | Empty |
| --- | ---: | ---: | ---: | ---: |
| Raw extraction | 25,958 | 18,373 | 2,487 | 5,098 |
| Previous build including I019 | 25,958 | 18,424 | 2,436 | 5,098 |
| Backfilled build | 25,958 | 19,948 | 912 | 5,098 |

Across 138 registrations, 1,524 additional rows map to at least one
legend entry. Of these, 958 name only fixed sites, 554 combine fixed
sites with a work setting, and 12 describe work settings alone. Of the
912 non-empty unresolved rows, 336 contain carried values, 35 repeat a
code, 9 have unsuitable column labels or positions and 532 lack a complete
match under these rules. No result here establishes accreditation status.

An independent reviewer checked 60 newly mapped rows in 45 PDFs against the
printed cells and legend pages. Of 134 links, 112 were fixed, 18 on-site and
4 mobile. There were no incorrect or unresolved mappings within the sample.
An extended comparison using Poppler checked all 1,524 added rows.
Of these, 1,473 passed automatically and 51 required further review.
All 462 distinct edition, code and legend-page combinations were checked.
No incorrect mapping was found. A printed code may start a merged area.
Following rows that only inherit it received no new mapping.
To reproduce the selection on this snapshot, pass the manifest from
`de61ed5` to `site-audit.mjs`. Sort the added rows by ascending SHA-256
of UTF-8 `de61ed5+sample45|registration|language|index` and take the
first 60 without replacement. The index is zero-based in the packed
edition, including keyword records. Run without arguments for current totals.

For `I019` and `EN 10307`, the Beverwijk filter should return page 5,
row 65, with `siteEvidence` linking code Bev back to page 1. All location
tokens must match one site. Unmapped rows can still surface by registered
city only, labelled `registration_city_only`. A missing match does not prove
exclusion. Test using `node --test scripts/rva/test-sites.mjs` and, after
building the site, `npm run verify:rva`.

The `standard` filter also searches compact designations such as
`EN-ISO3452-1` when asked for `EN ISO 3452-1` or `ISO 3452-1`. Extra
postings preserve the full numeric label and part within a single cell.
The existing whole-word search also returns candidates. Neither kind
establishes technical equivalence, method applicability or edition.

## Daily monitoring

The rva-daily workflow starts at 04:23 UTC and can also be started in GitHub Actions. It checks the public search index, sitemap and official suspension/withdrawal tables, resolves exceptions against detail pages and hashes each PDF. It extracts changed editions only. Temporary source failures, unidentified removals, malformed PDFs, conflicting totals and non-fast-forward pushes stop publication. The last published dataset remains available. Check the timestamp in the feed and rerun the workflow after correcting the source issue.

The module 13 historical snapshot remains pinned. Module 14 uses data/rva/register.json and the validated annex manifest. The feed at /rva-data/changes.json contains the last 2,000 observed events, including changed fields, examples and document hashes. The changes section shows the latest 50 alongside current status notices. A changed row count does not itself establish a legal change. A removed notice is not proof of reinstatement. Observation timestamps are UTC. The snapshot date follows Europe/Amsterdam.

Run python scripts/rva/test_refresh.py for offline regressions. Use python scripts/rva/refresh.py in a clean checkout for a full scan, then run npm run build and npm run verify:rva. A separate publish job pushes only the validated data and waits for matching website and MCP results.
