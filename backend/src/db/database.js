import fs from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';
import { MongoClient } from 'mongodb';
import { config } from '../config.js';

let mongoClient = null;
let mongoDb = null;
let storeMode = 'json-document-store';
let currentDbFilePath = config.dbFilePath;
let memoryStore = null;
let writeQueue = Promise.resolve();

function generateId() {
  return crypto.randomUUID();
}

function matchesQuery(doc, query = {}) {
  for (const [key, expected] of Object.entries(query)) {
    const actual = doc?.[key];
    if (expected && typeof expected === 'object' && !Array.isArray(expected)) {
      if ('$in' in expected) {
        if (!expected.$in.includes(actual)) return false;
      } else if ('$ne' in expected) {
        if (actual === expected.$ne) return false;
      } else {
        if (JSON.stringify(actual) !== JSON.stringify(expected)) return false;
      }
    } else if (actual !== expected) {
      return false;
    }
  }
  return true;
}

async function ensureMemoryLoaded() {
  if (memoryStore !== null) return memoryStore;
  try {
    const raw = await fs.readFile(currentDbFilePath, 'utf8');
    memoryStore = JSON.parse(raw);
  } catch (err) {
    if (err.code !== 'ENOENT') {
      throw err;
    }
    memoryStore = {
      users: [],
      resumes: [],
      roadmaps: [],
      quiz_attempts: [],
      project_progress: [],
      revoked_tokens: [],
      activity_logs: [],
    };
    await persistMemoryStore();
  }
  return memoryStore;
}

async function persistMemoryStore() {
  writeQueue = writeQueue.then(async () => {
    const dir = path.dirname(currentDbFilePath);
    await fs.mkdir(dir, { recursive: true });
    const tempPath = `${currentDbFilePath}.tmp-${process.pid}-${Date.now()}`;
    await fs.writeFile(tempPath, JSON.stringify(memoryStore, null, 2), 'utf8');
    await fs.rename(tempPath, currentDbFilePath);
  });
  return writeQueue;
}

function createJsonCollection(collectionName) {
  return {
    async findOne(query = {}) {
      const store = await ensureMemoryLoaded();
      const rows = store[collectionName] || [];
      const found = rows.find((doc) => matchesQuery(doc, query));
      return found ? structuredClone(found) : null;
    },

    async find(query = {}, options = {}) {
      const store = await ensureMemoryLoaded();
      const rows = store[collectionName] || [];
      let results = rows.filter((doc) => matchesQuery(doc, query)).map((d) => structuredClone(d));

      if (options.sort) {
        const [[field, dir]] = Object.entries(options.sort);
        results.sort((a, b) => {
          const av = a[field] ?? '';
          const bv = b[field] ?? '';
          if (av < bv) return dir >= 0 ? -1 : 1;
          if (av > bv) return dir >= 0 ? 1 : -1;
          return 0;
        });
      }

      if (typeof options.limit === 'number' && options.limit >= 0) {
        results = results.slice(0, options.limit);
      }

      return results;
    },

    async insertOne(doc) {
      const store = await ensureMemoryLoaded();
      if (!store[collectionName]) store[collectionName] = [];
      const record = {
        ...structuredClone(doc),
        _id: doc._id || generateId(),
      };
      store[collectionName].push(record);
      await persistMemoryStore();
      return structuredClone(record);
    },

    async updateOne(query, updateDoc, options = {}) {
      const store = await ensureMemoryLoaded();
      if (!store[collectionName]) store[collectionName] = [];
      const rows = store[collectionName];
      const index = rows.findIndex((doc) => matchesQuery(doc, query));

      const setFields = updateDoc.$set ? structuredClone(updateDoc.$set) : structuredClone(updateDoc);

      if (index === -1) {
        if (options.upsert) {
          const inserted = {
            ...structuredClone(query),
            ...setFields,
            _id: setFields._id || query._id || generateId(),
          };
          rows.push(inserted);
          await persistMemoryStore();
          return { matchedCount: 0, modifiedCount: 0, upsertedCount: 1, document: structuredClone(inserted) };
        }
        return { matchedCount: 0, modifiedCount: 0, upsertedCount: 0, document: null };
      }

      rows[index] = { ...rows[index], ...setFields };
      await persistMemoryStore();
      return { matchedCount: 1, modifiedCount: 1, upsertedCount: 0, document: structuredClone(rows[index]) };
    },

    async deleteOne(query) {
      const store = await ensureMemoryLoaded();
      const rows = store[collectionName] || [];
      const index = rows.findIndex((doc) => matchesQuery(doc, query));
      if (index === -1) return { deletedCount: 0 };
      rows.splice(index, 1);
      await persistMemoryStore();
      return { deletedCount: 1 };
    },

    async deleteMany(query = {}) {
      const store = await ensureMemoryLoaded();
      const rows = store[collectionName] || [];
      const remaining = rows.filter((doc) => !matchesQuery(doc, query));
      const deletedCount = rows.length - remaining.length;
      store[collectionName] = remaining;
      if (deletedCount > 0) await persistMemoryStore();
      return { deletedCount };
    },

    async countDocuments(query = {}) {
      const store = await ensureMemoryLoaded();
      const rows = store[collectionName] || [];
      return rows.filter((doc) => matchesQuery(doc, query)).length;
    },
  };
}

function createMongoCollection(collectionName) {
  const col = mongoDb.collection(collectionName);
  return {
    async findOne(query = {}) {
      return col.findOne(query);
    },
    async find(query = {}, options = {}) {
      let cursor = col.find(query);
      if (options.sort) cursor = cursor.sort(options.sort);
      if (typeof options.limit === 'number' && options.limit >= 0) cursor = cursor.limit(options.limit);
      return cursor.toArray();
    },
    async insertOne(doc) {
      const record = { ...structuredClone(doc), _id: doc._id || generateId() };
      await col.insertOne(record);
      return record;
    },
    async updateOne(query, updateDoc, options = {}) {
      const payload = updateDoc.$set ? updateDoc : { $set: updateDoc };
      const res = await col.updateOne(query, payload, { upsert: Boolean(options.upsert) });
      const updated = await col.findOne(query);
      return {
        matchedCount: res.matchedCount,
        modifiedCount: res.modifiedCount,
        upsertedCount: res.upsertedCount,
        document: updated,
      };
    },
    async deleteOne(query) {
      const res = await col.deleteOne(query);
      return { deletedCount: res.deletedCount };
    },
    async deleteMany(query = {}) {
      const res = await col.deleteMany(query);
      return { deletedCount: res.deletedCount };
    },
    async countDocuments(query = {}) {
      return col.countDocuments(query);
    },
  };
}

export async function connectDatabase(customDbFilePath = null) {
  if (customDbFilePath) {
    currentDbFilePath = customDbFilePath;
    memoryStore = null;
  }

  if (config.mongodbUri && !customDbFilePath) {
    try {
      mongoClient = new MongoClient(config.mongodbUri, { serverSelectionTimeoutMS: 4000 });
      await mongoClient.connect();
      mongoDb = mongoClient.db(config.mongodbDbName);
      await mongoDb.collection('users').createIndex({ email: 1 }, { unique: true });
      await mongoDb.collection('resumes').createIndex({ userId: 1 }, { unique: true });
      await mongoDb.collection('roadmaps').createIndex({ userId: 1, careerId: 1 });
      await mongoDb.collection('quiz_attempts').createIndex({ userId: 1, createdAt: -1 });
      await mongoDb.collection('project_progress').createIndex({ userId: 1, projectId: 1 });
      storeMode = 'mongodb';
      return getDatabaseInfo();
    } catch (err) {
      console.warn('[DB] MongoDB connection failed, falling back to embedded document store:', err.message);
      mongoClient = null;
      mongoDb = null;
    }
  }

  storeMode = 'embedded-document-store';
  await ensureMemoryLoaded();
  return getDatabaseInfo();
}

export function getCollection(name) {
  if (storeMode === 'mongodb' && mongoDb) {
    return createMongoCollection(name);
  }
  return createJsonCollection(name);
}

export function getDatabaseInfo() {
  return {
    mode: storeMode,
    connected: true,
    storageLocation: storeMode === 'mongodb' ? config.mongodbDbName : currentDbFilePath,
  };
}

export async function closeDatabase() {
  await writeQueue;
  if (mongoClient) {
    await mongoClient.close();
    mongoClient = null;
    mongoDb = null;
  }
}
