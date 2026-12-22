import React, { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react';

type Toast = { id:number; message:string };
const ToastContext = createContext<(message:string)=>void>(()=>{});
export function ToastProvider({children}:{children:ReactNode}) {
  const [items,setItems]=useState<Toast[]>([]);
  const next=useRef(0);
  const active=useRef(new Map<string,number>());
  const timers=useRef(new Map<number,ReturnType<typeof setTimeout>>());
  const dismiss=useCallback((id:number)=>{const timer=timers.current.get(id);if(timer)clearTimeout(timer);timers.current.delete(id);for(const [message,key] of active.current)if(key===id)active.current.delete(message);setItems(old=>old.filter(item=>item.id!==id));},[]);
  const show=useCallback((message:string)=>{
    const value=message.trim();if(!value)return;
    if(active.current.has(value))return;const id=++next.current;active.current.set(value,id);timers.current.set(id,setTimeout(()=>dismiss(id),8000));setItems(old=>[...old,{id,message:value}]);
  },[dismiss]);
  useEffect(()=>()=>{timers.current.forEach(clearTimeout);timers.current.clear();active.current.clear()},[]);
  useEffect(()=>{let pending=false;const invalid=(event:Event)=>{const field=event.target;if(!(field instanceof HTMLInputElement || field instanceof HTMLSelectElement || field instanceof HTMLTextAreaElement))return;event.preventDefault();if(pending)return;pending=true;show(field.validationMessage || 'Please check the highlighted field.');field.focus();queueMicrotask(()=>{pending=false});};document.addEventListener('invalid',invalid,true);return()=>document.removeEventListener('invalid',invalid,true)},[show]);
  return <ToastContext.Provider value={show}>{children}<div className="toast-stack" aria-live="assertive" aria-atomic="false">{items.map(item=><div key={item.id} className="toast-error" role="alert"><span aria-hidden="true" className="toast-icon">!</span><div><strong>Unable to continue</strong><p>{item.message}</p></div><button type="button" aria-label="Dismiss notification" onClick={()=>dismiss(item.id)}>×</button></div>)}</div></ToastContext.Provider>;
}
export function ErrorToast({message}:{message:string}) { const show=useContext(ToastContext);useEffect(()=>{if(message)show(message)},[message,show]);return null; }

export function useToast(){return useContext(ToastContext)}
