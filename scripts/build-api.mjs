import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');

// Reuse esbuild installed via Vite in frontend/node_modules (zero extra deps required)
const esbuild = require(path.join(rootDir, 'frontend/node_modules/esbuild/lib/main.js'));

await esbuild.build({
  entryPoints: [path.join(rootDir, 'backend/src/server.ts')],
  bundle: true,
  platform: 'node',
  target: 'node22',
  format: 'cjs',
  outfile: path.join(rootDir, 'api/server.bundle.cjs'),
  external: ['pg-native'],
  define: {
    'import.meta.url': 'undefined',
  },
  logLevel: 'info',
});
