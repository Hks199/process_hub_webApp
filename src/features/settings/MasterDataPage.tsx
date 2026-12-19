import { useState } from 'react';
import type { MasterValue } from '../../types/domain';
import { label } from '../../utils/format';

type Values = { label: string; description: string; sortOrder: number };
type Props = {
  canEdit: boolean;
  values: MasterValue[];
  busy: boolean;
  onCreate: (data: Values & { category: string; code: string }) => void;
  onUpdate: (item: MasterValue, data: Partial<Values> & { isActive?: boolean }) => void;
};
const categories=['DEPARTMENT','BANK','BANK_BRANCH','VENDOR','MATERIAL_CATEGORY','MATERIAL_NAME','MATERIAL_BRAND','MATERIAL_UNIT','PANEL_BRAND','PANEL_CAPACITY','PANEL_TYPE','SOLAR_CAPACITY','CUSTOMER_CATEGORY','DOCUMENT_TYPE','FOLLOW_UP_TYPE','HOLD_REASON','REJECTION_REASON','DISTRICT','CITY','DISCOM_ORGANIZATION'];

export function MasterDataPage({ canEdit, values, busy, onCreate, onUpdate }: Props) {
  const [category,setCategory]=useState('BANK'); const [code,setCode]=useState('');
  const [name,setName]=useState(''); const [description,setDescription]=useState(''); const [order,setOrder]=useState('0');
  const [editing,setEditing]=useState(''); const [editName,setEditName]=useState(''); const [editDescription,setEditDescription]=useState(''); const [editOrder,setEditOrder]=useState('0');
  return <section><h2>Master data</h2><p>Reference values are managed here. Material names and units control the values accepted for case materials; Panel brand, panel capacity and panel type supply the customer form dropdowns. Enter panel capacity as a positive number.</p>
    {canEdit&&<form onSubmit={event=>{event.preventDefault();onCreate({category,code,label:name,description,sortOrder:Number(order)});}}><div className="form-grid"><label>Category<select value={category} onChange={event=>setCategory(event.target.value)}>{categories.map(value=><option key={value} value={value}>{label(value)}</option>)}</select></label><label>Code<input required value={code} onChange={event=>setCode(event.target.value.toUpperCase())}/></label><label>Label<input required value={name} onChange={event=>setName(event.target.value)}/></label><label>Description<input value={description} onChange={event=>setDescription(event.target.value)}/></label><label>Sort order<input type="number" min="0" max="100000" step="1" required value={order} onChange={event=>setOrder(event.target.value)}/></label></div><button disabled={busy}>Add value</button></form>}
    {values.map(item=><div className="list-row" key={item._id}><span><b>{item.label}</b><small>{label(item.category)} / {item.code} / {item.isActive?'Active':'Inactive'} / Order {item.sortOrder??0}</small>{item.description&&<small>{item.description}</small>}</span>{canEdit&&<div>{editing===item._id?<form onSubmit={event=>{event.preventDefault();onUpdate(item,{label:editName,description:editDescription,sortOrder:Number(editOrder)});}}><label>Label<input required value={editName} onChange={event=>setEditName(event.target.value)}/></label><label>Description<input value={editDescription} onChange={event=>setEditDescription(event.target.value)}/></label><label>Sort order<input type="number" min="0" max="100000" step="1" required value={editOrder} onChange={event=>setEditOrder(event.target.value)}/></label><button disabled={busy}>Save</button><button type="button" className="secondary" onClick={()=>setEditing('')}>Cancel</button></form>:<button className="secondary" onClick={()=>{setEditing(item._id);setEditName(item.label);setEditDescription(item.description||'');setEditOrder(String(item.sortOrder??0))}}>Edit</button>}<button className="secondary" disabled={busy} onClick={()=>onUpdate(item,{isActive:!item.isActive})}>{item.isActive?'Deactivate':'Activate'}</button></div>}</div>)}
  </section>;
}
