import { useState } from 'react';
import OutageMap from '../map/OutageMap.jsx';
import { mockOutages } from '../map/mockOutages.js';
import { formatTime, statuses } from './demo.js';
import ScheduledOutages from './ScheduledOutages.jsx';

export function PageIntro({ label, title, children }) {
  return <header className="page-intro"><span className="eyebrow">{label}</span><h1>{title}</h1>{children && <p>{children}</p>}</header>;
}

export function Report({ demo }) {
  const [point, setPoint] = useState(null);
  const [message, setMessage] = useState('');
  const [receipt, setReceipt] = useState('');
  const [media, setMedia] = useState(null);
  const [locating, setLocating] = useState(false);
  function locate() {
    if (!navigator.geolocation) return setMessage('Location is unavailable. Select a point on the map.');
    setLocating(true);
    navigator.geolocation.getCurrentPosition(({ coords }) => {
      setPoint({ latitude: coords.latitude, longitude: coords.longitude });
      setLocating(false);
      setMessage('Device location selected. Check the coordinates below before submitting.');
    }, () => {
      setLocating(false);
      setMessage('Unable to access your location. Select a point on the map.');
    }, { timeout: 10000 });
  }
  function submit(event) {
    event.preventDefault();
    if (!point) return setMessage('Choose a location on the map or use your location.');
    if (media && (media.size > 5 * 1024 * 1024 || !/^(image|audio)\//.test(media.type))) return setMessage('Choose an image or audio file smaller than 5 MB.');
    const fields = Object.fromEntries(new FormData(event.currentTarget));
    const time = new Date(fields.time);
    if (!Number.isFinite(time.getTime()) || time > new Date()) return setMessage('Enter an outage start time in the past.');
    const name = fields.name.trim();
    const description = fields.description.trim();
    if (!name || !description) return setMessage('Enter an area and a description.');
    setReceipt(demo.submitReport({ ...point, name, description, time: time.toISOString(), urgency: fields.urgency, media: media?.name ?? '' }));
  }
  if (receipt) return <div className="success-state"><span className="eyebrow">Report saved locally</span><h1>Thank you for reporting.</h1><p>Your demo reference is <strong>{receipt}</strong>. You can track its review status in My reports.</p><a className="primary-action" href="#reports">Track my report →</a><button className="quiet-button" onClick={() => { setReceipt(''); setPoint(null); setMedia(null); }}>Create another report</button></div>;
  return <>
    <PageIntro label="Citizen reporting" title="Tell us where the power is out.">Choose a location and add a few details. This demo saves the report in this browser.</PageIntro>
    <div className="report-layout">
      <div><OutageMap outages={mockOutages} onSelectLocation={setPoint} />
        <button className="quiet-button" type="button" disabled={locating} onClick={locate}>{locating ? 'Locating…' : 'Use my location'}</button>
        <p role="status">{point ? 'Selected coordinates · ' + point.latitude.toFixed(5) + ', ' + point.longitude.toFixed(5) : 'Select a point on the map to begin.'}</p>
      </div>
      <form className="editor-form" onSubmit={submit}>
        <label>Area or street<input name="name" required maxLength={100} placeholder="e.g. Cross Cut Road, Gandhipuram" /></label>
        <label>Outage started<input name="time" type="datetime-local" required /></label>
        <label>What happened?<textarea name="description" required maxLength={1000} rows={4} placeholder="Tell us what you noticed." /></label>
        <label>Urgent need<select name="urgency"><option>None</option><option>Medical equipment</option><option>Time-sensitive work or study</option><option>Other urgent need</option></select></label>
        <p className="fine-print">Urgent needs are flagged for staff review. Restoration decisions remain with the utility.</p>
        <label>Optional photo or voice recording<input type="file" accept="image/*,audio/*" onChange={e => setMedia(e.target.files[0] ?? null)} /></label>
        {media && <p>{media.name}</p>}
        <p className="fine-print">Up to 5 MB. Only the filename is kept in this demo. Use fictional information.</p>
        {message && <p role="alert" className="form-message">{message}</p>}
        <button className="primary-action">Save demo report →</button>
      </form>
    </div>
  </>;
}

export function Incidents({ demo, utility = false, own = false }) {
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState('All');
  const [selected, setSelected] = useState(null);
  const incidents = demo.data.incidents.filter(i => (!own || demo.data.reports.some(r => r.own && r.incidentId === i.id))
    && (filter === 'All' || i.status === filter) && i.name.toLowerCase().includes(query.toLowerCase()));
  const incident = demo.data.incidents.find(i => i.id === selected);
  return <>
    <PageIntro label={utility ? 'Utility workspace · demo access' : 'Community reports'} title={utility ? 'Review. Respond. Restore.' : own ? 'My reports' : 'Follow your neighbourhood.'}>
      {utility ? 'Review report groupings and urgent needs. Every action here changes demo data only.' : 'Follow the journey from a citizen report to utility confirmation and restoration.'}
    </PageIntro>
    <div className="summary-strip">{statuses.map(status => <div key={status}><strong>{demo.data.incidents.filter(i => i.status === status).length}</strong><span>{status}</span></div>)}</div>
    <div className="list-filters"><input aria-label="Search areas" placeholder="Search areas…" value={query} onChange={e => setQuery(e.target.value)} /><select aria-label="Filter status" value={filter} onChange={e => setFilter(e.target.value)}><option>All</option>{statuses.map(s => <option key={s}>{s}</option>)}</select></div>
    <div className="incident-list">
      {incidents.map(i => <button className="incident-row" key={i.id} onClick={() => setSelected(i.id)}>
        <span><strong>{i.name}</strong><small>{formatTime(i.updated)}</small></span>
        <span className={'status status-' + i.status.toLowerCase()}>{i.status}</span>
        <span>{i.reports} reports</span><span aria-hidden="true">↗</span>
      </button>)}
      {!incidents.length && <p className="empty-state">{own ? 'Your submitted reports will appear here.' : 'No incidents match these filters.'} <a href="#report">Report an outage</a></p>}
    </div>
    {incident && <IncidentDetail key={incident.id} incident={incident} demo={demo} utility={utility} own={own} close={() => setSelected(null)} />}
  </>;
}

function IncidentDetail({ incident, demo, utility, own, close }) {
  const [note, setNote] = useState('');
  const [status, setStatus] = useState(incident.status);
  const [target, setTarget] = useState('');
  const [reportId, setReportId] = useState('');
  const [feedback, setFeedback] = useState('');
  const reports = demo.data.reports.filter(r => r.incidentId === incident.id);
  const displayedReports = own ? reports.filter(r => r.own) : reports;
  function action(event, operation) {
    event.preventDefault();
    if (!note.trim()) return setFeedback('Add a review note before applying a change.');
    operation();
    setFeedback('Demo updated. The change is recorded in the activity history.');
  }
  return <section className="incident-detail" aria-label="Incident details">
    <div className="section-heading"><h2>{incident.name}</h2><button className="quiet-button" onClick={close}>Close details</button></div>
    <p><span className={'status status-' + incident.status.toLowerCase()}>{incident.status}</span> · {incident.score === null ? 'Confidence pending' : incident.score + '% illustrative confidence'}</p>
    <p>{incident.explanation} Confirmation requires a utility action.</p>
    <button className="quiet-button" onClick={() => demo.toggleFollow(incident.id)}>{demo.data.followed.includes(incident.id) ? 'Unfollow incident' : 'Follow updates'}</button>
    <div className="detail-columns">
      <div><h3>Reports in this incident</h3>{displayedReports.map(r => <article className="report-line" key={r.id}><strong>{r.id}</strong><p>{r.description}</p><small>{formatTime(r.time)} · Web</small>{r.media && <p>Attachment filename · {r.media}</p>}{utility && r.urgency !== 'None' && <p className="urgent">{r.urgency} · {r.reviewed ? 'Reviewed' : 'Needs review'} {!r.reviewed && <button onClick={() => demo.reviewUrgency(r.id)}>Mark reviewed</button>}</p>}</article>)}</div>
      <div><h3>Activity history</h3><ol className="timeline">{[...incident.history].sort((a,b) => new Date(b.time) - new Date(a.time)).map((entry, index) => <li key={index}><strong>{entry.text}</strong><small>{formatTime(entry.time)}</small></li>)}</ol></div>
    </div>
    {utility && <form className="review-form" onSubmit={e => action(e, () => demo.updateIncident(incident.id, status, note))}>
      <h3>Review controls</h3>
      <label>Review note<textarea required value={note} onChange={e => setNote(e.target.value)} /></label>
      <div className="list-filters"><label>Status<select value={status} onChange={e => setStatus(e.target.value)}>{statuses.map(s => <option key={s}>{s}</option>)}</select></label><button className="primary-action">Apply demo status</button></div>
      <div className="list-filters"><label>Merge into<select value={target} onChange={e => setTarget(e.target.value)}><option value="">Choose an incident</option>{demo.data.incidents.filter(i => i.id !== incident.id).map(i => <option key={i.id} value={i.id}>{i.name}</option>)}</select></label><button type="button" disabled={!target || !note.trim()} onClick={e => action(e, () => { demo.merge(incident.id, target, note); close(); })}>Merge incidents</button></div>
      <div className="list-filters"><label>Separate report<select value={reportId} onChange={e => setReportId(e.target.value)}><option value="">Choose a report</option>{reports.map(r => <option key={r.id}>{r.id}</option>)}</select></label><button type="button" disabled={!reportId || reports.length < 2 || !note.trim()} onClick={e => action(e, () => { demo.split(reportId, note); setReportId(''); })}>Split report</button></div>
      {feedback && <p role="status">{feedback}</p>}
    </form>}
  </section>;
}

export function Notices({ demo }) {
  const [type, setType] = useState('All');
  return <><PageIntro label="Grid news" title="A little notice goes a long way.">Published TNPDCL schedules and sample community advisories.</PageIntro>
    <ScheduledOutages />
    <h2>Demo advisories</h2>
    <div className="tabs" role="group" aria-label="Notice type">{['All', 'Maintenance', 'Weather', 'Outage'].map(t => <button key={t} aria-pressed={type === t} onClick={() => setType(t)}>{t}</button>)}</div>
    {demo.data.notices.filter(n => type === 'All' || n.type === type).map(n => <article className="notice-story" key={n.id}><span className="eyebrow">{n.type} · {n.area}</span><h2>{n.title}</h2><p>{n.body}</p><small>{n.source} · {formatTime(n.start)} – {formatTime(n.end)}</small></article>)}
  </>;
}

export function Updates({ demo }) {
  const followed = demo.data.incidents.filter(i => demo.data.followed.includes(i.id));
  return <><PageIntro label="Your updates" title="Keep your area in sight.">Follow incidents to see their latest demo status here.</PageIntro>
    {followed.length === 0 && <p className="empty-state">You’re following no incidents yet. <a href="#incidents">Explore incidents →</a></p>}
    {followed.map(i => { const key = i.id + i.updated; return <article className="notice-story" key={i.id}><span className="eyebrow">{demo.data.read.includes(key) ? 'Read' : 'New update'}</span><h2>{i.name}</h2><p>{i.status} · {formatTime(i.updated)}</p><p>{i.history.at(-1).text}</p><button className="quiet-button" disabled={demo.data.read.includes(key)} onClick={() => demo.markRead(key)}>Mark as read</button><button className="quiet-button" onClick={() => demo.toggleFollow(i.id)}>Unfollow</button></article>; })}
  </>;
}

export function About({ demo }) {
  const [confirm, setConfirm] = useState(false);
  return <><PageIntro label="About GridResQ" title="A clearer picture of your grid.">Citizen reports help communities and utilities understand local power interruptions.</PageIntro>
    <div className="reading-content">{[
      ['How are reports grouped?', 'The proposed system uses DBSCAN to group reports by location and time. This frontend uses illustrative groupings. New reports stay separate until reviewed.'],
      ['What does confidence mean?', 'Confidence reflects report count, geographic spread, timing and supporting notices. Scores in this demo are illustrative. A high score alone never confirms an outage.'],
      ['Who confirms an outage?', 'The proposed platform reserves confirmation and restoration updates for authorized utility staff. The Utility demo lets you preview that workflow locally.'],
      ['How are urgent needs handled?', 'Medical and time-sensitive needs are available in the utility review workflow. They inform staff review while the utility determines restoration priorities.'],
      ['Where is my information saved?', 'Demo reports, follows and review changes are stored in this browser. Attachments keep their filenames only. Use fictional information.'],
    ].map(([title, body]) => <details key={title}><summary>{title}</summary><p>{body}</p></details>)}
    <h2>Start a fresh demo</h2><p>Resetting removes reports and changes saved by this demo in this browser.</p>
    {confirm ? <div className="list-filters"><button onClick={() => { demo.reset(); setConfirm(false); }}>Confirm reset</button><button onClick={() => setConfirm(false)}>Cancel</button></div> : <button className="quiet-button" onClick={() => setConfirm(true)}>Reset demo data</button>}
    </div></>;
}
