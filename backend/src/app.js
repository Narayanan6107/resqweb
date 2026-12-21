import cors from 'cors';
import express from 'express';
import { corsOrigins } from './config/env.js';
import { healthRouter } from './routes/health.js';
import { getShutdowns } from './shutdowns/service.js';
import { readWeather } from './lake.js';

export const app = express();

app.get('/api/weather', cors({ origin: corsOrigins }), async (_request, response) => {
  try {
    response.set('Cache-Control', 'public, max-age=300').json(await readWeather());
  } catch (error) {
    console.warn('Weather unavailable:', error.code || error.name);
    response.status(503).json({ error: 'Weather snapshot unavailable' });
  }
});

app.use('/api', cors({ origin: corsOrigins }), healthRouter);
app.get('/api/shutdowns', async (_request, response) => {
  try {
    response.set('Cache-Control', 'public, max-age=60').json(await getShutdowns());
  } catch {
    response.status(503).json({ error: 'Shutdown snapshot unavailable' });
  }
});

