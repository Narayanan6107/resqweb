import { useEffect, useState } from 'react';
import { createDemo, loadDemo } from './demo.js';

export function useDemo() {
  const [data, setData] = useState(loadDemo);
  const [storageError, setStorageError] = useState('');
  useEffect(() => {
    try { localStorage.setItem('gridresq-demo-v1', JSON.stringify(data)); }
    catch { setStorageError('Browser storage is unavailable. Changes will last for this session.'); }
  }, [data]);

  function submitReport(report) {
    const id = 'GRQ-' + crypto.randomUUID().slice(0, 8).toUpperCase();
    const incidentId = crypto.randomUUID();
    const time = new Date().toISOString();
    setData(previous => ({
      ...previous,
      reports: [{ ...report, id, incidentId, own: true, reviewed: false }, ...previous.reports],
      incidents: [{
        id: incidentId, name: report.name, latitude: report.latitude, longitude: report.longitude,
        reports: 1, score: null, status: 'Reported', explanation: 'Awaiting analysis and staff review.',
        updated: time, history: [{ text: 'Citizen report received in this browser demo', time }],
      }, ...previous.incidents],
    }));
    return id;
  }

  function updateIncident(id, status, note) {
    const time = new Date().toISOString();
    setData(previous => ({ ...previous, incidents: previous.incidents.map(incident => incident.id === id
      ? { ...incident, status, updated: time, history: [...incident.history, { text: status + ' · ' + note, time }] }
      : incident) }));
  }

  function merge(sourceId, targetId, note) {
    const time = new Date().toISOString();
    setData(previous => {
      const source = previous.incidents.find(i => i.id === sourceId);
      const target = previous.incidents.find(i => i.id === targetId);
      if (!source || !target || sourceId === targetId) return previous;
      return {
        ...previous,
        reports: previous.reports.map(r => r.incidentId === sourceId ? { ...r, incidentId: targetId } : r),
        incidents: previous.incidents.filter(i => i.id !== sourceId).map(i => i.id === targetId ? {
          ...i, reports: i.reports + source.reports, score: null, status: 'Under review',
          updated: time, history: [...i.history, ...source.history, { text: 'Merged ' + source.name + ' · ' + note, time }],
          explanation: 'Grouping changed. Confidence requires recalculation.',
        } : i),
        followed: [...new Set(previous.followed.map(id => id === sourceId ? targetId : id))],
      };
    });
  }

  function split(reportId, note) {
    const newId = crypto.randomUUID();
    const time = new Date().toISOString();
    setData(previous => {
      const report = previous.reports.find(r => r.id === reportId);
      const source = previous.incidents.find(i => i.id === report?.incidentId);
      if (!source || previous.reports.filter(r => r.incidentId === source.id).length < 2) return previous;
      return {
        ...previous,
        reports: previous.reports.map(r => r.id === reportId ? { ...r, incidentId: newId } : r),
        incidents: [...previous.incidents.map(i => i.id === source.id ? {
          ...i, reports: Math.max(1, i.reports - 1), score: null, status: 'Under review', updated: time,
          history: [...i.history, { text: 'Split report ' + reportId + ' · ' + note, time }],
        } : i), {
          id: newId, name: report.name + ' · separate report', latitude: report.latitude, longitude: report.longitude,
          reports: 1, score: null, status: 'Reported', explanation: 'Separated for review.', updated: time,
          history: [{ text: 'Split from ' + source.name + ' · ' + note, time }],
        }],
      };
    });
  }

  function toggleFollow(id) {
    setData(previous => ({ ...previous, followed: previous.followed.includes(id)
      ? previous.followed.filter(value => value !== id) : [...previous.followed, id] }));
  }

  function reviewUrgency(id) {
    setData(previous => ({ ...previous, reports: previous.reports.map(r => r.id === id ? { ...r, reviewed: true } : r) }));
  }

  return { data, storageError, submitReport, updateIncident, merge, split, toggleFollow, reviewUrgency,
    markRead: id => setData(previous => ({ ...previous, read: [...new Set([...previous.read, id])] })),
    reset: () => setData(createDemo()),
  };
}
