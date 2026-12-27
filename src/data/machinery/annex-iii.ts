import type { CatalogItem, SectionDoc } from "../../lib/types";
import { MACHINERY_SOURCE } from "./meta";

const items: CatalogItem[] = [
  { id: "ehss-gp", citation: "Annex III, General Principles", title: "General principles (risk assessment and risk reduction)", text: "The manufacturer shall ensure that a risk assessment is carried out. Protective measures follow the order in section 1.1.2(b). Point 1, third subparagraph, requires the assessment to include foreseeable evolution of fully or partially self-evolving behaviour or logic, and risks from assemblies of machinery as defined in Article 3(1)(d). Point 5: these general principles apply to the risk assessment carried out by the manufacturer of partly completed machinery.", part: "GP" },
  { id: "ehss-1", citation: "Annex III, Part B, section 1", title: "1. Essential health and safety requirements", text: "General EHSRs applicable where the corresponding hazard exists, subject to section 1.1.2 and 1.7.3–1.7.4 applying in all cases (General Principles, point 2).", part: "1" },
  { id: "ehss-1-1", citation: "Annex III, 1.1", title: "1.1 General remarks", text: "Applicability to partly completed machinery (1.1.1); principles of safety integration (1.1.2); materials and products (1.1.3); lighting (1.1.4); design to facilitate handling (1.1.5); ergonomics (1.1.6); operating positions (1.1.7); seating (1.1.8); protection against corruption (1.1.9).", part: "1" },
  { id: "ehss-1-1-9", citation: "Annex III, 1.1.9", title: "1.1.9 Protection against corruption", text: "Connection of another device shall not lead to a hazardous situation. Hardware transmitting signal or data relevant for connection or access to software critical for EHSR compliance shall be adequately protected against accidental or intentional corruption. Software and data critical for compliance shall be identified and protected. The machinery shall identify software necessary to operate safely and collect evidence of legitimate or illegitimate intervention in software or its configuration.", part: "1" },
  { id: "ehss-1-2", citation: "Annex III, 1.2", title: "1.2 Control systems", text: "Safety and reliability of control systems (1.2.1), including self-evolving behaviour or logic and varying levels of autonomy; control devices (1.2.2); starting (1.2.3); stopping, including normal, operational and emergency stop (1.2.4); selection of control or operating modes (1.2.5); failure of the power supply or communication network connection (1.2.6).", part: "1" },
  { id: "ehss-1-3", citation: "Annex III, 1.3", title: "1.3 Protection against mechanical risks", text: "Loss of stability (1.3.1); break-up during operation (1.3.2); falling or ejected objects (1.3.3); surfaces, edges or angles (1.3.4); combined machinery (1.3.5); variations in operating conditions (1.3.6); moving parts (1.3.7); choice of protection against moving parts (1.3.8); uncontrolled movements (1.3.9).", part: "1" },
  { id: "ehss-1-4", citation: "Annex III, 1.4", title: "1.4 Required characteristics of guards and protective devices", text: "General requirements (1.4.1); special requirements for guards — fixed, interlocking movable, adjustable (1.4.2); special requirements for protective devices (1.4.3).", part: "1" },
  { id: "ehss-1-5", citation: "Annex III, 1.5", title: "1.5 Risks due to other causes", text: "Electricity supply (1.5.1); static electricity (1.5.2); energy supply other than electricity (1.5.3); errors of fitting (1.5.4); extreme temperatures (1.5.5); fire (1.5.6); explosion (1.5.7); noise (1.5.8); vibrations (1.5.9); radiation (1.5.10); external radiation (1.5.11); laser radiation (1.5.12); emissions of hazardous materials and substances (1.5.13); risk of being trapped (1.5.14); slipping, tripping or falling (1.5.15); lightning (1.5.16).", part: "1" },
  { id: "ehss-1-6", citation: "Annex III, 1.6", title: "1.6 Maintenance", text: "Machinery or related product maintenance (1.6.1); access to operating positions and servicing points (1.6.2); isolation of energy sources (1.6.3); operator intervention (1.6.4); cleaning of internal parts (1.6.5).", part: "1" },
  { id: "ehss-1-7", citation: "Annex III, 1.7", title: "1.7 Information", text: "Information and warnings (1.7.1); warning of residual risks (1.7.2); marking (1.7.3); instructions for use, including general principles (1.7.4.1) and contents (1.7.4.2); sales literature (1.7.5).", part: "1" },
  { id: "ehss-2", citation: "Annex III, section 2", title: "2. Supplementary EHSRs for certain categories", text: "Foodstuffs, cosmetics or pharmaceutical products (2.1); portable hand-held or hand-guided machinery (2.2), including portable fixing and other impact machinery (2.2.2); wood and similar materials (2.3); plant protection products application (2.4).", part: "2" },
  { id: "ehss-2-1", citation: "Annex III, 2.1", title: "2.1 Foodstuffs, cosmetics or pharmaceutical products", text: "General hygiene-related design (2.1.1) and instructions for use (2.1.2).", part: "2" },
  { id: "ehss-2-2", citation: "Annex III, 2.2", title: "2.2 Portable hand-held or hand-guided machinery or related products", text: "General (2.2.1), including vibration data in instructions (2.2.1.1); portable fixing and other impact machinery (2.2.2).", part: "2" },
  { id: "ehss-2-3", citation: "Annex III, 2.3", title: "2.3 Machinery or related products for working wood and similar materials", text: "Supplementary requirements for woodworking and materials with similar physical characteristics.", part: "2" },
  { id: "ehss-2-4", citation: "Annex III, 2.4", title: "2.4 Machinery or related products for plant protection products application", text: "Definition (2.4.1); general (2.4.2); controls and monitoring (2.4.3); filling and emptying (2.4.4); application (2.4.5); maintenance (2.4.6); inspections (2.4.7); marking of nozzles, strainers and filters (2.4.8); indication of the plant protection product in use (2.4.9); instructions for use (2.4.10).", part: "2" },
  { id: "ehss-3", citation: "Annex III, section 3", title: "3. Supplementary EHSRs — mobility", text: "Official title: Supplementary essential health and safety requirements to offset risks due to the mobility of machinery or related products. Includes autonomous mobile machinery definitions in 3.1.1.", part: "3" },
  { id: "ehss-3-1", citation: "Annex III, 3.1", title: "3.1 General (mobility definitions)", text: "Definitions including autonomous mobile machinery, supervisor and supervisory function (3.1.1).", part: "3" },
  { id: "ehss-3-2", citation: "Annex III, 3.2", title: "3.2 Work positions", text: "Driving position (3.2.1); seating (3.2.2); positions for other persons (3.2.3); supervisory function (3.2.4).", part: "3" },
  { id: "ehss-3-3", citation: "Annex III, 3.3", title: "3.3 Control systems (mobile)", text: "Control devices (3.3.1); starting/moving (3.3.2); travelling function (3.3.3); movement of pedestrian-controlled machinery (3.3.4); control circuit failure (3.3.5).", part: "3" },
  { id: "ehss-3-4", citation: "Annex III, 3.4", title: "3.4 Protection against mechanical risks (mobile)", text: "Uncontrolled movements (3.4.1); moving transmission parts (3.4.2); roll-over and tip-over (3.4.3); falling objects (3.4.4); means of access (3.4.5); towing devices (3.4.6); transmission of power between self-propelled machinery (or a tractor) and recipient machinery (3.4.7).", part: "3" },
  { id: "ehss-3-5", citation: "Annex III, 3.5", title: "3.5 Protection against other risks (mobile)", text: "Batteries (3.5.1); fire (3.5.2); emissions of hazardous substances (3.5.3); risk of contact with live overhead power lines (3.5.4).", part: "3" },
  { id: "ehss-3-6", citation: "Annex III, 3.6", title: "3.6 Information and indications (mobile)", text: "Signs, signals and warnings (3.6.1); marking (3.6.2); instructions for use, including vibrations (3.6.3.1), multiple uses (3.6.3.2) and autonomous mobile machinery or related products (3.6.3.3).", part: "3" },
  { id: "ehss-4", citation: "Annex III, section 4", title: "4. Supplementary EHSRs — lifting operations", text: "Official title: Supplementary essential health and safety requirements to offset risks due to lifting operations.", part: "4" },
  { id: "ehss-4-1", citation: "Annex III, 4.1", title: "4.1 General (lifting)", text: "Definitions (4.1.1); protection against mechanical risks (4.1.2); fitness for purpose (4.1.3).", part: "4" },
  { id: "ehss-4-2", citation: "Annex III, 4.2", title: "4.2 Machinery whose power source is other than manual effort", text: "Control of movements (4.2.1); loading control (4.2.2); installations guided by ropes (4.2.3).", part: "4" },
  { id: "ehss-4-3", citation: "Annex III, 4.3", title: "4.3 Information and markings (lifting)", text: "Chains, ropes and webbing (4.3.1); lifting accessories (4.3.2); lifting machinery or related products (4.3.3).", part: "4" },
  { id: "ehss-4-4", citation: "Annex III, 4.4", title: "4.4 Instructions for use (lifting)", text: "Lifting accessories (4.4.1); lifting machinery or related products (4.4.2).", part: "4" },
  { id: "ehss-5", citation: "Annex III, section 5", title: "5. Supplementary EHSRs — underground work", text: "Official title: Supplementary essential health and safety requirements for machinery or related products intended for underground work. Risks due to lack of stability (5.1); movement (5.2); control devices (5.3); stopping (5.4); fire (5.5); exhaust emissions (5.6).", part: "5" },
  { id: "ehss-6", citation: "Annex III, section 6", title: "6. Supplementary EHSRs — lifting of persons", text: "Official title: Supplementary essential health and safety requirements for machinery or related products presenting particular risks due to the lifting of persons. Mechanical strength and loading control (6.1); control devices (6.2); risks to persons in or on the carrier (6.3); machinery serving fixed landings (6.4); markings (6.5).", part: "6" },
];

export const annexIII: SectionDoc = {
  id: "annex-iii",
  slug: "annex-iii",
  title: "Annex III — Essential Health and Safety Requirements (index)",
  summary:
    "Structured index of Annex III EHSRs. This is an index of official section titles, not a restatement of every requirement. The authentic text is the Official Journal.",
  citations: ["Annex III", "Article 8"],
  source: MACHINERY_SOURCE,
  items,
  blocks: [
    {
      type: "excerpt",
      citation: "Annex III, title",
      text: "ESSENTIAL HEALTH AND SAFETY REQUIREMENTS RELATING TO THE DESIGN AND CONSTRUCTION OF MACHINERY OR RELATED PRODUCTS",
    },
    {
      type: "excerpt",
      citation: "Article 8, first paragraph",
      text: "Machinery or related products shall only be made available on the market or put into service if, where properly installed and maintained and used for their intended use or under conditions which can reasonably be foreseen, they meet the essential health and safety requirements set out in Annex III.",
    },
    {
      type: "excerpt",
      citation: "Article 8, second paragraph",
      text: "Partly completed machinery shall only be made available on the market if it meets the relevant essential health and safety requirements set out in Annex III.",
    },
    {
      type: "h2",
      id: "how-to-read",
      text: "How Annex III is organised",
    },
    {
      type: "ul",
      items: [
        "Part A of Annex III contains definitions used in the Annex (hazard, danger zone, exposed person, operator, risk, guard, protective device, intended use, reasonably foreseeable misuse).",
        "General Principles (points 1–5) govern risk assessment and when individual EHSRs apply.",
        "Section 1 applies generally.",
        "Sections 2–6 are supplementary for named categories or named risks (food/cosmetics/pharma, portable, wood, plant protection products, mobility, lifting, underground work, lifting of persons).",
        "Article 8 as amended by M2 requires future delegated acts adding EHSRs for certain high-risk AI systems; those acts shall apply by 2 August 2028. They are not yet in Annex III of the 27 July 2026 consolidation.",
      ],
    },
    {
      type: "h2",
      id: "index",
      text: "Section index",
    },
    {
      type: "table",
      caption:
        "Official section titles. Sub-points listed in the item JSON are editorial maps of the official numbering, not additional legal requirements.",
      columns: ["Section", "Official / indexed title"],
      rows: items.map((it) => [it.citation.replace("Annex III, ", ""), it.title.replace(/^\S+\s/, "").replace(/^\d+(\.\d+)*\s/, "")]),
    },
    {
      type: "h2",
      id: "safety-integration",
      text: "Principles of safety integration (1.1.2(b))",
    },
    {
      type: "excerpt",
      citation: "Annex III, section 1.1.2(b)",
      text: "In selecting the most appropriate methods, the manufacturer shall apply the following principles, in the order given:\n(i) eliminate hazards or, if that is not possible, minimise risks (inherently safe machinery or related product design and construction);\n(ii) take the necessary protective measures in relation to risks that cannot be eliminated;\n(iii) inform users of the residual risks due to any shortcomings of the protective measures adopted, indicate whether any particular training is required and specify any need to provide personal protective equipment.",
    },
  ],
};
