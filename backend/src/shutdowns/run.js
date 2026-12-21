import { archiveShutdowns } from '../lake.js';
import { collectShutdowns } from './collect.js';

if (!process.env.ADLS_ACCOUNT) throw new Error('ADLS_ACCOUNT is required');
const records = await collectShutdowns();
await archiveShutdowns({ records, lastSuccess: new Date().toISOString() });
console.log('Published %d scheduled shutdowns.', records.length);
