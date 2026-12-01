const express = require('express');
const { db } = require('./db');

const app = express();

// Перевірка стану сервісу: чи працює сервер і чи відповідає база.
app.get('/health', async (req, res) => {
  try {
    await db.one('SELECT 1 AS ok');
    res.json({ status: 'ok', database: 'up' });
  } catch {
    res.status(503).json({ status: 'error', database: 'down' });
  }
});

module.exports = app;
