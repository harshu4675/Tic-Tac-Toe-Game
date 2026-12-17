import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { DatabaseSync } from 'node:sqlite';

function matchesFilter(doc, filter = {}) {
  for (const [key, condition] of Object.entries(filter)) {
    const val = key === '_id' ? doc._id || doc.id : doc[key];
    if (condition && typeof condition === 'object' && !Array.isArray(condition) && !(condition instanceof Date)) {
      if ('$in' in condition) {
        if (!condition.$in.includes(val)) return false;
      }
      if ('$ne' in condition) {
        if (val === condition.$ne) return false;
      }
      if ('$gte' in condition) {
        if (val === undefined || val === null || val < condition.$gte) return false;
      }
      if ('$lte' in condition) {
        if (val === undefined || val === null || val > condition.$lte) return false;
      }
      if ('$gt' in condition) {
        if (val === undefined || val === null || val <= condition.$gt) return false;
      }
      if ('$lt' in condition) {
        if (val === undefined || val === null || val >= condition.$lt) return false;
      }
    } else if (val !== condition) {
      return false;
    }
  }
  return true;
}

function setNested(target, dotKey, value) {
  const parts = dotKey.split('.');
  let current = target;
  for (let i = 0; i < parts.length - 1; i += 1) {
    const part = parts[i];
    if (!current[part] || typeof current[part] !== 'object') {
      current[part] = {};
    }
    current = current[part];
  }
  current[parts[parts.length - 1]] = value;
}

function applyUpdate(doc, update) {
  const next = structuredClone(doc);
  const hasOperators = Object.keys(update).some((k) => k.startsWith('$'));

  if (!hasOperators) {
    for (const [k, v] of Object.entries(update)) {
      if (k === '_id' || k === 'id') continue;
      if (k.includes('.')) {
        setNested(next, k, v);
      } else {
        next[k] = v;
      }
    }
  } else {
    if (update.$set) {
      for (const [k, v] of Object.entries(update.$set)) {
        if (k === '_id' || k === 'id') continue;
        if (k.includes('.')) {
          setNested(next, k, v);
        } else {
          next[k] = v;
        }
      }
    }
    if (update.$inc) {
      for (const [k, v] of Object.entries(update.$inc)) {
        next[k] = Number(next[k] || 0) + Number(v);
      }
    }
    if (update.$push) {
      for (const [k, v] of Object.entries(update.$push)) {
        if (!Array.isArray(next[k])) next[k] = [];
        if (v && typeof v === 'object' && Array.isArray(v.$each)) {
          next[k].push(...v.$each);
        } else {
          next[k].push(v);
        }
      }
    }
    if (update.$pull) {
      for (const [k, cond] of Object.entries(update.$pull)) {
        if (!Array.isArray(next[k])) continue;
        next[k] = next[k].filter((item) => {
          if (cond && typeof cond === 'object') {
            return !matchesFilter(item, cond);
          }
          return item !== cond;
        });
      }
    }
  }

  next.updatedAt = new Date().toISOString();
  return next;
}

function sortDocs(docs, sortSpec) {
  if (!sortSpec || Object.keys(sortSpec).length === 0) return docs;
  const entries = Object.entries(sortSpec);
  return [...docs].sort((a, b) => {
    for (const [field, dir] of entries) {
      const av = a[field] ?? '';
      const bv = b[field] ?? '';
      if (av < bv) return dir >= 0 ? -1 : 1;
      if (av > bv) return dir >= 0 ? 1 : -1;
    }
    return 0;
  });
}

export class SqliteDocumentStore {
  constructor(dbPath) {
    if (dbPath !== ':memory:') {
      fs.mkdirSync(path.dirname(dbPath), { recursive: true });
    }
    this.db = new DatabaseSync(dbPath);
    this.db.exec('PRAGMA journal_mode = WAL;');
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS documents (
        collection TEXT NOT NULL,
        id TEXT NOT NULL,
        user_id TEXT,
        email TEXT,
        date_key TEXT,
        app_key TEXT,
        status TEXT,
        payload TEXT NOT NULL,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL,
        PRIMARY KEY (collection, id)
      );
      CREATE INDEX IF NOT EXISTS idx_docs_col_user ON documents(collection, user_id);
      CREATE INDEX IF NOT EXISTS idx_docs_col_email ON documents(collection, email);
      CREATE INDEX IF NOT EXISTS idx_docs_col_date ON documents(collection, user_id, date_key);
      CREATE INDEX IF NOT EXISTS idx_docs_col_status ON documents(collection, user_id, status);
    `);
  }

  close() {
    this.db.close();
  }

  _selectCandidates(collection, filter = {}) {
    const clauses = ['collection = ?'];
    const params = [collection];

    if (typeof filter._id === 'string') {
      clauses.push('id = ?');
      params.push(filter._id);
    }
    if (typeof filter.userId === 'string') {
      clauses.push('user_id = ?');
      params.push(filter.userId);
    }
    if (typeof filter.email === 'string') {
      clauses.push('email = ?');
      params.push(filter.email.toLowerCase());
    }
    if (typeof filter.dateKey === 'string') {
      clauses.push('date_key = ?');
      params.push(filter.dateKey);
    }
    if (typeof filter.appKey === 'string') {
      clauses.push('app_key = ?');
      params.push(filter.appKey.toLowerCase());
    }
    if (typeof filter.status === 'string') {
      clauses.push('status = ?');
      params.push(filter.status);
    }

    const sql = `SELECT payload FROM documents WHERE ${clauses.join(' AND ')}`;
    const rows = this.db.prepare(sql).all(...params);
    return rows.map((r) => JSON.parse(r.payload)).filter((doc) => matchesFilter(doc, filter));
  }

  _upsertRow(collection, doc) {
    const id = String(doc._id || doc.id || crypto.randomUUID());
    const now = new Date().toISOString();
    const record = {
      ...doc,
      _id: id,
      id,
      createdAt: doc.createdAt || now,
      updatedAt: doc.updatedAt || now
    };

    this.db
      .prepare(
        `INSERT INTO documents (collection, id, user_id, email, date_key, app_key, status, payload, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
         ON CONFLICT(collection, id) DO UPDATE SET
           user_id = excluded.user_id,
           email = excluded.email,
           date_key = excluded.date_key,
           app_key = excluded.app_key,
           status = excluded.status,
           payload = excluded.payload,
           updated_at = excluded.updated_at`
      )
      .run(
        collection,
        id,
        record.userId ? String(record.userId) : null,
        record.email ? String(record.email).toLowerCase() : null,
        record.dateKey ? String(record.dateKey) : null,
        record.appKey ? String(record.appKey).toLowerCase() : null,
        record.status ? String(record.status) : null,
        JSON.stringify(record),
        record.createdAt,
        record.updatedAt
      );

    return record;
  }

  create(collection, doc) {
    return this._upsertRow(collection, doc);
  }

  findOne(collection, filter = {}, options = {}) {
    let matches = this._selectCandidates(collection, filter);
    if (options.sort) matches = sortDocs(matches, options.sort);
    return matches[0] || null;
  }

  find(collection, filter = {}, options = {}) {
    let matches = this._selectCandidates(collection, filter);
    if (options.sort) matches = sortDocs(matches, options.sort);
    if (options.limit) matches = matches.slice(0, options.limit);
    return matches;
  }

  findById(collection, id) {
    return this.findOne(collection, { _id: String(id) });
  }

  findOneAndUpdate(collection, filter, update, options = {}) {
    const existing = this.findOne(collection, filter);
    if (!existing) {
      if (!options.upsert) return null;
      const base = { ...filter };
      delete base.$set;
      const seeded = applyUpdate(base, update);
      return this._upsertRow(collection, seeded);
    }
    const updated = applyUpdate(existing, update);
    return this._upsertRow(collection, updated);
  }

  deleteOne(collection, filter) {
    const existing = this.findOne(collection, filter);
    if (!existing) return { deletedCount: 0 };
    this.db.prepare('DELETE FROM documents WHERE collection = ? AND id = ?').run(collection, existing._id);
    return { deletedCount: 1 };
  }

  deleteMany(collection, filter) {
    const matches = this._selectCandidates(collection, filter);
    if (matches.length === 0) return { deletedCount: 0 };
    const stmt = this.db.prepare('DELETE FROM documents WHERE collection = ? AND id = ?');
    for (const doc of matches) {
      stmt.run(collection, doc._id);
    }
    return { deletedCount: matches.length };
  }

  countDocuments(collection, filter = {}) {
    return this._selectCandidates(collection, filter).length;
  }
}
