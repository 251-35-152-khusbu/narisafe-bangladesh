import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { env } from '../config/env.js';
import { buildInitialSeedData } from './localSeed.js';
import { RuntimeStoreData } from './types.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const LOCAL_STORE_PATH = process.env.VERCEL
  ? path.join('/tmp', 'narisafe-runtime-store.json')
  : path.resolve(__dirname, '../../data/runtime-store.json');

let memoryStore: RuntimeStoreData | null = null;

function ensureDirectory(filePath: string) {
  const dir = path.dirname(filePath);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
}

export function getStore(): RuntimeStoreData {
  if (memoryStore) return memoryStore;

  if (env.nodeEnv !== 'test' && fs.existsSync(LOCAL_STORE_PATH)) {
    try {
      const raw = fs.readFileSync(LOCAL_STORE_PATH, 'utf-8');
      memoryStore = JSON.parse(raw) as RuntimeStoreData;
      return memoryStore;
    } catch {
      // Fall back to fresh seed if local JSON is corrupted
    }
  }

  memoryStore = buildInitialSeedData();
  if (env.nodeEnv !== 'test') {
    saveStore();
  }
  return memoryStore;
}

export function saveStore(): void {
  if (!memoryStore || env.nodeEnv === 'test') return;
  ensureDirectory(LOCAL_STORE_PATH);
  fs.writeFileSync(LOCAL_STORE_PATH, JSON.stringify(memoryStore, null, 2), 'utf-8');
}

export function resetStoreForTests(): RuntimeStoreData {
  memoryStore = buildInitialSeedData();
  return memoryStore;
}
