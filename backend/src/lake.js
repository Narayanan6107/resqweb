import { DefaultAzureCredential } from '@azure/identity';
import { BlobServiceClient } from '@azure/storage-blob';

let container;
function lake() {
  const account = process.env.ADLS_ACCOUNT;
  if (!account) throw new Error('ADLS_ACCOUNT is missing');
  if (!/^[a-z0-9]{3,24}$/.test(account)) throw new Error('Invalid ADLS account name');
  if (!container) {
    const service = new BlobServiceClient(
      `https://${account}.blob.core.windows.net`, new DefaultAzureCredential()
    );
    container = service.getContainerClient(process.env.ADLS_CONTAINER || 'gridresq');
  }
  return container;
}

export async function archiveShutdowns(snapshot) {
  if (!process.env.ADLS_ACCOUNT) return;
  const stamp = snapshot.lastSuccess;
  const day = stamp.slice(0, 10).replaceAll('-', '/');
  const path = `shutdowns/history/${day}/${stamp.replaceAll(':', '-')}.json`;
  const body = Buffer.from(JSON.stringify(snapshot));
  const options = { blobHTTPHeaders: { blobContentType: 'application/json' } };
  await lake().getBlockBlobClient(path).uploadData(body, options);
  await lake().getBlockBlobClient('shutdowns/latest.json').uploadData(body, options);
}

export async function readLakeJson(path, limit) {
  const blob = lake().getBlobClient(path);
  const response = await blob.download(0, undefined, { abortSignal: AbortSignal.timeout(12000) });
  const chunks = [];
  let size = 0;
  for await (const chunk of response.readableStreamBody) {
    size += chunk.length;
    if (size > limit) throw new Error('Unexpected snapshot size');
    chunks.push(chunk);
  }
  return JSON.parse(Buffer.concat(chunks).toString('utf8'));
}

export async function readWeather() {
  const { current, timezone } = await readLakeJson('weather/coimbatore/latest.json', 100000);
  if (timezone !== 'GMT' || !/^\d{4}-\d\d-\d\dT\d\d:\d\d$/.test(current?.time)
      || ![current.temperature_2m, current.wind_gusts_10m, current.precipitation].every(Number.isFinite)) {
    throw new Error('Unexpected weather snapshot format');
  }
  return { time: current.time + 'Z', temperature: current.temperature_2m,
    gust: current.wind_gusts_10m, precipitation: current.precipitation };
}

