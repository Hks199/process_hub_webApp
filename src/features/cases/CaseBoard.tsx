import { useEffect, useRef, useState, type CSSProperties } from 'react';
import type { Case } from '../../types/domain';
import { label, roleLabel } from '../../utils/format';
import { stageColors } from './stageColors';
import './caseBoard.css';

type Page = { items: Case[]; nextCursor: string | null };
type Props = { stages: {status: string; count: number}[]; destinations: string[]; revision: Case[]; load: (stage: string, cursor: string | null) => Promise<Page>; onOpen: (id: string) => void; onMove: (id: string, stage: string) => void };
type Dragged = {id: string; stage: string};

function Column({ stage, count, revision, load, onOpen, onMove, destinations, dragged, setDragged }: {stage: string; count: number; dragged: Dragged | null; setDragged: (value: Dragged | null) => void} & Omit<Props, 'stages'>) {
  const [page, setPage] = useState<Page | null>(null);
  const [pageIndex, setPageIndex] = useState(0);
  const [cursors, setCursors] = useState<(string | null)[]>([null]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const generation = useRef(0);
  const column = useRef<HTMLElement>(null);
  useEffect(() => { generation.current++; setPage(null); setPageIndex(0); setCursors([null]); setError(''); setLoading(false); return () => { generation.current++; }; }, [revision, stage]);
  const fetchPage = async (index: number, cursor: string | null) => {
    if (loading) return;
    const request = generation.current; setLoading(true); setError('');
    try { const result = await load(stage, cursor); if (request === generation.current) { setPage(result); setPageIndex(index); setCursors(old => [...old.slice(0, index), cursor]); } }
    catch { if (request === generation.current) setError('Unable to load cases. Please try again.'); }
    finally { if (request === generation.current) setLoading(false); }
  };
  useEffect(() => {
    const element = column.current;
    if (!element || count === 0 || typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver(entries => { if (entries.some(entry => entry.isIntersecting)) { observer.disconnect(); void fetchPage(0, null); } }, { rootMargin: '100px' });
    observer.observe(element);
    return () => observer.disconnect();
  }, [revision, stage, count]);
  const colors = stageColors(stage);
  const colorStyle = { '--stage-accent': colors.accent, '--stage-bg': colors.background, '--stage-border': colors.border, '--stage-soft': colors.soft } as CSSProperties;
  return <section ref={column} style={colorStyle} className={`case-board-column${dragged && dragged.stage !== stage ? ' case-board-drop-target' : ''}`} onDragOver={event => { if (dragged && dragged.stage !== stage) { event.preventDefault(); event.dataTransfer.dropEffect='move'; } }} onDrop={event => { event.preventDefault(); if (dragged && dragged.stage !== stage) onMove(dragged.id, stage); setDragged(null); }} aria-label={`${label(stage)}: ${count} cases`}>
    <header><h3>{label(stage)}</h3><span>{count}</span></header>
    {page?.items.map(item => <Card key={item._id} item={item} destinations={destinations} onOpen={onOpen} onMove={onMove} onDragStart={() => setDragged({id:item._id,stage:item.status})} onDragEnd={() => setDragged(null)}/>)}
    {loading && <p className="case-board-message" role="status">Loading cases…</p>}
    {error && <p className="case-board-error" role="alert">{error}</p>}
    {!loading && page && page.items.length === 0 && <p className="case-board-message">No cases in this stage.</p>}
    {!page && count > 0 && <button className="secondary case-board-load" disabled={loading} onClick={() => void fetchPage(0, null)}>{error ? 'Try again' : 'Load cases'}</button>}
    {!page && count === 0 && <p className="case-board-message">No matching cases.</p>}
    {page && <nav className="case-board-pagination" aria-label={`${label(stage)} case pages`}><span aria-live="polite">Page {pageIndex + 1} ? {page.items.length} shown of {count}</span><div><button className="secondary" disabled={loading || pageIndex === 0} onClick={() => void fetchPage(pageIndex - 1, cursors[pageIndex - 1] ?? null)}>Previous</button><button className="secondary" disabled={loading || !page.nextCursor} onClick={() => void fetchPage(pageIndex + 1, page.nextCursor)}>Next</button></div></nav>}
  </section>;
}

function Card({ item, destinations, onOpen, onMove, onDragStart, onDragEnd }: {item: Case; destinations: string[]; onOpen: (id:string)=>void; onMove: (id:string, stage:string)=>void; onDragStart: ()=>void; onDragEnd: ()=>void}) {
  const [destination,setDestination]=useState('');
  return <article className="case-board-card" draggable onDragStart={event=>{event.dataTransfer.effectAllowed='move';event.dataTransfer.setData('text/plain',item._id);onDragStart();}} onDragEnd={onDragEnd}>
    <strong>{item.customer?.customerName || 'Customer'}</strong><small>{item.customer?.customerCode || 'Code unavailable'}</small><small>{item.customer?.district || 'District unavailable'}</small>{item.updatedAt && <small>Updated {new Date(item.updatedAt).toLocaleDateString()}</small>}
    <p>Stage owner<br/>{item.stageOwners?.length ? item.stageOwners.map(owner => `${owner.name || 'Unassigned'} (${roleLabel(owner.role)})`).join(', ') : 'Not available'}</p>
    <button className="secondary" onClick={() => onOpen(item._id)}>Open case and actions</button>
    <label className="case-board-move-label">Move to stage<select value={destination} onChange={event=>setDestination(event.target.value)}><option value="">Choose a stage</option>{destinations.filter(stage=>stage!==item.status).map(stage=><option key={stage} value={stage}>{label(stage)}</option>)}</select></label>
    <button className="secondary" disabled={!destination} onClick={()=>onMove(item._id,destination)}>Move case</button>
  </article>;
}

export function CaseBoard({ stages, destinations, revision, load, onOpen, onMove }: Props) {
  const [dragged,setDragged]=useState<Dragged | null>(null);
  return <div><p className="case-board-intro">Drag a case to a stage, or use Move case. The required action form opens before the case moves.</p><div className="case-board" aria-label="Cases by workflow stage">{stages.map(stage => <Column key={stage.status} stage={stage.status} count={stage.count} revision={revision} load={load} onOpen={onOpen} onMove={onMove} destinations={destinations} dragged={dragged} setDragged={setDragged}/>)}</div>{!stages.length && <p>No stages are available for the current filters.</p>}</div>;
}
