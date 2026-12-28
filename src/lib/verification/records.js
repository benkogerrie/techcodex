// Reviewed, edition-specific facts only. See docs/verification-sources.md.
// Keep restrictions tied to the method row, even across a merged table cell.
const reviewedAt = '2026-12-28';

const dutchSites = {
  Rid: 'Ridderkerk', Bev: 'Beverwijk', Hen: 'Hengelo', Hee: 'Heerenveen',
  Din: 'Heijningen', Ein: 'Eindhoven', HL: 'Heerlen',
};

const magnetic = 'Magnetic particle testing';
const penetrant = 'Dye penetrant testing';
const ultrasonic = 'Ultrasonic testing';
const eddy = 'Eddy current testing';
const field = 'Metal, metal constructions and plastics';
const ferro = 'Ferromagnetic objects and constructions';

const i019 = [
  // page, row, reference, procedure, activity, field of inspection, site codes
  [3, '29', 'EN ISO 17638', 'MM 28100', magnetic, ferro],
  [3, '31', 'EN 10228-1', 'MM 28300', magnetic, ferro],
  [3, '32', 'EN 1369', 'MM 28400', magnetic, ferro],
  [4, '40', 'EN ISO 3452-1', 'MM 38100', penetrant, field],
  [4, '42', 'EN 10228-2', 'MM 38300', penetrant, field],
  [4, '43', 'EN 1371-1', 'MM 38400', penetrant, field],
  [4, '44', 'ISO 4386-3', 'MM 39600', penetrant, field],
  [5, '65', 'EN 10307', 'MM 48250', ultrasonic, field],
  [5, '66', 'EN 10306', 'MM 48290', ultrasonic, field],
  [5, '67', 'EN 10228-3', 'MM 48300', ultrasonic, field],
  [5, '67', 'EN 10228-4', 'MM 48300', ultrasonic, field],
  [6, '74', 'EN ISO 17643', 'MM 78100', eddy, field],
  [6, '75', 'ISO 15549', 'MM 78900', eddy, field],
  [6, '77', 'EN ISO 17637', 'MM 88100', 'Visual testing', 'Metal and metal constructions'],
  [6, '83', 'EN 13814', null, 'In-service inspection', 'Amusement rides and devices', ['Din']],
].map(([page, row, standard, procedure, activity, material, codes = Object.keys(dutchSites)]) => ({
  country: 'NL', registration: 'I019', language: 'EN', reviewedAt,
  url: 'https://www.rva.nl/wp-content/uploads/scopes_files/home/rva-ftp/I019-sce.pdf',
  sha256: 'c01121dcd91f142a843da1a55f8e0af599d8a18df39c5c57d5a40a99ad1a1cb2',
  issued: null, validFrom: '2026-07-01', validUntil: '2028-04-01',
  page, row, standard, edition: null, procedure, activity, material,
  sites: codes.map(code => dutchSites[code]), legendPage: 1, limits: [],
  restrictions: [
    'Check the applicable method edition under footnote 1 on page 2.',
    ...(row === '67' ? ['MM 48300 lists EN 10228-3 and EN 10228-4 together.'] : []),
  ],
  evidence: [procedure, standard, codes.join(', ')].filter(Boolean).join(' | '),
}));

const germanAnnex = {
  country: 'DE', language: 'DE', reviewedAt, validUntil: null, legendPage: 1,
};
const hamburg = {
  ...germanAnnex, registration: 'D-PL-12007-02-05',
  url: 'https://www.dakks.de/files/data/as/pdf/D-PL-12007-02-05.pdf?v=1795169769',
  sha256: '7929dbcc4c51ca067bd0d0eb93d2c31b491169a9bf69e8bed5ccbc1f89eedda0',
  issued: '2025-12-23', validFrom: '2025-12-23', sites: ['Hamburg'],
  page: 20, limits: [{quantity: 'frequency', unit: 'kHz', max: 400}],
  evidence: 'f ≤ 400 kHz',
};
const flexible = 'Flexible scope. Check the current method list held by the laboratory (page 2).';
const dortmund = {
  ...germanAnnex, registration: 'D-PL-12012-01-01',
  url: 'https://www.dakks.de/files/data/as/pdf/D-PL-12012-01-01.pdf?v=1779368414',
  sha256: 'b7ba1135f884956884ce7b01cd566d064cd1fbf0b9cbc4df2d635759fde16008',
  issued: '2025-07-01', validFrom: '2025-07-01', sites: ['Dortmund'],
  page: 37,
};
const dortmundMeasurements = {
  ...dortmund, limits: [{quantity: 'frequency', unit: 'GHz', max: 6}],
  allowedOperations: ['measurement'],
  excludedOperations: ['calculation', 'simulation'],
  restrictions: ['Field calculations and simulations are excluded.', flexible],
  evidence: 'Messungen bis 6 GHz',
};

export const records = [
  ...i019,
  {
    ...germanAnnex, registration: 'D-PL-14119-01-02',
    url: 'https://www.dakks.de/files/data/as/pdf/D-PL-14119-01-02.pdf?v=1795680923',
    sha256: '1d89a1326e3eead189b757b8b248dcce79d19b378c3a90113beda7d286b6194b',
    issued: '2026-07-14', validFrom: '2024-12-09', sites: ['Planegg'],
    page: 3, row: '1 / EMVU 1', standard: 'EN 50413', edition: 'DIN EN 50413:2020-10',
    aliases: ['EN 50413:2019'], quantities: ['field_strength','flux_density'],
    activity: 'Electromagnetic field exposure assessment',
    limits: [{quantity: 'frequency', unit: 'GHz', max: 40}],
    allowedOperations: ['measurement', 'calculation'],
    restrictions: ['Measurement or calculation of field strength and flux density.', flexible],
    evidence: 'max. 40 GHz',
  },
  {
    ...hamburg, row: '1.5 / EMF 1', standard: 'EN 50413', edition: 'DIN EN 50413:2020-12',
    activity: 'Electromagnetic field exposure measurement',
    restrictions: ['Sections 5.4 (SAR), 6 (calculation) and 7 (body phantoms) are excluded.', flexible],
    allowedOperations: ['measurement'],
    excludedOperations: ['calculation'],
    excludedClauses: ['5.4', '6', '7'],
  },
  {
    ...hamburg, row: '1.5 / EMF 4', standard: 'EN 50527-1', edition: 'DIN EN 50527-1:2017-11',
    activity: 'Assessment of worker exposure to electromagnetic fields for active implants',
    unresolved: ['procedure'],
    restrictions: ['Procedure according to Annex A.', flexible],
  },
  {
    ...hamburg, row: '1.5 / EMF 5', standard: 'EN 50499', edition: 'DIN EN 50499:2020-12',
    activity: 'Assessment of worker exposure to electromagnetic fields',
    unresolved: ['procedure'],
    restrictions: ['Procedure according to chapters 8 and 9.', flexible],
  },
  {
    ...dortmundMeasurements, row: 'EMF 1', standard: 'EN 50665', edition: 'OVE EN 50665:2019',
    activity: 'Electromagnetic field exposure measurement for electrical and electronic equipment',
  },
  {
    ...dortmundMeasurements, row: 'EMF 2', standard: 'EN 62233', edition: 'ÖVE/ÖNORM EN 62233:2009',
    activity: 'Electromagnetic field measurement for household and similar appliances',
  },
  {
    ...dortmund, row: 'EMF 6', standard: 'EN 50413', edition: 'OVE EN 50413:2019',
    activity: 'Electromagnetic field exposure assessment',
    limits: [], unresolved: ['frequency range'],
    restrictions: ['No explicit frequency limit in this row. Confirm the requested range.', flexible],
    evidence: 'OVE EN 50413:2019 | empty restrictions cell',
  },
];
