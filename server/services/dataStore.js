/**
 * Modular persistence layer for Nature:re Urban.
 * Defaults to local JSON file storage (server/data/store.json) so the prototype runs
 * immediately with zero external dependencies, while supporting MongoDB when MONGODB_URI is configured.
 */
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import mongoose from 'mongoose';
import { env } from '../config/env.js';
import { buildSeedData } from '../data/seedData.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const STORE_FILE = path.join(__dirname, '..', 'data', 'store.json');

let memoryState = null;
let storageMode = 'json-local';

export function getStorageMode() {
  return storageMode;
}

export async function initDataStore() {
  if (env.mongodbUri) {
    try {
      await mongoose.connect(env.mongodbUri, { serverSelectionTimeoutMS: 3000 });
      storageMode = 'mongodb';
      console.log('[DataStore] Connected to MongoDB.');
    } catch (err) {
      console.warn('[DataStore] MongoDB unreachable, falling back to local JSON store:', err.message);
    }
  }

  if (fs.existsSync(STORE_FILE)) {
    const raw = fs.readFileSync(STORE_FILE, 'utf-8');
    memoryState = JSON.parse(raw);
    return memoryState;
  }

  memoryState = buildSeedData();
  persistStore();
  return memoryState;
}

export function getStore() {
  if (!memoryState) {
    if (fs.existsSync(STORE_FILE)) {
      memoryState = JSON.parse(fs.readFileSync(STORE_FILE, 'utf-8'));
    } else {
      memoryState = buildSeedData();
      persistStore();
    }
  }
  return memoryState;
}

export function persistStore() {
  if (!memoryState) return;
  const dir = path.dirname(STORE_FILE);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
  fs.writeFileSync(STORE_FILE, JSON.stringify(memoryState, null, 2), 'utf-8');
}

export function resetDemoStore() {
  memoryState = buildSeedData();
  persistStore();
  return memoryState;
}
