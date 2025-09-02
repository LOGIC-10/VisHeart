import express from 'express';
import cors from 'cors';
import morgan from 'morgan';
import jwt from 'jsonwebtoken';
import pkg from 'pg';
import dotenv from 'dotenv';
import { z } from 'zod';
import Busboy from 'busboy';
import nacl from 'tweetnacl';
import naclUtil from 'tweetnacl-util';

dotenv.config();
const { Pool } = pkg;
const app = express();
app.use(cors());
app.use(morgan('dev'));

const PORT = process.env.PORT || 4003;
const JWT_SECRET = process.env.JWT_SECRET || 'dev';
const MASTER_KEY_B64 = process.env.ENCRYPTION_MASTER_KEY_BASE64 || '';
const MASTER_KEY = MASTER_KEY_B64 ? naclUtil.decodeBase64(MASTER_KEY_B64) : null;

const pool = new Pool({
  host: 'media-db',
  user: process.env.MEDIA_DB_USER,
  password: process.env.MEDIA_DB_PASSWORD,
  database: process.env.MEDIA_DB_NAME,
});

async function ensureSchema() {
  await pool.query(`
    CREATE EXTENSION IF NOT EXISTS pgcrypto;
    CREATE TABLE IF NOT EXISTS media (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      user_id UUID NOT NULL,
      filename TEXT NOT NULL,
      mime_type TEXT NOT NULL,
      size_bytes BIGINT NOT NULL,
      data BYTEA NOT NULL,
      nonce BYTEA NOT NULL,
      created_at TIMESTAMPTZ NOT NULL DEFAULT now()
    );
  `);
}

function authRequired(req, res, next) {
  const hdr = req.headers.authorization || '';
  const token = hdr.startsWith('Bearer ')? hdr.slice(7): null;
  if (!token) return res.status(401).json({ error: 'Unauthorized' });
  try {
    req.user = jwt.verify(token, JWT_SECRET);
    next();
  } catch {
    return res.status(401).json({ error: 'Unauthorized' });
  }
}

app.get('/health', (req, res) => res.json({ ok: true }));

app.post('/upload', authRequired, (req, res) => {
  if (!MASTER_KEY) return res.status(500).json({ error: 'Encryption key not set' });
  const bb = Busboy({ headers: req.headers, limits: { files: 1, fileSize: 100 * 1024 * 1024 } });
  let filename = 'upload.bin';
  let mimeType = 'application/octet-stream';
  const chunks = [];
  bb.on('file', (name, file, info) => {
    filename = info.filename || filename;
    mimeType = info.mimeType || mimeType;
    file.on('data', d => chunks.push(d));
  });
  bb.on('finish', async () => {
    try {
      const buffer = Buffer.concat(chunks);
      const nonce = nacl.randomBytes(nacl.secretbox.nonceLength);
      const cipher = nacl.secretbox(new Uint8Array(buffer), nonce, MASTER_KEY);
      const cipherBuffer = Buffer.from(cipher);
      const nonceBuffer = Buffer.from(nonce);
      const { rows } = await pool.query(
        'INSERT INTO media (user_id, filename, mime_type, size_bytes, data, nonce) VALUES ($1, $2, $3, $4, $5, $6) RETURNING id',
        [req.user.sub, filename, mimeType, buffer.length, cipherBuffer, nonceBuffer]
      );
      res.json({ id: rows[0].id, filename, mimeType, size: buffer.length });
    } catch (e) {
      res.status(500).json({ error: 'Upload failed' });
    }
  });
  req.pipe(bb);
});

const idSchema = z.object({ id: z.string().uuid() });
app.get('/stream/:id', authRequired, async (req, res) => {
  if (!MASTER_KEY) return res.status(500).json({ error: 'Encryption key not set' });
  const { id } = idSchema.parse(req.params);
  const { rows } = await pool.query('SELECT * FROM media WHERE id=$1 AND user_id=$2', [id, req.user.sub]);
  const item = rows[0];
  if (!item) return res.status(404).end();
  const nonce = new Uint8Array(item.nonce);
  const plain = nacl.secretbox.open(new Uint8Array(item.data), nonce, MASTER_KEY);
  if (!plain) return res.status(500).json({ error: 'Decryption failed' });
  res.setHeader('Content-Type', item.mime_type);
  res.setHeader('Content-Length', item.size_bytes);
  res.send(Buffer.from(plain));
});

app.listen(PORT, async () => {
  try {
    await ensureSchema();
  } catch (e) {
    console.error('Schema init failed', e);
  }
  console.log(`media-api listening on :${PORT}`);
});

