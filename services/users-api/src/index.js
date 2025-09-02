import express from 'express';
import cors from 'cors';
import morgan from 'morgan';
import jwt from 'jsonwebtoken';
import pkg from 'pg';
import dotenv from 'dotenv';
import { z } from 'zod';

dotenv.config();
const { Pool } = pkg;
const app = express();
app.use(cors());
app.use(express.json());
app.use(morgan('dev'));

const PORT = process.env.PORT || 4002;
const JWT_SECRET = process.env.JWT_SECRET || 'dev';

const pool = new Pool({
  host: 'users-db',
  user: process.env.USERS_DB_USER,
  password: process.env.USERS_DB_PASSWORD,
  database: process.env.USERS_DB_NAME,
});

async function ensureSchema() {
  await pool.query(`
    CREATE EXTENSION IF NOT EXISTS pgcrypto;
    CREATE TABLE IF NOT EXISTS profiles (
      user_id UUID PRIMARY KEY,
      display_name TEXT,
      bio TEXT,
      avatar_url TEXT,
      created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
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

app.get('/me', authRequired, async (req, res) => {
  const userId = req.user.sub;
  const { rows } = await pool.query('SELECT * FROM profiles WHERE user_id=$1', [userId]);
  res.json(rows[0] || {});
});

const profileSchema = z.object({
  display_name: z.string().max(80).optional(),
  bio: z.string().max(500).optional(),
  avatar_url: z.string().url().optional(),
});

app.put('/me', authRequired, async (req, res) => {
  const userId = req.user.sub;
  const data = profileSchema.parse(req.body);
  await pool.query(
    `INSERT INTO profiles (user_id, display_name, bio, avatar_url)
     VALUES ($1, $2, $3, $4)
     ON CONFLICT (user_id) DO UPDATE SET display_name=EXCLUDED.display_name, bio=EXCLUDED.bio, avatar_url=EXCLUDED.avatar_url, updated_at=now()`,
    [userId, data.display_name || null, data.bio || null, data.avatar_url || null]
  );
  const { rows } = await pool.query('SELECT * FROM profiles WHERE user_id=$1', [userId]);
  res.json(rows[0]);
});

app.listen(PORT, async () => {
  try {
    await ensureSchema();
  } catch (e) {
    console.error('Schema init failed', e);
  }
  console.log(`users-api listening on :${PORT}`);
});

