// key_points hold the opening words of each paragraph, not a summary. Mark every
// point that leaves text out, so that a missing exception or ban is never invisible.
const flat = s => String(s).replace(/\s+/g, " ").trim();

/** Paragraph bodies by label, read in the printed order. Null if a label is missing. */
function paragraphs(text, labels) {
  const lines = text.split(/\r?\n/), starts = [];
  let from = 0;
  for (const label of labels) {
    const at = lines.findIndex((l, i) => i >= from && l.trim() === `${label}.`);
    if (at < 0) return null;
    starts.push(at);
    from = at + 1;
  }
  return new Map(labels.map((label, i) => [String(label), flat(lines.slice(starts[i] + 1, starts[i + 1]).join(" "))]));
}
export const NOTE_CUT = "Opening words of each paragraph, not a summary. Points with truncated: true leave out text that may hold conditions, exceptions or prohibitions. Read verbatim_text before drawing a conclusion.";
export const NOTE_FULL = "Each point holds the full text of its paragraph.";

export function markExtracts(article) {
  const points = article.key_points;
  if (!Array.isArray(points) || !points.length) return article;
  const numbered = points.filter(p => p.paragraph != null).map(p => String(p.paragraph));
  const bodies = paragraphs(article.verbatim_text, numbered);
  // Without numbered paragraphs the article consists of its text below the title.
  const whole = flat(article.verbatim_text.split(/\r?\n/).slice(2).join(" "));
  const marked = points.map(p => {
    const text = flat(p.text), body = p.paragraph == null ? (numbered.length ? null : whole) : bodies?.get(String(p.paragraph));
    // What cannot be compared counts as incomplete.
    if (body === text) return { ...p, truncated: false };
    return { ...p, text: text.endsWith("…") ? p.text : `${p.text.trimEnd()} …`, truncated: true };
  });
  const out = {};
  for (const [key, value] of Object.entries(article)) {
    if (key === "key_points") Object.assign(out, { key_points_note: marked.some(p => p.truncated) ? NOTE_CUT : NOTE_FULL, key_points: marked });
    else out[key] = value;
  }
  return out;
}
