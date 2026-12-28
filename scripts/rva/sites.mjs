// Reviewed fallback for the existing snapshot, before legends were retained.
// I019 EN, RvA I019-sce.pdf p. 1. A PDF revision must supply its own legend.
const reviewed = {
  "I019-EN-c01121dcd91f142a843da1a55f8e0af599d8a18df39c5c57d5a40a99ad1a1cb2": [
    ["Rid", "2984 BM Ridderkerk", 1],
    ["Bev", "1948 RJ Beverwijk", 1],
    ["Hen", "7554 NT Hengelo", 1],
    ["Hee", "8447 SM Heerenveen", 1],
    ["Din", "4794 SM Heijningen", 1],
    ["Ein", "5626 EB Eindhoven", 1],
    ["HL", "6422 PE Heerlen", 1],
  ],
};

// A code has meaning only within its own language edition. Never fill blanks
// across pages, split footnotes or infer a code from a substring.
export function resolveSites(doc, rows) {
  const legend = doc.siteLegend ?? reviewed[[doc.reg, doc.lang, doc.sha256].join("-")];
  const groups = new Map();
  const byRow = new Map();
  if (legend?.length) {
    const sites = new Map();
    for (const [code, place, page] of legend) {
      if (!Number.isInteger(page) || page < 1 || page > doc.pages || !code || !place)
        throw Error("Invalid RvA site legend " + doc.reg);
      // Even if only one member of a repeated code is shown, stay conservative.
      sites.set(code, sites.has(code) ? null : { code, place, page });
    }
    rows.forEach(([, labels, values, resolved], i) => {
      if (resolved || !values.length || labels.length !== values.length ||
          !/^locati(?:e|on)(?:s|\(s\))?$/i.test(labels.at(-1))) return;
      const field = values.at(-1);
      if (!field || field.includes("…")) return;
      if (!groups.has(field)) {
        const codes = [...new Set(field.split(/\s*[,;]\s*/))];
        const entries = codes.map(c => sites.get(c));
        if (!entries.every(Boolean)) return; // Ambiguous or partly unreadable.
        groups.set(field, { rows: [], sites: entries });
      }
      const group = groups.get(field);
      group.rows.push(i);
      byRow.set(i, group.sites);
    });
  }
  return { groups: [...groups.values()], byRow };
}
