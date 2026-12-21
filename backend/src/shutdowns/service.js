import { readFile } from 'node:fs/promises';
import { readLakeJson } from '../lake.js';
import { sourceUrl } from './portal.js';

export async function getShutdowns() {
  let snapshot = { records: [], lastSuccess: null };
  try {
    snapshot = process.env.ADLS_ACCOUNT
      ? await readLakeJson('shutdowns/latest.json', 10_000_000)
      : JSON.parse(await readFile(new URL('../../data/shutdowns.json', import.meta.url), 'utf8'));
    if (!Array.isArray(snapshot.records) || !Number.isFinite(Date.parse(snapshot.lastSuccess))) {
      throw new Error('Invalid shutdown snapshot');
    }
  } catch (error) {
    if (!['ENOENT', 'BlobNotFound', 'PathNotFound'].includes(error.code)) throw error;
  }
  return { ...snapshot, sourceUrl, collecting: false, lastAttempt: null, nextAttempt: null,
    error: null, stale: !snapshot.lastSuccess || Date.now() - Date.parse(snapshot.lastSuccess) > 25 * 3600000 };
}
