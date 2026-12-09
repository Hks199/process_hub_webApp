import { useState } from 'react';
import type { Case } from '../../types/domain';

type Material = Case['materials'][number];
type Draft = { name:string; quantity:string; unit:string; specification:string; brand:string; remarks:string };
const blank = (): Draft => ({name:'',quantity:'',unit:'',specification:'',brand:'',remarks:''});
export function MaterialEditor({ initial, busy, onDirtyChange, onSave }: { initial:Material[]; busy:boolean; onDirtyChange:(dirty:boolean)=>void; onSave:(materials:Material[],reason:string)=>void }) {
  const [rows,setRows]=useState<Draft[]>(()=>initial.length?initial.map(m=>({name:m.name,quantity:String(m.quantity),unit:m.unit||'',specification:m.specification||'',brand:m.brand||'',remarks:m.remarks||''})):[blank()]);
  const [reason,setReason]=useState('');
  const update=(index:number,key:keyof Draft,value:string)=>{setRows(old=>old.map((row,i)=>i===index?{...row,[key]:value}:row));onDirtyChange(true)};
  return <section className="material-editor" aria-labelledby="material-editor-heading">
    <div className="material-editor-heading"><div><span className="material-editor-kicker">VENDOR HANDOFF</span><h3 id="material-editor-heading">Material requirements</h3><p>Review or add materials and save them before sending the case. Name and quantity are required.</p></div><span className="material-editor-count">{rows.length} {rows.length===1?'item':'items'}</span></div>
    <div className="material-editor-items">{rows.map((row,index)=><div className="material-editor-item" key={index}>
      <div className="material-editor-item-heading"><strong>Material {index+1}</strong>{rows.length>1&&<button type="button" className="secondary material-editor-remove" disabled={busy} onClick={()=>{setRows(old=>old.filter((_,i)=>i!==index));onDirtyChange(true)}}>Remove</button>}</div>
      <div className="material-editor-fields">
        <label className="material-editor-name">Material name <span className="material-required">Required</span><input disabled={busy} maxLength={120} value={row.name} onChange={e=>update(index,'name',e.target.value)} placeholder="Enter material name"/></label>
        <label>Quantity <span className="material-required">Required</span><input disabled={busy} type="number" min="0.001" step="any" value={row.quantity} onChange={e=>update(index,'quantity',e.target.value)} placeholder="0"/></label>
        <label>Unit<input disabled={busy} maxLength={30} value={row.unit} onChange={e=>update(index,'unit',e.target.value)} placeholder="e.g. pieces"/></label>
        <label>Specification<input disabled={busy} maxLength={300} value={row.specification} onChange={e=>update(index,'specification',e.target.value)} placeholder="Optional"/></label>
        <label>Brand<input disabled={busy} maxLength={120} value={row.brand} onChange={e=>update(index,'brand',e.target.value)} placeholder="Optional"/></label>
        <label className="material-editor-note">Material note<input disabled={busy} maxLength={500} value={row.remarks} onChange={e=>update(index,'remarks',e.target.value)} placeholder="Optional"/></label>
      </div>
    </div>)}</div>
    <button type="button" className="secondary material-editor-add" disabled={busy||rows.length>=100} onClick={()=>{setRows(old=>[...old,blank()]);onDirtyChange(true)}}>+ Add material</button>
    <div className="material-editor-footer"><label>Remark for this addition or change <span className="material-required">Required</span><input disabled={busy} maxLength={1000} value={reason} onChange={e=>{setReason(e.target.value);onDirtyChange(true)}} placeholder="Explain the material addition or change"/></label><button type="button" disabled={busy} onClick={()=>onSave(rows.map(row=>({...row,quantity:Number(row.quantity)})),reason)}>Save materials</button></div>
  </section>;
}
