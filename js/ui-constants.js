/**
 * ==========================================================================
 * ScholarTrack / ScholarSathi - UI Master Dropdown Constants
 * Used ONLY for populating form dropdowns (States/UTs, Education Levels,
 * Categories). ALL scholarship, user, bookmark, and application records
 * are fetched live from the Node.js / Express / MongoDB REST API.
 * ==========================================================================
 */

const INDIAN_STATES_AND_UTS = [
  // 28 States
  'Andhra Pradesh',
  'Arunachal Pradesh',
  'Assam',
  'Bihar',
  'Chhattisgarh',
  'Goa',
  'Gujarat',
  'Haryana',
  'Himachal Pradesh',
  'Jharkhand',
  'Karnataka',
  'Kerala',
  'Madhya Pradesh',
  'Maharashtra',
  'Manipur',
  'Meghalaya',
  'Mizoram',
  'Nagaland',
  'Odisha',
  'Punjab',
  'Rajasthan',
  'Sikkim',
  'Tamil Nadu',
  'Telangana',
  'Tripura',
  'Uttar Pradesh',
  'Uttarakhand',
  'West Bengal',
  // 8 Union Territories
  'Andaman and Nicobar Islands',
  'Chandigarh',
  'Dadra and Nagar Haveli and Daman and Diu',
  'Delhi (NCT)',
  'Jammu and Kashmir',
  'Ladakh',
  'Lakshadweep',
  'Puducherry'
];

const EDUCATION_LEVEL_OPTIONS = [
  'Secondary (Class 9-10)',
  'Higher Secondary (Class 11-12)',
  'Diploma / Polytechnic',
  'Undergraduate',
  'Postgraduate',
  'Ph.D. / Research'
];

const SOCIAL_CATEGORY_OPTIONS = [
  'General / Open',
  'OBC (Other Backward Classes)',
  'SC (Scheduled Caste)',
  'ST (Scheduled Tribe)',
  'EWS (Economically Weaker Section)',
  'Minority',
  'Specially-Abled (PwD)'
];

const PROVIDER_CATEGORY_OPTIONS = [
  'Central Government',
  'NSP Scheme',
  'State Government',
  'UT Government',
  'Private / CSR',
  'NGO / Foundation / Trust',
  'Bank Education Scholarship',
  'University / College'
];

const COLLEGE_TYPE_OPTIONS = [
  'Government',
  'Government-Aided',
  'Central University',
  'State University',
  'Private Recognized',
  'Autonomous',
  'Other'
];

const APPLICATION_STAGE_LIST = [
  'Scholarship Selected',
  'Eligibility Checked',
  'Documents Prepared',
  'Application Started',
  'Applied on Official Portal',
  'Institute Verification',
  'Department Verification',
  'Approved',
  'Rejected',
  'Scholarship Disbursed'
];

window.INDIAN_STATES_AND_UTS = INDIAN_STATES_AND_UTS;
window.EDUCATION_LEVEL_OPTIONS = EDUCATION_LEVEL_OPTIONS;
window.SOCIAL_CATEGORY_OPTIONS = SOCIAL_CATEGORY_OPTIONS;
window.PROVIDER_CATEGORY_OPTIONS = PROVIDER_CATEGORY_OPTIONS;
window.COLLEGE_TYPE_OPTIONS = COLLEGE_TYPE_OPTIONS;
window.APPLICATION_STAGE_LIST = APPLICATION_STAGE_LIST;
