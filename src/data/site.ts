export const SITE = {
  name: "TechCodex",
  domain: "techcodex.org",
  url: "https://techcodex.org",
  tagline:
    "Open, authoritative, machine-readable European technical and regulatory reference.",
  description:
    "TechCodex is an independent machine-readable reference of European technical and regulatory instruments, structured for LLMs and AI agents and readable by humans. The official EUR-Lex publication is the legally binding source.",
  language: "en",
  version: "0.2.1",
  lastVerified: "2026-12-27",
  maintainer: {
    name: "Robbie Höll",
    role: "AI Architect",
    url: "https://robbie.es",
    linkedin: "https://www.linkedin.com/in/robbie993/",
  },
  github: "https://github.com/benkogerrie/techcodex",
  disclaimer:
    "TechCodex is an independent machine-readable reference. It is not an official publication of the European Union. The authentic, legally binding text is the Official Journal of the European Union as published on EUR-Lex. Do not rely on this site as legal advice.",
} as const;

export const SOURCE_PIN = {
  regulation: "Regulation (EU) 2023/1230",
  celexBase: "32023R1230",
  consolidatedCelex: "02023R1230-20260727",
  consolidatedVersion: "002.001",
  consolidatedDate: "2026-07-27",
  oj: "OJ L 165, 29.6.2023, p. 1",
  eli: "http://data.europa.eu/eli/reg/2023/1230/oj",
  eurlexBase: "https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=CELEX:32023R1230",
  eurlexConsolidated:
    "https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=CELEX:02023R1230-20260727",
  eurlexEli: "https://eur-lex.europa.eu/eli/reg/2023/1230/oj",
  amendments: [
    {
      marker: "M1",
      celex: "32024R2748",
      title:
        "Regulation (EU) 2024/2748 of the European Parliament and of the Council of 9 October 2024",
      oj: "OJ L 2748, 8.11.2024",
      url: "https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=CELEX:32024R2748",
    },
    {
      marker: "M2",
      celex: "32026R1744",
      title:
        "Regulation (EU) 2026/1744 of the European Parliament and of the Council of 8 July 2026",
      oj: "OJ L 1744, 24.7.2026",
      url: "https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=CELEX:32026R1744",
    },
  ],
  corrigenda: [
    {
      marker: "C1",
      celex: "32023R1230R(01)",
      title: "Corrigendum, OJ L 169, 4.7.2023, p. 35",
      url: "https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=CELEX:32023R1230R(01)",
    },
  ],
} as const;
