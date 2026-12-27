// Astro build only. Preserve original structured records alongside readable items.
import type { CatalogItem, ModuleDoc } from "../../lib/types";
import { nando } from "./index";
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

export const referenceContent = [
  nandoContent,
];
