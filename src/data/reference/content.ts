// Astro build only. Preserve original structured records alongside readable items.
import type { CatalogItem, ModuleDoc } from "../../lib/types";
import decrees from "../../../specs/v0.5/module-12-nl-bbl-bal.json";
import accreditation from "../../../specs/v0.5/module-13-ea-rva.json";
import { scopes, ea, dutch, nando } from "./index";
import notifications from "../../../specs/v0.5/module-11-nando.json";

type Content = { dataset: unknown; items: CatalogItem[] };

function publish(mod: ModuleDoc, sections: Record<string, Content>): ModuleDoc {
  return {
    ...mod,
    sections: mod.sections.map(section => {
      const content = sections[section.slug];
      if (content?.items.length !== section.itemCount ||
          new Set(content.items.map(item => item.id)).size !== section.itemCount) {
        throw new Error("Unexpected count or duplicate ID: " + section.id);
      }
      return { ...section, ...content };
    }),
  };
}

const { notified_bodies, legislations, cross_references, anomalies, ...overview } = notifications;
const nandoContent = publish(nando, {
  overview: {
    dataset: { ...overview, legislations },
    items: legislations.map(law => ({
      id: String(law.legislation_id), citation: law.celex, title: law.official_title_nando,
      text: law.legislation_status + " · " +
        notified_bodies.filter(row => row.legislation_id === law.legislation_id).length + " notifications",
    })),
  },
  "notified-bodies": {
    dataset: { notified_bodies },
    items: notified_bodies.map(row => ({
      id: String(row.notification_id), title: row.official_name, href: row.smcs_url,
      citation: [row.nb_number, row.legislation_celex].filter(Boolean).join(" · "),
      text: [row.country_name, row.status, row.valid_from, row.valid_to].filter(Boolean).join(" · "),
    })),
  },
  "cross-references": {
    dataset: { cross_references, anomalies },
    items: cross_references.map(row => ({
      id: row.module_id ?? row.legislation_ids.join("-"), title: row.techcodex_module ?? "No dedicated module",
      citation: row.legislation_ids.join(", "), text: row.note,
    })),
  },
});

const { eu_crosswalk, celex_summary, techcodex_module_links, ...dutchOverview } = decrees;
const dutchContent = publish(dutch, {
  overview: {
    dataset: dutchOverview,
    items: decrees.instruments.map(row => ({
      id: row.bwb_id, citation: row.instrument, title: row.official_title,
      href: decrees.metadata.primary_sources.find(ref => ref.bwb_id === row.bwb_id)?.bwb_xml_url,
      text: row.intitule,
    })),
  },
  "eu-crosswalk": {
    dataset: { eu_crosswalk },
    items: eu_crosswalk.map(row => ({
      id: row.instrument + "-" + row.citation_index,
      citation: [row.instrument, row.article_number, row.celex_raw].join(" · "),
      title: row.celex_normalized + " · " + row.celex_act_title_en,
      text: row.verbatim_context, href: row.eurlex_url,
    })),
  },
  "celex-summary": {
    dataset: { celex_summary, techcodex_module_links },
    items: celex_summary.map(row => ({
      id: row.celex_normalized, citation: row.celex_normalized, title: row.act_title_en,
      text: "Bbl: " + row.citations_bbl + " · Bal: " + row.citations_bal, href: row.eurlex_url,
    })),
  },
});

const { ea_directory, rva_index, nl_nando_rva_crosswalk, ...eaOverview } = accreditation;
const eaContent = publish(ea, {
  overview: {
    dataset: eaOverview,
    items: accreditation.metadata.data_boundaries.map((text, index) => ({
      id: "boundary-" + (index + 1), title: "Coverage", citation: "EA / RvA", text,
    })),
  },
  "ea-directory": {
    dataset: ea_directory,
    items: ea_directory.bodies.map(row => ({
      id: row.country_iso2 + "-" + row.acronym, citation: row.country,
      title: row.official_name, text: [row.acronym, row.membership_category].filter(Boolean).join(" · "),
    })),
  },
  "rva-index": {
    dataset: rva_index,
    items: rva_index.registrations.map(row => ({
      id: row.registration_number, title: row.organization_name, citation: row.registration_number,
      text: [row.discipline, row.department, row.register_listing_state].filter(Boolean).join(" · "),
      href: row.rva_detail_url,
    })),
  },
  "nl-nando-rva-crosswalk": {
    dataset: nl_nando_rva_crosswalk,
    items: nl_nando_rva_crosswalk.entries.map((row, index) => ({
      id: "match-" + (index + 1), title: row.nando_official_name, citation: row.match_confidence,
      text: row.match_rule + " · " + row.rva_registration_count + " registrations",
    })),
  },
});

import registerData from "../../../data/rva/register.json";
import monitoring from "../../../data/rva/summary.json";
import history from "../../../data/rva/changes.json";

const register = registerData.filter(r => r.scope_pdf_urls.length > 0);
const method = [
  ["Sources", `The ${monitoring.date} snapshot covers ${monitoring.withAnnex} registrations. Dutch is the default when both languages exist. Select EN or NL to request an explicit edition. A PDF link may later serve an updated revision.`],
  ["Evidence", "Automated extraction maps table cells to page headers where possible. Shortened labels end in an ellipsis. Page keywords may come from separate rows, notes or exclusions. Read the original for precise wording and conditions."],
  ["Location and status", "A mapped site is stronger evidence than the organisation’s registered city. Warnings require review. No result alone establishes current eligibility. Review status changes, validity dates, struck activities, flexible scopes and footnotes."],
  ["Comparison", "Shared reference numbers are text matches, not proof of equivalent accreditation. Compare the material, method, site, version and any restrictions in the official annexes."],
];

type Event = {registration:string;company:string;source:string;kind:string;observed:string;
  language?:string;after?:string[];added?:number;removed?:number;examplesAdded?:string[];examplesRemoved?:string[]};
const recent:Event[] = history.slice(0,50);
const scopeContent = publish(scopes, {
  changes: {
    dataset: {...monitoring, recent, feed:"/rva-data/changes.json"},
    items: [
      ...recent.map((e,i)=>({
        id:"event-"+i, href:e.source, title:e.registration+" · "+e.company,
        citation:e.observed+" · "+e.kind.replaceAll("_"," "),
        text:[e.language, e.after?.join(", "), e.added!==undefined?`Extracted rows added: ${e.added}, removed: ${e.removed}.`:"",
          ...(e.examplesAdded??[]).map(t=>"+ "+t),...(e.examplesRemoved??[]).map(t=>"− "+t),
          "Verify the decision and effective date with the RvA."].filter(Boolean).join(" · "),
      })),
      ...monitoring.notices.map((e,i)=>({
        id:"notice-"+i,href:e.source,title:e.registration+" · "+e.company,
        citation:"Current notice · "+e.kind,text:e.details.join(" · "),
      })),
    ],
  },
  overview: {
    dataset: { manifest: "/rva-data/catalog.json", document: "/rva-data/{registration}-{language}.json" },
    items: register.map(r => ({
      id: r.registration_number, citation: r.discipline, title: r.organization_name,
      href: r.rva_detail_url, text: [...r.status_events.flatMap(e=>e.lines), r.postal_code_city, r.scope_pdf_urls.map(p=>p.lang).join(" / ")].join(" · "),
    })),
  },
  method: {
    dataset: { publisher: "Raad voor Accreditatie", extractedBy: "TechCodex" },
    items: method.map(([title,text],i)=>({id:"note-"+i,title,text,citation:"TechCodex methodology"})),
  },
});

export const referenceContent = [
  scopeContent,
  nandoContent,
  dutchContent,
  eaContent,
];
