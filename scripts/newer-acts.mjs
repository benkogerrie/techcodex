// Every act numbered after the last one in the consolidated text needs review. A
// pattern on one year would fall silent at New Year.
const order = celex => { const m = /^3(\d{4})[A-Z](\d{4})/.exec(celex); return m ? Number(m[1]) * 10000 + Number(m[2]) : NaN; };
export const newerActs = (acts, lastConsolidated, reviewed) => acts.filter(a => order(a) > order(lastConsolidated) && !reviewed.includes(a));
