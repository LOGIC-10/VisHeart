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

const PORT = process.env.PORT || 4004;
const JWT_SECRET = process.env.JWT_SECRET || 'dev';

const pool = new Pool({
  host: 'community-db',
  user: process.env.COMMUNITY_DB_USER,
  password: process.env.COMMUNITY_DB_PASSWORD,
  database: process.env.COMMUNITY_DB_NAME,
});

async function ensureSchema() {
  await pool.query(`
    CREATE EXTENSION IF NOT EXISTS pgcrypto;
    CREATE TABLE IF NOT EXISTS posts (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      user_id UUID NOT NULL,
      content TEXT,
      media_urls TEXT[],
      created_at TIMESTAMPTZ NOT NULL DEFAULT now()
    );
    CREATE TABLE IF NOT EXISTS comments (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      post_id UUID NOT NULL,
      user_id UUID NOT NULL,
      content TEXT NOT NULL,
      created_at TIMESTAMPTZ NOT NULL DEFAULT now()
    );
    CREATE TABLE IF NOT EXISTS likes (
      post_id UUID NOT NULL,
      user_id UUID NOT NULL,
      created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
      PRIMARY KEY (post_id, user_id)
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

const postSchema = z.object({
  content: z.string().max(2000).optional(),
  media_urls: z.array(z.string()).optional(),
});

app.post('/posts', authRequired, async (req, res) => {
  const userId = req.user.sub;
  const data = postSchema.parse(req.body);
  const { rows } = await pool.query(
    'INSERT INTO posts (user_id, content, media_urls) VALUES ($1, $2, $3) RETURNING *',
    [userId, data.content || null, data.media_urls || null]
  );
  res.json(rows[0]);
});

app.get('/posts', async (req, res) => {
  const { rows } = await pool.query('SELECT * FROM posts ORDER BY created_at DESC LIMIT 50');
  res.json(rows);
});

app.post('/posts/:id/like', authRequired, async (req, res) => {
  const userId = req.user.sub;
  const postId = req.params.id;
  await pool.query('INSERT INTO likes (post_id, user_id) VALUES ($1, $2) ON CONFLICT DO NOTHING', [postId, userId]);
  res.json({ ok: true });
});

const commentSchema = z.object({ content: z.string().min(1).max(500) });
app.post('/posts/:id/comments', authRequired, async (req, res) => {
  const userId = req.user.sub;
  const postId = req.params.id;
  const data = commentSchema.parse(req.body);
  const { rows } = await pool.query(
    'INSERT INTO comments (post_id, user_id, content) VALUES ($1, $2, $3) RETURNING *',
    [postId, userId, data.content]
  );
  res.json(rows[0]);
});

app.listen(PORT, async () => {
  try {
    await ensureSchema();
  } catch (e) {
    console.error('Schema init failed', e);
  }
  console.log(`community-api listening on :${PORT}`);
});

