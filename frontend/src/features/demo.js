import { mockOutages } from '../map/mockOutages.js';

export const statuses = ['Reported', 'Under review', 'Utility-confirmed', 'Resolved'];
export const formatTime = value => new Date(value).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata', dateStyle: 'medium', timeStyle: 'short' }) + ' IST';

export function createDemo() {
  const now = Date.now();
  const incidents = mockOutages.slice(0, 4).map((area, i) => ({
    ...area, status: statuses[i], score: [60, 78, 82, 65][i],
    explanation: 'Illustrative confidence based on report count, proximity and timing.',
    updated: new Date(now - i * 1800000).toISOString(),
    history: [{ text: 'Sample incident created', time: new Date(now - 3600000).toISOString() }],
  }));
  const reports = incidents.flatMap((incident, i) => [0, 1, 2].map(n => ({
    id: 'DEMO-' + (100 + i * 3 + n), incidentId: incident.id,
    name: incident.name, latitude: incident.latitude + n * .0005, longitude: incident.longitude,
    description: ['Power interruption on our street.', 'Supply stopped in nearby homes.', 'Lights went out across the building.'][n],
    time: new Date(now - (i + n + 1) * 600000).toISOString(),
    urgency: i === 1 && n === 0 ? 'Medical equipment' : 'None', reviewed: false,
    media: '', own: false,
  })));
  return { incidents, reports, followed: [], read: [], notices: [
    { id: 'maintenance', type: 'Maintenance', area: 'RS Puram', title: 'Planned feeder maintenance', body: 'Sample scheduled work on the local feeder. Supply may be interrupted during the work window.', source: 'Sample utility notice', start: new Date(now + 86400000).toISOString(), end: new Date(now + 100800000).toISOString() },
    { id: 'weather', type: 'Weather', area: 'Coimbatore', title: 'Weather advisory preview', body: 'An example weather advisory for the district. Weather information alone does not confirm an outage.', source: 'Sample weather bulletin', start: new Date(now).toISOString(), end: new Date(now + 86400000).toISOString() },
    { id: 'restored', type: 'Outage', area: 'Ram Nagar', title: 'Supply restored', body: 'The sample utility team has marked the Ram Nagar incident as resolved.', source: 'Sample utility update', start: new Date(now).toISOString(), end: new Date(now + 43200000).toISOString() },
  ] };
}

export function loadDemo() {
  try {
    const value = JSON.parse(localStorage.getItem('gridresq-demo-v1'));
    if (value?.incidents && value?.reports && value?.notices && value?.followed && value?.read) return value;
  } catch { /* Start a fresh demo if browser storage is unavailable. */ }
  return createDemo();
}
