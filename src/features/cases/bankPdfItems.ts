export const bankPdfItems = [
 ['REQUEST_APPLICATION_LETTER','Request application letter'],
 ['JANSAMARTH_LETTER','Jansamarth letter'],
 ['QUOTATION_EPC_VENDOR_CSPDCL','Quotation with EPC contractor, vendor and CSPDCL contract'],
 ['VENDOR_CUSTOMER_AGREEMENT','Vendor and customer agreement'],
 ['FEASIBILITY_REPORT','Feasibility report'],
 ['ACKNOWLEDGMENT','Acknowledgment'],
 ['NET_METERING','Net metering'],
 ['GEO_TAG_CUSTOMER_PHOTO','Geo-tagged photo with customer (JiOTag)'],
 ['AADHAAR','Aadhaar'], ['PAN','PAN'], ['BANK_PASSBOOK','Bank passbook'],
 ['LAND_PAPER_AFFIDAVIT','Land paper / affidavit'],
 ['ODISHA_METER_REFERENCE_ELECTRIC_BILL','Odisha: meter reference number with electricity bill'],
 ['CUSTOMER_SUBSIDY_UNDERTAKING','Customer undertaking: subsidy will be credited to the loan account'],
] as const;
export const isOdisha = (state:string|undefined):boolean => ['odisha','orissa'].includes((state||'').trim().toLowerCase().replace(/[^a-z]/g,''));
