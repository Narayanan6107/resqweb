import cors from 'cors';
import express from 'express';
import { corsOrigins } from './config/env.js';
import { healthRouter } from './routes/health.js';
import { getShutdowns } from './shutdowns/service.js';

export const app = express();

app.use('/api', cors({ origin: corsOrigins }), healthRouter);
app.get('/api/shutdowns', (_request, response) => {
  response.set('Cache-Control', 'no-store').json(getShutdowns());
});
