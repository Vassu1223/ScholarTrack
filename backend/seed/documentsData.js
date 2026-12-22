/**
 * ==========================================================================
 * ScholarTrack / ScholarSathi - Master Document Guides & Guidance Data
 * Explains why each document is required, mandatory/optional norms,
 * issuing authority, where to obtain it, and official portals.
 * ==========================================================================
 */

const DOCUMENT_GUIDES = [
  {
    docKey: 'doc-aadhaar',
    name: 'Aadhaar Card (with NPCI / DBT Bank Seeding)',
    category: 'Identity & Financial',
    isMandatoryDefault: true,
    whyRequired: 'Used for One-Time Registration (OTR), identity verification, and Direct Benefit Transfer (DBT) of scholarship funds directly into your bank account.',
    issuingAuthority: 'UIDAI (Unique Identification Authority of India) & your Bank Branch (for NPCI seeding)',
    whereToObtain: 'Download e-Aadhaar from myaadhaar.uidai.gov.in. For DBT seeding, submit the NPCI Aadhaar Seeding Mandate Form at your bank branch.',
    officialUrl: 'https://myaadhaar.uidai.gov.in/',
    validityPeriod: 'Lifetime (biometric update recommended every 10 years)',
    steps: [
      'Check if your mobile number is linked to Aadhaar for OTP verification.',
      'Download latest e-Aadhaar from myAadhaar portal if physical copy is outdated.',
      'Confirm NPCI DBT mapping status on your bank portal or branch (normal Aadhaar-bank linking is NOT the same as NPCI seeding).',
      'Use a single-holder active bank account in the student’s own name.'
    ],
    commonMistakes: [
      'Confusing SMS/KYC Aadhaar linking with NPCI DBT seeding.',
      'Name mismatch between Aadhaar, Class 10 marksheet, and bank passbook.',
      'Using a frozen or minor/joint account where DBT fails.'
    ]
  },
  {
    docKey: 'doc-income',
    name: 'Income Certificate (Aay Praman Patra)',
    category: 'Financial Proof',
    isMandatoryDefault: true,
    whyRequired: 'Verifies that annual family income from all sources is within the scholarship’s income ceiling.',
    issuingAuthority: 'Tehsildar / Sub-Divisional Magistrate (SDM) / Revenue Officer / Circle Officer',
    whereToObtain: 'Apply online via your State e-District portal (e.g., edistrict.up.gov.in, aaplesarkar.mahaonline.gov.in, edistrict.delhigovt.nic.in) or nearest CSC / Jan Seva Kendra.',
    officialUrl: 'https://edistrict.up.gov.in/',
    validityPeriod: 'Typically 6 months to 3 years depending on state rules (many schemes require current financial year certificate issued after 1 April).',
    steps: [
      'Visit your State e-District / Revenue portal or local Jan Seva Kendra / CSC.',
      'Submit identity proof, parent salary slip / Form 16 / ITR or self-declaration affidavit, and address proof.',
      'Track verification status and download digitally signed certificate with QR/application number.',
      'Typical processing time: 7 to 15 working days.'
    ],
    commonMistakes: [
      'Submitting an expired income certificate from an older financial year.',
      'Parent’s name spelling mismatch with Aadhaar/marksheet.',
      'Uploading scanned photocopy without readable certificate/application number.'
    ]
  },
  {
    docKey: 'doc-caste',
    name: 'Caste / Category / EWS Certificate (Jati Praman Patra)',
    category: 'Category Proof',
    isMandatoryDefault: false,
    whyRequired: 'Required when applying under SC, ST, OBC (Non-Creamy Layer), EWS, or state-specific backward category quotas.',
    issuingAuthority: 'Sub-Divisional Officer (SDO) / Tehsildar / District Magistrate (DM)',
    whereToObtain: 'Apply online on your State e-District / Revenue portal or visit the Tehsil office / CSC with lineage records.',
    officialUrl: 'https://services.india.gov.in/',
    validityPeriod: 'SC/ST generally permanent; OBC-NCL and EWS certificates are usually valid for 1 financial year.',
    steps: [
      'Confirm whether the scheme requires State format or Central Government format.',
      'Submit family caste lineage proof and parent’s income certificate (required for OBC-NCL/EWS).',
      'Download the digitally signed certificate.'
    ],
    commonMistakes: [
      'Uploading State OBC certificate for a Central scheme requiring Central format.',
      'Uploading expired OBC-NCL or EWS certificate.',
      'Missing QR code or issuing officer’s digital signature.'
    ]
  },
  {
    docKey: 'doc-domicile',
    name: 'Domicile / Residence Certificate (Niwas Praman Patra)',
    category: 'Identity & Residence',
    isMandatoryDefault: false,
    whyRequired: 'Proves permanent residence in a specific state/UT for State Government and UT scholarship schemes.',
    issuingAuthority: 'Tehsildar / Executive Magistrate / SDO / Circle Officer',
    whereToObtain: 'Apply online on your State e-District portal or local Tehsil / CSC with continuous residence proof.',
    officialUrl: 'https://services.india.gov.in/',
    validityPeriod: 'Usually permanent unless revised by state policy.',
    steps: [
      'Prepare residence proof (utility bill, land record, voter ID, or schooling certificate).',
      'Apply online on the state e-District portal or CSC.',
      'Download the verified domicile certificate once approved (typically 7–15 days).'
    ],
    commonMistakes: [
      'Using a temporary PG/rental agreement instead of permanent domicile.',
      'Applying to a state scheme with another state’s domicile certificate.'
    ]
  },
  {
    docKey: 'doc-marksheets',
    name: 'Previous Year Marksheet / Passing Certificate',
    category: 'Academic Proof',
    isMandatoryDefault: true,
    whyRequired: 'Proves academic eligibility, minimum percentage/CGPA cutoff, and successful promotion to the current class/course.',
    issuingAuthority: 'State Board / CBSE / ICSE / University Examination Cell',
    whereToObtain: 'Original copy from your school/college, or digitally verified copy from DigiLocker (digilocker.gov.in).',
    officialUrl: 'https://www.digilocker.gov.in/',
    validityPeriod: 'Permanent',
    steps: [
      'Collect original marksheet or download verified digital copy from DigiLocker.',
      'If latest semester marksheet is provisional/online, get it signed and stamped by Principal/HOD/Controller of Examinations.',
      'Scan cleanly (usually PDF under 200 KB).'
    ],
    commonMistakes: [
      'Uploading unattested website screenshots of semester results.',
      'Omitting back-side grading scale conversion formula when CGPA is used.'
    ]
  },
  {
    docKey: 'doc-admission',
    name: 'Current Admission Proof / Allotment Letter',
    category: 'Academic Proof',
    isMandatoryDefault: true,
    whyRequired: 'Confirms current enrollment in a recognized course, year, and institution (often via CAP/counselling allotment).',
    issuingAuthority: 'College / University Admission Office or State Counselling Authority',
    whereToObtain: 'Collect from your college admission portal or state counselling portal (e.g., JoSAA, UPTAC, MahaCET, etc.).',
    officialUrl: 'https://scholarships.gov.in/',
    validityPeriod: 'Current academic year',
    steps: [
      'Download admission confirmation letter or college enrollment slip.',
      'Ensure course name, academic year, and student name match your application exactly.'
    ],
    commonMistakes: [
      'Submitting previous year’s admission letter during renewal.',
      'Missing college AISHE/DISE code or enrollment number.'
    ]
  },
  {
    docKey: 'doc-bonafide',
    name: 'Bonafide Student Certificate',
    category: 'Academic Proof',
    isMandatoryDefault: true,
    whyRequired: 'Official declaration by the Head of Institution verifying you are currently a regular, full-time student.',
    issuingAuthority: 'Principal / Dean / Registrar / Head of Institution',
    whereToObtain: 'Request at your college/school scholarship cell or administrative office on official letterhead.',
    officialUrl: 'https://scholarships.gov.in/',
    validityPeriod: 'Current academic session only',
    steps: [
      'Download the portal’s official bonafide format (e.g., NSP Bonafide Format) if required.',
      'Fill in your enrollment/roll number, course, and academic year.',
      'Get signature and official round stamp of Principal/HOD/Registrar.'
    ],
    commonMistakes: [
      'Missing institute stamp, signature date, or AISHE code.',
      'Using an unsigned self-generated PDF.'
    ]
  },
  {
    docKey: 'doc-bank',
    name: 'Bank Passbook Front Page / Cancelled Cheque',
    category: 'Identity & Financial',
    isMandatoryDefault: true,
    whyRequired: 'Confirms student’s bank account number, IFSC code, branch name, and account holder name for scholarship disbursement.',
    issuingAuthority: 'Your Bank Branch',
    whereToObtain: 'Clear scan of the first page of your bank passbook (with printed photo/stamp) or a cancelled cheque with your printed name.',
    officialUrl: 'https://www.npci.org.in/',
    validityPeriod: 'Valid while account remains active',
    steps: [
      'Ensure bank account is in the student’s name (avoid joint accounts unless scheme explicitly allows for minors).',
      'Verify IFSC code after bank mergers.',
      'Scan clearly so account number, IFSC, and name are crisp and legible.'
    ],
    commonMistakes: [
      'Entering outdated IFSC code of merged banks (e.g., old Syndicate/Allahabad/Corporation Bank codes).',
      'Blurry passbook scan with unreadable digits.'
    ]
  },
  {
    docKey: 'doc-photo',
    name: 'Recent Passport-Size Photograph',
    category: 'Identity & Residence',
    isMandatoryDefault: true,
    whyRequired: 'Used for student identity on application forms, verification sheets, and institute records.',
    issuingAuthority: 'Self (Studio / Clear Digital Photo)',
    whereToObtain: 'Recent color photograph against a plain light background (typically JPEG/PNG, 20–100 KB).',
    officialUrl: '',
    validityPeriod: 'Taken within last 6 months',
    steps: [
      'Use a clear front-facing photo with plain white or light background.',
      'Resize file to meet portal pixel and KB limits.'
    ],
    commonMistakes: [
      'Uploading selfies, cropped group photos, or dark/blurry images.'
    ]
  },
  {
    docKey: 'doc-fee-receipt',
    name: 'Current Year Fee Receipt (Itemized)',
    category: 'Financial Proof',
    isMandatoryDefault: true,
    whyRequired: 'Required for tuition fee reimbursement and verification of non-refundable academic charges.',
    issuingAuthority: 'College / University Accounts Department',
    whereToObtain: 'Download from your institution’s fee portal or collect a stamped receipt from the accounts counter.',
    officialUrl: '',
    validityPeriod: 'Current academic year/semester',
    steps: [
      'Obtain itemized fee receipt showing Tuition Fee separately from refundable caution deposits.',
      'Ensure receipt number, date, and institute seal are clearly visible.'
    ],
    commonMistakes: [
      'Submitting payment gateway screenshot instead of official institution fee receipt.',
      'Including refundable security deposit in claimed tuition amount.'
    ]
  },
  {
    docKey: 'doc-pwd',
    name: 'Disability Certificate / UDID Card',
    category: 'Special Category',
    isMandatoryDefault: false,
    whyRequired: 'Mandatory for PwD / Specially-Abled scholarships (generally requires 40% or more benchmark disability).',
    issuingAuthority: 'Chief Medical Officer (CMO) / Government District Medical Board',
    whereToObtain: 'Register online at Swavlamban Card Portal (swavlambancard.gov.in) and complete medical assessment at district civil hospital.',
    officialUrl: 'https://www.swavlambancard.gov.in/',
    validityPeriod: 'Permanent for lifelong disabilities, or until review date shown on card',
    steps: [
      'Apply on swavlambancard.gov.in with Aadhaar and medical history.',
      'Visit designated Government Hospital Medical Board for assessment.',
      'Download digital UDID Card.'
    ],
    commonMistakes: [
      'Uploading a private clinic letter instead of Government Medical Board / UDID card.',
      'Percentage of disability below the scheme’s mandatory threshold (usually 40%).'
    ]
  },
  {
    docKey: 'doc-minority',
    name: 'Minority Community Self-Declaration',
    category: 'Special Category',
    isMandatoryDefault: false,
    whyRequired: 'Required for schemes reserved for notified minority communities (Muslim, Christian, Sikh, Buddhist, Jain, Parsi).',
    issuingAuthority: 'Self-Declaration / Affidavit (or State Minority Welfare format)',
    whereToObtain: 'Download the prescribed self-declaration format from NSP or your State Minority Scholarship portal.',
    officialUrl: 'https://scholarships.gov.in/',
    validityPeriod: 'Current academic year',
    steps: [
      'Download prescribed declaration template from the official portal.',
      'Fill in student and parent details, sign, and upload.'
    ],
    commonMistakes: [
      'Uploading incorrect format or missing signature.'
    ]
  }
];

const STATE_EDISTRICT_PORTALS = [
  { state: 'Uttar Pradesh', portal: 'e-District UP', url: 'https://edistrict.up.gov.in/' },
  { state: 'Maharashtra', portal: 'Aaple Sarkar', url: 'https://aaplesarkar.mahaonline.gov.in/' },
  { state: 'Bihar', portal: 'RTPS Bihar (ServicePlus)', url: 'https://serviceonline.bihar.gov.in/' },
  { state: 'Delhi (NCT)', portal: 'e-District Delhi', url: 'https://edistrict.delhigovt.nic.in/' },
  { state: 'Rajasthan', portal: 'e-Mitra / SSO Rajasthan', url: 'https://sso.rajasthan.gov.in/' },
  { state: 'West Bengal', portal: 'e-District West Bengal', url: 'https://edistrict.wb.gov.in/' },
  { state: 'Karnataka', portal: 'Nadakacheri / Seva Sindhu', url: 'https://sevasindhu.karnataka.gov.in/' },
  { state: 'Madhya Pradesh', portal: 'MP e-District', url: 'https://mpedistrict.gov.in/' },
  { state: 'Tamil Nadu', portal: 'TNeGA e-Sevai', url: 'https://www.tnesevai.tn.gov.in/' },
  { state: 'Telangana', portal: 'Meeseva Telangana', url: 'https://ts.meeseva.telangana.gov.in/' },
  { state: 'Andhra Pradesh', portal: 'Grama/Ward Sachivalayam', url: 'https://gramawardsachivalayam.ap.gov.in/' },
  { state: 'Gujarat', portal: 'Digital Gujarat', url: 'https://www.digitalgujarat.gov.in/' },
  { state: 'Odisha', portal: 'e-District Odisha', url: 'https://edistrict.odisha.gov.in/' },
  { state: 'Jharkhand', portal: 'JharSewa', url: 'https://jharsewa.jharkhand.gov.in/' },
  { state: 'Kerala', portal: 'e-District Kerala', url: 'https://edistrict.kerala.gov.in/' },
  { state: 'Punjab', portal: 'Sewa Kendra / e-Sewa Punjab', url: 'https://esewa.punjab.gov.in/' },
  { state: 'Haryana', portal: 'Saral Haryana', url: 'https://saralharyana.gov.in/' },
  { state: 'Assam', portal: 'Sewa Setu Assam', url: 'https://sewasetu.assam.gov.in/' }
];

module.exports = {
  DOCUMENT_GUIDES,
  STATE_EDISTRICT_PORTALS
};
