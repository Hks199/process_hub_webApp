import { roleLabel } from '../../utils/format';
﻿import { useState } from 'react';

type Customer = { customerName:string; mobileNumber:string; siteAddress:string; district?:string; state?:string; email?:string; remark?:string; requiredCapacityKW?:number; __v?:number; editHistory?: { _id:string; actorName:string; actorRole:string; at:string; changedFields:string[] }[] };
type Props = { customer:Customer; busy:boolean; onSave:(data:Record<string, unknown>)=>void };
export function CustomerEditor({customer,busy,onSave}:Props) {
  const [editing,setEditing]=useState(false);
  const [values,setValues]=useState(()=>({customerName:customer.customerName||'',mobileNumber:customer.mobileNumber||'',siteAddress:customer.siteAddress||'',district:customer.district||'',state:customer.state||'',email:customer.email||'',remark:customer.remark||'',requiredCapacityKW:customer.requiredCapacityKW?.toString()||''}));
  const fields=[['customerName','Customer name'],['mobileNumber','Mobile number'],['siteAddress','Site address / village'],['district','District'],['state','State'],['email','Email'],['remark','Remark'],['requiredCapacityKW','Capacity (kW)']] as const;
  return <div className="status"><h3>Customer details and edit history</h3>{!editing?<button className="secondary" disabled={busy||customer.__v===undefined} onClick={()=>setEditing(true)}>Edit customer details</button>:<><p>Changes require customer details to be reviewed again.</p><div className="form-grid">{fields.map(([key,title])=><label key={key}>{title}<input value={values[key]} onChange={event=>setValues(old=>({...old,[key]:event.target.value}))}/></label>)}</div><button disabled={busy} onClick={()=>{const n=values.requiredCapacityKW.trim();onSave({...values,expectedVersion:customer.__v,requiredCapacityKW:n?Number(n):null});}}>Save customer details</button><button className="secondary" onClick={()=>setEditing(false)}>Cancel</button></>}{(customer.editHistory||[]).slice().reverse().map(entry=><p key={entry._id}>{entry.actorName} ({roleLabel(entry.actorRole)}) · {new Date(entry.at).toLocaleString()} · {entry.changedFields.join(', ')}</p>)}</div>;
}
