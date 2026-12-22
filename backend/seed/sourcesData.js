/**
 * ==========================================================================
 * ScholarTrack / ScholarSathi - Official Scholarship Data Sources Registry
 * Covers:
 * - Central Government & National Portals
 * - All 28 Indian States
 * - All 8 Union Territories
 * - Key Private / Foundation / CSR Providers
 *
 * Honesty Rule:
 * - No fabricated API endpoints! Most Indian state scholarship portals do
 *   NOT expose a public open JSON API. Where no official public API exists,
 *   apiEndpoint is left empty and integrationStatus is "Manually Updated".
 * ==========================================================================
 */

const VERIFIED_DATE = new Date('2026-12-01');

const SCHOLARSHIP_SOURCES = [
  // --- CENTRAL / NATIONAL PORTALS ---
  {
    stateOrRegion: 'Central Government (National Scholarship Portal)',
    regionType: 'Central',
    portalName: 'National Scholarship Portal (NSP)',
    officialPortalUrl: 'https://scholarships.gov.in/',
    apiEndpoint: '',
    dataSourceType: 'National Scholarship Portal (NSP)',
    integrationStatus: 'Manually Updated',
    lastSuccessfulUpdate: VERIFIED_DATE,
    lastVerificationDate: VERIFIED_DATE,
    notes: 'No open public REST API for unauthenticated third-party apps. Records maintained from official NSP scheme guidelines.'
  },
  {
    stateOrRegion: 'myScheme (Govt. of India Discovery Portal)',
    regionType: 'Central',
    portalName: 'myScheme Portal',
    officialPortalUrl: 'https://www.myscheme.gov.in/',
    apiEndpoint: '',
    dataSourceType: 'Official Portal (Manual Maintenance)',
    integrationStatus: 'Manually Updated',
    lastSuccessfulUpdate: VERIFIED_DATE,
    lastVerificationDate: VERIFIED_DATE,
    notes: 'Used as an official reference directory to cross-check Central and State schemes. No public third-party write/feed API integrated.'
  },
  {
    stateOrRegion: 'AICTE (Technical Education Schemes)',
    regionType: 'Central',
    portalName: 'AICTE Student Development Schemes',
    officialPortalUrl: 'https://www.aicte-india.org/schemes/students-development-schemes',
    apiEndpoint: '',
    dataSourceType: 'Official Portal (Manual Maintenance)',
    integrationStatus: 'Manually Updated',
    lastSuccessfulUpdate: VERIFIED_DATE,
    lastVerificationDate: VERIFIED_DATE,
    notes: 'Covers Pragati, Saksham, Swanath, and PG Scholarship schemes; applications routed through NSP.'
  },
  {
    stateOrRegion: 'UGC (University Grants Commission)',
    regionType: 'Central',
    portalName: 'UGC Scholarships & Fellowships',
    officialPortalUrl: 'https://www.ugc.gov.in/',
    apiEndpoint: '',
    dataSourceType: 'Official Portal (Manual Maintenance)',
    integrationStatus: 'Manually Updated',
    lastSuccessfulUpdate: VERIFIED_DATE,
    lastVerificationDate: VERIFIED_DATE,
    notes: 'Includes Ishan Uday, Single Girl Child PG, and research fellowship guidelines.'
  },

  // --- ALL 28 INDIAN STATES ---
  {
    stateOrRegion: 'Andhra Pradesh',
    regionType: 'State',
    portalName: 'Jnanabhumi Portal (Andhra Pradesh)',
    officialPortalUrl: 'https://jnanabhumi.ap.gov.in/',
    apiEndpoint: '',
    dataSourceType: 'Official Portal (Manual Maintenance)',
    integrationStatus: 'Manually Updated',
    lastVerificationDate: VERIFIED_DATE,
    notes: 'Official AP scholarship & fee reimbursement portal (JVD / Post-Matric / Pre-Matric). No public open API.'
  },
  {
    stateOrRegion: 'Arunachal Pradesh',
    regionType: 'State',
    portalName: 'Arunachal Pradesh State Scholarship (via NSP)',
    officialPortalUrl: 'https://scholarships.gov.in/',
    apiEndpoint: '',
    dataSourceType: 'State Portal + NSP',
    integrationStatus: 'Manually Updated',
    lastVerificationDate: VERIFIED_DATE,
    notes: 'Arunachal Pradesh ST Stipend and Umbrella schemes are processed through NSP.'
  },
  {
    stateOrRegion: 'Assam',
    regionType: 'State',
    portalName: 'Assam State Scholarship Portal (via NSP)',
    officialPortalUrl: 'https://scholarships.gov.in/',
    apiEndpoint: '',
    dataSourceType: 'State Portal + NSP',
    integrationStatus: 'Manually Updated',
    lastVerificationDate: VERIFIED_DATE,
    notes: 'Assam Pre/Post-Matric SC/ST/OBC and Ishan Uday schemes handled via NSP & state DHE (directorateofhighereducation.assam.gov.in).'
  },
  {
    stateOrRegion: 'Bihar',
    regionType: 'State',
    portalName: 'PMS Bihar (Post-Matric Scholarship Portal)',
    officialPortalUrl: 'https://pmsonline.bihar.gov.in/',
    apiEndpoint: '',
    dataSourceType: 'Official Portal (Manual Maintenance)',
    integrationStatus: 'Manually Updated',
    lastVerificationDate: VERIFIED_DATE,
    notes: 'Official Bihar SC/ST/BC/EBC Post-Matric portal. No public API available.'
  },
  {
    stateOrRegion: 'Chhattisgarh',
    regionType: 'State',
    portalName: 'Chhattisgarh Post-Matric Scholarship Portal',
    officialPortalUrl: 'https://postmatric-scholarship.cg.nic.in/',
    apiEndpoint: '',
    dataSourceType: 'Official Portal (Manual Maintenance)',
    integrationStatus: 'Manually Updated',
    lastVerificationDate: VERIFIED_DATE,
    notes: 'Official Chhattisgarh SC/ST/OBC Post-Matric scholarship portal.'
  },
  {
    stateOrRegion: 'Goa',
    regionType: 'State',
    portalName: 'CM Scholarship Portal (Goa)',
    officialPortalUrl: 'https://cmscholarship.goa.gov.in/',
    apiEndpoint: '',
    dataSourceType: 'Official Portal (Manual Maintenance)',
    integrationStatus: 'Manually Updated',
    lastVerificationDate: VERIFIED_DATE,
    notes: 'Official Directorate of Tribal Welfare / Higher Education Goa scholarship portal.'
  },
  {
    stateOrRegion: 'Gujarat',
    regionType: 'State',
    portalName: 'Digital Gujarat Scholarship Portal',
    officialPortalUrl: 'https://www.digitalgujarat.gov.in/',
    apiEndpoint: '',
    dataSourceType: 'Official Portal (Manual Maintenance)',
    integrationStatus: 'Manually Updated',
    lastVerificationDate: VERIFIED_DATE,
    notes: 'Centralized Gujarat portal for SC/ST/SEBC/OBC/EBC scholarships; MYSY at mysy.guj.nic.in.'
  },
  {
    stateOrRegion: 'Haryana',
    regionType: 'State',
    portalName: 'Har-Chhatravratti Portal (Haryana)',
    officialPortalUrl: 'https://harchhatravratti.highereduhry.ac.in/',
    apiEndpoint: '',
    dataSourceType: 'Official Portal (Manual Maintenance)',
    integrationStatus: 'Manually Updated',
    lastVerificationDate: VERIFIED_DATE,
    notes: 'Official Haryana unified higher education scholarship portal.'
  },
  {
    stateOrRegion: 'Himachal Pradesh',
    regionType: 'State',
    portalName: 'HP ePASS / NSP Scholarship Portal',
    officialPortalUrl: 'https://hpepass.cgg.gov.in/',
    apiEndpoint: '',
    dataSourceType: 'State Portal + NSP',
    integrationStatus: 'Manually Updated',
    lastVerificationDate: VERIFIED_DATE,
    notes: 'HP state schemes are hosted on HP ePASS and/or NSP.'
  },
  {
    stateOrRegion: 'Jharkhand',
    regionType: 'State',
    portalName: 'e-Kalyan Jharkhand',
    officialPortalUrl: 'https://ekalyan.cgg.gov.in/',
    apiEndpoint: '',
    dataSourceType: 'Official Portal (Manual Maintenance)',
    integrationStatus: 'Manually Updated',
    lastVerificationDate: VERIFIED_DATE,
    notes: 'Official Jharkhand SC/ST/BC Welfare Post-Matric scholarship portal.'
  },
  {
    stateOrRegion: 'Karnataka',
    regionType: 'State',
    portalName: 'SSP Karnataka (State Scholarship Portal)',
    officialPortalUrl: 'https://ssp.postmatric.karnataka.gov.in/',
    apiEndpoint: '',
    dataSourceType: 'Official Portal (Manual Maintenance)',
    integrationStatus: 'Manually Updated',
    lastVerificationDate: VERIFIED_DATE,
    notes: 'Official Karnataka SSP portal covering Vidyasiri, Post-Matric SC/ST/OBC/Minority.'
  },
  {
    stateOrRegion: 'Kerala',
    regionType: 'State',
    portalName: 'e-Grantz 3.0 & DCE Kerala Scholarship Portal',
    officialPortalUrl: 'https://egrantz.kerala.gov.in/',
    apiEndpoint: '',
    dataSourceType: 'Official Portal (Manual Maintenance)',
    integrationStatus: 'Manually Updated',
    lastVerificationDate: VERIFIED_DATE,
    notes: 'e-Grantz covers SC/ST/OBC/OEC welfare grants; DCE handles merit scholarships.'
  },
  {
    stateOrRegion: 'Madhya Pradesh',
    regionType: 'State',
    portalName: 'MP Scholarship Portal 2.0 / MPTAAS',
    officialPortalUrl: 'https://scholarshipportal.mp.nic.in/',
    apiEndpoint: '',
    dataSourceType: 'Official Portal (Manual Maintenance)',
    integrationStatus: 'Manually Updated',
    lastVerificationDate: VERIFIED_DATE,
    notes: 'MP Post-Matric, MMVY (Medhavi Vidyarthi Yojana), and Gaon Ki Beti schemes.'
  },
  {
    stateOrRegion: 'Maharashtra',
    regionType: 'State',
    portalName: 'MahaDBT Portal (Maharashtra)',
    officialPortalUrl: 'https://mahadbt.maharashtra.gov.in/',
    apiEndpoint: '',
    dataSourceType: 'Official Portal (Manual Maintenance)',
    integrationStatus: 'Manually Updated',
    lastVerificationDate: VERIFIED_DATE,
    notes: 'Unified Maharashtra DBT portal covering DHE, DTE, Social Justice, Tribal, and VJNT schemes.'
  },
  {
    stateOrRegion: 'Manipur',
    regionType: 'State',
    portalName: 'Manipur State Scholarship Portal (via NSP)',
    officialPortalUrl: 'https://scholarships.gov.in/',
    apiEndpoint: '',
    dataSourceType: 'State Portal + NSP',
    integrationStatus: 'Manually Updated',
    lastVerificationDate: VERIFIED_DATE,
    notes: 'Manipur Pre/Post-Matric ST/SC/OBC schemes processed via NSP.'
  },
  {
    stateOrRegion: 'Meghalaya',
    regionType: 'State',
    portalName: 'Meghalaya Scholarship Portal (via NSP)',
    officialPortalUrl: 'https://scholarships.gov.in/',
    apiEndpoint: '',
    dataSourceType: 'State Portal + NSP',
    integrationStatus: 'Manually Updated',
    lastVerificationDate: VERIFIED_DATE,
    notes: 'Meghalaya Umbrella Post-Matric ST and Border Area schemes via NSP.'
  },
  {
    stateOrRegion: 'Mizoram',
    regionType: 'State',
    portalName: 'Mizoram Scholarship Portal (via NSP)',
    officialPortalUrl: 'https://scholarships.gov.in/',
    apiEndpoint: '',
    dataSourceType: 'State Portal + NSP',
    integrationStatus: 'Manually Updated',
    lastVerificationDate: VERIFIED_DATE,
    notes: 'Mizoram ST Pre/Post-Matric scholarship schemes routed via NSP.'
  },
  {
    stateOrRegion: 'Nagaland',
    regionType: 'State',
    portalName: 'Nagaland State Scholarship Portal',
    officialPortalUrl: 'https://scholarship.nagaland.gov.in/',
    apiEndpoint: '',
    dataSourceType: 'Official Portal (Manual Maintenance)',
    integrationStatus: 'Manually Updated',
    lastVerificationDate: VERIFIED_DATE,
    notes: 'Official Nagaland Directorate of Higher Education scholarship portal.'
  },
  {
    stateOrRegion: 'Odisha',
    regionType: 'State',
    portalName: 'Odisha State Scholarship Portal',
    officialPortalUrl: 'https://scholarship.odisha.gov.in/',
    apiEndpoint: '',
    dataSourceType: 'Official Portal (Manual Maintenance)',
    integrationStatus: 'Manually Updated',
    lastVerificationDate: VERIFIED_DATE,
    notes: 'Official unified portal for e-Medhabruti, Post-Matric SC/ST/OBC, and KALIA scholarship.'
  },
  {
    stateOrRegion: 'Punjab',
    regionType: 'State',
    portalName: 'Dr. Ambedkar Scholarship Portal (Punjab)',
    officialPortalUrl: 'https://scholarships.punjab.gov.in/',
    apiEndpoint: '',
    dataSourceType: 'Official Portal (Manual Maintenance)',
    integrationStatus: 'Manually Updated',
    lastVerificationDate: VERIFIED_DATE,
    notes: 'Official Punjab SC/OBC Post-Matric scholarship portal.'
  },
  {
    stateOrRegion: 'Rajasthan',
    regionType: 'State',
    portalName: 'SJMS / SJE Rajasthan Scholarship Portal (SSO)',
    officialPortalUrl: 'https://sje.rajasthan.gov.in/',
    apiEndpoint: '',
    dataSourceType: 'Official Portal (Manual Maintenance)',
    integrationStatus: 'Manually Updated',
    lastVerificationDate: VERIFIED_DATE,
    notes: 'Covers Uttar Matric, Mukhyamantri Uchch Shiksha, and Kali Bai Scooty schemes via SSO Rajasthan.'
  },
  {
    stateOrRegion: 'Sikkim',
    regionType: 'State',
    portalName: 'Sikkim State Scholarship Portal (via NSP)',
    officialPortalUrl: 'https://scholarships.gov.in/',
    apiEndpoint: '',
    dataSourceType: 'State Portal + NSP',
    integrationStatus: 'Manually Updated',
    lastVerificationDate: VERIFIED_DATE,
    notes: 'Sikkim Pre/Post-Matric ST/SC/OBC schemes hosted via NSP.'
  },
  {
    stateOrRegion: 'Tamil Nadu',
    regionType: 'State',
    portalName: 'Tamil Nadu UMIS / e-Scholarship Portal',
    officialPortalUrl: 'https://umis.tn.gov.in/',
    apiEndpoint: '',
    dataSourceType: 'Official Portal (Manual Maintenance)',
    integrationStatus: 'Manually Updated',
    lastVerificationDate: VERIFIED_DATE,
    notes: 'Covers Post-Matric SC/ST/BC/MBC, Pudhumai Penn, and Tamil Pudhalvan schemes.'
  },
  {
    stateOrRegion: 'Telangana',
    regionType: 'State',
    portalName: 'Telangana ePASS Portal',
    officialPortalUrl: 'https://telanganaepass.cgg.gov.in/',
    apiEndpoint: '',
    dataSourceType: 'Official Portal (Manual Maintenance)',
    integrationStatus: 'Manually Updated',
    lastVerificationDate: VERIFIED_DATE,
    notes: 'Official Telangana Post-Matric, RTF (Fee Reimbursement), and Ambedkar Overseas schemes.'
  },
  {
    stateOrRegion: 'Tripura',
    regionType: 'State',
    portalName: 'Tripura State Scholarship Portal (BMS / NSP)',
    officialPortalUrl: 'https://scholarships.gov.in/',
    apiEndpoint: '',
    dataSourceType: 'State Portal + NSP',
    integrationStatus: 'Manually Updated',
    lastVerificationDate: VERIFIED_DATE,
    notes: 'Tripura SC/ST/OBC and minority scholarships routed through NSP.'
  },
  {
    stateOrRegion: 'Uttar Pradesh',
    regionType: 'State',
    portalName: 'UP Scholarship Portal (Saksham)',
    officialPortalUrl: 'https://scholarship.up.gov.in/',
    apiEndpoint: '',
    dataSourceType: 'Official Portal (Manual Maintenance)',
    integrationStatus: 'Manually Updated',
    lastSuccessfulUpdate: VERIFIED_DATE,
    lastVerificationDate: VERIFIED_DATE,
    notes: 'Official UP Social Welfare, Backward Classes, and Minority Pre/Post-Matric & Dashmottar portal. No open public API.'
  },
  {
    stateOrRegion: 'Uttarakhand',
    regionType: 'State',
    portalName: 'Uttarakhand Scholarship Portal (via NSP)',
    officialPortalUrl: 'https://scholarships.gov.in/',
    apiEndpoint: '',
    dataSourceType: 'State Portal + NSP',
    integrationStatus: 'Manually Updated',
    lastVerificationDate: VERIFIED_DATE,
    notes: 'Uttarakhand Pre/Post-Matric SC/ST/OBC & EBC schemes hosted on NSP.'
  },
  {
    stateOrRegion: 'West Bengal',
    regionType: 'State',
    portalName: 'Oasis & SVMCM Portal (West Bengal)',
    officialPortalUrl: 'https://svmcm.wbhed.gov.in/',
    apiEndpoint: '',
    dataSourceType: 'Official Portal (Manual Maintenance)',
    integrationStatus: 'Manually Updated',
    lastVerificationDate: VERIFIED_DATE,
    notes: 'Swami Vivekananda Merit-cum-Means (svmcm.wbhed.gov.in), Oasis (oasis.gov.in), and Aikyashree (wbmdfcscholarship.in).'
  },

  // --- ALL 8 UNION TERRITORIES ---
  {
    stateOrRegion: 'Andaman and Nicobar Islands',
    regionType: 'Union Territory',
    portalName: 'A&N Islands Scholarship (via NSP)',
    officialPortalUrl: 'https://scholarships.gov.in/',
    apiEndpoint: '',
    dataSourceType: 'State Portal + NSP',
    integrationStatus: 'Manually Updated',
    lastVerificationDate: VERIFIED_DATE,
    notes: 'Processed through National Scholarship Portal (NSP).'
  },
  {
    stateOrRegion: 'Chandigarh',
    regionType: 'Union Territory',
    portalName: 'Chandigarh UT Scholarship Portal (via NSP)',
    officialPortalUrl: 'https://scholarships.gov.in/',
    apiEndpoint: '',
    dataSourceType: 'State Portal + NSP',
    integrationStatus: 'Manually Updated',
    lastVerificationDate: VERIFIED_DATE,
    notes: 'Chandigarh UT SC/OBC Post-Matric schemes processed through NSP.'
  },
  {
    stateOrRegion: 'Dadra and Nagar Haveli and Daman and Diu',
    regionType: 'Union Territory',
    portalName: 'DNH & DD Scholarship Portal (via NSP)',
    officialPortalUrl: 'https://scholarships.gov.in/',
    apiEndpoint: '',
    dataSourceType: 'State Portal + NSP',
    integrationStatus: 'Manually Updated',
    lastVerificationDate: VERIFIED_DATE,
    notes: 'Pre/Post-Matric schemes for DNH & DD routed through NSP.'
  },
  {
    stateOrRegion: 'Delhi (NCT)',
    regionType: 'Union Territory',
    portalName: 'e-District Delhi Scholarship Portal',
    officialPortalUrl: 'https://edistrict.delhigovt.nic.in/',
    apiEndpoint: '',
    dataSourceType: 'Official Portal (Manual Maintenance)',
    integrationStatus: 'Manually Updated',
    lastVerificationDate: VERIFIED_DATE,
    notes: 'Covers Delhi SC/ST/OBC/Minority Post-Matric and Merit-cum-Means (Higher Education) schemes.'
  },
  {
    stateOrRegion: 'Jammu and Kashmir',
    regionType: 'Union Territory',
    portalName: 'J&K Scholarship Portal (via NSP / AICTE PMSSS)',
    officialPortalUrl: 'https://scholarships.gov.in/',
    apiEndpoint: '',
    dataSourceType: 'State Portal + NSP',
    integrationStatus: 'Manually Updated',
    lastVerificationDate: VERIFIED_DATE,
    notes: 'Includes J&K Post-Matric schemes on NSP and PM-USP / PMSSS via AICTE (aicte-jk-scholarship-gov.in).'
  },
  {
    stateOrRegion: 'Ladakh',
    regionType: 'Union Territory',
    portalName: 'Ladakh UT Scholarship Portal (via NSP)',
    officialPortalUrl: 'https://scholarships.gov.in/',
    apiEndpoint: '',
    dataSourceType: 'State Portal + NSP',
    integrationStatus: 'Manually Updated',
    lastVerificationDate: VERIFIED_DATE,
    notes: 'Ladakh ST Post-Matric and PM-USP (PMSSS) schemes routed via NSP/AICTE.'
  },
  {
    stateOrRegion: 'Lakshadweep',
    regionType: 'Union Territory',
    portalName: 'Lakshadweep Scholarship Portal (via NSP)',
    officialPortalUrl: 'https://scholarships.gov.in/',
    apiEndpoint: '',
    dataSourceType: 'State Portal + NSP',
    integrationStatus: 'Manually Updated',
    lastVerificationDate: VERIFIED_DATE,
    notes: 'Lakshadweep ST Pre/Post-Matric schemes routed via NSP.'
  },
  {
    stateOrRegion: 'Puducherry',
    regionType: 'Union Territory',
    portalName: 'Puducherry Scholarship Portal (via NSP)',
    officialPortalUrl: 'https://scholarships.gov.in/',
    apiEndpoint: '',
    dataSourceType: 'State Portal + NSP',
    integrationStatus: 'Manually Updated',
    lastVerificationDate: VERIFIED_DATE,
    notes: 'Puducherry UT Post-Matric SC/OBC schemes processed via NSP.'
  },

  // --- MAJOR PRIVATE / FOUNDATION / CSR PROVIDERS ---
  {
    stateOrRegion: 'Private & CSR Foundations (All India)',
    regionType: 'Private / Foundation',
    portalName: 'Official Corporate CSR & Trust Portals',
    officialPortalUrl: 'https://www.reliancefoundation.org/',
    apiEndpoint: '',
    dataSourceType: 'Official Portal (Manual Maintenance)',
    integrationStatus: 'Manually Updated',
    lastVerificationDate: VERIFIED_DATE,
    notes: 'Aggregates verified references to Reliance Foundation, Tata Trusts, HDFC Parivartan, Kotak Education, ONGC, SBI, LIC, Infosys, FFE, Sitaram Jindal, etc.'
  }
];

module.exports = SCHOLARSHIP_SOURCES;
