const { Pool } = require('pg');


const connectionString = process.env.DATABASE_URL || 'postgresql://postgres:password@localhost:5432/mathgame';
const pool = new Pool({ connectionString });

async function init() {
  // create tables if not exist
  await pool.query(`
  CREATE TABLE IF NOT EXISTS users (
    id SERIAL PRIMARY KEY,
    first_name TEXT NOT NULL,
    last_name TEXT NOT NULL,
    email TEXT UNIQUE NOT NULL,
    profile_pic TEXT,
    birthdate DATE,
    phone TEXT,
    password_hash TEXT NOT NULL,
    created_at TIMESTAMP DEFAULT now()
  );

  CREATE TABLE IF NOT EXISTS games (
    id SERIAL PRIMARY KEY,
    user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
    started_at TIMESTAMP DEFAULT now(),
    finished_at TIMESTAMP,
    score INTEGER
  );

  CREATE TABLE IF NOT EXISTS questions (
    id SERIAL PRIMARY KEY,
    game_id INTEGER REFERENCES games(id) ON DELETE CASCADE,
    q_index INTEGER,
    left_val INTEGER,
    operator TEXT,
    right_val INTEGER,
    correct_answer TEXT,
    choices JSONB,
    selected_index INTEGER,
    correct BOOLEAN,
    timed_out BOOLEAN DEFAULT false
  );
  `);
}

module.exports = { pool, init };
