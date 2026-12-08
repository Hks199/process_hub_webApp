import type { Case } from '../../types/domain';
import { label } from '../../utils/format';
import { activityActor, activityFields, assignmentFields, type ActivityField } from './activity';

function Details({ title, fields }: { title: string; fields: ActivityField[] }) {
  if (!fields.length) return null;
  return <div className="activity-changes"><span>{title}</span><dl>{fields.map((field, index) => <div key={`${field.label}-${index}`}><dt>{field.label}</dt><dd>{field.value}</dd></div>)}</dl></div>;
}
export function ActivityHistory({ history }: { history: Case['history'] }) {
  return <section id="case-history" className="activity-panel"><div className="activity-heading"><div><span className="activity-kicker">CASE TIMELINE</span><h3>Activity history</h3><p>Review updates, assignments and changes to this case.</p></div><span className="activity-count">{history.length}</span></div>
    {!history.length ? <p className="activity-empty">No activity recorded yet.</p> : <div className="activity-timeline">{history.slice().reverse().map(entry => {
      const assignment = assignmentFields(entry), before = activityFields(entry.before), after = activityFields(entry.after);
      return <article className="activity-item" key={entry._id}><span className="activity-dot" aria-hidden="true"/><div className="activity-card"><div className="activity-card-head"><strong>{entry.kind === 'STATUS' ? `${entry.fromStatus ? label(entry.fromStatus) + ' ? ' : ''}${label(entry.toStatus || '')}` : label(entry.kind)}</strong><time dateTime={entry.at}>{new Date(entry.at).toLocaleString()}</time></div><p className="activity-actor">{activityActor(entry)}</p>{entry.remark && <p className="activity-remark">{entry.remark}</p>}{assignment ? <Details title="Assignment" fields={assignment}/> : <><Details title="Before" fields={before}/><Details title="After" fields={after}/></>}</div></article>;
    })}</div>}
  </section>;
}
