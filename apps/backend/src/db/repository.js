import crypto from 'node:crypto';
import mongoose from 'mongoose';

let storageMode = 'sqlite';
let sqliteStoreInstance = null;

export function setStorageBackend(mode, sqliteStore = null) {
  storageMode = mode;
  sqliteStoreInstance = sqliteStore;
}

export function getStorageMode() {
  return storageMode;
}

function normalizeMongooseDoc(doc) {
  if (!doc) return null;
  const plain = typeof doc.toObject === 'function' ? doc.toObject({ virtuals: false }) : { ...doc };
  plain._id = String(plain._id);
  plain.id = plain._id;
  return plain;
}

function buildValidatedPlainDoc(Model, data) {
  const doc = new Model(data);
  const validationErr = doc.validateSync();
  if (validationErr) {
    throw validationErr;
  }
  const obj = doc.toObject({ depopulate: true });
  const id = data._id ? String(data._id) : new mongoose.Types.ObjectId().toString();
  obj._id = id;
  obj.id = id;
  const now = new Date().toISOString();
  obj.createdAt = obj.createdAt instanceof Date ? obj.createdAt.toISOString() : obj.createdAt || now;
  obj.updatedAt = obj.updatedAt instanceof Date ? obj.updatedAt.toISOString() : obj.updatedAt || now;
  return JSON.parse(JSON.stringify(obj));
}

export function createRepository(Model, collectionName) {
  return {
    async create(data) {
      if (storageMode === 'mongodb') {
        const created = await Model.create(data);
        return normalizeMongooseDoc(created);
      }
      const plain = buildValidatedPlainDoc(Model, data);
      return sqliteStoreInstance.create(collectionName, plain);
    },

    async findOne(filter = {}, options = {}) {
      if (storageMode === 'mongodb') {
        let q = Model.findOne(filter);
        if (options.sort) q = q.sort(options.sort);
        const doc = await q.lean();
        return normalizeMongooseDoc(doc);
      }
      return sqliteStoreInstance.findOne(collectionName, filter, options);
    },

    async find(filter = {}, options = {}) {
      if (storageMode === 'mongodb') {
        let q = Model.find(filter);
        if (options.sort) q = q.sort(options.sort);
        if (options.limit) q = q.limit(options.limit);
        const docs = await q.lean();
        return docs.map(normalizeMongooseDoc);
      }
      return sqliteStoreInstance.find(collectionName, filter, options);
    },

    async findById(id) {
      if (!id) return null;
      if (storageMode === 'mongodb') {
        const doc = await Model.findById(id).lean();
        return normalizeMongooseDoc(doc);
      }
      return sqliteStoreInstance.findById(collectionName, id);
    },

    async findOneAndUpdate(filter, update, options = {}) {
      if (storageMode === 'mongodb') {
        const doc = await Model.findOneAndUpdate(filter, update, {
          new: true,
          upsert: Boolean(options.upsert),
          runValidators: true,
          setDefaultsOnInsert: true
        }).lean();
        return normalizeMongooseDoc(doc);
      }
      if (options.upsert) {
        const existing = sqliteStoreInstance.findOne(collectionName, filter);
        if (!existing) {
          const initial = { ...filter, ...(update.$set || {}), ...(update.$setOnInsert || {}) };
          if (update.$inc) {
            for (const [k, v] of Object.entries(update.$inc)) {
              initial[k] = Number(initial[k] || 0) + Number(v);
            }
          }
          const plain = buildValidatedPlainDoc(Model, initial);
          return sqliteStoreInstance.create(collectionName, plain);
        }
      }
      return sqliteStoreInstance.findOneAndUpdate(collectionName, filter, update, options);
    },

    async deleteOne(filter) {
      if (storageMode === 'mongodb') {
        return Model.deleteOne(filter);
      }
      return sqliteStoreInstance.deleteOne(collectionName, filter);
    },

    async deleteMany(filter) {
      if (storageMode === 'mongodb') {
        return Model.deleteMany(filter);
      }
      return sqliteStoreInstance.deleteMany(collectionName, filter);
    },

    async countDocuments(filter = {}) {
      if (storageMode === 'mongodb') {
        return Model.countDocuments(filter);
      }
      return sqliteStoreInstance.countDocuments(collectionName, filter);
    },

    generateId() {
      return storageMode === 'mongodb'
        ? new mongoose.Types.ObjectId().toString()
        : crypto.randomUUID();
    }
  };
}
