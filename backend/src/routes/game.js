const express = require('express');
const jwt = require('jsonwebtoken');
const { pool } = require('../db');

const router = express.Router();
const JWT_SECRET = process.env.JWT_SECRET || 'dev_secret';

function authMiddleware(req, res, next) {
  const h = req.headers.authorization;
  if (!h) return res.status(401).json({ error: 'Missing auth' });
  const parts = h.split(' ');
  if (parts.length !== 2) return res.status(401).json({ error: 'Invalid auth' });
  const token = parts[1];
  try {
    const payload = jwt.verify(token, JWT_SECRET);
    req.userId = payload.userId;
    next();
  } catch (err) {
    return res.status(401).json({ error: 'Invalid token' });
  }
}

function randInt(min, max) { return Math.floor(Math.random()*(max-min+1))+min; }

function generateQuestion(existingSet) {
  const ops = ['+','-','x','/'];
  for (let attempt=0; attempt<50; attempt++) {
    const op = ops[randInt(0, ops.length-1)];
    let a = randInt(0,9);
    let b = randInt(0,9);
    if (op === '/') {
      // make divisible: pick b in 1..9, pick c in 0..9, set a = b*c
      const divisor = randInt(1,9);
      const quotient = randInt(0,9);
      a = divisor * quotient;
      b = divisor;
    }
    const key = `${a}${op}${b}`;
    if (existingSet.has(key)) continue;
    existingSet.add(key);
    let correct;
    switch (op) {
      case '+': correct = a + b; break;
      case '-': correct = a - b; break;
      case 'x': correct = a * b; break;
      case '/': correct = b===0 ? null : (b===0 ? null : (b===0?null:(a/b))); break;
    }
    if (correct === null || correct === undefined) continue;
    // produce choices
    const choices = new Set();
    choices.add(correct);
    while (choices.size < 4) {
      const delta = randInt(-10,10);
      let val = correct + delta;
      if (typeof correct === 'number' && Math.abs(val) > 100) val = correct - delta;
      choices.add(val);
    }
    const arr = Array.from(choices);
    // shuffle
    for (let i = arr.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[arr[i],arr[j]]=[arr[j],arr[i]]}
    return { left: a, operator: op, right: b, correct: String(correct), choices: arr.map(String) };
  }
  return null;
}

router.use(authMiddleware);

router.post('/start', async (req, res) => {
  try {
    // create game
    const g = await pool.query('INSERT INTO games (user_id, started_at) VALUES ($1, now()) RETURNING id, started_at', [req.userId]);
    const gameId = g.rows[0].id;
    const existing = new Set();
    const questions = [];
    while (questions.length < 10) {
      const q = generateQuestion(existing);
      if (!q) break;
      const idx = questions.length;
      await pool.query('INSERT INTO questions (game_id, q_index, left_val, operator, right_val, correct_answer, choices) VALUES ($1,$2,$3,$4,$5,$6,$7)', [gameId, idx, q.left, q.operator, q.right, q.correct, JSON.stringify(q.choices)]);
      questions.push({ id: null, q_index: idx, left: q.left, operator: q.operator, right: q.right, choices: q.choices });
    }
    res.json({ gameId, questions });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'server' });
  }
});

router.post('/answer', async (req, res) => {
  try {
    const { gameId, qIndex, selectedIndex, timedOut } = req.body;
    // find question
    const q = await pool.query('SELECT id, correct_answer FROM questions WHERE game_id=$1 AND q_index=$2', [gameId, qIndex]);
    if (q.rowCount === 0) return res.status(400).json({ error: 'Question not found' });
    const question = q.rows[0];
    const choicesQ = await pool.query('SELECT choices FROM questions WHERE id=$1', [question.id]);
    const choices = choicesQ.rows[0].choices;
    const selectedVal = timedOut ? null : choices[selectedIndex];
    const correct = timedOut ? false : String(selectedVal) === String(question.correct_answer);
    await pool.query('UPDATE questions SET selected_index=$1, correct=$2, timed_out=$3 WHERE id=$4', [selectedIndex, correct, timedOut, question.id]);
    res.json({ ok: true, correct });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'server' });
  }
});

router.get('/result/:gameId', async (req, res) => {
  try {
    const { gameId } = req.params;
    const q = await pool.query('SELECT * FROM questions WHERE game_id=$1 ORDER BY q_index', [gameId]);
    const rows = q.rows.map(r => ({ q_index: r.q_index, left: r.left_val, operator: r.operator, right: r.right_val, choices: r.choices, correct_answer: r.correct_answer, selected_index: r.selected_index, correct: r.correct, timed_out: r.timed_out }));
    const score = rows.reduce((s, r) => s + (r.correct ? 1 : 0), 0);
    await pool.query('UPDATE games SET finished_at=now(), score=$1 WHERE id=$2', [score, gameId]);
    res.json({ rows, score });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'server' });
  }
});

module.exports = router;
