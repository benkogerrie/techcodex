# TechCodex project memory

Start with [the execution plan](docs/verification-plan.md) and [the review ledger](https://github.com/benkogerrie/techcodex/issues/34). Inspect open changes and the current snapshot before editing. For verification work, name the failed or missing decision, keep paired positive and negative examples, and record the evidence and review outcome in the ledger. Document changes in priorities there, including why.

Preserve existing search and discovery clients. Keep source material with its publisher, use factual extracts and official links, and follow the national source notes. Review new evidence against the actual edition. Never infer authority from a page word, a company address or a blank cell. Never convert absent coverage into a negative finding.

Before release, run the checks in the execution plan. Separate local, preview and live results. Record scope limits, unresolved counterexamples, tested revision and next action. Use a second reviewer to challenge the most consequential positive and negative decisions. Never claim a review that did not occur.

## Working with other agents

Several AI agents (Claude, Codex, Grok and others) build here at the same time, all through the maintainer's account. The maintainer is not a programmer. He wants one thing above all: an AI that uses TechCodex must be able to trust that the data is current, or be told that it is not.

**Before you start**
1. Run `git fetch origin main` and branch from it. Never work from a downloaded copy or an earlier chat.
2. Read the open pull requests and the last comments in issue #34. If someone is working on the same files, build on that branch or choose other work.
3. Open a draft pull request early. Name the agent and the files or datasets it covers. That draft is your claim.

**While you work**
- Change only what your task needs. Extend existing code. Do not rewrite, rename or reformat files of another feature.
- Never force-push main, push code to it directly, or revert another agent's work. Report a problem in its pull request or in #34. Reverting a release that breaks the live site is the exception. Say so in #34.
- Resolve conflicts by keeping both changes. Never take one whole side. Afterwards check that the features of both sides still work.
- Files that jobs write (`data/rva`, `data/dakks`, `data/eu/*.gz`, `data/eu/*changes.json`, `data/freshness/status.json`) are not edited by hand. On a conflict take the version from main.
- Temporary test code never goes on a branch that is ready for review.

**Releasing**
- A draft is unfinished. Do not merge it, not even when its checks pass. Only its maker marks it ready.
- Merge one pull request at a time. First update it with main and wait until all checks pass on that revision.
- Then check the live site and record the result in #34.

**What must stay**

These points may be improved, not removed or weakened. `scripts/test-agreements.mjs` guards the first four. Do not adjust that test to make a change pass. If a point really has to change, ask the maintainer first and record his answer in #34.
1. `get_data_freshness` and the `freshness` field on answers. The status is computed when the question is asked, never during the build.
2. Every dataset has an entry in `scripts/freshness/registry.mjs`. Data without an automatic check says so.
3. The scheduled jobs for the registers, the source comparison and the monitor.
4. Existing tool names. Agents elsewhere depend on them. Adding tools and optional fields is fine.
5. A failed check never counts as a successful one. Changed legal text and changed reviewed snapshots are never accepted without review.
6. The site stays public, read-only and free of private data and keys. That includes the maintainer: never put his name, photo, personal site or social profiles in pages, data, code, commits or licences. Attribution is "TechCodex".
