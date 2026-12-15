import { app } from './app.js';
import { port } from './config/env.js';
import { startCollector, stopCollector } from './shutdowns/service.js';

const server = app.listen(port, () => {
  console.log(`GridResQ API listening on port ${port}`);
  void startCollector();
});

for (const signal of ['SIGINT', 'SIGTERM']) {
  process.on(signal, () => {
    stopCollector();
    server.close();
  });
}
