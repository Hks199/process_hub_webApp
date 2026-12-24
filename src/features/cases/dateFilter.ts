export type CaseDateRange = { from:string; to:string };
export type CaseDatePreset = 'all' | 'today' | 'week' | 'month';
/** UTC calendar dates, inclusive of today. */
export function presetCaseDates(preset:CaseDatePreset, now:Date = new Date()):CaseDateRange {
  if(preset==='all') return {from:'',to:''};
  const today = new Date(Date.UTC(now.getUTCFullYear(),now.getUTCMonth(),now.getUTCDate()));
  const from = new Date(today);
  from.setUTCDate(from.getUTCDate() - (preset==='week'?6:preset==='month'?29:0));
  return {from:from.toISOString().slice(0,10),to:today.toISOString().slice(0,10)};
}
export function validateCaseDates(range:CaseDateRange):string|null {
  for(const value of [range.from,range.to]) {
    if(!value) continue;
    if(!/^\d{4}-\d{2}-\d{2}$/.test(value)) return 'Enter dates as YYYY-MM-DD.';
    const date=new Date(`${value}T00:00:00.000Z`);
    if(!Number.isFinite(date.getTime())||date.toISOString().slice(0,10)!==value) return 'Enter valid calendar dates.';
  }
  if(range.from&&range.to&&range.from>range.to) return 'From date must not be after to date.';
  return null;
}
export function casePageQuery(range:CaseDateRange,cursor?:string|null,vendor?:string|null,state?:string|null,search?:string,stage?:string,district?:string|null,pageSize=25):string {
  const q=new URLSearchParams({limit:String(pageSize)});
  if(range.from)q.set('from',range.from);if(range.to)q.set('to',range.to);if(cursor)q.set('cursor',cursor);if(vendor)q.set('vendor',vendor);if(state)q.set('state',state);if(district)q.set('district',district);
  if(search?.trim())q.set('search',search.trim());if(stage&&stage!=='ALL')q.set('stage',stage);
  return q.toString();
}
