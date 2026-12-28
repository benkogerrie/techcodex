# DAkkS scope search

The authority is German. The register also includes certificate holders outside Germany and separate partial certificates. Registrations are not unique companies. This independent index does not establish accreditation, equivalence, validity or eligibility.

## Source and reuse review, 28 December 2026

- [Public register](https://www.dakks.de/de/akkreditierte-stellen-suche.html) and [AkkStelleG § 2](https://www.gesetze-im-internet.de/akkstelleg/__2.html)
- [Provider notice](https://www.dakks.de/de/impressum.html), [DNG § 2](https://www.gesetze-im-internet.de/dng/__2.html) and [§ 4](https://www.gesetze-im-internet.de/dng/__4.html)

The register is public. Reuse under the DNG depends on applicability, third-party rights and data protection. No blanket licence for republishing annexes or third-party standards was identified. No endorsement or copyright clearance is implied. Do not copy the original PDFs, complete pages, standard texts or contact directories into the repository. Attribute DAkkS and keep source links. The public snapshot contains registration facts, holder names, registered addresses, link and status data and unordered page terms. Names and addresses can also identify individuals. Review rights before extending publication, especially to verbatim text. Do not apply a blanket project licence to third-party material.

## Operations

Start from the committed snapshot. Run the tests and monitor from the repository root using the dependencies pinned in the workflow. The first baseline uses registry.py, extract.py and monitor.py --initial once. Do not reinitialise on refresh. The workflow compares complete lists and reconciles each non-active status against a separate search. T means partial suspension, R full suspension and Z withdrawal. A missing entry is never proof of withdrawal. Changes are observations, not decision dates. A byte change may be administrative. Reviewed annexes in daily-editions.json are rechecked every day, including same-link changes. Outside this list, same-link changes without a new URL version can take up to 28 successful daily runs to detect. Historical observations remain in changes.json.

The offline build generates /dakks-data/ and the MCP worker reads selected assets at request time. Query the four accreditation tools with country DE. German is the default when both editions exist. Whole words must occur on the same page. Candidate numbers may be unrelated to standards. Scans without a text layer, tables, exclusions, crossed-out text, flexible scopes and sites require original-document review.

On failure, check Actions logs, compare totals and inspect missing or changed document links with DAkkS. Keep the last validated snapshot. Rerun after upstream recovery. A large change requires review before changing coverage guards.
