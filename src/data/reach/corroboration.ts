import evidence from "./reason-evidence.json";
import publications from "../../../scripts/freshness/swiss-svhc-pins.json";
import type { SvhcRecord, SvhcReason } from "./lookup";

type Pin = {
  row?: number;
  reportPage?: number;
  additionalReasons?: SvhcReason[];
  decisionLinkDifference?: boolean;
  memberIdentifierDifference?: boolean;
};
const pins = publications.entries as Record<string,Pin>;
const extra = new Map(evidence.records.map(row => [row.id, row]));
function code(reason: SvhcReason) {
  if (!reason.article.startsWith("57f-")) return reason.article;
  const kind = reason.label.startsWith("Endocrine") ? "ED" : "ELC";
  return kind + (reason.scope === "environment" ? "-E" : "-H");
}

function composition(cas: string | null) {
  if (cas === "90640-80-5")
    return "ECHA Annex 1, note 1. The carcinogenicity criterion does not apply below 0.005% benzo[a]pyrene by mass.";
  if (cas && ["90640-81-6","91995-15-2","91995-17-4","90640-82-7"].includes(cas))
    return "ECHA Annex 1, notes 2 and 3. Below 0.1% benzene by mass the mutagenicity criterion does not apply. If benzo[a]pyrene is also below 0.005% by mass the carcinogenicity criterion does not apply either.";
}

export function enrich(record: SvhcRecord) {
  const pin = pins[record.id];
  if (!pin) throw Error("Missing SVHC publication mapping " + record.id);
  const review = extra.get(record.id);
  const additional = pin.additionalReasons ?? [];
  if (review && (review.casNumber !== record.casNumber || review.ecNumber !== record.ecNumber ||
      review.originalListDate !== record.inclusionDate || review.swissSheetRow !== pin.row))
    throw Error("SVHC review no longer applies " + record.id);
  if ((review?.confirmed.flatMap(x=>x.grounds).length ?? 0) !== additional.length)
    throw Error("Review all additional grounds for " + record.id);
  const updates = additional.map(reason => {
    const matches = review!.confirmed.filter(entry => entry.grounds.includes(code(reason)));
    if (matches.length !== 1 || matches[0].listUpdate < record.inclusionDate)
      throw Error("SVHC ground or date mismatch " + record.id);
    const item = matches[0];
    const sources = item.sources.map(k => evidence.sources[k as keyof typeof evidence.sources]);
    if (!sources.length || sources.some(source => !source?.url)) throw Error("Missing evidence for " + record.id);
    return {...reason, listUpdate:item.listUpdate, sources, ...("page" in item && {page:item.page})};
  });
  const warnings = [
    composition(record.casNumber),
    record.casNumber === "50-32-8" && "The French bulletin gives 15 June 2016. ECHA General Report 2016, Annex 5, p. 114 confirms 20 June 2016.",
    pin.decisionLinkDifference && "The document link differs from the Swiss reference. Confirm the decision at ECHA.",
    pin.memberIdentifierDifference && "Member identifiers differ across publications. Confirm the precise group member at ECHA."
  ].filter(Boolean) as string[];
  const decision = record.decision === "ECHA_01_2020.pdf" ? "ECHA/01/2020" :
    record.decision === "D(2021)4569-DC.pdf" ? "D(2021)4569-DC" : record.decision;
  const decisionUrl = record.decisionUrl ?? (decision === "ECHA/01/2020" ? evidence.sources.F.url : null);
  return {...record, decision, decisionUrl, reasons:[...record.reasons,...additional],
    verification: {
      crossReference: pin.row ? {publisher:"Swiss Fedlex",url:publications.workbook.url,row:pin.row}
        : {publisher:"Swiss Federal Office of Public Health",url:publications.report.url,page:pin.reportPage},
      ...(updates.length && {additionalGrounds:updates,reviewedOn:evidence.checkedOn}),
      ...(warnings.length && {warnings})
    }};
}
