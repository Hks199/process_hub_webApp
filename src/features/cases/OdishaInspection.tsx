import { useState } from 'react';
export function OdishaInspection({busy,onUpload}:{busy:boolean;onUpload:(file:File)=>void}) {
 const [file,setFile]=useState<File|null>(null);
 return <section className="case-documents-panel"><div className="case-documents-heading"><h3>Odisha inspection report</h3><p>Upload the inspection report PDF. After saving, preview it and assign the DISCOM task.</p></div><label>Inspection report PDF (required)<input type="file" accept="application/pdf,.pdf" disabled={busy} onChange={e=>setFile(e.target.files?.[0]||null)}/></label><button disabled={busy||!file} onClick={()=>{if(file)onUpload(file)}}>Upload and preview PDF</button></section>;
}
