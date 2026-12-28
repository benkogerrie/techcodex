// Shared by the build and the read-only request path.
export function words(text) {
  return (
    text
      .toLowerCase()
      .normalize("NFKD")
      .replace(/\p{M}/gu, "")
      .match(/[a-z0-9]+/g)
      ?.filter((x) => x.length <= 60) ?? []
  );
}
export function bucket(word) {
  let n = 0;
  for (const c of word) n = (Math.imul(n, 31) + c.charCodeAt(0)) | 0;
  return n & 511;
}
export const stride = 100000;

// Extra postings only for compact labels such as EN-ISO3452-1. Keep the
// entire numeric reference atomic, including every part. Never synthesise
// equivalence or combine text from different cells. Uppercase source prefixes
// distinguish the designation EN from the Dutch conjunction "en".
const designation = /\b((?:(?:NEN|DIN|EN|ISO|IEC)[\s/-]*){1,5})(\d{3,6}(?:-\d{1,5}){0,3})(?![\w]|[-.]\d)/g;
export function compactLabelKeys(cells) {
  const keys = new Set();
  for (const cell of cells)
    for (const [label, prefix, number] of cell.matchAll(designation)) {
      if (!/[A-Z]\d/.test(label)) continue;
      const parts = prefix.match(/NEN|DIN|EN|ISO|IEC/g);
      for (let i = 0; i < parts.length; i++)
        keys.add("compact:" + parts.slice(i).join("") + number);
    }
  return keys;
}
export function compactLabelQuery(text) {
  const input = text.trim().toUpperCase();
  const [match] = input.matchAll(designation);
  if (!match || match[0] !== input) return null;
  return "compact:" + match[1].replace(/[\s/-]+/g, "") + match[2];
}
