import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { env } from '../config/env.js';
import { buildInitialSeedData } from './localSeed.js';
import { RuntimeStoreData } from './types.js';

function resolveStorePath(): string {
  if (process.env.VERCEL) {
    return path.join('/tmp', 'narisafe-runtime-store.json');
  }
  if (typeof import.meta?.url === 'string') {
    const __filename = fileURLToPath(import.meta.url);
    const __dirname = path.dirname(__filename);
    return path.resolve(__dirname, '../../data/runtime-store.json');
  }
  return path.resolve(process.cwd(), 'data/runtime-store.json');
}

const LOCAL_STORE_PATH = resolveStorePath();

let memoryStore: RuntimeStoreData | null = null;

function ensureDirectory(filePath: string) {
  const dir = path.dirname(filePath);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
}

export function getStore(): RuntimeStoreData {
  if (memoryStore) return memoryStore;

  if (env.nodeEnv !== 'test') {
    try {
      if (fs.existsSync(LOCAL_STORE_PATH)) {
        const raw = fs.readFileSync(LOCAL_STORE_PATH, 'utf-8');
        memoryStore = JSON.parse(raw) as RuntimeStoreData;
        return memoryStore;
      }
    } catch {
      // Fall back to fresh seed if local JSON is corrupted or inaccessible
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
  try {
    ensureDirectory(LOCAL_STORE_PATH);
    fs.writeFileSync(LOCAL_STORE_PATH, JSON.stringify(memoryStore, null, 2), 'utf-8');
  } catch {
    // Keep operating cleanly in memory if filesystem is read-only
  }
}

export function resetStoreForTests(): RuntimeStoreData {
  memoryStore = buildInitialSeedData();
  return memoryStore;
}
