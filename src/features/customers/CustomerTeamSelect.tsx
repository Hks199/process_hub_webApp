import React, { useId, useState } from 'react';
import type { Person } from '../../types/domain';

type Props = { title: string; role: 'CP'|'RM'; people: Person[]; value: string; onChange: (id:string)=>void; disabled: boolean };
export function CustomerTeamSelect({title,role,people,value,onChange,disabled}:Props) {
  const [open,setOpen]=useState(false), [query,setQuery]=useState(''), [highlight,setHighlight]=useState(0);
  const listId=useId(), selected=people.find(person=>person._id===value && person.role===role && person.isActive);
  const options=people.filter(person=>person.role===role && person.isActive && `${person.name} ${person.email||''}`.toLowerCase().includes(query.trim().toLowerCase()));
  const select=(person:Person)=>{onChange(person._id);setQuery('');setOpen(false);setHighlight(0)};
  return <div className="customer-team-select" onBlur={event=>{if(!event.currentTarget.contains(event.relatedTarget)){setOpen(false);setQuery('')}}}>
    <label htmlFor={`${listId}-input`}>{title} <small>Optional</small></label>
    <div className="customer-team-input"><input id={`${listId}-input`} role="combobox" aria-autocomplete="list" aria-expanded={open} aria-controls={listId} aria-activedescendant={open&&options[highlight]?`${listId}-${highlight}`:undefined} autoComplete="off" disabled={disabled} placeholder={`Search or select ${title.toLowerCase()}`} value={open?query:selected?.name||''} onClick={()=>{if(!open){setQuery('');setOpen(true);setHighlight(0)}}} onFocus={()=>{setQuery('');setOpen(true);setHighlight(0)}} onChange={event=>{setQuery(event.target.value);if(value)onChange('');setOpen(true);setHighlight(0)}} onKeyDown={event=>{if(event.key==='ArrowDown'){event.preventDefault();setOpen(true);setHighlight(index=>Math.min(index+1,options.length-1))}else if(event.key==='ArrowUp'){event.preventDefault();setHighlight(index=>Math.max(index-1,0))}else if(event.key==='Enter'&&open&&options[highlight]){event.preventDefault();select(options[highlight])}else if(event.key==='Escape'){setOpen(false);setQuery('')}}}/>{value&&<button type="button" className="customer-team-clear" aria-label={`Clear ${title}`} disabled={disabled} onClick={()=>{onChange('');setQuery('');setOpen(false)}}>×</button>}</div>
    {open&&<div id={listId} className="customer-team-menu" role="listbox" aria-label={`${title} options`}>{options.length?options.map((person,index)=><button type="button" role="option" aria-selected={person._id===value} id={`${listId}-${index}`} className={index===highlight?'highlight':''} key={person._id} onMouseDown={event=>event.preventDefault()} onMouseEnter={()=>setHighlight(index)} onClick={()=>select(person)}><strong>{person.name}</strong>{person.email&&<small>{person.email}</small>}</button>):<p>No active matches found.</p>}</div>}
  </div>;
}
