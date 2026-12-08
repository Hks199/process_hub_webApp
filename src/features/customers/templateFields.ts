/** Customer document columns in the backend's downloadable workbook template. */
export const customerDocumentFields = [
  ['AADHAAR_FRONT', 'Aadhaar card front'], ['AADHAAR_BACK', 'Aadhaar card back'], ['PAN', 'PAN card'],
  ['BANK_PASSBOOK', 'Bank passbook'], ['ELECTRICITY_BILL', 'Electricity bill'], ['ROOF_PHOTO', 'Roof / geotag photo'],
  ['CO_BANK_PASSBOOK', 'Co-applicant bank passbook'], ['CO_AADHAAR_FRONT', 'Co-applicant Aadhaar front'],
  ['CO_PAN', 'Co-applicant PAN'], ['CO_AADHAAR_BACK', 'Co-applicant Aadhaar back'],
  ['CO_PHOTO', 'Co-applicant photo'], ['CUSTOMER_SIGNATURE', 'Customer signature photo'],
] as const;
