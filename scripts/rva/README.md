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

The extractor retains unambiguous Dutch postcode and town entries with their
code and legend page on new or changed PDFs. The previous snapshot discarded
these keys. A reviewed key for [I019, page 1](https://www.rva.nl/wp-content/uploads/scopes_files/home/rva-ftp/I019-sce.pdf#page=1)
is bound to the exact registration, language and PDF digest in `sites.mjs`.
No other edition inherits that key. The build groups rows sharing a list of
recognised location codes. It does not interpret incomplete codes, footnotes,
empty cells or activity continuations across page breaks.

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
