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
