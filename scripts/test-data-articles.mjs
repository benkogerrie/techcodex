import { test } from "node:test";
import assert from "node:assert/strict";
import { dataArticle } from "../src/lib/verification/data-articles.js";

function fixture() {
  const celex = "32023R2854";
  const slug = "eu-data-act-2023-2854";
  const html = "https://techcodex.org/modules/" + slug + "/cloud-switching";
  const url = "https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=CELEX:" + celex;
  return {
    module: { slug, version: "original EN" },
    section: { slug: "cloud-switching", consolidationId: celex, officialSource: { celex, url },
      html, md: html + ".md", json: html + ".json" },
    blocks: [
      { type: "excerpt", citation: "Article 29", text: "Article 29\nCharges\n1. A.\n2. B.\n3. C.\n4. D.\n5. E.\n6. F.\n7. G." },
      { type: "h2", text: "Article 30" },
      { type: "excerpt", citation: "Article 31", text: "Article 31\nSpecial regime\n1. Article 29 exception.\n2. Test.\n3. Notice." },
    ],
  };
}

test("both directions retain source version, exact excerpts and the verification hint", () => {
  const payload = fixture();
  for (const [number, i, j] of [["29", 0, 2], ["31", 2, 0]]) {
    const x = dataArticle(payload, number);
    assert.equal(x.article.article_number, number);
    assert.equal(x.article.kind, "section_excerpt");
    assert.equal(x.article.excerpt, payload.blocks[i].text);
    assert.equal(x.relatedArticle.excerpt, payload.blocks[j].text);
    assert.equal(x.article.verbatim_text, undefined);
    assert.equal(x.module.version, payload.module.version);
    for (const k of ["consolidationId", "officialSource", "html", "md", "json"])
      assert.deepEqual(x[k], payload.section[k]);
    assert.match(x.limitation, /excerpts/);
    assert.equal(x.verification.tool, "verify_claim");
    assert.equal(x.verification.rule, "data-act-switching");
  }
  assert.deepEqual(payload, fixture());
});

test("reject unrelated articles, unsupported editions and missing or malformed evidence", () => {
  for (const n of ["28", "30", "031", "Article 29", 29, null]) assert.equal(dataArticle(fixture(), n), null);
  for (const p of [null, {}, false]) assert.equal(dataArticle(p, "29"), null);
  for (const mutate of [
    p => p.module.slug = "other", p => delete p.module.version,
    p => p.section.slug = "other", p => p.section.consolidationId = "new",
    p => delete p.section.officialSource, p => p.section.officialSource.url = "",
    p => delete p.blocks, p => p.blocks.pop(), p => p.blocks.shift(),
    p => p.blocks.push(p.blocks[0]), p => p.blocks[0].text = "Article 29",
    p => p.blocks[2].text = p.blocks[0].text,
    p => p.blocks[2].text = p.blocks[2].text.replace("Article 29", "Article 30"),
    p => p.blocks[0].text = p.blocks[0].text.replace("3. C.", "2. C."),
  ]) {
    const payload = fixture();
    mutate(payload);
    for (const n of ["29", "31"]) assert.equal(dataArticle(payload, n), null);
  }
});
