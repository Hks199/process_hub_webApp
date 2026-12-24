import { useEffect, useState } from 'react';

type Props = { city?: string; busy: boolean; existingPpaId?: string; onCreate: (fields: { city: string; bpNumber: string; agreementDate: string; tariff: string }) => void };
export function PpaForm({ city = '', busy, existingPpaId, onCreate }: Props) {
  const [place,setPlace]=useState(city), [bp,setBp]=useState(''), [date,setDate]=useState(''), [tariff,setTariff]=useState('');
  const [expanded,setExpanded]=useState(!existingPpaId);
  useEffect(()=>{setExpanded(!existingPpaId)},[existingPpaId]);
  return <section className="case-documents-panel"><div className="case-documents-heading"><h3>Power Purchase Agreement</h3>{existingPpaId && <p>The current agreement is available in Customer documents.</p>}</div>
    {!expanded ? <button type="button" className="secondary" disabled={busy} onClick={()=>setExpanded(true)}>Create another PPA</button> : <>
      <p>Customer name, address and capacity come from customer details. Confirm the city and enter the BP number and agreement date.</p>
      <div className="form-grid"><label>Agreement city<input maxLength={120} value={place} onChange={event=>setPlace(event.target.value)}/></label><label>BP number<input maxLength={100} value={bp} onChange={event=>setBp(event.target.value)}/></label><label>Agreement date<input type="date" value={date} onChange={event=>setDate(event.target.value)}/></label><label>Tariff per kWh (optional)<input inputMode="decimal" value={tariff} onChange={event=>setTariff(event.target.value)}/></label></div>
      <p>If tariff is left empty, it remains blank in the agreement.</p><button type="button" disabled={busy||!place.trim()||!bp.trim()||!date} onClick={()=>onCreate({city:place.trim(),bpNumber:bp.trim(),agreementDate:date,tariff:tariff.trim()})}>Create and preview PPA</button>{existingPpaId&&<button type="button" className="secondary" disabled={busy} onClick={()=>setExpanded(false)}>Cancel</button>}
    </>}
  </section>;
}
