# Verification work plan

[Tracking issue and decisions](https://github.com/benkogerrie/techcodex/issues/34) · [Evidence register](verification-sources.md) · [Interface](verification.md)

## Objective

Help an agent answer a specific question with the exact source, applicable date, restrictions and remaining uncertainty. Preserve the difference between finding candidates and establishing a fact.

| Workstream | Release tests | Next evidence to collect |
| --- | --- | --- |
| Evidence | Every decision states the proposition, result, basis, provenance and missing facts. Missing coverage cannot imply exclusion. | Record false confirmations and missed matches separately on independently labelled pairs. |
| Accreditations | Resolve the I019 legend and EN 10307 at Beverwijk. Enforce the Planegg 40 GHz ceiling, the Hamburg 400 kHz ceiling and exclusions. Keep a blank Dortmund range unresolved. | Review additional method families and merged cells, guided by unresolved cases. |
| Exceptions | Compare dates on either side of the Data Act ban and each early Machinery application date. Link exceptions to the provision. | Add a rule only after its exceptions, scope and version can be tested. |
| Access | Public MCP, machine-readable coverage, source links, batch evaluation, and dated change observations. Preserve search and existing article clients. | Measure cost and latency per correct decision across agents. |
| Review | Test boundary values, changed hashes, partial suspension and unavailable evidence. Validate against production after merge. | Repeat with new source editions and record regressions in the ledger. |

## Review loop

1. Read the ledger and identify the practical decision that currently fails. Assign source checking, implementation and independent challenge separately. Use public examples only.
2. Keep the primary evidence, the review date and any exceptional conditions reproducible. A changed source digest invalidates the corresponding finding until rechecked. Never pin a newer digest without reading the revision.
3. Before merging, compare expected and actual decisions on matched pairs. Count false positives, false negatives, unresolved cases and coverage gaps separately. Resolve disagreements from the original source. Leave disputed claims unresolved.
4. Run `npm ci`, `npm run test:verification`, `npm run build`, `npm run verify:rva`, then serve with `node scripts/serve.mjs` and run `npm run verify` and `npm run verify:mcp` against the local URL. Check deployment and run `node scripts/smoke-verification.mjs https://techcodex.org`. Record the PR, deployed revision, results and open risks in #34.
5. If a change breaks the public contract, revert that change through the normal PR flow. Keep the last validated data available. If only a source has changed, withhold that finding and review the new source.

## Direction beyond the first release

Prioritise method, location, limits, edition and exclusion coverage. Broaden to linked conformity requirements, notified bodies and applicable standards once a source supports each relationship. Retain dated changes and clarify historical gaps. For additional countries, show authority-only directories until reuse and data quality have been checked. Keep large batches, new languages and performance improvements tied to measured tasks. Record concrete expansion work in #34 before starting it.
