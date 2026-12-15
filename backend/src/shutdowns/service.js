import { readFile, mkdir, writeFile, rename } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { collectShutdowns } from './collect.js';
import { sourceUrl } from './portal.js';

const cacheDir = fileURLToPath(new URL('../../data/', import.meta.url));
const cacheFile = cacheDir + '/shutdowns.json';
const interval = 6 * 60 * 60 * 1000;
let snapshot = { records: [], lastSuccess: null };
let lastAttempt = null;
let error = null;
let running = false;
let nextAttempt = null;
let timer;
let stopped = false;

export function getShutdowns() {
  return {
    ...snapshot, sourceUrl, lastAttempt, nextAttempt, collecting: running,
    stale: !snapshot.lastSuccess || Date.now() - Date.parse(snapshot.lastSuccess) > interval * 2,
    error,
  };
}

export async function refreshShutdowns(collect = collectShutdowns) {
  if (running) return;
  running = true;
  lastAttempt = new Date().toISOString();
  try {
    const records = await collect();
    const next = { records, lastSuccess: new Date().toISOString() };
    await mkdir(cacheDir, { recursive: true });
    await writeFile(cacheFile + '.tmp', JSON.stringify(next), 'utf8');
    await rename(cacheFile + '.tmp', cacheFile);
    snapshot = next;
    error = null;
    return true;
  } catch (failure) {
    error = failure.message;
    console.error('Shutdown collector:', error);
    return false;
  } finally { running = false; }
}

export async function startCollector() {
  try {
    const cached = JSON.parse(await readFile(cacheFile, 'utf8'));
    if (Array.isArray(cached.records) && Number.isFinite(Date.parse(cached.lastSuccess))) snapshot = cached;
  } catch { /* A first run starts without cached schedules. */ }
  let failures = 0;
  async function run() {
    const success = await refreshShutdowns();
    failures = success ? 0 : failures + 1;
    const delay = success ? interval : Math.min(interval, 15 * 60 * 1000 * 2 ** Math.min(failures - 1, 5));
    nextAttempt = new Date(Date.now() + delay).toISOString();
    if (!stopped) timer = setTimeout(run, delay);
  }
  void run();
}

export function stopCollector() { stopped = true; clearTimeout(timer); }
