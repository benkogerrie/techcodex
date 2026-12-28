# Food labelling and publication history

[Compare editions and test a lot](https://techcodex.org/food) · [Section index](https://techcodex.org/modules/eu-food-law) · [Machine-readable sources](https://techcodex.org/food.json)

The 25 topics are selected checks. They do not cover every amendment, product or national measure. English and Dutch links identify the language edition. The date on an original, amendment or correction is its publication date. A consolidation carries a reading date. A product rule can have a separate application date.

## Why the dates matter

- In the review of 28 December 2026, the 1 April 2025 reading text of Regulation 1169/2011 showed revision 004.001 in English and 004.004 in Dutch. The Dutch text incorporated the corrections published on 4 May and 21 July 2026. A later correction in a dated reading text cannot establish what a reader saw at that earlier date.
- Article 25(2) addresses storage and the time for consumption after opening where appropriate. The Dutch correction concerns the term used for this period. Article 24 deals with a different date. Neither the title of a PDF nor a matching paragraph number resolves this distinction.
- For products covered by Directive (EU) 2024/1438, Article 6 in the amending act sets out the stock transition. Article 5 establishes when national measures apply. A specific lot needs its own evidence of prior conformity, qualifying timing and remaining stock. A result about the transition cannot establish a separate national option.

## Query

Start with `search_codex` using an English or Dutch question. Follow the returned `lookup.topic` through `lookup_food_law`, or use `get_section` with module `eu-food-law` and the topic ID. The static section pages include the individual provision sources. The full reference file adds edition fingerprints and the input schema.

```json
{"topic":"honey","as_of":"2026-06-14","labelled_on":"2026-06-13","prior_compliant":true,"stock_remaining":true,"market":"NL","origin_shares":[35,25,20,15,5]}
```

These example inputs support the stock transition. The separate check of the new Dutch rule permits percentages for the four largest shares with all countries still listed. With equal fourth and fifth shares, read recital 5 and the Dutch explanatory note. In another Member State, check national implementation.

Dates are civil dates. Only include facts known at the date under review. Either qualifying event suffices for the date condition. One late event and one unknown event leave the question open unless another fact rules out the transition. Omitting `as_of` retrieves sources only. Date checks apply to the four product directives from publication through the review date. The result covers the specified transition only. Other topics include sources and qualifications.

## Nutrition claims

For `lookup_food_law`, use one topic and its listed `claim_fields`. The [claim checker](https://techcodex.org/food#claims) shares the same rules.

```json
{"topic":"low-sugars","claim":{"basis":"liquid","sugars_g":2.5}}
```

This reaches the inclusive limit. For a solid, the basis changes to 100 g. Never substitute grams per portion. No added sugars needs information about ingredients and their purpose. No added salt also needs either the sodium content or the salt equivalent. The corrected Dutch mass denominator is 100 g. For fibre, one passing route is enough but a failing single route leaves the other open. Protein uses the percentage of energy. Results are limited to the condition checked. When the monitored evidence is stale or unavailable, the MCP tool puts any historical calculation in `reviewed_calculations` and leaves the decision unresolved.

## Recheck

Run `node --test scripts/test-food.mjs`, then after a build run `node scripts/smoke-food.mjs http://127.0.0.1:4321` against the local server. The first test suite checks the input space for 720 combinations, the strict Dutch thresholds, correction languages, identifiers and missing facts. The second compares the actual public endpoints and MCP responses.

Run `python scripts/check-food.py` with Python 3 and lxml to compare all 60 reviewed sources with the publishers. The checker uses the Publications Office CELEX resolver with explicit language and format. The Dutch publication comes from Officiële bekendmakingen. It hashes original PDF bytes, whitespace-normalised HTML text, or the articles and explanatory note of the Dutch decree. A mismatch or failed fetch requires review. This check covers known editions and cannot discover every new act under a different identifier. The daily Python runner also compares the incoming CELLAR links in all languages against the reviewed baseline, including amendments to amending acts. The baseline records catalogue relations and does not imply a legal review of every related text. A new or missing link requires review. No source text is automatically republished.
