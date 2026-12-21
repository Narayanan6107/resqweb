import { app } from './app.js';
import { port } from './config/env.js';

const server = app.listen(port, () => {
  console.log(`GridResQ API listening on port ${port}`);
});

for (const signal of ['SIGINT', 'SIGTERM']) {
  process.on(signal, () => {
    server.close();
  });
}
