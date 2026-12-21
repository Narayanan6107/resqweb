import { parseShutdowns } from './portal.js';

export async function collectShutdowns() {
  const source = process.env.TNPDCL_SCHEDULE_URL;
  if (!source) throw new Error('Set TNPDCL_SCHEDULE_URL to the utility schedule export.');
  const url = new URL(source);
  if (url.protocol !== 'https:') throw new Error('Schedule export requires HTTPS');
  const headers = {};
  if (process.env.TNPDCL_API_KEY) headers.Authorization = 'Bearer ' + process.env.TNPDCL_API_KEY;
  const response = await fetch(url, { headers, redirect: 'error', signal: AbortSignal.timeout(30000) });
  if (!response.ok) throw new Error('Schedule export returned HTTP ' + response.status);
  return parseShutdowns(await response.text());
}
