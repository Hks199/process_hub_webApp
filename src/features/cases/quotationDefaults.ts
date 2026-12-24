export type QuotationCustomer = {
  customerName?: string; mobileNumber?: string; siteAddress?: string; state?: string;
  requiredCapacityKW?: number; systemType?: string; phase?: string; category?: string;
  panelBrand?: string; panelQuantity?: string; panelCapacity?: string; panelTechnology?: string;
  batteryInverter?: string; directInverter?: string; paymentMode?: string; rate?: string;
  salesPersonName?: string; salesPersonMobile?: string; remark?: string;
};

export function quotationDefaults(customer: QuotationCustomer, advisor: string): Record<string, string> {
  const panelSize = [customer.panelQuantity, customer.panelCapacity].filter(Boolean).join(' x ');
  return {
    date: new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 10),
    name: customer.customerName || '', phone: customer.mobileNumber || '', address: customer.siteAddress || '',
    state: customer.state || '', capacity: customer.requiredCapacityKW?.toString() || '',
    systemType: customer.systemType || 'On-Grid Rooftop', phase: customer.phase || '', category: customer.category || '',
    panel: [customer.panelBrand, panelSize, customer.panelTechnology].filter(Boolean).join(' '),
    inverter: customer.directInverter?.toLowerCase() === 'yes' ? 'Rhino Solar Direct Inverter' : '',
    battery: customer.batteryInverter?.toLowerCase() === 'yes' ? 'Included' : customer.batteryInverter?.toLowerCase() === 'no' ? 'Not Included' : '',
    payment: customer.paymentMode || '', advisor: customer.salesPersonName || advisor,
    advisorPhone: customer.salesPersonMobile || '', price: customer.rate || '', remark: customer.remark || '',
  };
}

/** Refresh untouched defaults while preserving the user's quotation edits. */
export function refreshQuotationDefaults(values: Record<string, string>, previous: Record<string, string>, next: Record<string, string>): Record<string, string> {
  return Object.fromEntries(Object.entries(values).map(([key, value]) => [key, value === previous[key] ? next[key] ?? value : value]));
}
