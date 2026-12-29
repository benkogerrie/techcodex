// Quotes the sentences of an article that contain exception wording. Finding none
// is a fact about the wording, never a statement that the article has no exceptions.
const WORDING = new RegExp([
  "(?:shall|do|does|should|need|may|is|are) not (?:\\w+ )?(?:apply|applicable|preclude|prevent|affect|cover|extend|include|concern|be required|be obliged|be subject|be considered|be regarded|be deemed|constitute|prejudice|create|entail|relate|require|be necessary)",
  "not (?:be )?(?:applicable|required|necessary|obliged|subject to|considered)", "inapplicable", "cease[sd]? to apply",
  "derogat\\w*", "exempt\\w*", "except(?!ional)\\w*", "exclu(?:de|des|ded|ding|sion|sions)", "unless", "without prejudice", "notwithstanding",
  "without affecting", "other than", "save (?:where|for|as|in)", "in so far as", "insofar as", "waive\\w*", "in lieu of", "deemed (?:to be )?(?:fulfilled|to fulfil|to comply|to have)", "only (?:where|if|when|to the extent)", "no (?:administrative )?fines?",
  // Added after a second agent read every article: limits and lighter rules in other words.
  "however", "exceptionally", "only[^.;:]{0,80} shall apply", "apply(?:ing)? only", "appl(?:y|ies) neither", "only (?:be )?(?:prohibited|valid|for)", "valid only", "(?:may|shall) be (?:limited|delayed|suspended|waived|reduced|restricted)", "are limited to",
  "without (?:an? |the |such |prior )?(?:authori[sz]ation|increas\\w*)", "shall not (?:qualify|subject|in itself|form part)", "concern only", "should not be", "no longer (?:be )?(?:considered|required|apply|applicable)", "does not provide for", "eliminates? the (?:obligation|requirement|need)", "(?:is|are) lower", "less than \\w+ years", "lower than", "simplified", "reducing th[eo]se? fees", "(?:fees\\b.{0,60}|be )reduced proportionately", "no obligation", "remain valid", "as part of the documentation",
].map(w => `\\b(?:${w})\\b`).join("|"), "i");
const flat = s => s.replace(/\s+/g, " ").trim();
// A sentence ends at a full stop followed by a capital, but not after an abbreviation or a number such as "No 1".
const sentences = s => s.split(/(?<=[a-z)\]’'”"]{2}[.;])\s+(?=[A-Z‘“])/);

const MARK = /^\((\d{1,3}[a-z]?|[a-z]{1,5})\)(?= |$)/;
/** Every sentence with its paragraph and full point, such as "(k)(i)", in the
 *  printed order. Two layouts occur: labels on a line of their own, and in front of the text. */
export function units(text, labels) {
  const lines = text.split(/\r?\n/), blocks = [], queue = labels?.map(l => `${l}.`);
  let paragraph = null, stack = [], open = null;
  const point = () => stack.length ? stack.map(m => m.mark).join("") : null;
  for (const raw of /^Article \w+$/.test(lines[0].trim()) ? lines.slice(2) : lines) {
    let line = flat(raw);
    if (!line) continue;
    const label = queue ? line === queue[0] && line.slice(0, -1) : line.match(/^(\d{1,2}[a-z]?)\.(?= |$)/)?.[1];
    // Only the next number counts, so a numbered list in quoted law does not.
    if (label && (queue ? queue.shift() : [0, 1].includes(parseInt(label) - (parseInt(paragraph) || 0)))) {
      paragraph = label; stack = []; open = null;
      line = line.slice(label.length + 1).trim();
      if (!line) continue;
    }
    const mark = line.match(MARK)?.[0];
    if (mark) {
      const indent = raw.search(/\S/), number = /\d/.test(mark);
      while (stack.length && (stack.at(-1).indent > indent || (stack.at(-1).indent === indent && (number || !stack.at(-1).number)))) stack.pop();
      stack.push({ mark, indent, number });
      open = null;
      line = line.slice(mark.length).trim();
      if (!line) continue;
    } else if (open && (/^[,;.)]/.test(line) || !/[.;:]['’”]?$/.test(open.text))) {
      // Italic words stand on a line of their own in the source. The sentence goes on.
      open.text = `${open.text} ${line}`;
      continue;
    } else if (open && !/^\s/.test(raw)) stack = [];
    blocks.push(open = { paragraph, point: point(), text: line });
  }
  return blocks.flatMap(({ text, ...place }) => sentences(text.replace(/ ([,;.)])/g, "$1").replace(/\( /g, "(")).map(s => ({ ...place, text: s })));
}
/** list_follows: the sentence opens a list that stands in verbatim_text. */
export const passages = (text, labels) => units(text, labels).filter(u => WORDING.test(u.text)).map(u => u.text.endsWith(":") ? { ...u, list_follows: true } : u);

const NONE = /^None stated in the article[.;]\s*/;
export const NOTE = "exemptions_or_carve_outs may be incomplete, also where it holds a summary. exception_passages quotes sentences from verbatim_text that a word search found. Not every one is an exception, and an exception can be worded differently. An empty list means only that the search found nothing. TechCodex never concludes that an article has no exceptions. Read verbatim_text.";
export const NOT_SUMMARISED = "TechCodex has no summary of exceptions for this article. This does not mean that there are none. Read exception_passages and verbatim_text.";
export const NOTHING_FOUND = "TechCodex has no summary of exceptions for this article, and a search for exception wording found no sentence. This does not prove that there are none. Read verbatim_text.";

/** The written summary without the old claim that the article states none. */
export function written(summary) {
  const rest = (summary ?? "").replace(NONE, "").trim();
  return rest && rest[0].toUpperCase() + rest.slice(1);
}
export function withExceptions(article) {
  const quoted = passages(article.verbatim_text, article.paragraph_labels);
  const summary = written(article.exemptions_or_carve_outs) || (quoted.length ? NOT_SUMMARISED : NOTHING_FOUND);
  const out = {};
  for (const [key, value] of Object.entries(article)) {
    if (key === "exemptions") out[key] = summary;
    else if (key === "exemptions_or_carve_outs") Object.assign(out, { [key]: summary, exception_passages_note: NOTE, exception_passages: quoted });
    else out[key] = value;
  }
  return out;
}
