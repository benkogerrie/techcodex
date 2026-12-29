// Quotes the sentences of an article that contain exception wording. Finding none
// is a fact about the wording, never a statement that the article has no exceptions.
const WORDING = new RegExp([
  "(?:shall|do|does|should|need|may|is|are) not (?:\\w+ )?(?:apply|applicable|preclude|prevent|affect|cover|extend|include|concern|be required|be obliged|be subject|be considered|be regarded|be deemed|constitute|prejudice|create|entail|relate|require|be necessary)",
  "not (?:be )?(?:applicable|required|necessary|obliged|subject to|considered)", "inapplicable", "cease[sd]? to apply",
  "derogat\\w*", "exempt\\w*", "except(?!ional)\\w*", "exclu(?:de|des|ded|ding|sion|sions)", "unless", "without prejudice", "notwithstanding",
  "without affecting", "other than", "save (?:where|for|as|in)", "in so far as", "insofar as", "waive\\w*", "in lieu of", "deemed (?:to be )?(?:fulfilled|to fulfil|to comply|to have)", "only (?:where|if|when|to the extent)", "no (?:administrative )?fines?",
].map(w => `\\b(?:${w})\\b`).join("|"), "i");
const flat = s => s.replace(/\s+/g, " ").trim();
// A sentence ends at a full stop followed by a capital, but not after an abbreviation or a number such as "No 1".
const sentences = s => s.split(/(?<=[a-z)\]’'”"]{2}[.;])\s+(?=[A-Z‘“])/);

/** Every sentence with its paragraph and point, in the printed order. Two layouts
 *  occur: labels on a line of their own, and labels in front of the text. */
export function units(text, labels) {
  const lines = text.split(/\r?\n/), out = [], queue = labels?.map(l => `${l}.`);
  let paragraph = null, point = null;
  for (const raw of /^Article \w+$/.test(lines[0].trim()) ? lines.slice(2) : lines) {
    let line = flat(raw);
    if (!line) continue;
    if (queue) {
      if (line === queue[0]) { paragraph = queue.shift().slice(0, -1); point = null; continue; }
    } else {
      const [all, label] = line.match(/^(\d{1,2}[a-z]?)\.(?= |$)/) ?? [];
      // Only the next number counts, so a numbered list in quoted law does not.
      if (label && [0, 1].includes(parseInt(label) - (parseInt(paragraph) || 0))) { paragraph = label; point = null; line = line.slice(all.length).trim(); if (!line) continue; }
    }
    const [mark] = line.match(/^\((?:\d{1,3}|[a-z]{1,5})\)(?= |$)/) ?? [];
    if (mark) { point = mark; line = line.slice(mark.length).trim(); if (!line) continue; }
    // Text that is not indented belongs to the paragraph again.
    else if (!/^\s/.test(raw)) point = null;
    for (const s of sentences(line)) out.push({ paragraph, point, text: s });
  }
  return out;
}
/** list_follows: the sentence opens a list that stands in verbatim_text. */
export const passages = (text, labels) => units(text, labels).filter(u => WORDING.test(u.text)).map(u => u.text.endsWith(":") ? { ...u, list_follows: true } : u);

const NONE = /^None stated in the article[.;]\s*/;
export const NOTE = "Sentences from verbatim_text that contain exception wording, found by a word search. Not every one is an exception, and an exception can be worded differently. TechCodex never concludes that an article has no exceptions. Read verbatim_text.";
export const NOT_SUMMARISED = "TechCodex has no summary of exceptions for this article. This does not mean that there are none. Read exception_passages and verbatim_text.";
export const NOTHING_FOUND = "TechCodex has no summary of exceptions for this article, and a search for exception wording found no sentence. This does not prove that there are none. Read verbatim_text.";

export function withExceptions(article) {
  const quoted = passages(article.verbatim_text, article.paragraph_labels);
  const written = (article.exemptions_or_carve_outs ?? "").replace(NONE, "").trim();
  const summary = written ? written[0].toUpperCase() + written.slice(1) : quoted.length ? NOT_SUMMARISED : NOTHING_FOUND;
  const out = {};
  for (const [key, value] of Object.entries(article)) {
    if (key === "exemptions") out[key] = summary;
    else if (key === "exemptions_or_carve_outs") Object.assign(out, { [key]: summary, exception_passages_note: NOTE, exception_passages: quoted });
    else out[key] = value;
  }
  return out;
}
