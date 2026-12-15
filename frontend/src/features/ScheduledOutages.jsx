import { useEffect, useState } from 'react';
import { formatTime } from './demo.js';

export default function ScheduledOutages({ compact = false }) {
  const [data, setData] = useState(null);
  const [failed, setFailed] = useState(false);
  const [search, setSearch] = useState('');
  useEffect(() => {
    let active = true;
    let timer;
    const controller = new AbortController();
    async function refresh() {
      try {
        const response = await fetch('/api/shutdowns', { signal: AbortSignal.any([controller.signal, AbortSignal.timeout(15000)]) });
        if (!response.ok) throw new Error('Schedules unavailable');
        const next = await response.json();
        if (!Array.isArray(next.records)) throw new Error('Invalid response');
        if (active) { setData(next); setFailed(false); }
      } catch {
        if (active) setFailed(true);
      } finally {
        if (active) timer = setTimeout(refresh, 60000);
      }
    }
    void refresh();
    return () => { active = false; controller.abort(); clearTimeout(timer); };
  }, []);
  const records = (data?.records ?? []).filter(record =>
    /CBE|COIMBATORE/i.test(record.circle) &&
    [record.circle, record.substation, record.feeder, record.areas, record.date].join(' ').toLowerCase().includes(search.toLowerCase()));
  return <section className={compact ? 'scheduled-section compact-schedules' : 'scheduled-section'} aria-label="TNPDCL scheduled shutdowns">
    <div className="section-heading"><h2>Scheduled power shutdowns</h2><a href="https://www.tnebltd.gov.in/outages/viewshutdown.xhtml" target="_blank" rel="noreferrer">TNPDCL source ↗</a></div>
    <p>Coimbatore · Published maintenance schedules</p>
    <p role="status">
      {failed ? 'Schedule service unavailable. ' : ''}
      {data?.lastSuccess ? 'Last collected ' + formatTime(data.lastSuccess) + (data.stale ? ' · Cached data may be outdated.' : '') : 'Awaiting the first successful collection.'}
      {data?.error && ' Automatic collection is currently delayed.'}
    </p>
    {!compact && <input className="schedule-search" aria-label="Search scheduled areas" placeholder="Search street, area or date…" value={search} onChange={event => setSearch(event.target.value)} />}
    {(compact ? records.slice(0, 2) : records).map(record => <article className="notice-story" key={record.id}>
      <span className="eyebrow">Scheduled maintenance · {record.circle}</span>
      <h3>{record.substation || record.feeder || 'Planned supply interruption'}</h3>
      <p>{record.areas}</p>
      <p>{record.date} · {record.start} – {record.end} IST</p>
      {record.feeder && <small>Feeder · {record.feeder}</small>}
    </article>)}
    {data?.lastSuccess && records.length === 0 && <p>No matching Coimbatore schedules in the latest collected snapshot.</p>}
    {compact && <a href="#news">All schedules →</a>}
  </section>;
}
