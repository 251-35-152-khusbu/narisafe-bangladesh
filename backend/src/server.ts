import { createApp } from './app.js';
import { env } from './config/env.js';

const app = createApp();

if (!process.env.VERCEL) {
  app.listen(env.port, () => {
    console.log(`[NariSafe API] Running on http://localhost:${env.port} (${env.nodeEnv}, dbMode=${env.dbMode})`);
  });
}

export default app;
